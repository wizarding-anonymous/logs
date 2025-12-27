import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DealMessage } from './deal-message.entity';
import { MessageService } from './message.service';
import { MessageController } from './message.controller';
import { Deal } from '../deal/deal.entity';
import { DealParticipant } from '../deal/deal-participant.entity';
import { OrgMember } from '../org/org-member.entity';
import { AbacGuard } from '../../guards/abac.guard';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [TypeOrmModule.forFeature([DealMessage, Deal, DealParticipant, OrgMember]), AuditModule],
  providers: [MessageService, AbacGuard],
  controllers: [MessageController],
  exports: [MessageService],
})
export class MessageModule {}
