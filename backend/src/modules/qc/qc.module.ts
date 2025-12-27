import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Inspection } from './inspection.entity';
import { QcService } from './qc.service';
import { QcController } from './qc.controller';
import { Deal } from '../deal/deal.entity';
import { DealDocument } from '../document/deal-document.entity';
import { DealParticipant } from '../deal/deal-participant.entity';
import { OrgMember } from '../org/org-member.entity';
import { AbacGuard } from '../../guards/abac.guard';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [TypeOrmModule.forFeature([Inspection, Deal, DealDocument, DealParticipant, OrgMember]), AuditModule],
  providers: [QcService, AbacGuard],
  controllers: [QcController],
  exports: [QcService],
})
export class QcModule {}
