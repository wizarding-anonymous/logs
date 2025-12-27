import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { OrgMember } from '../modules/org/org-member.entity';
import { DealParticipant } from '../modules/deal/deal-participant.entity';

export type AccessContext = {
  memberships?: Array<{ org_id: string; role: string }>;
  orgIds?: string[];
  deal?: Record<
    string,
    {
      participant_org_id?: string;
      participant_role?: string;
    }
  >;
};

@Injectable()
export class AccessContextService {
  constructor(
    @InjectRepository(OrgMember) private readonly members: Repository<OrgMember>,
    @InjectRepository(DealParticipant) private readonly participants: Repository<DealParticipant>,
  ) {}

  private ctx(req: any): AccessContext {
    if (!req.__access) req.__access = {};
    return req.__access as AccessContext;
  }

  async getMemberships(req: any): Promise<Array<{ org_id: string; role: string }>> {
    const ctx = this.ctx(req);
    if (ctx.memberships) return ctx.memberships;
    const userId = req.user?.userId;
    if (!userId) return [];
    const rows = await this.members.find({
      where: { user: { id: userId } as any },
      relations: ['org'],
    });
    ctx.memberships = rows.map((m) => ({ org_id: m.org.id, role: m.role }));
    return ctx.memberships;
  }

  async getOrgIds(req: any): Promise<string[]> {
    const ctx = this.ctx(req);
    if (ctx.orgIds) return ctx.orgIds;
    const memberships = await this.getMemberships(req);
    ctx.orgIds = memberships.map((m) => m.org_id);
    return ctx.orgIds;
  }

  async getRolesForOrg(req: any, orgId: string): Promise<string[]> {
    const memberships = await this.getMemberships(req);
    return memberships.filter((m) => m.org_id === orgId).map((m) => m.role);
  }

  async getRolesAcrossOrgs(req: any): Promise<string[]> {
    const memberships = await this.getMemberships(req);
    return Array.from(new Set(memberships.map((m) => m.role)));
  }

  async getDealParticipantContext(req: any, dealId: string): Promise<{ org_id: string; role: string } | null> {
    const ctx = this.ctx(req);
    if (!ctx.deal) ctx.deal = {};
    if (ctx.deal[dealId]?.participant_org_id && ctx.deal[dealId]?.participant_role) {
      return { org_id: ctx.deal[dealId].participant_org_id!, role: ctx.deal[dealId].participant_role! };
    }
    const orgIds = await this.getOrgIds(req);
    if (!orgIds.length) return null;
    const participant = await this.participants.findOne({
      where: { deal: { id: dealId } as any, org: { id: In(orgIds) } as any },
      relations: ['org'],
    });
    if (!participant) return null;
    ctx.deal[dealId] = { participant_org_id: participant.org.id, participant_role: participant.role };
    return { org_id: participant.org.id, role: participant.role };
  }
}

