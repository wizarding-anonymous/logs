import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Organization } from './organization.entity';
import { OrgMember } from './org-member.entity';
import { OrgUnit } from './org-unit.entity';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class OrgService {
  constructor(
    @InjectRepository(Organization) private readonly orgs: Repository<Organization>,
    @InjectRepository(OrgMember) private readonly members: Repository<OrgMember>,
    @InjectRepository(OrgUnit) private readonly units: Repository<OrgUnit>,
    private readonly audit: AuditService,
  ) {}

  async create(payload: Partial<Organization>) {
    const entity = this.orgs.create(payload);
    return this.orgs.save(entity);
  }

  async createForUser(userId: string, payload: Partial<Organization>, memberRole: string) {
    const org = this.orgs.create({ ...payload, kyb_status: 'pending' });
    const savedOrg = await this.orgs.save(org);

    const member = this.members.create({ org: savedOrg, user: { id: userId } as any, role: memberRole });
    const savedMember = await this.members.save(member);

    await this.audit.append({
      actor_user_id: userId,
      actor_org_id: savedOrg.id,
      action: 'OrganizationCreated',
      payload: { org_id: savedOrg.id, member_role: savedMember.role },
    });

    return { org: savedOrg, membership: { org: savedOrg, role: savedMember.role } };
  }

  async list() {
    return this.orgs.find();
  }

  async listForUser(userId: string, isBackoffice: boolean) {
    if (isBackoffice) return this.list();
    const memberships = await this.members.find({ where: { user: { id: userId } as any }, relations: ['org'] });
    return memberships.map((m) => m.org);
  }

  async get(id: string) {
    const org = await this.orgs.findOne({ where: { id } });
    if (!org) throw new NotFoundException('Organization not found');
    return org;
  }

  async getForUser(id: string, userId: string, isBackoffice: boolean) {
    if (isBackoffice) return this.get(id);
    const membership = await this.members.findOne({
      where: { org: { id } as any, user: { id: userId } as any },
      relations: ['org'],
    });
    if (!membership) throw new NotFoundException('Organization not found');
    return membership.org;
  }

  async update(id: string, payload: Partial<Organization>) {
    await this.orgs.update(id, payload);
    return this.get(id);
  }

  async addMember(orgId: string, userId: string, role: string) {
    const org = await this.get(orgId);
    const existing = await this.members.findOne({ where: { org: { id: orgId } as any, user: { id: userId } as any, role } });
    if (existing) return existing;
    const member = this.members.create({ org, user: { id: userId } as any, role });
    return this.members.save(member);
  }

  async listMembers(orgId: string) {
    return this.members.find({ where: { org: { id: orgId } as any }, relations: ['user'] });
  }

  async listUnits(orgId: string) {
    return this.units.find({ where: { org: { id: orgId } as any }, order: { created_at: 'DESC' } });
  }

  async addUnit(orgId: string, payload: Pick<OrgUnit, 'name_ru' | 'name_cn' | 'address_ru' | 'address_cn'>) {
    const org = await this.get(orgId);
    const unit = this.units.create({ org, ...payload });
    return this.units.save(unit);
  }
}
