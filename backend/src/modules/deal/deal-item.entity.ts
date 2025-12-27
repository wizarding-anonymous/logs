import { Entity, PrimaryGeneratedColumn, ManyToOne, Column, CreateDateColumn, JoinColumn } from 'typeorm';
import { Deal } from './deal.entity';

@Entity('deal_items')
export class DealItem {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Deal, (d) => d.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'deal_id' })
  deal!: Deal;

  @Column()
  name_ru!: string;

  @Column({ nullable: true })
  name_cn?: string;

  @Column({ nullable: true })
  hs_code?: string;

  @Column({ type: 'decimal', nullable: true })
  qty?: number;

  @Column({ nullable: true })
  unit?: string;

  @Column({ type: 'decimal', nullable: true })
  price?: number;

  @Column({ nullable: true })
  currency?: string;

  @CreateDateColumn()
  created_at!: Date;
}
