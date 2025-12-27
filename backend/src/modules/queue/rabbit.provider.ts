import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { connect, Channel, ChannelModel } from 'amqplib';

@Injectable()
export class RabbitProvider implements OnModuleInit, OnModuleDestroy {
  private connection!: ChannelModel;
  private channel!: Channel;

  async onModuleInit() {
    const url = process.env.RABBIT_URL || 'amqp://localhost:5672';
    this.connection = await connect(url);
    this.channel = await this.connection.createChannel();
    await this.channel.assertExchange('deal.events', 'topic', { durable: true });
    await this.channel.assertExchange('doc.events', 'topic', { durable: true });
    await this.channel.assertExchange('message.events', 'topic', { durable: true });
    await this.channel.assertExchange('shipment.events', 'topic', { durable: true });
    await this.channel.assertExchange('customs.events', 'topic', { durable: true });
    await this.channel.assertExchange('cert.events', 'topic', { durable: true });
    await this.channel.assertExchange('qc.events', 'topic', { durable: true });
    await this.channel.assertExchange('payment.events', 'topic', { durable: true });
    await this.channel.assertExchange('rfq.events', 'topic', { durable: true });
    await this.channel.assertExchange('admin.events', 'topic', { durable: true });
    await this.channel.assertExchange('notification', 'topic', { durable: true });
    await this.channel.assertExchange('search.jobs', 'topic', { durable: true });
    await this.channel.assertExchange('doc.jobs', 'topic', { durable: true });
    await this.channel.assertExchange('pdf.jobs', 'topic', { durable: true });
  }

  getChannel(): Channel {
    return this.channel;
  }

  async onModuleDestroy() {
    await this.channel?.close();
    await this.connection?.close();
  }
}
