import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Organization } from './organization.entity';
import { OrgMember } from './org-member.entity';
import { OrgUnit } from './org-unit.entity';
import { OrgService } from './org.service';
import { OrgController } from './org.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Organization, OrgMember, OrgUnit])],
  providers: [OrgService],
  controllers: [OrgController],
  exports: [OrgService],
})
export class OrgModule {}
