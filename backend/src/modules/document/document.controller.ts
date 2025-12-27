import { Controller, Get, Param, Post, UploadedFile, UseGuards, UseInterceptors, Body, Request } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { IsOptional, IsString } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { DocumentService } from './document.service';
import { Roles } from '../../guards/roles.decorator';
import { RbacGuard } from '../../guards/rbac.guard';
import { AbacGuard } from '../../guards/abac.guard';

class UploadDto {
  @IsOptional()
  @IsString()
  visibility?: string;

  @IsOptional()
  @IsString()
  type?: string;

  @IsOptional()
  @IsString()
  locale?: string;

  @IsOptional()
  @IsString()
  version_of?: string;
}

class CommentDto {
  @IsString()
  body!: string;
}

@UseGuards(JwtAuthGuard, RbacGuard, AbacGuard)
@Controller('deals/:dealId/documents')
export class DocumentController {
  constructor(private readonly docs: DocumentService) {}

  @Get()
  @Roles('importer_buyer', 'importer_admin', 'supplier_manager', 'logistics_agent', 'customs_broker', 'qc_inspector', 'cert_agent', 'backoffice')
  list(@Param('dealId') dealId: string, @Request() req: any) {
    return this.docs.list(req, dealId);
  }

  @Post()
  @Roles('importer_buyer', 'importer_admin', 'supplier_manager', 'logistics_agent', 'customs_broker', 'qc_inspector', 'cert_agent', 'backoffice')
  @UseInterceptors(FileInterceptor('file'))
  upload(@Param('dealId') dealId: string, @UploadedFile() file: Express.Multer.File, @Body() dto: UploadDto, @Request() req: any) {
    const actorOrgId = req.__access?.deal?.[dealId]?.participant_org_id;
    return this.docs.upload(dealId, req.user.userId, actorOrgId, file, {
      type: dto.type || 'generic',
      visibility: dto.visibility || 'all',
      locale: dto.locale,
      version_of: dto.version_of,
    });
  }

  @Get(':docId/download')
  @Roles('importer_buyer', 'importer_admin', 'supplier_manager', 'logistics_agent', 'customs_broker', 'qc_inspector', 'cert_agent', 'backoffice')
  download(@Param('dealId') dealId: string, @Param('docId') docId: string, @Request() req: any) {
    return this.docs.getDownload(req, dealId, docId);
  }

  @Get(':docId/comments')
  @Roles('importer_buyer', 'importer_admin', 'supplier_manager', 'logistics_agent', 'customs_broker', 'qc_inspector', 'cert_agent', 'backoffice')
  listComments(@Param('dealId') dealId: string, @Param('docId') docId: string, @Request() req: any) {
    return this.docs.listComments(req, dealId, docId);
  }

  @Post(':docId/comments')
  @Roles('importer_buyer', 'importer_admin', 'supplier_manager', 'logistics_agent', 'customs_broker', 'qc_inspector', 'cert_agent', 'backoffice')
  addComment(@Param('dealId') dealId: string, @Param('docId') docId: string, @Body() dto: CommentDto, @Request() req: any) {
    return this.docs.addComment(req, dealId, docId, req.user?.userId || 'system', dto.body);
  }
}
