import { Body, Controller, Get, Param, Post, Request, UseGuards } from '@nestjs/common';
import { IsOptional, IsString } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { MessageService } from './message.service';
import { Roles } from '../../guards/roles.decorator';
import { RbacGuard } from '../../guards/rbac.guard';
import { AbacGuard } from '../../guards/abac.guard';

class MessageDto {
  @IsString()
  body!: string;

  @IsOptional()
  @IsString()
  lang?: string;
}

@UseGuards(JwtAuthGuard, RbacGuard, AbacGuard)
@Controller('deals/:dealId/messages')
export class MessageController {
  constructor(private readonly messages: MessageService) {}

  @Get()
  @Roles('importer_buyer', 'importer_admin', 'supplier_manager', 'logistics_agent', 'customs_broker', 'qc_inspector', 'cert_agent', 'backoffice')
  list(@Param('dealId') dealId: string) {
    return this.messages.list(dealId);
  }

  @Post()
  @Roles('importer_buyer', 'importer_admin', 'supplier_manager', 'logistics_agent', 'customs_broker', 'qc_inspector', 'cert_agent', 'backoffice')
  create(@Param('dealId') dealId: string, @Body() dto: MessageDto, @Request() req: any) {
    const actorOrgId = req.__access?.deal?.[dealId]?.participant_org_id;
    return this.messages.post(dealId, req.user?.userId || 'system', actorOrgId, dto.body, dto.lang || 'ru');
  }
}
