import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('audit_log')
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'timestamptz', default: () => 'now()' })
  ts?: Date;

  @Column({ nullable: true })
  actor_user_id?: string;

  @Column({ nullable: true })
  actor_org_id?: string;

  @Column({ nullable: true })
  deal_id?: string;

  @Column()
  action!: string;

  @Column({ type: 'jsonb', nullable: true })
  payload?: any;

  @Column({ nullable: true })
  ip?: string;

  @Column({ nullable: true })
  user_agent?: string;

  @Column({ nullable: true })
  request_id?: string;

  @Column({ nullable: true })
  hash?: string;

  @Column({ nullable: true })
  prev_hash?: string;
}
