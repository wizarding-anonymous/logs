import { Injectable } from '@nestjs/common';
import { RabbitProvider } from './rabbit.provider';

@Injectable()
export class NotificationProducer {
  constructor(private readonly rabbit: RabbitProvider) {}

  async enqueue(channel: 'email' | 'inbox', payload: any) {
    const ch = this.rabbit.getChannel();
    ch.publish('notification', channel, Buffer.from(JSON.stringify(payload)), { persistent: true });
  }
}
