import { Entity, PrimaryGeneratedColumn, ManyToOne, OneToMany, Column, CreateDateColumn, JoinColumn } from 'typeorm';
import { Deal } from '../deal/deal.entity';
import { CustomsItem } from './customs-item.entity';

@Entity('customs_checklists')
export class CustomsChecklist {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Deal, (d) => d.customs, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'deal_id' })
  deal!: Deal;

  @Column({ default: 'pending' })
  status!: string;

  @CreateDateColumn()
  created_at!: Date;

  @OneToMany(() => CustomsItem, (i) => i.checklist, { cascade: true })
  items!: CustomsItem[];
}
