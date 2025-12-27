import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LogisticsService } from './logistics.service';
import { LogisticsController } from './logistics.controller';
import { Shipment } from './shipment.entity';
import { ShipmentEvent } from './shipment-event.entity';
import { Deal } from '../deal/deal.entity';
import { DealParticipant } from '../deal/deal-participant.entity';
import { OrgMember } from '../org/org-member.entity';
import { AbacGuard } from '../../guards/abac.guard';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [TypeOrmModule.forFeature([Shipment, ShipmentEvent, Deal, DealParticipant, OrgMember]), AuditModule],
  providers: [LogisticsService, AbacGuard],
  controllers: [LogisticsController],
  exports: [LogisticsService],
})
export class LogisticsModule {}
