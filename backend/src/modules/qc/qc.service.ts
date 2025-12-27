import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Inspection } from './inspection.entity';
import { Deal } from '../deal/deal.entity';
import { DealDocument } from '../document/deal-document.entity';
import { AuditService } from '../audit/audit.service';
import { EventBus } from '../queue/event-bus.service';

@Injectable()
export class QcService {
  constructor(
    @InjectRepository(Inspection) private readonly inspections: Repository<Inspection>,
    @InjectRepository(Deal) private readonly deals: Repository<Deal>,
    @InjectRepository(DealDocument) private readonly docs: Repository<DealDocument>,
    private readonly audit: AuditService,
    private readonly bus: EventBus,
  ) {}

  async getOrCreate(dealId: string) {
    let inspection = await this.inspections.findOne({ where: { deal: { id: dealId } as any }, relations: ['report_doc'] });
    if (inspection) return inspection;
    const deal = await this.deals.findOne({ where: { id: dealId } });
    if (!deal) throw new NotFoundException('Deal not found');
    inspection = this.inspections.create({ deal, status: 'pending' });
    await this.inspections.save(inspection);
    return inspection;
  }

  async complete(dealId: string, reportDocId: string, summary?: string) {
    const inspection = await this.getOrCreate(dealId);
    const doc = await this.docs.findOne({ where: { id: reportDocId } });
    if (!doc) throw new NotFoundException('Report document not found');
    inspection.status = 'done';
    inspection.report_doc = doc;
    inspection.summary = summary;
    await this.inspections.save(inspection);
    await this.audit.append({
      actor_org_id: inspection.deal?.importer_org?.id,
      deal_id: inspection.deal?.id,
      action: 'InspectionCompleted',
      payload: { inspection_id: inspection.id, report_doc_id: reportDocId },
    });
    this.bus.publish('qc.events', 'completed', {
      type: 'InspectionCompleted',
      actor: { org_id: inspection.deal?.importer_org?.id },
      deal_id: inspection.deal?.id,
      payload: { inspection_id: inspection.id, report_doc_id: reportDocId, status: inspection.status },
    });
    return inspection;
  }
}
