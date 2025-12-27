import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, JoinColumn } from 'typeorm';
import { Deal } from '../deal/deal.entity';
import { User } from '../auth/user.entity';

@Entity('payment_milestones')
export class PaymentMilestone {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Deal, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'deal_id' })
  deal!: Deal;

  @Column()
  title!: string;

  @Column({ type: 'decimal' })
  amount!: number;

  @Column()
  currency!: string;

  @Column({ type: 'timestamptz', nullable: true })
  due_at?: Date;

  @Column({ default: 'planned' })
  status!: 'planned' | 'confirmed' | 'overdue' | 'cancelled';

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'confirmed_by_user_id' })
  confirmed_by?: User;

  @Column({ type: 'timestamptz', nullable: true })
  confirmed_at?: Date;

  @Column({ type: 'text', nullable: true })
  note?: string;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;
}
