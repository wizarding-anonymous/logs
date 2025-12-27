import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { createHash } from 'crypto';
import { AuditLog } from './audit-log.entity';

@Injectable()
export class AuditService {
  constructor(@InjectRepository(AuditLog) private readonly repo: Repository<AuditLog>) {}

  private async getLastHash(dealId?: string) {
    const last = await this.repo.findOne({
      where: dealId ? { deal_id: dealId } : {},
      order: { ts: 'DESC' },
    });
    return last?.hash;
  }

  async append(entry: Omit<AuditLog, 'id' | 'hash' | 'prev_hash'>) {
    const prevHash = await this.getLastHash(entry.deal_id);
    const payload = { ...entry, prev_hash: prevHash };
    const hash = createHash('sha256').update(JSON.stringify(payload)).digest('hex');
    const toSave = this.repo.create({ ...entry, prev_hash: prevHash, hash });
    return this.repo.save(toSave);
  }
}
