import { Body, Controller, Get, Param, Post, UseGuards, Request, Query } from '@nestjs/common';
import { IsInt, IsNumber, IsOptional, IsString, IsUUID, Max, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { DealService } from './deal.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../../guards/roles.decorator';
import { RbacGuard } from '../../guards/rbac.guard';
import { AbacGuard } from '../../guards/abac.guard';

class GoodsDescDto {
  @IsOptional()
  @IsString()
  ru?: string;

  @IsOptional()
  @IsString()
  cn?: string;
}

class CreateDealDto {
  @IsUUID()
  org_id!: string;

  @IsOptional()
  @IsUUID()
  supplier_org_id?: string;

  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  incoterm?: string;

  @IsOptional()
  @IsString()
  hs_code?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => GoodsDescDto)
  goods_desc?: GoodsDescDto;

  @IsOptional()
  @IsNumber()
  @Min(0)
  budget?: number;

  @IsOptional()
  items?: { name_ru: string; name_cn?: string; hs_code?: string; qty?: number; unit?: string; price?: number; currency?: string }[];
}

class AdvanceDto {
  @IsString()
  next_stage!: string;
}

class DealListQueryDto {
  @IsOptional()
  @IsString()
  text?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

class AddParticipantDto {
  @IsUUID()
  org_id!: string;

  @IsString()
  role!: string;
}

@UseGuards(JwtAuthGuard, RbacGuard, AbacGuard)
@Controller('deals')
export class DealController {
  constructor(private readonly deals: DealService) {}

  @Get()
  @Roles('importer_buyer', 'importer_admin', 'supplier_manager', 'logistics_agent', 'customs_broker', 'qc_inspector', 'cert_agent', 'backoffice')
  list(@Request() req: any, @Query() query: DealListQueryDto) {
    return this.deals.listForUser(req.user, query);
  }

  @Get(':id')
  @Roles('importer_buyer', 'importer_admin', 'supplier_manager', 'logistics_agent', 'customs_broker', 'qc_inspector', 'cert_agent', 'backoffice')
  get(@Param('id') id: string) {
    return this.deals.findOne(id);
  }

  @Post()
  @Roles('importer_buyer', 'importer_admin')
  create(@Body() dto: CreateDealDto, @Request() req: any) {
    return this.deals.create({
      actor_user_id: req.user?.userId,
      importer_org: { id: dto.org_id } as any,
      supplier_org: dto.supplier_org_id ? ({ id: dto.supplier_org_id } as any) : undefined,
      title_ru: dto.title,
      incoterm: dto.incoterm,
      hs_code: dto.hs_code,
      goods_desc: dto.goods_desc,
      budget: dto.budget,
      items: dto.items,
    });
  }

  @Post(':id/advance')
  @Roles('importer_admin', 'backoffice')
  advance(@Param('id') id: string, @Body() dto: AdvanceDto, @Request() req: any) {
    return this.deals.advanceStage(id, dto.next_stage, req.user?.userId || 'system');
  }

  @Get(':id/participants')
  @Roles('importer_buyer', 'importer_admin', 'supplier_manager', 'logistics_agent', 'customs_broker', 'qc_inspector', 'cert_agent', 'backoffice')
  participants(@Param('id') id: string) {
    return this.deals.listParticipants(id);
  }

  @Post(':id/participants')
  @Roles('importer_admin', 'backoffice')
  addParticipant(@Param('id') id: string, @Body() dto: AddParticipantDto, @Request() req: any) {
    return this.deals.addParticipant(id, dto.org_id, dto.role, req.user.userId);
  }
}
