import { Injectable, Logger } from '@nestjs/common';
import { Client } from '@opensearch-project/opensearch';
import { Deal } from '../deal/deal.entity';

@Injectable()
export class SearchService {
  private readonly logger = new Logger(SearchService.name);
  private readonly client?: Client;
  private readonly indexName = process.env.OPENSEARCH_DEALS_INDEX || 'deals';

  constructor() {
    const url = process.env.OPENSEARCH_URL;
    if (url) {
      this.client = new Client({ node: url });
    }
  }

  enabled() {
    return Boolean(this.client);
  }

  async ensureIndex() {
    if (!this.client) return;
    const exists = await this.client.indices.exists({ index: this.indexName });
    if (exists.body === true) return;
    await this.client.indices.create({
      index: this.indexName,
      body: {
        mappings: {
          properties: {
            id: { type: 'keyword' },
            title_ru: { type: 'text' },
            title_cn: { type: 'text' },
            hs_code: { type: 'keyword' },
            status: { type: 'keyword' },
            current_stage: { type: 'keyword' },
            importer_org_id: { type: 'keyword' },
            supplier_org_id: { type: 'keyword' },
            participant_org_ids: { type: 'keyword' },
            created_at: { type: 'date' },
          },
        },
      },
    });
    this.logger.log(`Created OpenSearch index ${this.indexName}`);
  }

  async indexDeal(deal: Deal) {
    if (!this.client) return;
    await this.ensureIndex();
    const participantOrgIds = (deal.participants || []).map((p: any) => p.org?.id).filter(Boolean);
    await this.client.index({
      index: this.indexName,
      id: deal.id,
      body: {
        id: deal.id,
        title_ru: deal.title_ru,
        title_cn: deal.title_cn,
        hs_code: deal.hs_code,
        status: deal.status,
        current_stage: deal.current_stage,
        importer_org_id: deal.importer_org?.id,
        supplier_org_id: deal.supplier_org?.id,
        participant_org_ids: participantOrgIds,
        created_at: deal.created_at,
      },
      refresh: false,
    });
  }

  async searchDeals(text: string, orgIds: string[], limit = 50): Promise<string[]> {
    if (!this.client) return [];
    await this.ensureIndex();
    const res = await this.client.search({
      index: this.indexName,
      size: limit,
      body: {
        query: {
          bool: {
            must: [
              {
                multi_match: {
                  query: text,
                  fields: ['title_ru^2', 'title_cn^2', 'hs_code'],
                  fuzziness: 'AUTO',
                },
              },
            ],
            filter: [
              {
                bool: {
                  should: [
                    { terms: { importer_org_id: orgIds } },
                    { terms: { supplier_org_id: orgIds } },
                    { terms: { participant_org_ids: orgIds } },
                  ],
                  minimum_should_match: 1,
                },
              },
            ],
          },
        },
        sort: [{ created_at: 'desc' }],
      },
    });
    const hits = (res.body?.hits?.hits || []) as Array<{ _id: string }>;
    return hits.map((h) => h._id);
  }
}

