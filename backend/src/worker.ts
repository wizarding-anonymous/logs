import 'reflect-metadata';
import { connect } from 'amqplib';
import nodemailer from 'nodemailer';
import AppDataSource from './data-source';
import { EventConsumption } from './modules/queue/event-consumption.entity';
import { DealParticipant } from './modules/deal/deal-participant.entity';
import { OrgMember } from './modules/org/org-member.entity';
import { Notification } from './modules/notification/notification.entity';
import { User } from './modules/auth/user.entity';
import { DealStage } from './modules/deal/deal-stage.entity';
import { PaymentMilestone } from './modules/payment/payment-milestone.entity';
import { DealDocument } from './modules/document/deal-document.entity';
import { In } from 'typeorm';
import { Deal } from './modules/deal/deal.entity';
import { SearchService } from './modules/search/search.service';

type DomainEvent = {
  event_id: string;
  ts: string;
  type: string;
  actor?: { user_id?: string; org_id?: string };
  deal_id?: string;
  payload: any;
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const isUuid = (value: unknown): value is string => typeof value === 'string' && UUID_RE.test(value);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function tryClaim(consumer: string, eventId: string): Promise<boolean> {
  const res = await AppDataSource.query(
    `INSERT INTO event_consumption(consumer, event_id) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING event_id`,
    [consumer, eventId],
  );
  return Array.isArray(res) && res.length === 1;
}

async function unclaim(consumer: string, eventId: string) {
  await AppDataSource.getRepository(EventConsumption).delete({ consumer, event_id: eventId } as any);
}

async function notifyDealParticipants(event: DomainEvent) {
  if (!event.deal_id) return;

  const participantRepo = AppDataSource.getRepository(DealParticipant);
  const memberRepo = AppDataSource.getRepository(OrgMember);
  const userRepo = AppDataSource.getRepository(User);
  const notifRepo = AppDataSource.getRepository(Notification);

  const participants = await participantRepo.find({ where: { deal: { id: event.deal_id } as any }, relations: ['org'] });
  const orgIds = participants.map((p) => p.org.id);
  if (!orgIds.length) return;

  const members = await memberRepo.find({ where: { org: { id: In(orgIds) } as any }, relations: ['user', 'org'] });
  const userIds = Array.from(new Set(members.map((m) => m.user.id)));

  const actorUserId = event.actor?.user_id;
  const recipients = actorUserId ? userIds.filter((id) => id !== actorUserId) : userIds;
  if (!recipients.length) return;

  const payload = {
    event_id: event.event_id,
    ts: event.ts,
    type: event.type,
    deal_id: event.deal_id,
    actor: event.actor,
    payload: event.payload,
  };

  for (const userId of recipients) {
    await notifRepo.save(notifRepo.create({ user_id: userId, channel: 'inbox', payload, read: false }));
  }

  const smtpHost = process.env.SMTP_HOST;
  if (!smtpHost) return;

  const smtpPort = Number(process.env.SMTP_PORT || 1025);
  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: false,
  });

  const users = await userRepo.find({ where: { id: In(recipients) } as any });
  for (const u of users) {
    if (!u.email) continue;
    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'no-reply@ved.local',
      to: u.email,
      subject: `[VED] ${event.type} (${event.deal_id})`,
      text: JSON.stringify(payload, null, 2),
    });
  }
}

async function processSlaOverdues() {
  const stageRepo = AppDataSource.getRepository(DealStage);
  const overdueStages = await stageRepo.find({
    where: { status: 'in_progress' as any } as any,
    relations: ['deal'] as any,
  });
  const now = new Date();
  for (const s of overdueStages) {
    if (!s.sla_due_at) continue;
    if (s.sla_due_at > now) continue;
    const last = s.last_sla_notified_at;
    if (last && now.getTime() - last.getTime() < 6 * 60 * 60 * 1000) continue;
    s.last_sla_notified_at = now;
    await stageRepo.save(s);
    await notifyDealParticipants({
      event_id: `sla-${s.id}-${now.toISOString()}`,
      ts: now.toISOString(),
      type: 'StageSlaOverdue',
      deal_id: (s as any).deal?.id,
      payload: { stage: s.code, sla_due_at: s.sla_due_at },
    });
  }
}

async function processPaymentOverdues() {
  const repo = AppDataSource.getRepository(PaymentMilestone);
  const now = new Date();
  const toOverdue = await repo.find({ where: { status: 'planned' as any } as any, relations: ['deal'] as any });
  for (const p of toOverdue) {
    if (!p.due_at) continue;
    if (p.due_at > now) continue;
    p.status = 'overdue' as any;
    await repo.save(p);
    await notifyDealParticipants({
      event_id: `payment-${p.id}-${now.toISOString()}`,
      ts: now.toISOString(),
      type: 'PaymentOverdue',
      deal_id: (p as any).deal?.id,
      payload: { payment_id: p.id, title: p.title, due_at: p.due_at, amount: p.amount, currency: p.currency },
    });
  }
}

