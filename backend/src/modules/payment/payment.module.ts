import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Deal } from '../deal/deal.entity';
import { PaymentMilestone } from './payment-milestone.entity';
import { PaymentService } from './payment.service';
import { PaymentController } from './payment.controller';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [TypeOrmModule.forFeature([Deal, PaymentMilestone]), AuditModule],
  providers: [PaymentService],
  controllers: [PaymentController],
  exports: [PaymentService],
})
export class PaymentModule {}

