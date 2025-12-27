import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('event_consumption')
export class EventConsumption {
  @PrimaryColumn()
  consumer!: string;

  @PrimaryColumn('uuid')
  event_id!: string;

  @Column({ type: 'timestamptz', default: () => 'now()' })
  processed_at!: Date;
}
