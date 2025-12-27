import { Global, Module } from '@nestjs/common';
import { DealEventProducer } from './deal-event.producer';
import { NotificationProducer } from './notification.producer';
import { RabbitProvider } from './rabbit.provider';
import { EventBus } from './event-bus.service';

@Global()
@Module({
  providers: [RabbitProvider, EventBus, DealEventProducer, NotificationProducer],
  exports: [EventBus, DealEventProducer, NotificationProducer],
})
export class QueueModule {}
