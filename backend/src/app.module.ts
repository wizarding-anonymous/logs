import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { AccessModule } from './access/access.module';
import { AuthModule } from './modules/auth/auth.module';
import { OrgModule } from './modules/org/org.module';
import { DealModule } from './modules/deal/deal.module';
import { DocumentModule } from './modules/document/document.module';
import { MessageModule } from './modules/message/message.module';
import { NotificationModule } from './modules/notification/notification.module';
import { QueueModule } from './modules/queue/queue.module';
import { LogisticsModule } from './modules/logistics/logistics.module';
import { CustomsModule } from './modules/customs/customs.module';
import { QcModule } from './modules/qc/qc.module';
import { AuditModule } from './modules/audit/audit.module';
import { IdempotencyModule } from './modules/idempotency/idempotency.module';
import { RfqModule } from './modules/rfq/rfq.module';
import { PaymentModule } from './modules/payment/payment.module';
import { DossierModule } from './modules/dossier/dossier.module';
import { CertificationModule } from './modules/certification/certification.module';
import { BackofficeModule } from './modules/backoffice/backoffice.module';
import { SearchModule } from './modules/search/search.module';
import { PdfModule } from './modules/pdf/pdf.module';
import { IdempotencyInterceptor } from './modules/idempotency/idempotency.interceptor';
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

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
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
      synchronize: false,
    }),
    AccessModule,
    SearchModule,
    AuthModule,
    OrgModule,
    DealModule,
    DocumentModule,
    MessageModule,
    NotificationModule,
    QueueModule,
    LogisticsModule,
    CustomsModule,
    QcModule,
    AuditModule,
    IdempotencyModule,
    RfqModule,
    PaymentModule,
    DossierModule,
    CertificationModule,
    BackofficeModule,
    PdfModule,
  ],
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useExisting: IdempotencyInterceptor,
    },
  ],
})
export class AppModule {}
