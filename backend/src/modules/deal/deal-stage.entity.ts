import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, JoinColumn } from 'typeorm';
import { Deal } from './deal.entity';

@Entity('deal_stages')
export class DealStage {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Deal, (deal) => deal.stages, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'deal_id' })
  deal!: Deal;

  @Column()
  code!: string;

  @Column({ default: 'pending' })
  status!: 'pending' | 'in_progress' | 'done' | 'blocked';

  @Column({ type: 'timestamptz', nullable: true })
  sla_due_at?: Date;

  @Column({ type: 'timestamptz', nullable: true })
  started_at?: Date;

  @Column({ type: 'timestamptz', nullable: true })
  completed_at?: Date;

  @Column({ type: 'timestamptz', nullable: true })
  last_sla_notified_at?: Date;

  @Column({ type: 'text', nullable: true })
  blocked_reason?: string;

  @CreateDateColumn()
  created_at!: Date;
}
