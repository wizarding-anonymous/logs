import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DealDocument } from './deal-document.entity';
import { DocumentComment } from './document-comment.entity';
import { DocumentService } from './document.service';
import { DocumentController } from './document.controller';
import { Deal } from '../deal/deal.entity';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [TypeOrmModule.forFeature([DealDocument, DocumentComment, Deal]), AuditModule],
  providers: [DocumentService],
  controllers: [DocumentController],
  exports: [DocumentService],
})
export class DocumentModule {}
