import { BadRequestException, Body, Controller, Get, Param, Post, Request, UseGuards } from '@nestjs/common';
import { IsInt, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../../guards/roles.decorator';
import { RbacGuard } from '../../guards/rbac.guard';
import { AbacGuard } from '../../guards/abac.guard';
import { RfqService } from './rfq.service';

class SubmitQuoteDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  total_price?: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsString()
  incoterm?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  lead_time_days?: number;

  @IsOptional()
  @IsString()
  note?: string;
}

@UseGuards(JwtAuthGuard, RbacGuard, AbacGuard)
@Controller('deals/:dealId/quotes')
export class RfqController {
  constructor(private readonly rfq: RfqService) {}

  @Get()
  @Roles('importer_buyer', 'importer_admin', 'supplier_manager', 'backoffice')
  list(@Param('dealId') dealId: string) {
    return this.rfq.listQuotes(dealId);
  }

  @Post()
  @Roles('supplier_manager', 'backoffice')
  submit(@Param('dealId') dealId: string, @Body() dto: SubmitQuoteDto, @Request() req: any) {
    const supplierOrgId = req.__access?.deal?.[dealId]?.participant_org_id;
    if (!supplierOrgId) throw new BadRequestException('Cannot resolve supplier organization for current user');
    return this.rfq.submitQuote(dealId, supplierOrgId, dto as any, req.user.userId);
  }

  @Post(':quoteId/select')
  @Roles('importer_admin', 'backoffice')
  select(@Param('dealId') dealId: string, @Param('quoteId') quoteId: string, @Request() req: any) {
    return this.rfq.selectQuote(dealId, quoteId, req.user.userId);
  }
}
