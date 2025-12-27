import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ unique: true })
  email!: string;

  @Column({ nullable: true })
  phone?: string;

  @Column({ default: 'ru' })
  locale!: 'ru' | 'cn' | 'en';

  @Column({ default: 'active' })
  status!: 'active' | 'blocked';

  @Column({ nullable: true })
  password_hash?: string;

  @Column('text', { array: true, default: '{}' })
  roles!: string[];

  @CreateDateColumn()
  created_at!: Date;
}
