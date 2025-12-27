import { Body, Controller, Get, Param, Patch, Query, Request, UseGuards } from '@nestjs/common';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../../guards/roles.decorator';
import { RbacGuard } from '../../guards/rbac.guard';
import { BackofficeService } from './backoffice.service';

class UpdateKybDto {
  @IsString()
  @IsIn(['pending', 'approved', 'rejected'])
  kyb_status!: 'pending' | 'approved' | 'rejected';

  @IsOptional()
  @IsString()
  note?: string;
}

@UseGuards(JwtAuthGuard, RbacGuard)
@Roles('backoffice')
@Controller('admin')
export class BackofficeController {
  constructor(private readonly service: BackofficeService) {}

  @Get('orgs')
  listOrgs() {
    return this.service.listOrgs();
  }

  @Patch('orgs/:orgId/kyb')
  updateKyb(@Param('orgId') orgId: string, @Body() dto: UpdateKybDto, @Request() req: any) {
    return this.service.updateOrgKyb(orgId, dto.kyb_status, dto.note, req.user.userId);
  }

  @Get('deals')
  listDeals() {
    return this.service.listDeals();
  }

  @Get('audit')
  listAudit(@Query('deal_id') dealId?: string, @Query('actor_user_id') actorUserId?: string) {
    return this.service.listAudit({ deal_id: dealId, actor_user_id: actorUserId });
  }
}
