import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CertificationChecklist } from './certification-checklist.entity';
import { CertificationItem } from './certification-item.entity';
import { Deal } from '../deal/deal.entity';
import { AuditService } from '../audit/audit.service';
import { EventBus } from '../queue/event-bus.service';

@Injectable()
export class CertificationService {
  constructor(
    @InjectRepository(CertificationChecklist) private readonly checklists: Repository<CertificationChecklist>,
    @InjectRepository(CertificationItem) private readonly items: Repository<CertificationItem>,
    @InjectRepository(Deal) private readonly deals: Repository<Deal>,
    private readonly audit: AuditService,
    private readonly bus: EventBus,
  ) {}

  async getOrCreateChecklist(dealId: string): Promise<CertificationChecklist> {
    const existing = await this.checklists.findOne({ where: { deal: { id: dealId } as any }, relations: ['items'] });
    if (existing) return existing;

    const deal = await this.deals.findOne({ where: { id: dealId }, relations: ['importer_org'] });
    if (!deal) throw new NotFoundException('Deal not found');

    const checklist = this.checklists.create({ deal, status: 'pending' });
    checklist.items = [
      this.items.create({ code: 'eac', title: 'EAC / ТР ТС (сертификация)', status: 'pending' }),
      this.items.create({ code: 'marking', title: 'Маркировка (Честный ЗНАК)', status: 'pending' }),
      this.items.create({ code: 'cert_docs', title: 'Разрешительные документы', status: 'pending' }),
    ];

    const saved = await this.checklists.save(checklist);

    await this.audit.append({
      actor_org_id: deal.importer_org?.id,
      deal_id: deal.id,
      action: 'CertificationChecklistCreated',
      payload: { checklist_id: saved.id },
    });
    this.bus.publish('cert.events', 'created', {
      type: 'CertificationChecklistCreated',
      actor: { org_id: deal.importer_org?.id },
      deal_id: deal.id,
      payload: { checklist_id: saved.id },
    });

    return (await this.checklists.findOne({ where: { id: saved.id }, relations: ['items'] })) ?? saved;
  }

  async updateItem(itemId: string, status: string, comment?: string): Promise<CertificationItem> {
    const item = await this.items.findOne({
      where: { id: itemId },
      relations: ['checklist', 'checklist.deal', 'checklist.deal.importer_org'] as any,
    });
    if (!item) throw new NotFoundException('Checklist item not found');
    item.status = status;
    item.comment = comment;
    const saved = await this.items.save(item);
    await this.audit.append({
      actor_org_id: item.checklist.deal?.importer_org?.id,
      deal_id: item.checklist.deal?.id,
      action: 'CertificationChecklistUpdated',
      payload: { item_id: item.id, status },
    });
    this.bus.publish('cert.events', 'updated', {
      type: 'CertificationChecklistUpdated',
      actor: { org_id: item.checklist.deal?.importer_org?.id },
      deal_id: item.checklist.deal?.id,
      payload: { item_id: item.id, status, comment },
    });
    return saved;
  }
}

