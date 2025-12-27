import { Entity, PrimaryGeneratedColumn, ManyToOne, Column, CreateDateColumn, JoinColumn } from 'typeorm';
import { DealDocument } from './deal-document.entity';
import { User } from '../auth/user.entity';

@Entity('document_comments')
export class DocumentComment {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => DealDocument, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'document_id' })
  document!: DealDocument;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'author_id' })
  author!: User;

  @Column({ type: 'text' })
  body!: string;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;
}
