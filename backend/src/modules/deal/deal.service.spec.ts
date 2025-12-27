import { DealService } from './deal.service';
import { Deal } from './deal.entity';
import { DealStage } from './deal-stage.entity';
import { DealParticipant } from './deal-participant.entity';
import { DealItem } from './deal-item.entity';
import { Repository } from 'typeorm';
import { OrgMember } from '../org/org-member.entity';
import { AuditService } from '../audit/audit.service';
import { SearchService } from '../search/search.service';
import { EventBus } from '../queue/event-bus.service';

const mockRepo = () => ({
  create: jest.fn(),
  save: jest.fn(),
  findOne: jest.fn(),
  find: jest.fn(),
  update: jest.fn(),
});

describe('DealService', () => {
  let service: DealService;
  let dealRepo: jest.Mocked<Repository<Deal>>;
  let stageRepo: jest.Mocked<Repository<DealStage>>;
  let participantRepo: jest.Mocked<Repository<DealParticipant>>;
  let itemRepo: jest.Mocked<Repository<DealItem>>;
  let memberRepo: jest.Mocked<Repository<OrgMember>>;
  let audit: AuditService;
  let search: SearchService;
  let bus: EventBus;

  beforeEach(() => {
    dealRepo = mockRepo() as any;
    stageRepo = mockRepo() as any;
    participantRepo = mockRepo() as any;
    itemRepo = mockRepo() as any;
    memberRepo = mockRepo() as any;
    audit = { append: jest.fn() } as any;
    search = { indexDeal: jest.fn() } as any;
    bus = { publish: jest.fn() } as any;
    service = new DealService(
      dealRepo as any,
      stageRepo as any,
      participantRepo as any,
      itemRepo as any,
      memberRepo as any,
      audit as any,
      search as any,
      bus as any,
    );
  });

  it('rejects invalid stage transition', async () => {
    dealRepo.findOne.mockResolvedValue({ id: '1', current_stage: 'RFQ' } as any);
    await expect(service.advanceStage('1', 'ImportClearance', 'u1')).rejects.toThrow();
  });
});
