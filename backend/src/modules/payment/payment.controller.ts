import { Body, Controller, Get, Param, Patch, Post, Request, UseGuards } from '@nestjs/common';
import { IsDateString, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../../guards/roles.decorator';
import { RbacGuard } from '../../guards/rbac.guard';
import { AbacGuard } from '../../guards/abac.guard';
import { PaymentService } from './payment.service';

class CreatePaymentDto {
  @IsString()
  title!: string;

  @IsNumber()
  @Min(0)
  amount!: number;

  @IsString()
  currency!: string;

  @IsOptional()
  @IsDateString()
  due_at?: string;

  @IsOptional()
  @IsString()
  note?: string;
}

@UseGuards(JwtAuthGuard, RbacGuard, AbacGuard)
@Controller('deals/:dealId/payments')
export class PaymentController {
  constructor(private readonly payments: PaymentService) {}

  @Get()
  @Roles('importer_buyer', 'importer_admin', 'supplier_manager', 'backoffice')
  list(@Param('dealId') dealId: string) {
    return this.payments.list(dealId);
  }

  @Post()
  @Roles('importer_admin', 'backoffice')
  create(@Param('dealId') dealId: string, @Body() dto: CreatePaymentDto, @Request() req: any) {
    return this.payments.create(
      dealId,
      {
        title: dto.title,
        amount: dto.amount,
        currency: dto.currency,
        due_at: dto.due_at ? new Date(dto.due_at) : undefined,
        note: dto.note,
        status: 'planned',
      } as any,
      req.user.userId,
    );
  }

  @Patch('/:paymentId/confirm')
  @Roles('importer_admin', 'backoffice')
  confirm(@Param('paymentId') paymentId: string, @Request() req: any) {
    return this.payments.confirm(paymentId, req.user.userId);
  }
}
