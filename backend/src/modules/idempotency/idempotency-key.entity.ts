import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';

@Entity('idempotency_keys')
@Index(['key', 'user_id', 'method', 'path'], { unique: true })
export class IdempotencyKey {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  key!: string;

  @Column()
  user_id!: string;

  @Column()
  method!: string;

  @Column()
  path!: string;

  @Column({ nullable: true })
  request_hash?: string;

  @Column({ type: 'jsonb', nullable: true })
  response?: any;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;
}
