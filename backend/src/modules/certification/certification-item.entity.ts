import { Entity, PrimaryGeneratedColumn, ManyToOne, Column, JoinColumn } from 'typeorm';
import { CertificationChecklist } from './certification-checklist.entity';

@Entity('certification_items')
export class CertificationItem {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => CertificationChecklist, (c) => c.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'checklist_id' })
  checklist!: CertificationChecklist;

  @Column()
  code!: string;

  @Column()
  title!: string;

  @Column({ default: 'pending' })
  status!: string;

  @Column({ nullable: true })
  comment?: string;
}
