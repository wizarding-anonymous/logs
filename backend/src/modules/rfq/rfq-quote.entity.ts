import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, JoinColumn } from 'typeorm';
import { Deal } from '../deal/deal.entity';
import { Organization } from '../org/organization.entity';

@Entity('rfq_quotes')
export class RfqQuote {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Deal, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'deal_id' })
  deal!: Deal;

  @ManyToOne(() => Organization, { eager: true })
  @JoinColumn({ name: 'supplier_org_id' })
  supplier_org!: Organization;

  @Column({ type: 'decimal', nullable: true })
  total_price?: number;

  @Column({ nullable: true })
  currency?: string;

  @Column({ nullable: true })
  incoterm?: string;

  @Column({ type: 'int', nullable: true })
  lead_time_days?: number;

  @Column({ type: 'text', nullable: true })
  note?: string;

  @Column({ default: 'submitted' })
  status!: 'submitted' | 'selected' | 'rejected';

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;
}
