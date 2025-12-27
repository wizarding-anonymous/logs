import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CustomsChecklist } from './customs-checklist.entity';
import { CustomsItem } from './customs-item.entity';
import { Deal } from '../deal/deal.entity';
import { AuditService } from '../audit/audit.service';
import { EventBus } from '../queue/event-bus.service';

@Injectable()
export class CustomsService {
  constructor(
    @InjectRepository(CustomsChecklist) private readonly checklists: Repository<CustomsChecklist>,
    @InjectRepository(CustomsItem) private readonly items: Repository<CustomsItem>,
    @InjectRepository(Deal) private readonly deals: Repository<Deal>,
    private readonly audit: AuditService,
    private readonly bus: EventBus,
  ) {}

  async getOrCreateChecklist(dealId: string): Promise<CustomsChecklist> {
    const existing = await this.checklists.findOne({ where: { deal: { id: dealId } as any }, relations: ['items'] });
    if (existing) return existing;

    const deal = await this.deals.findOne({ where: { id: dealId }, relations: ['importer_org'] });
    if (!deal) throw new NotFoundException('Deal not found');

    const checklist = this.checklists.create({ deal, status: 'pending' });
    checklist.items = [
      this.items.create({ code: 'docs', title: 'Документы по поставке', status: 'pending' }),
      this.items.create({ code: 'hs', title: 'HS / ТН ВЭД классификация', status: 'pending' }),
      this.items.create({ code: 'licenses', title: 'Разрешительные документы', status: 'pending' }),
    ];

    const saved = await this.checklists.save(checklist);

    await this.audit.append({
      actor_org_id: deal.importer_org?.id,
      deal_id: deal.id,
      action: 'CustomsChecklistCreated',
      payload: { checklist_id: saved.id },
    });
    this.bus.publish('customs.events', 'created', {
      type: 'CustomsChecklistCreated',
      actor: { org_id: deal.importer_org?.id },
      deal_id: deal.id,
      payload: { checklist_id: saved.id },
    });

    return (await this.checklists.findOne({ where: { id: saved.id }, relations: ['items'] })) ?? saved;
  }

  async updateItem(itemId: string, status: string, comment?: string): Promise<CustomsItem> {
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
      action: 'CustomsChecklistUpdated',
      payload: { item_id: item.id, status },
    });
    this.bus.publish('customs.events', 'updated', {
      type: 'CustomsChecklistUpdated',
      actor: { org_id: item.checklist.deal?.importer_org?.id },
      deal_id: item.checklist.deal?.id,
      payload: { item_id: item.id, status, comment },
    });
    return saved;
  }
}

