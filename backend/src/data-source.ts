import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { User } from './modules/auth/user.entity';
import { Organization } from './modules/org/organization.entity';
import { OrgMember } from './modules/org/org-member.entity';
import { OrgUnit } from './modules/org/org-unit.entity';
import { Deal } from './modules/deal/deal.entity';
import { DealStage } from './modules/deal/deal-stage.entity';
import { DealParticipant } from './modules/deal/deal-participant.entity';
import { DealItem } from './modules/deal/deal-item.entity';
import { DealDocument } from './modules/document/deal-document.entity';
import { DocumentComment } from './modules/document/document-comment.entity';
import { DealMessage } from './modules/message/deal-message.entity';
import { Notification } from './modules/notification/notification.entity';
import { Shipment } from './modules/logistics/shipment.entity';
import { ShipmentEvent } from './modules/logistics/shipment-event.entity';
import { CustomsChecklist } from './modules/customs/customs-checklist.entity';
import { CustomsItem } from './modules/customs/customs-item.entity';
import { Inspection } from './modules/qc/inspection.entity';
import { AuditLog } from './modules/audit/audit-log.entity';
import { IdempotencyKey } from './modules/idempotency/idempotency-key.entity';
import { RfqQuote } from './modules/rfq/rfq-quote.entity';
import { PaymentMilestone } from './modules/payment/payment-milestone.entity';
import { DocumentTemplate } from './modules/dossier/document-template.entity';
import { CertificationChecklist } from './modules/certification/certification-checklist.entity';
import { CertificationItem } from './modules/certification/certification-item.entity';
import { EventConsumption } from './modules/queue/event-consumption.entity';
import * as migrations from './migrations';

const url = process.env.DATABASE_URL || 'postgres://dev:dev@localhost:5432/ved';

export const AppDataSource = new DataSource({
  type: 'postgres',
  url,
  logging: false,
  entities: [
    User,
    Organization,
    OrgMember,
    OrgUnit,
    Deal,
    DealStage,
    DealParticipant,
    DealItem,
    DealDocument,
    DocumentComment,
    DealMessage,
    Notification,
    Shipment,
    ShipmentEvent,
    CustomsChecklist,
    CustomsItem,
    Inspection,
    AuditLog,
    IdempotencyKey,
    RfqQuote,
    PaymentMilestone,
    DocumentTemplate,
    CertificationChecklist,
    CertificationItem,
    EventConsumption,
  ],
  migrations: Object.values(migrations),
});

export default AppDataSource;
