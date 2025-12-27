import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from './notification.entity';
import { NotificationProducer } from '../queue/notification.producer';

@Injectable()
export class NotificationService {
  constructor(
    @InjectRepository(Notification) private readonly notifications: Repository<Notification>,
    private readonly producer: NotificationProducer,
  ) {}

  async list(userId: string) {
    return this.notifications.find({ where: { user_id: userId }, order: { created_at: 'DESC' } });
  }

  async markRead(id: string, userId: string) {
    await this.notifications.update({ id, user_id: userId }, { read: true });
  }

  async createInbox(userId: string, payload: any) {
    const n = this.notifications.create({ user_id: userId, channel: 'inbox', payload });
    await this.notifications.save(n);
    await this.producer.enqueue('inbox', payload);
    return n;
  }
}
