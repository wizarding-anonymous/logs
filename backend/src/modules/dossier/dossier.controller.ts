import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { IsArray, IsBoolean, IsOptional, IsString } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../../guards/roles.decorator';
import { RbacGuard } from '../../guards/rbac.guard';
import { AbacGuard } from '../../guards/abac.guard';
import { DossierService } from './dossier.service';

class CreateTemplateDto {
  @IsString()
  code!: string;

  @IsString()
  title_ru!: string;

  @IsOptional()
  @IsString()
  title_cn?: string;

  @IsOptional()
  @IsString()
  stage_code?: string;

  @IsOptional()
  @IsBoolean()
  required?: boolean;

  @IsOptional()
  @IsArray()
  allowed_uploader_roles?: string[];
}

@UseGuards(JwtAuthGuard, RbacGuard)
@Controller('document-templates')
export class DocumentTemplateController {
  constructor(private readonly dossier: DossierService) {}

  @Get()
  @Roles('importer_buyer', 'importer_admin', 'supplier_manager', 'logistics_agent', 'customs_broker', 'qc_inspector', 'cert_agent', 'backoffice')
  listTemplates() {
    return this.dossier.listTemplates();
  }

  @Post()
  @Roles('backoffice')
  createTemplate(@Body() dto: CreateTemplateDto) {
    return this.dossier.createTemplate({
      code: dto.code,
      title_ru: dto.title_ru,
      title_cn: dto.title_cn,
      stage_code: dto.stage_code,
      required: dto.required ?? false,
      allowed_uploader_roles: dto.allowed_uploader_roles || [],
    });
  }
}

@UseGuards(JwtAuthGuard, RbacGuard, AbacGuard)
@Controller('deals/:dealId/dossier')
export class DossierController {
  constructor(private readonly dossier: DossierService) {}

  @Get()
  @Roles('importer_buyer', 'importer_admin', 'supplier_manager', 'logistics_agent', 'customs_broker', 'qc_inspector', 'cert_agent', 'backoffice')
  get(@Param('dealId') dealId: string) {
    return this.dossier.getDossier(dealId);
  }
}
