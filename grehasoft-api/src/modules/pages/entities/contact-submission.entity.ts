import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import type { EnquiryType } from '../../mail/templates/contact-email.template';

export type ContactEmailStatus = 'pending' | 'sent' | 'failed';

@Entity({ name: 'contact_submissions' })
export class ContactSubmission {
  @PrimaryColumn({ type: 'char', length: 36 })
  id: string;

  @Column({ name: 'enquiry_type', type: 'varchar', length: 32, default: 'general' })
  enquiryType: EnquiryType;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Index('idx_contact_submissions_email')
  @Column({ type: 'varchar', length: 254 })
  email: string;

  @Column({ type: 'varchar', length: 25, nullable: true })
  phone: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  subject: string | null;

  @Column({ type: 'text' })
  message: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  source: string | null;

  @Column({ type: 'varchar', length: 254 })
  recipient: string;

  @Index('idx_contact_submissions_email_status')
  @Column({ name: 'email_status', type: 'varchar', length: 16, default: 'pending' })
  emailStatus: ContactEmailStatus;

  @Column({ name: 'email_error', type: 'varchar', length: 500, nullable: true })
  emailError: string | null;

  @Column({ name: 'smtp_message_id', type: 'varchar', length: 255, nullable: true })
  smtpMessageId: string | null;

  @Column({ name: 'retry_count', type: 'int', default: 0 })
  retryCount: number;

  @Index('idx_contact_submissions_created_at')
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
