import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, OneToMany, JoinColumn } from 'typeorm';
import { Organization } from '../org/organization.entity';
import { DealStage } from './deal-stage.entity';
import { DealParticipant } from './deal-participant.entity';
import { DealItem } from './deal-item.entity';
import { Shipment } from '../logistics/shipment.entity';
import { CustomsChecklist } from '../customs/customs-checklist.entity';
import { Inspection } from '../qc/inspection.entity';

@Entity('deals')
export class Deal {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Organization, { eager: true })
  @JoinColumn({ name: 'importer_org_id' })
  importer_org!: Organization;

  @ManyToOne(() => Organization, { eager: true, nullable: true })
  @JoinColumn({ name: 'supplier_org_id' })
  supplier_org?: Organization;

  @Column()
  title_ru!: string;

  @Column({ nullable: true })
  title_cn?: string;

  @Column({ nullable: true })
  incoterm?: string;

  @Column({ nullable: true })
  hs_code?: string;

  @Column({ type: 'jsonb', nullable: true })
  goods_desc?: { ru?: string; cn?: string };

  @Column({ type: 'decimal', nullable: true })
  budget?: number;

  @Column({ default: 'draft' })
  status!: 'draft' | 'active' | 'on_hold' | 'closed' | 'cancelled';

  @Column({ default: 'RFQ' })
  current_stage!: string;

  @CreateDateColumn()
  created_at!: Date;

  @OneToMany(() => DealStage, (stage) => stage.deal, { cascade: true })
  stages!: DealStage[];

  @OneToMany(() => DealParticipant, (p) => p.deal, { cascade: true })
  participants!: DealParticipant[];

  @OneToMany(() => DealItem, (i) => i.deal, { cascade: true })
  items!: DealItem[];

  @OneToMany(() => Shipment, (s) => s.deal, { cascade: true })
  shipments!: Shipment[];

  @OneToMany(() => CustomsChecklist, (c) => c.deal, { cascade: true })
  customs!: CustomsChecklist[];

  @OneToMany(() => Inspection, (i) => i.deal, { cascade: true })
  inspections!: Inspection[];
}
