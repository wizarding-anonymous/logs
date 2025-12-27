import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Deal } from '../deal/deal.entity';
import { PaymentMilestone } from './payment-milestone.entity';
import { AuditService } from '../audit/audit.service';
import { EventBus } from '../queue/event-bus.service';

@Injectable()
export class PaymentService {
  constructor(
    @InjectRepository(Deal) private readonly deals: Repository<Deal>,
    @InjectRepository(PaymentMilestone) private readonly payments: Repository<PaymentMilestone>,
    private readonly audit: AuditService,
    private readonly bus: EventBus,
  ) {}

  async list(dealId: string) {
    return this.payments.find({ where: { deal: { id: dealId } as any }, order: { created_at: 'ASC' } });
  }

  async create(dealId: string, payload: Omit<PaymentMilestone, 'id' | 'deal' | 'created_at' | 'confirmed_at' | 'confirmed_by'>, actorUserId: string) {
    const deal = await this.deals.findOne({ where: { id: dealId }, relations: ['importer_org'] });
    if (!deal) throw new NotFoundException('Deal not found');
    const m = this.payments.create({ ...payload, deal, status: 'planned' });
    const saved = await this.payments.save(m);
    await this.audit.append({
      actor_user_id: actorUserId,
      actor_org_id: deal.importer_org?.id,
      deal_id: deal.id,
      action: 'PaymentPlanned',
      payload: { payment_id: saved.id, amount: saved.amount, currency: saved.currency, due_at: saved.due_at },
    });
    this.bus.publish('payment.events', 'planned', {
      type: 'PaymentPlanned',
      actor: { user_id: actorUserId, org_id: deal.importer_org?.id },
      deal_id: deal.id,
      payload: { payment_id: saved.id, amount: saved.amount, currency: saved.currency, due_at: saved.due_at },
    });
    return saved;
  }

  async confirm(id: string, actorUserId: string) {
    const payment = await this.payments.findOne({
      where: { id },
      relations: ['deal', 'deal.importer_org'],
    });
    if (!payment) throw new NotFoundException('Payment milestone not found');
    if (payment.status === 'cancelled') throw new BadRequestException('Payment milestone cancelled');
    payment.status = 'confirmed';
    payment.confirmed_at = new Date();
    payment.confirmed_by = { id: actorUserId } as any;
    const saved = await this.payments.save(payment);
    await this.audit.append({
      actor_user_id: actorUserId,
      actor_org_id: payment.deal?.importer_org?.id,
      deal_id: payment.deal?.id,
      action: 'PaymentConfirmed',
      payload: { payment_id: saved.id },
    });
    this.bus.publish('payment.events', 'confirmed', {
      type: 'PaymentConfirmed',
      actor: { user_id: actorUserId, org_id: payment.deal?.importer_org?.id },
      deal_id: payment.deal?.id,
      payload: { payment_id: saved.id },
    });
    return saved;
  }
}
