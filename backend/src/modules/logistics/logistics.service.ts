import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Shipment } from './shipment.entity';
import { ShipmentEvent } from './shipment-event.entity';
import { Deal } from '../deal/deal.entity';
import { AuditService } from '../audit/audit.service';
import { EventBus } from '../queue/event-bus.service';

@Injectable()
export class LogisticsService {
  constructor(
    @InjectRepository(Shipment) private readonly shipments: Repository<Shipment>,
    @InjectRepository(ShipmentEvent) private readonly events: Repository<ShipmentEvent>,
    @InjectRepository(Deal) private readonly deals: Repository<Deal>,
    private readonly audit: AuditService,
    private readonly bus: EventBus,
  ) {}

  async createShipment(dealId: string, payload: Partial<Shipment>) {
    const deal = await this.deals.findOne({ where: { id: dealId } });
    if (!deal) throw new NotFoundException('Deal not found');
    const shipment = this.shipments.create({ ...payload, deal });
    const saved = await this.shipments.save(shipment);
    await this.audit.append({
      actor_org_id: deal.importer_org?.id,
      deal_id: deal.id,
      action: 'ShipmentBooked',
      payload: { shipment_id: saved.id },
    });
    this.bus.publish('shipment.events', 'created', {
      type: 'ShipmentBooked',
      actor: { org_id: deal.importer_org?.id },
      deal_id: deal.id,
      payload: { shipment_id: saved.id, mode: saved.mode, eta: saved.eta },
    });
    return saved;
  }

  async listShipments(dealId: string) {
    return this.shipments.find({ where: { deal: { id: dealId } as any }, relations: ['events'] });
  }

  async addEvent(shipmentId: string, payload: Partial<ShipmentEvent>) {
    const shipment = await this.shipments.findOne({
      where: { id: shipmentId },
      relations: ['deal', 'deal.importer_org'],
    });
    if (!shipment) throw new NotFoundException('Shipment not found');
    const event = this.events.create({ ...payload, shipment });
    const saved = await this.events.save(event);
    await this.audit.append({
      actor_org_id: shipment.deal?.importer_org?.id,
      deal_id: shipment.deal?.id,
      action: 'ShipmentStatusUpdated',
      payload: { shipment_id: shipmentId, status: payload.status },
    });
    this.bus.publish('shipment.events', 'status', {
      type: 'ShipmentStatusUpdated',
      actor: { org_id: shipment.deal?.importer_org?.id },
      deal_id: shipment.deal?.id,
      payload: { shipment_id: shipmentId, status: payload.status, location: payload.location, ts: saved.ts },
    });
    return saved;
  }
}
