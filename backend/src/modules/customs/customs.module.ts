import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomsController } from './customs.controller';
import { CustomsService } from './customs.service';
import { CustomsChecklist } from './customs-checklist.entity';
import { CustomsItem } from './customs-item.entity';
import { Deal } from '../deal/deal.entity';
import { DealParticipant } from '../deal/deal-participant.entity';
import { OrgMember } from '../org/org-member.entity';
import { AbacGuard } from '../../guards/abac.guard';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [TypeOrmModule.forFeature([CustomsChecklist, CustomsItem, Deal, DealParticipant, OrgMember]), AuditModule],
  providers: [CustomsService, AbacGuard],
  controllers: [CustomsController],
  exports: [CustomsService],
})
export class CustomsModule {}
