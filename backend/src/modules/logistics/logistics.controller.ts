import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { IsDateString, IsOptional, IsString } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../../guards/roles.decorator';
import { RbacGuard } from '../../guards/rbac.guard';
import { LogisticsService } from './logistics.service';
import { AbacGuard } from '../../guards/abac.guard';

class ShipmentDto {
  @IsOptional()
  @IsString()
  mode?: string;

  @IsOptional()
  @IsString()
  carrier?: string;

  @IsOptional()
  @IsString()
  booking_ref?: string;

  @IsOptional()
  @IsDateString()
  eta?: string;

  @IsOptional()
  @IsString()
  origin?: string;

  @IsOptional()
  @IsString()
  destination?: string;
}

class ShipmentEventDto {
  @IsString()
  status!: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsString()
  note?: string;
}

@UseGuards(JwtAuthGuard, RbacGuard, AbacGuard)
@Controller('deals/:dealId/shipments')
export class LogisticsController {
  constructor(private readonly service: LogisticsService) {}

  @Get()
  @Roles('logistics_agent', 'importer_buyer', 'importer_admin', 'backoffice')
  list(@Param('dealId') dealId: string) {
    return this.service.listShipments(dealId);
  }

  @Post()
  @Roles('logistics_agent', 'importer_admin', 'backoffice')
  create(@Param('dealId') dealId: string, @Body() dto: ShipmentDto) {
    const payload: any = { ...dto };
    if (dto.eta) payload.eta = new Date(dto.eta);
    return this.service.createShipment(dealId, payload);
  }

  @Post('/:shipmentId/events')
  @Roles('logistics_agent', 'backoffice')
  addEvent(@Param('shipmentId') shipmentId: string, @Body() dto: ShipmentEventDto) {
    return this.service.addEvent(shipmentId, dto);
  }
}
