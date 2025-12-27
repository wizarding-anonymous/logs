import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('organizations')
export class Organization {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  name_ru!: string;

  @Column({ nullable: true })
  name_cn?: string;

  @Column({ nullable: true })
  inn?: string;

  @Column({ nullable: true })
  ogrn?: string;

  @Column({ nullable: true })
  address_ru?: string;

  @Column({ nullable: true })
  address_cn?: string;

  @Column({ type: 'jsonb', nullable: true })
  requisites?: any;

  @Column({ default: 'pending' })
  kyb_status!: 'pending' | 'approved' | 'rejected';

  @CreateDateColumn()
  created_at!: Date;
}
