import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Deal } from '../deal/deal.entity';
import { RfqQuote } from './rfq-quote.entity';
import { RfqService } from './rfq.service';
import { RfqController } from './rfq.controller';
import { AuditModule } from '../audit/audit.module';
import { QueueModule } from '../queue/queue.module';

@Module({
  imports: [TypeOrmModule.forFeature([Deal, RfqQuote]), AuditModule, QueueModule],
  providers: [RfqService],
  controllers: [RfqController],
  exports: [RfqService],
})
export class RfqModule {}

