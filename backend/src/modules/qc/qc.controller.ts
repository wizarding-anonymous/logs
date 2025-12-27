import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { IsOptional, IsString } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../../guards/roles.decorator';
import { RbacGuard } from '../../guards/rbac.guard';
import { AbacGuard } from '../../guards/abac.guard';
import { QcService } from './qc.service';

class CompleteDto {
  @IsString()
  report_doc_id!: string;

  @IsOptional()
  @IsString()
  summary?: string;
}

@UseGuards(JwtAuthGuard, RbacGuard, AbacGuard)
@Controller('deals/:dealId/inspection')
export class QcController {
  constructor(private readonly service: QcService) {}

  @Get()
  @Roles('qc_inspector', 'importer_admin', 'backoffice')
  get(@Param('dealId') dealId: string) {
    return this.service.getOrCreate(dealId);
  }

  @Patch('complete')
  @Roles('qc_inspector', 'backoffice')
  complete(@Param('dealId') dealId: string, @Body() dto: CompleteDto) {
    return this.service.complete(dealId, dto.report_doc_id, dto.summary);
  }
}
