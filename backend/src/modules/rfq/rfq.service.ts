import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Deal } from '../deal/deal.entity';
import { RfqQuote } from './rfq-quote.entity';
import { Organization } from '../org/organization.entity';
import { AuditService } from '../audit/audit.service';
import { EventBus } from '../queue/event-bus.service';

@Injectable()
export class RfqService {
  constructor(
    @InjectRepository(Deal) private readonly deals: Repository<Deal>,
    @InjectRepository(RfqQuote) private readonly quotes: Repository<RfqQuote>,
    private readonly audit: AuditService,
    private readonly bus: EventBus,
  ) {}

  async listQuotes(dealId: string) {
    return this.quotes.find({ where: { deal: { id: dealId } as any }, order: { created_at: 'DESC' } });
  }

  async submitQuote(
    dealId: string,
    supplierOrgId: string,
    payload: Pick<RfqQuote, 'total_price' | 'currency' | 'incoterm' | 'lead_time_days' | 'note'>,
    actorUserId: string,
  ) {
    const deal = await this.deals.findOne({ where: { id: dealId }, relations: ['importer_org'] });
    if (!deal) throw new NotFoundException('Deal not found');
    if (deal.current_stage !== 'RFQ') throw new BadRequestException('Quotes allowed only on RFQ stage');

    const quote = this.quotes.create({
      deal,
      supplier_org: { id: supplierOrgId } as Organization,
      ...payload,
      status: 'submitted',
    });
    const saved = await this.quotes.save(quote);
    await this.audit.append({
      actor_user_id: actorUserId,
      actor_org_id: supplierOrgId,
      deal_id: deal.id,
      action: 'QuoteReceived',
      payload: { quote_id: saved.id },
    });
    this.bus.publish('rfq.events', 'quote.received', {
      type: 'QuoteReceived',
      actor: { user_id: actorUserId, org_id: supplierOrgId },
      deal_id: deal.id,
      payload: { quote_id: saved.id },
    });
    return saved;
  }

  async selectQuote(dealId: string, quoteId: string, actorUserId: string) {
    const deal = await this.deals.findOne({ where: { id: dealId }, relations: ['importer_org', 'participants', 'participants.org'] as any });
    if (!deal) throw new NotFoundException('Deal not found');
    const quote = await this.quotes.findOne({ where: { id: quoteId, deal: { id: dealId } as any } });
    if (!quote) throw new NotFoundException('Quote not found');

    await this.quotes.update({ deal: { id: dealId } as any }, { status: 'rejected' as any });
    quote.status = 'selected';
    await this.quotes.save(quote);

    deal.supplier_org = quote.supplier_org;
    await this.deals.save(deal);

    await this.audit.append({
      actor_user_id: actorUserId,
      actor_org_id: deal.importer_org?.id,
      deal_id: deal.id,
      action: 'SupplierSelected',
      payload: { quote_id: quote.id, supplier_org_id: quote.supplier_org.id },
    });
    this.bus.publish('rfq.events', 'quote.selected', {
      type: 'SupplierSelected',
      actor: { user_id: actorUserId, org_id: deal.importer_org?.id },
      deal_id: deal.id,
      payload: { quote_id: quote.id, supplier_org_id: quote.supplier_org.id },
    });

    return quote;
  }
}
