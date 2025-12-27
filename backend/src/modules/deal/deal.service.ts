import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, In, Repository } from 'typeorm';
import { Deal } from './deal.entity';
import { DealStage } from './deal-stage.entity';
import { Organization } from '../org/organization.entity';
import { DealParticipant } from './deal-participant.entity';
import { DealItem } from './deal-item.entity';
import { AuditService } from '../audit/audit.service';
import { OrgMember } from '../org/org-member.entity';
import { SearchService } from '../search/search.service';
import { EventBus } from '../queue/event-bus.service';

const STAGE_ORDER = [
  'RFQ',
  'SupplierSelected',
  'Contracted',
  'PaymentPlan',
  'Production',
  'ReadyForInspection',
  'InspectionDone',
  'ExportPrep',
  'Shipped',
  'InTransit',
  'ImportCustoms',
  'Delivered',
  'Closed',
];

const STAGE_SLA_HOURS: Record<string, number | null> = {
  RFQ: 72,
  SupplierSelected: 24,
  Contracted: 48,
  PaymentPlan: 48,
  Production: 24 * 14,
  ReadyForInspection: 48,
  InspectionDone: 72,
  ExportPrep: 72,
  Shipped: 24,
  InTransit: 24 * 14,
  ImportCustoms: 24 * 5,
  Delivered: 48,
  Closed: null,
};

@Injectable()
export class DealService {
  constructor(
    @InjectRepository(Deal) private readonly deals: Repository<Deal>,
    @InjectRepository(DealStage) private readonly stages: Repository<DealStage>,
    @InjectRepository(DealParticipant) private readonly participants: Repository<DealParticipant>,
    @InjectRepository(DealItem) private readonly items: Repository<DealItem>,
    @InjectRepository(OrgMember) private readonly members: Repository<OrgMember>,
    private readonly audit: AuditService,
    private readonly search: SearchService,
    private readonly bus: EventBus,
  ) {}

  async create(payload: {
    actor_user_id?: string;
    importer_org: Organization;
    supplier_org?: Organization;
    title_ru: string;
    title_cn?: string;
    incoterm?: string;
    hs_code?: string;
    goods_desc?: { ru?: string; cn?: string };
    budget?: number;
    items?: Partial<DealItem>[];
  }) {
    const { actor_user_id, ...dealPayload } = payload;
    if (actor_user_id) {
      const membership = await this.members.findOne({
        where: { org: { id: payload.importer_org.id } as any, user: { id: actor_user_id } as any },
      });
      if (!membership) throw new ForbiddenException('Not a member of importer organization');
      if (!['importer_buyer', 'importer_admin'].includes(membership.role)) {
        throw new ForbiddenException('Insufficient role for creating deals');
      }
    }
    const deal = this.deals.create({
      ...dealPayload,
      status: 'active',
      current_stage: 'RFQ',
    });
    const saved = await this.deals.save(deal);
    if (payload.items?.length) {
      await this.items.save(
        payload.items.map((i) =>
          this.items.create({
            ...i,
            deal: saved,
          }),
        ),
      );
    }
    await this.participants.save([
      this.participants.create({ deal: saved, org: payload.importer_org, role: 'importer' }),
      payload.supplier_org ? this.participants.create({ deal: saved, org: payload.supplier_org, role: 'supplier' }) : null,
    ].filter(Boolean) as DealParticipant[]);
    const now = new Date();
    await this.stages.save(
      STAGE_ORDER.map((code) => {
        const slaH = STAGE_SLA_HOURS[code];
        const isActive = code === 'RFQ';
        return this.stages.create({
          deal: saved,
          code,
          status: isActive ? 'in_progress' : 'pending',
          started_at: isActive ? now : undefined,
          sla_due_at: isActive && slaH ? new Date(now.getTime() + slaH * 60 * 60 * 1000) : undefined,
        });
      }),
    );
    this.bus.publish('deal.events', 'created', {
      type: 'DealCreated',
      actor: { user_id: actor_user_id || undefined, org_id: payload.importer_org.id },
      deal_id: saved.id,
      payload: { deal_id: saved.id },
    });
    await this.audit.append({
      actor_user_id: actor_user_id || undefined,
      actor_org_id: payload.importer_org.id,
      deal_id: saved.id,
      action: 'DealCreated',
      payload: { deal_id: saved.id },
    });
    const full = await this.findOne(saved.id);
    this.bus.publish('search.jobs', 'deal.index', {
      type: 'DealIndexRequested',
      deal_id: saved.id,
      payload: { deal_id: saved.id },
    });
    return full;
  }

  async findOne(id: string) {
    const deal = await this.deals.findOne({
      where: { id },
      relations: ['stages', 'importer_org', 'supplier_org', 'participants', 'items'],
    });
    if (!deal) throw new NotFoundException('Deal not found');
    return deal;
  }

