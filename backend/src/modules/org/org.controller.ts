import { Body, Controller, Get, Param, Patch, Post, Request, UseGuards } from '@nestjs/common';
import { IsIn, IsObject, IsOptional, IsString, IsUUID } from 'class-validator';
import { OrgService } from './org.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../../guards/roles.decorator';
import { RbacGuard } from '../../guards/rbac.guard';

const SELF_ORG_MEMBER_ROLES = ['importer_admin', 'supplier_manager', 'logistics_agent', 'customs_broker', 'qc_inspector', 'cert_agent'] as const;

class CreateOrgDto {
  @IsString()
  name_ru!: string;

  @IsOptional()
  @IsString()
  name_cn?: string;

  @IsOptional()
  @IsString()
  inn?: string;

  @IsOptional()
  @IsString()
  ogrn?: string;

  @IsOptional()
  @IsString()
  address_ru?: string;

  @IsOptional()
  @IsString()
  address_cn?: string;

  @IsOptional()
  @IsObject()
  requisites?: any;
}

class UpdateOrgDto {
  @IsOptional()
  @IsString()
  name_ru?: string;

  @IsOptional()
  @IsString()
  name_cn?: string;

  @IsOptional()
  @IsString()
  inn?: string;

  @IsOptional()
  @IsString()
  ogrn?: string;

  @IsOptional()
  @IsString()
  address_ru?: string;

  @IsOptional()
  @IsString()
  address_cn?: string;

  @IsOptional()
  @IsObject()
  requisites?: any;
}

class CreateSelfOrgDto extends CreateOrgDto {
  @IsOptional()
  @IsString()
  @IsIn([...SELF_ORG_MEMBER_ROLES])
  member_role?: (typeof SELF_ORG_MEMBER_ROLES)[number];
}

class MemberDto {
  @IsUUID()
  user_id!: string;

  @IsString()
  role!: string;
}

class UnitDto {
  @IsString()
  name_ru!: string;

  @IsOptional()
  @IsString()
  name_cn?: string;

  @IsOptional()
  @IsString()
  address_ru?: string;

  @IsOptional()
  @IsString()
  address_cn?: string;
}

@UseGuards(JwtAuthGuard, RbacGuard)
@Controller('orgs')
export class OrgController {
  constructor(private readonly orgs: OrgService) {}

  @Get()
  @Roles('backoffice', 'importer_admin', 'supplier_manager')
  list(@Request() req: any) {
    return this.orgs.listForUser(req.user.userId, req.user.roles?.includes('backoffice'));
  }

  @Post()
  @Roles('backoffice')
  create(@Body() dto: CreateOrgDto) {
    return this.orgs.create(dto);
  }

  @Post('self')
  @Roles('importer_buyer', 'supplier_manager', 'logistics_agent', 'customs_broker', 'qc_inspector', 'cert_agent', 'backoffice')
  createSelf(@Body() dto: CreateSelfOrgDto, @Request() req: any) {
    const tokenRoles: string[] = req.user?.roles || [];
    const role = dto.member_role || (tokenRoles.includes('supplier_manager') ? 'supplier_manager' : 'importer_admin');
    return this.orgs.createForUser(req.user.userId, dto, role);
  }

  @Get(':id')
  @Roles('backoffice', 'importer_admin', 'supplier_manager')
  get(@Param('id') id: string, @Request() req: any) {
    return this.orgs.getForUser(id, req.user.userId, req.user.roles?.includes('backoffice'));
  }

  @Patch(':id')
  @Roles('backoffice')
  update(@Param('id') id: string, @Body() dto: UpdateOrgDto) {
    return this.orgs.update(id, dto);
  }

  @Get(':id/members')
  @Roles('backoffice', 'importer_admin')
  listMembers(@Param('id') id: string) {
    return this.orgs.listMembers(id);
  }

  @Post(':id/members')
  @Roles('backoffice', 'importer_admin')
  addMember(@Param('id') id: string, @Body() dto: MemberDto) {
    return this.orgs.addMember(id, dto.user_id, dto.role);
  }

  @Get(':id/units')
  @Roles('backoffice', 'importer_admin', 'supplier_manager')
  listUnits(@Param('id') id: string) {
    return this.orgs.listUnits(id);
  }

  @Post(':id/units')
  @Roles('backoffice', 'importer_admin')
  addUnit(@Param('id') id: string, @Body() dto: UnitDto) {
    return this.orgs.addUnit(id, dto);
  }
}
