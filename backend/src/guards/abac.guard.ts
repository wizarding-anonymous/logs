import { CanActivate, ExecutionContext, Injectable, ForbiddenException } from '@nestjs/common';
import { AccessContextService } from '../access/access-context.service';

@Injectable()
export class AbacGuard implements CanActivate {
  constructor(private readonly access: AccessContextService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const user = req.user;
    if (!user) throw new ForbiddenException();
    if (user.roles?.includes('backoffice')) return true;

    const dealId = req.params?.dealId || req.params?.id;
    if (!dealId) return true;
    const ctx = await this.access.getDealParticipantContext(req, dealId);
    if (ctx) return true;

    throw new ForbiddenException();
  }
}