  async listForUser(
    user: { userId: string; roles?: string[] },
    query?: { text?: string; limit?: number; offset?: number },
  ) {
    const limit = Math.min(Math.max(query?.limit || 50, 1), 100);
    const offset = Math.max(query?.offset || 0, 0);
    const isBackoffice = user.roles?.includes('backoffice');
    if (isBackoffice) {
      return this.deals.find({
        relations: ['stages', 'importer_org', 'supplier_org', 'participants', 'items'],
        order: { created_at: 'DESC' },
        take: limit,
        skip: offset,
      });
    }

    const memberships = await this.members.find({ where: { user: { id: user.userId } as any }, relations: ['org'] });
    const orgIds = memberships.map((m) => m.org.id);
    if (!orgIds.length) return [];

    if (query?.text && this.search.enabled()) {
      const ids = await this.search.searchDeals(query.text, orgIds, limit + offset);
      const pageIds = ids.slice(offset, offset + limit);
      if (!pageIds.length) return [];
      return this.deals.find({
        where: { id: In(pageIds) } as any,
        relations: ['stages', 'importer_org', 'supplier_org', 'participants', 'items'],
        order: { created_at: 'DESC' },
      });
    }

    const qb = this.deals
      .createQueryBuilder('deal')
      .leftJoinAndSelect('deal.stages', 'stages')
      .leftJoinAndSelect('deal.importer_org', 'importer_org')
      .leftJoinAndSelect('deal.supplier_org', 'supplier_org')
      .leftJoinAndSelect('deal.participants', 'participants')
      .leftJoinAndSelect('deal.items', 'items')
      .where(
        new Brackets((q) => {
          q.where('deal.importer_org_id IN (:...orgIds)', { orgIds })
            .orWhere('deal.supplier_org_id IN (:...orgIds)', { orgIds })
            .orWhere('participants.org_id IN (:...orgIds)', { orgIds });
        }),
      )
      .distinct(true)
      .orderBy('deal.created_at', 'DESC')
      .take(limit)
      .skip(offset);

    if (query?.text) {
      qb.andWhere(
        new Brackets((q) => {
          q.where('deal.title_ru ILIKE :text', { text: `%${query.text}%` })
            .orWhere('deal.title_cn ILIKE :text', { text: `%${query.text}%` })
            .orWhere('deal.hs_code ILIKE :text', { text: `%${query.text}%` });
        }),
      );
    }

    return qb.getMany();
  }

  async advanceStage(id: string, nextStage: string, actorId: string) {
    const deal = await this.findOne(id);
    const currentIndex = STAGE_ORDER.indexOf(deal.current_stage);
    const targetIndex = STAGE_ORDER.indexOf(nextStage);
    if (targetIndex === -1 || targetIndex !== currentIndex + 1) {
      throw new BadRequestException('Invalid stage transition');
    }
    deal.current_stage = nextStage;
    if (nextStage === 'Closed') deal.status = 'closed';
    await this.deals.save(deal);
    const now = new Date();
    const slaH = STAGE_SLA_HOURS[nextStage];
    await this.stages.update(
      { deal: { id }, code: nextStage },
      { status: 'in_progress', started_at: now, sla_due_at: slaH ? new Date(now.getTime() + slaH * 60 * 60 * 1000) : undefined },
    );
    await this.stages.update(
      { deal: { id }, code: STAGE_ORDER[currentIndex] },
      { status: 'done', completed_at: now },
    );
    this.bus.publish('deal.events', 'stage', {
      type: 'DealStageChanged',
      actor: { user_id: actorId, org_id: deal.importer_org?.id },
      deal_id: deal.id,
      payload: { from: STAGE_ORDER[currentIndex], to: nextStage },
    });
    await this.audit.append({
      actor_user_id: actorId,
      actor_org_id: deal.importer_org.id,
      deal_id: deal.id,
      action: 'DealStageChanged',
      payload: { from: STAGE_ORDER[currentIndex], to: nextStage },
    });
    const full = await this.findOne(id);
    this.bus.publish('search.jobs', 'deal.index', {
      type: 'DealIndexRequested',
      deal_id: id,
      payload: { deal_id: id },
    });
    return full;
  }

  async listParticipants(dealId: string) {
    const deal = await this.findOne(dealId);
    return deal.participants;
  }

  async addParticipant(dealId: string, orgId: string, role: string, actorUserId: string) {
    const deal = await this.deals.findOne({ where: { id: dealId }, relations: ['importer_org', 'participants', 'participants.org'] as any });
    if (!deal) throw new NotFoundException('Deal not found');
    const existing = await this.participants.findOne({ where: { deal: { id: dealId } as any, org: { id: orgId } as any, role } });
    if (existing) return existing;
    const p = this.participants.create({ deal, org: { id: orgId } as any, role });
    const saved = await this.participants.save(p);
    await this.audit.append({
      actor_user_id: actorUserId,
      actor_org_id: deal.importer_org?.id,
      deal_id: deal.id,
      action: 'DealParticipantAdded',
      payload: { org_id: orgId, role },
    });
    this.bus.publish('deal.events', 'participant.added', {
      type: 'DealParticipantAdded',
      actor: { user_id: actorUserId, org_id: deal.importer_org?.id },
      deal_id: deal.id,
      payload: { org_id: orgId, role },
    });
    const full = await this.findOne(dealId);
    this.bus.publish('search.jobs', 'deal.index', {
      type: 'DealIndexRequested',
      deal_id: dealId,
      payload: { deal_id: dealId },
    });
    return saved;
  }
}
