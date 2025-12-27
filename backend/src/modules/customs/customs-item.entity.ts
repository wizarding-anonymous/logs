import { Entity, PrimaryGeneratedColumn, ManyToOne, Column, JoinColumn } from 'typeorm';
import { CustomsChecklist } from './customs-checklist.entity';

@Entity('customs_items')
export class CustomsItem {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => CustomsChecklist, (c) => c.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'checklist_id' })
  checklist!: CustomsChecklist;

  @Column()
  code!: string;

  @Column()
  title!: string;

  @Column({ default: 'pending' })
  status!: string;

  @Column({ nullable: true })
  comment?: string;
}
