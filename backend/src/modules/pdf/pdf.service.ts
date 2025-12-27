import { Injectable } from '@nestjs/common';
import { EventBus } from '../queue/event-bus.service';

@Injectable()
export class PdfService {
  constructor(private readonly bus: EventBus) {}

  enqueueDealSummary(dealId: string, actor: { user_id?: string; org_id?: string }) {
    this.bus.publish('pdf.jobs', 'deal.summary', {
      type: 'PdfGenerateRequested',
      actor,
      deal_id: dealId,
      payload: { kind: 'deal_summary' },
    });
    return { job_id: `pdf-${dealId}-${Date.now()}` };
  }
}

