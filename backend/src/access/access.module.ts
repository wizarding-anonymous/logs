import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccessContextService } from './access-context.service';
import { OrgMember } from '../modules/org/org-member.entity';
import { DealParticipant } from '../modules/deal/deal-participant.entity';
import { AbacGuard } from '../guards/abac.guard';
import { RbacGuard } from '../guards/rbac.guard';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([OrgMember, DealParticipant])],
  providers: [AccessContextService, AbacGuard, RbacGuard],
  exports: [AccessContextService, AbacGuard, RbacGuard],
})
export class AccessModule {}

