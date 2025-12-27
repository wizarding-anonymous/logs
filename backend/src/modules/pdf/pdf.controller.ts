import { Controller, Param, Post, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../../guards/roles.decorator';
import { RbacGuard } from '../../guards/rbac.guard';
import { AbacGuard } from '../../guards/abac.guard';
import { PdfService } from './pdf.service';

@UseGuards(JwtAuthGuard, RbacGuard, AbacGuard)
@Controller('deals/:dealId/pdf')
export class PdfController {
  constructor(private readonly pdf: PdfService) {}

  @Post('summary')
  @Roles('importer_admin', 'backoffice')
  enqueue(@Param('dealId') dealId: string, @Request() req: any) {
    const actor = { user_id: req.user.userId, org_id: req.__access?.deal?.[dealId]?.participant_org_id };
    return this.pdf.enqueueDealSummary(dealId, actor);
  }
}

