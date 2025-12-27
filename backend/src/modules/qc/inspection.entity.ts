import { Entity, PrimaryGeneratedColumn, ManyToOne, Column, CreateDateColumn, JoinColumn } from 'typeorm';
import { Deal } from '../deal/deal.entity';
import { DealDocument } from '../document/deal-document.entity';

@Entity('inspections')
export class Inspection {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Deal, (d) => d.inspections, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'deal_id' })
  deal!: Deal;

  @Column({ default: 'pending' })
  status!: string;

  @ManyToOne(() => DealDocument, { nullable: true })
  @JoinColumn({ name: 'report_doc_id' })
  report_doc?: DealDocument;

  @Column({ nullable: true })
  summary?: string;

  @CreateDateColumn()
  created_at!: Date;
}
