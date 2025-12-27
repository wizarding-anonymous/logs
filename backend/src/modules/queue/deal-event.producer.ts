import { Injectable } from '@nestjs/common';
import { RabbitProvider } from './rabbit.provider';

@Injectable()
export class DealEventProducer {
  constructor(private readonly rabbit: RabbitProvider) {}

  async dealCreated(payload: any) {
    const ch = this.rabbit.getChannel();
    ch.publish('deal.events', 'created', Buffer.from(JSON.stringify(payload)), { persistent: true });
  }

  async dealStageChanged(dealId: string, from: string, to: string, actorId: string) {
    const ch = this.rabbit.getChannel();
    const payload = { dealId, from, to, actorId, ts: new Date().toISOString() };
    ch.publish('deal.events', 'stage', Buffer.from(JSON.stringify(payload)), { persistent: true });
  }
}
