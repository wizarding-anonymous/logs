import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Deal } from './deal.entity';
import { DealStage } from './deal-stage.entity';
import { DealParticipant } from './deal-participant.entity';
import { DealItem } from './deal-item.entity';
import { DealService } from './deal.service';
import { DealController } from './deal.controller';
import { OrgModule } from '../org/org.module';
import { QueueModule } from '../queue/queue.module';
import { AbacGuard } from '../../guards/abac.guard';
import { OrgMember } from '../org/org-member.entity';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [TypeOrmModule.forFeature([Deal, DealStage, DealParticipant, DealItem, OrgMember]), OrgModule, QueueModule, AuditModule],
  providers: [DealService, AbacGuard],
  controllers: [DealController],
  exports: [DealService],
})
export class DealModule {}
