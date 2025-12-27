import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, JoinColumn } from 'typeorm';
import { Deal } from '../deal/deal.entity';
import { User } from '../auth/user.entity';

@Entity('deal_documents')
export class DealDocument {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Deal, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'deal_id' })
  deal!: Deal;

  @Column()
  type!: string;

  @Column({ default: 1 })
  version!: number;

  @Column({ type: 'uuid', nullable: true })
  version_of?: string;

  @Column()
  storage_key!: string;

  @Column()
  filename!: string;

  @Column()
  mime!: string;

  @Column({ type: 'int' })
  size!: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'uploader_id' })
  uploader!: User;

  @CreateDateColumn()
  created_at!: Date;

  @Column({ default: 'all' })
  visibility!: string;

  @Column({ default: 'ru' })
  locale!: string;

  @Column({ nullable: true })
  hash?: string;

  @Column({ default: 'pending' })
  scan_status!: 'pending' | 'clean' | 'infected' | 'error';

  @Column({ type: 'timestamptz', nullable: true })
  scan_checked_at?: Date;

  @Column({ type: 'jsonb', nullable: true })
  metadata?: any;
}
