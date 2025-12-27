import { CanActivate, ExecutionContext, Injectable, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AccessContextService } from '../access/access-context.service';

@Injectable()
export class RbacGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly access: AccessContextService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.get<string[]>('roles', context.getHandler()) || [];
    if (required.length === 0) return true;
    const request = context.switchToHttp().getRequest();
    const tokenRoles: string[] = request.user?.roles || [];
    if (tokenRoles.includes('backoffice')) return true;

    const orgIdFromParams = request.params?.orgId || request.params?.id;
    const orgIdFromBody = request.body?.org_id || request.body?.importer_org_id;
    const orgIdFromHeader = (request.headers?.['x-org-id'] as string | undefined) || undefined;

    const dealId = request.params?.dealId || request.params?.id;
    const dealContext = dealId ? await this.access.getDealParticipantContext(request, dealId) : null;

    const orgId = orgIdFromHeader || orgIdFromBody || dealContext?.org_id || orgIdFromParams;

    const membershipRoles = orgId
      ? await this.access.getRolesForOrg(request, orgId)
      : await this.access.getRolesAcrossOrgs(request);

    const effectiveRoles = Array.from(new Set([...tokenRoles, ...membershipRoles]));
    const allowed = required.some((role: string) => effectiveRoles.includes(role));
    if (!allowed) throw new ForbiddenException();
    return true;
  }
}
