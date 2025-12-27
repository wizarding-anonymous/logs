import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BackofficeService } from './backoffice.service';
import { BackofficeController } from './backoffice.controller';
import { Organization } from '../org/organization.entity';
import { Deal } from '../deal/deal.entity';
import { AuditLog } from '../audit/audit-log.entity';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [TypeOrmModule.forFeature([Organization, Deal, AuditLog]), AuditModule],
  providers: [BackofficeService],
  controllers: [BackofficeController],
})
export class BackofficeModule {}

