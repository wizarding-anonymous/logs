import { Entity, PrimaryGeneratedColumn, ManyToOne, Column, CreateDateColumn, JoinColumn } from 'typeorm';
import { Deal } from './deal.entity';
import { Organization } from '../org/organization.entity';

@Entity('deal_participants')
export class DealParticipant {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Deal, (d) => d.participants, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'deal_id' })
  deal!: Deal;

  @ManyToOne(() => Organization, { eager: true })
  @JoinColumn({ name: 'org_id' })
  org!: Organization;

  @Column()
  role!: string;

  @CreateDateColumn()
  created_at!: Date;
}
