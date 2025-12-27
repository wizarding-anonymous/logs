import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CertificationChecklist } from './certification-checklist.entity';
import { CertificationItem } from './certification-item.entity';
import { CertificationService } from './certification.service';
import { CertificationController } from './certification.controller';
import { Deal } from '../deal/deal.entity';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [TypeOrmModule.forFeature([CertificationChecklist, CertificationItem, Deal]), AuditModule],
  providers: [CertificationService],
  controllers: [CertificationController],
  exports: [CertificationService],
})
export class CertificationModule {}

