import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { IsOptional, IsString } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../../guards/roles.decorator';
import { RbacGuard } from '../../guards/rbac.guard';
import { AbacGuard } from '../../guards/abac.guard';
import { CertificationService } from './certification.service';

class UpdateItemDto {
  @IsString()
  status!: string;

  @IsOptional()
  @IsString()
  comment?: string;
}

@UseGuards(JwtAuthGuard, RbacGuard, AbacGuard)
@Controller('deals/:dealId/certification')
export class CertificationController {
  constructor(private readonly service: CertificationService) {}

  @Get()
  @Roles('cert_agent', 'importer_admin', 'backoffice')
  get(@Param('dealId') dealId: string) {
    return this.service.getOrCreateChecklist(dealId);
  }

  @Patch('items/:itemId')
  @Roles('cert_agent', 'backoffice')
  update(@Param('itemId') itemId: string, @Body() dto: UpdateItemDto) {
    return this.service.updateItem(itemId, dto.status, dto.comment);
  }
}
