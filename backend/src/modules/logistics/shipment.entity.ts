import { Entity, PrimaryGeneratedColumn, ManyToOne, Column, CreateDateColumn, OneToMany, JoinColumn } from 'typeorm';
import { Deal } from '../deal/deal.entity';
import { ShipmentEvent } from './shipment-event.entity';

@Entity('shipments')
export class Shipment {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Deal, (d) => d.shipments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'deal_id' })
  deal!: Deal;

  @Column({ nullable: true })
  mode?: string;

  @Column({ nullable: true })
  carrier?: string;

  @Column({ nullable: true })
  booking_ref?: string;

  @Column({ type: 'timestamp', nullable: true })
  eta?: Date;

  @Column({ nullable: true })
  origin?: string;

  @Column({ nullable: true })
  destination?: string;

  @Column({ default: 'ShipmentBooked' })
  status!: string;

  @CreateDateColumn()
  created_at!: Date;

  @OneToMany(() => ShipmentEvent, (e) => e.shipment, { cascade: true })
  events!: ShipmentEvent[];
}
