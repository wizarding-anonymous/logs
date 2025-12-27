import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';

@Entity('document_templates')
@Index(['code'], { unique: true })
export class DocumentTemplate {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  code!: string;

  @Column()
  title_ru!: string;

  @Column({ nullable: true })
  title_cn?: string;

  @Column({ nullable: true })
  stage_code?: string;

  @Column({ default: false })
  required!: boolean;

  @Column('text', { array: true, default: '{}' })
  allowed_uploader_roles!: string[];

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;
}
