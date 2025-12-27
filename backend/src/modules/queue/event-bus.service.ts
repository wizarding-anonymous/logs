import { Injectable } from '@nestjs/common';
import { v4 as uuid } from 'uuid';
import { RabbitProvider } from './rabbit.provider';

export type DomainEvent<T = any> = {
  event_id: string;
  ts: string;
  type: string;
  actor?: { user_id?: string; org_id?: string };
  deal_id?: string;
  payload: T;
};

@Injectable()
export class EventBus {
  constructor(private readonly rabbit: RabbitProvider) {}

  publish(exchange: string, routingKey: string, event: Omit<DomainEvent, 'event_id' | 'ts'>) {
    const ch = this.rabbit.getChannel();
    const full: DomainEvent = { event_id: uuid(), ts: new Date().toISOString(), ...event };
    ch.publish(exchange, routingKey, Buffer.from(JSON.stringify(full)), {
      persistent: true,
      contentType: 'application/json',
    });
  }
}

