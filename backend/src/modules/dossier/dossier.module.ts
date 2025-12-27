import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Deal } from '../deal/deal.entity';
import { DealDocument } from '../document/deal-document.entity';
import { DocumentTemplate } from './document-template.entity';
import { DossierService } from './dossier.service';
import { DossierController, DocumentTemplateController } from './dossier.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Deal, DealDocument, DocumentTemplate])],
  providers: [DossierService],
  controllers: [DocumentTemplateController, DossierController],
  exports: [DossierService],
})
export class DossierModule {}

