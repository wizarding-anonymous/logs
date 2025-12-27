import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DealMessage } from './deal-message.entity';
import { Deal } from '../deal/deal.entity';
import { AuditService } from '../audit/audit.service';
import { EventBus } from '../queue/event-bus.service';

@Injectable()
export class MessageService {
  constructor(
    @InjectRepository(DealMessage) private readonly messages: Repository<DealMessage>,
    @InjectRepository(Deal) private readonly deals: Repository<Deal>,
    private readonly audit: AuditService,
    private readonly bus: EventBus,
  ) {}

  async list(dealId: string) {
    return this.messages.find({ where: { deal: { id: dealId } as any }, order: { created_at: 'ASC' } });
  }

  async post(dealId: string, authorId: string, actorOrgId: string | undefined, body: string, lang = 'ru') {
    const deal = await this.deals.findOne({ where: { id: dealId }, relations: ['importer_org'] });
    if (!deal) throw new NotFoundException('Deal not found');
    const translations = { ru: body, cn: body, en: body };
    const msg = this.messages.create({ deal, author: { id: authorId } as any, body, lang, translations, translation_status: 'done' as any });
    const saved = await this.messages.save(msg);
    await this.audit.append({
      actor_user_id: authorId,
      actor_org_id: actorOrgId,
      deal_id: deal.id,
      action: 'MessagePosted',
      payload: { message_id: saved.id },
    });
    this.bus.publish('message.events', 'posted', {
      type: 'MessagePosted',
      actor: { user_id: authorId, org_id: actorOrgId },
      deal_id: deal.id,
      payload: { message_id: saved.id, lang },
    });
    return saved;
  }
}
