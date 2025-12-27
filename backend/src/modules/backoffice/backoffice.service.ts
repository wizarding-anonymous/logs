import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Organization } from '../org/organization.entity';
import { Deal } from '../deal/deal.entity';
import { AuditLog } from '../audit/audit-log.entity';
import { AuditService } from '../audit/audit.service';
import { EventBus } from '../queue/event-bus.service';

@Injectable()
export class BackofficeService {
  constructor(
    @InjectRepository(Organization) private readonly orgs: Repository<Organization>,
    @InjectRepository(Deal) private readonly deals: Repository<Deal>,
    @InjectRepository(AuditLog) private readonly auditRepo: Repository<AuditLog>,
    private readonly audit: AuditService,
    private readonly bus: EventBus,
  ) {}

  listOrgs() {
    return this.orgs.find({ order: { created_at: 'DESC' } });
  }

  async updateOrgKyb(orgId: string, kyb_status: 'pending' | 'approved' | 'rejected', note: string | undefined, actorUserId: string) {
    const org = await this.orgs.findOne({ where: { id: orgId } });
    if (!org) throw new NotFoundException('Organization not found');
    org.kyb_status = kyb_status;
    const saved = await this.orgs.save(org);
    await this.audit.append({
      actor_user_id: actorUserId,
      actor_org_id: undefined,
      action: 'OrgKybStatusChanged',
      payload: { org_id: orgId, kyb_status, note },
    } as any);
    this.bus.publish('admin.events', 'org.kyb', {
      type: 'OrgKybStatusChanged',
      actor: { user_id: actorUserId },
      payload: { org_id: orgId, kyb_status, note },
    });
    return saved;
  }

  listDeals() {
    return this.deals.find({
      relations: ['importer_org', 'supplier_org', 'stages', 'participants', 'items'],
      order: { created_at: 'DESC' },
    });
  }

  listAudit(filter?: { deal_id?: string; actor_user_id?: string }) {
    return this.auditRepo.find({
      where: {
        ...(filter?.deal_id ? { deal_id: filter.deal_id } : {}),
        ...(filter?.actor_user_id ? { actor_user_id: filter.actor_user_id } : {}),
      },
      order: { ts: 'DESC' },
      take: 200,
    });
  }
}
