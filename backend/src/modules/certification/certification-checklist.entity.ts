import { Entity, PrimaryGeneratedColumn, ManyToOne, OneToMany, Column, CreateDateColumn, JoinColumn } from 'typeorm';
import { Deal } from '../deal/deal.entity';
import { CertificationItem } from './certification-item.entity';

@Entity('certification_checklists')
export class CertificationChecklist {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Deal, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'deal_id' })
  deal!: Deal;

  @Column({ default: 'pending' })
  status!: string;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;

  @OneToMany(() => CertificationItem, (i) => i.checklist, { cascade: true })
  items!: CertificationItem[];
}
