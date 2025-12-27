import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Deal } from '../deal/deal.entity';
import { DealDocument } from '../document/deal-document.entity';
import { DocumentTemplate } from './document-template.entity';

@Injectable()
export class DossierService {
  constructor(
    @InjectRepository(Deal) private readonly deals: Repository<Deal>,
    @InjectRepository(DealDocument) private readonly docs: Repository<DealDocument>,
    @InjectRepository(DocumentTemplate) private readonly templates: Repository<DocumentTemplate>,
  ) {}

  async listTemplates() {
    return this.templates.find({ order: { code: 'ASC' } });
  }

  async createTemplate(payload: Partial<DocumentTemplate>) {
    const t = this.templates.create(payload);
    return this.templates.save(t);
  }

  async getDossier(dealId: string) {
    const deal = await this.deals.findOne({ where: { id: dealId } });
    if (!deal) throw new NotFoundException('Deal not found');
    const templates = await this.templates.find();
    const documents = await this.docs.find({ where: { deal: { id: dealId } as any } });
    const docsByType = new Map<string, DealDocument[]>();
    for (const d of documents) {
      const list = docsByType.get(d.type) || [];
      list.push(d);
      docsByType.set(d.type, list);
    }
    return templates.map((t) => {
      const list = docsByType.get(t.code) || [];
      return {
        template: t,
        status: list.length ? 'uploaded' : 'missing',
        documents: list.sort((a, b) => b.version - a.version),
      };
    });
  }
}