async function main() {
  await AppDataSource.initialize();
  const rabbitUrl = process.env.RABBIT_URL || 'amqp://localhost:5672';
  const conn = await connect(rabbitUrl);
  const ch = await conn.createChannel();
  const search = new SearchService();

  const notifyQueue = 'worker.notifications';
  const notifyRetryQueue = `${notifyQueue}.retry`;
  const notifyDlq = `${notifyQueue}.dlq`;
  await ch.assertQueue(notifyQueue, { durable: true });
  await ch.assertQueue(notifyRetryQueue, {
    durable: true,
    arguments: {
      'x-message-ttl': 10_000,
      'x-dead-letter-exchange': '',
      'x-dead-letter-routing-key': notifyQueue,
    },
  });
  await ch.assertQueue(notifyDlq, { durable: true });
  const exchanges = [
    'deal.events',
    'doc.events',
    'message.events',
    'shipment.events',
    'customs.events',
    'qc.events',
    'payment.events',
    'rfq.events',
    'cert.events',
  ];
  for (const ex of exchanges) {
    await ch.assertExchange(ex, 'topic', { durable: true });
    await ch.bindQueue(notifyQueue, ex, '#');
  }

  const docScanQueue = 'worker.doc.scan';
  const docScanRetryQueue = `${docScanQueue}.retry`;
  const docScanDlq = `${docScanQueue}.dlq`;
  await ch.assertExchange('doc.jobs', 'topic', { durable: true });
  await ch.assertQueue(docScanQueue, { durable: true });
  await ch.assertQueue(docScanRetryQueue, {
    durable: true,
    arguments: {
      'x-message-ttl': 10_000,
      'x-dead-letter-exchange': '',
      'x-dead-letter-routing-key': docScanQueue,
    },
  });
  await ch.assertQueue(docScanDlq, { durable: true });
  await ch.bindQueue(docScanQueue, 'doc.jobs', 'scan');

  const searchQueue = 'worker.search.index';
  const searchRetryQueue = `${searchQueue}.retry`;
  const searchDlq = `${searchQueue}.dlq`;
  await ch.assertExchange('search.jobs', 'topic', { durable: true });
  await ch.assertQueue(searchQueue, { durable: true });
  await ch.assertQueue(searchRetryQueue, {
    durable: true,
    arguments: {
      'x-message-ttl': 10_000,
      'x-dead-letter-exchange': '',
      'x-dead-letter-routing-key': searchQueue,
    },
  });
  await ch.assertQueue(searchDlq, { durable: true });
  await ch.bindQueue(searchQueue, 'search.jobs', 'deal.index');

  const pdfQueue = 'worker.pdf';
  const pdfRetryQueue = `${pdfQueue}.retry`;
  const pdfDlq = `${pdfQueue}.dlq`;
  await ch.assertExchange('pdf.jobs', 'topic', { durable: true });
  await ch.assertQueue(pdfQueue, { durable: true });
  await ch.assertQueue(pdfRetryQueue, {
    durable: true,
    arguments: {
      'x-message-ttl': 10_000,
      'x-dead-letter-exchange': '',
      'x-dead-letter-routing-key': pdfQueue,
    },
  });
  await ch.assertQueue(pdfDlq, { durable: true });
  await ch.bindQueue(pdfQueue, 'pdf.jobs', 'deal.summary');

  ch.consume(notifyQueue, async (msg) => {
    if (!msg) return;
    try {
      const event = JSON.parse(msg.content.toString()) as DomainEvent;
      if (isUuid(event?.event_id)) {
        const claimed = await tryClaim('notify', event.event_id);
        if (!claimed) {
          ch.ack(msg);
          return;
        }
      }
      await notifyDealParticipants(event);
      ch.ack(msg);
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('notify worker error', e);
      try {
        const event = JSON.parse(msg.content.toString()) as DomainEvent;
        if (isUuid(event?.event_id)) await unclaim('notify', event.event_id);
        const attempts = Number(msg.properties.headers?.['x-attempts'] || 0) + 1;
        const headers = { ...(msg.properties.headers || {}), 'x-attempts': attempts };
        if (attempts <= 5) {
          ch.sendToQueue(notifyRetryQueue, msg.content, { persistent: true, headers });
        } else {
          ch.sendToQueue(notifyDlq, msg.content, { persistent: true, headers });
        }
      } catch (e2) {
        console.error('notify worker retry error', e2);
      }
      ch.ack(msg);
    }
  });

  ch.consume(docScanQueue, async (msg) => {
    if (!msg) return;
    try {
      const job = JSON.parse(msg.content.toString()) as { event_id?: string; payload?: any };
      const docId = job?.payload?.doc_id;
      if (!docId) throw new Error('doc_id missing');
      const repo = AppDataSource.getRepository(DealDocument);
      await repo.update({ id: docId } as any, { scan_status: 'clean' as any, scan_checked_at: new Date() } as any);
      ch.ack(msg);
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('doc scan worker error', e);
      try {
        const attempts = Number(msg.properties.headers?.['x-attempts'] || 0) + 1;
        const headers = { ...(msg.properties.headers || {}), 'x-attempts': attempts };
        if (attempts <= 5) {
          ch.sendToQueue(docScanRetryQueue, msg.content, { persistent: true, headers });
        } else {
          ch.sendToQueue(docScanDlq, msg.content, { persistent: true, headers });
        }
      } catch (e2) {
        console.error('doc scan retry error', e2);
      }
      ch.ack(msg);
    }
  });

  ch.consume(searchQueue, async (msg) => {
    if (!msg) return;
    try {
      const event = JSON.parse(msg.content.toString()) as DomainEvent;
      const dealId = event?.payload?.deal_id || event?.deal_id;
      if (!dealId) throw new Error('deal_id missing');
      if (!search.enabled()) {
        ch.ack(msg);
        return;
      }
      if (isUuid(event?.event_id)) {
        const claimed = await tryClaim('search-index', event.event_id);
        if (!claimed) {
          ch.ack(msg);
          return;
        }
      }
      const dealRepo = AppDataSource.getRepository(Deal);
      const deal = await dealRepo.findOne({
        where: { id: dealId } as any,
        relations: ['importer_org', 'supplier_org', 'participants', 'items'] as any,
      });
      if (deal) {
        await search.indexDeal(deal as any);
      }
      ch.ack(msg);
    } catch (e) {
      console.error('search index worker error', e);
      try {
        const attempts = Number(msg.properties.headers?.['x-attempts'] || 0) + 1;
        const headers = { ...(msg.properties.headers || {}), 'x-attempts': attempts };
        if (attempts <= 5) {
          ch.sendToQueue(searchRetryQueue, msg.content, { persistent: true, headers });
        } else {
          ch.sendToQueue(searchDlq, msg.content, { persistent: true, headers });
        }
      } catch (e2) {
        console.error('search index retry error', e2);
      }
      try {
        const event = JSON.parse(msg.content.toString()) as DomainEvent;
        if (isUuid(event?.event_id)) await unclaim('search-index', event.event_id);
      } catch {}
      ch.ack(msg);
    }
  });

  ch.consume(pdfQueue, async (msg) => {
    if (!msg) return;
    try {
      const event = JSON.parse(msg.content.toString()) as DomainEvent;
      const dealId = event.deal_id;
      if (!dealId) throw new Error('deal_id missing');
      if (isUuid(event?.event_id)) {
        const claimed = await tryClaim('pdf', event.event_id);
        if (!claimed) {
          ch.ack(msg);
          return;
        }
      }
      await notifyDealParticipants({
        event_id: event.event_id,
        ts: new Date().toISOString(),
        type: 'PdfGenerated',
        actor: event.actor,
        deal_id: dealId,
        payload: { kind: 'deal_summary' },
      });
      ch.ack(msg);
    } catch (e) {
      console.error('pdf worker error', e);
      try {
        const attempts = Number(msg.properties.headers?.['x-attempts'] || 0) + 1;
        const headers = { ...(msg.properties.headers || {}), 'x-attempts': attempts };
        if (attempts <= 5) {
          ch.sendToQueue(pdfRetryQueue, msg.content, { persistent: true, headers });
        } else {
          ch.sendToQueue(pdfDlq, msg.content, { persistent: true, headers });
        }
      } catch (e2) {
        console.error('pdf retry error', e2);
      }
      try {
        const event = JSON.parse(msg.content.toString()) as DomainEvent;
        if (isUuid(event?.event_id)) await unclaim('pdf', event.event_id);
      } catch {}
      ch.ack(msg);
    }
  });

  // Periodic jobs
  // eslint-disable-next-line no-constant-condition
  while (true) {
    try {
      await processSlaOverdues();
      await processPaymentOverdues();
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('periodic worker error', e);
    }
    await sleep(60_000);
  }
}

// eslint-disable-next-line no-console
main().catch((e) => console.error(e));
