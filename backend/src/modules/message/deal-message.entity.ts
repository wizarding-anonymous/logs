import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, JoinColumn } from 'typeorm';
import { Deal } from '../deal/deal.entity';
import { User } from '../auth/user.entity';

@Entity('deal_messages')
export class DealMessage {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Deal, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'deal_id' })
  deal!: Deal;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'author_id' })
  author!: User;

  @Column()
  body!: string;

  @Column({ default: 'ru' })
  lang!: string;

  @Column({ type: 'jsonb', nullable: true })
  translations?: { ru?: string; cn?: string; en?: string };

  @Column({ default: 'none' })
  translation_status!: 'none' | 'pending' | 'done' | 'error';

  @CreateDateColumn()
  created_at!: Date;
}
