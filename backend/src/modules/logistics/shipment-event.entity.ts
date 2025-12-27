import { Entity, PrimaryGeneratedColumn, ManyToOne, Column, JoinColumn } from 'typeorm';
import { Shipment } from './shipment.entity';

@Entity('shipment_events')
export class ShipmentEvent {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Shipment, (s) => s.events, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'shipment_id' })
  shipment!: Shipment;

  @Column()
  status!: string;

  @Column({ type: 'timestamp', default: () => 'now()' })
  ts!: Date;

  @Column({ nullable: true })
  location?: string;

  @Column({ nullable: true })
  note?: string;
}
