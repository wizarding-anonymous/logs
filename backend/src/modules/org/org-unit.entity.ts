import { Entity, PrimaryGeneratedColumn, ManyToOne, Column, CreateDateColumn, JoinColumn } from 'typeorm';
import { Organization } from './organization.entity';

@Entity('org_units')
export class OrgUnit {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Organization, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'org_id' })
  org!: Organization;

  @Column()
  name_ru!: string;

  @Column({ nullable: true })
  name_cn?: string;

  @Column({ nullable: true })
  address_ru?: string;

  @Column({ nullable: true })
  address_cn?: string;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;
}
