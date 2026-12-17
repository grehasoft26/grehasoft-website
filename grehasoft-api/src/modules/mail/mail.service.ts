import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import type { AppConfig } from '../../config/configuration';
import {
  buildAdminAlertTemplate,
  buildContactEmailTemplate,
  stripHeaderBreaks,
  type AdminAlertTemplateInput,
  type EnquiryType,
} from './templates/contact-email.template';

export const MAIL_TRANSPORTER = 'MAIL_TRANSPORTER';

export interface SendEnquiryEmailInput {
  submissionId: string;
  enquiryType: EnquiryType;
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
  sourceUrl?: string;
  submittedAt: Date;
}

export interface SendEmailResult {
  messageId: string;
  recipient: string;
}

export class MailDeliveryError extends Error {
  constructor(
    message: string,
    public readonly sanitizedReason: string,
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'MailDeliveryError';
  }
}

/**
 * Strips credentials, auth blobs, and excess detail from SMTP/network errors before logging or DB storage.
 */
export function sanitizeMailError(error: unknown): { message: string; code?: string } {
  if (!error || typeof error !== 'object') {
    return { message: 'Unknown SMTP delivery error' };
  }

  const err = error as Record<string, any>;
  const code = typeof err.code === 'string' ? err.code.slice(0, 64) : undefined;
  const responseCode =
    typeof err.responseCode === 'number' ? `SMTP ${err.responseCode}` : undefined;
  const command = typeof err.command === 'string' ? err.command.slice(0, 32) : undefined;

  if (code === 'EAUTH' || err.responseCode === 535) {
    return {
      code: code || 'EAUTH',
      message: 'SMTP authentication failed (check SMTP_USER / SMTP_PASS configuration).',
    };
  }

  if (code === 'ETIMEDOUT' || code === 'ESOCKET') {
    return {
      code,
      message: 'SMTP connection or socket timed out.',
    };
  }

  if (code === 'ECONNECTION' || code === 'ECONNREFUSED' || code === 'ENOTFOUND') {
    return {
      code,
      message: 'Unable to reach SMTP server.',
    };
  }

  const rawMsg = typeof err.message === 'string' ? err.message : 'SMTP send failed';
  // Redact anything looking like URLs with user:pass or base64 auth strings
  const cleaned = rawMsg
    .replace(/:\/\/[^@\s]+@/g, '://[REDACTED]@')
    .replace(/AUTH(?:\s+(?:PLAIN|LOGIN|XOAUTH2|CRAM-MD5))?\s+\S+/gi, 'AUTH [REDACTED]')
    .replace(/[\r\n]+/g, ' ')
    .trim();

  const prefix = [responseCode, command, code].filter(Boolean).join(' / ');
  const combined = prefix ? `${prefix}: ${cleaned}` : cleaned;
  return {
    code,
    message: combined.slice(0, 450) || 'SMTP delivery failed',
  };
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly mailConfig: AppConfig['mail'];
  private transporter: Transporter | null = null;

  constructor(
    private readonly configService: ConfigService,
    @Optional() @Inject(MAIL_TRANSPORTER) injectedTransporter?: Transporter,
  ) {
    const cfg = this.configService?.get<AppConfig['mail']>('mail');
    this.mailConfig = cfg || {
      host: 'smtp.hostinger.com',
      port: 465,
      secure: true,
      user: '',
      pass: '',
      fromName: 'Grehasoft',
      fromEmail: 'info@grehasoft.com',
      contactToEmail: 'info@grehasoft.com',
      hrEmail: 'hr@grehasoft.com',
      adminAlertEmail: 'admin@grehasoft.com',
      connectionTimeoutMs: 10000,
      greetingTimeoutMs: 10000,
      socketTimeoutMs: 15000,
    };

    if (injectedTransporter) {
      this.transporter = injectedTransporter;
    } else {
      this.transporter = this.createSmtpTransporter();
    }
  }

  private createSmtpTransporter(): Transporter | null {
    const { host, port, secure, user, pass, connectionTimeoutMs, greetingTimeoutMs, socketTimeoutMs } =
      this.mailConfig;

    if (!host || !user || !pass) {
      this.logger.warn(
        'Hostinger SMTP transport is not fully configured (missing SMTP_HOST, SMTP_USER, or SMTP_PASS). Emails will not be delivered until configured.',
      );
      return null;
    }

    try {
      return nodemailer.createTransport({
        host,
        port,
        secure,
        auth: {
          user,
          pass,
        },
        connectionTimeout: connectionTimeoutMs,
        greetingTimeout: greetingTimeoutMs,
        socketTimeout: socketTimeoutMs,
        tls: {
          minVersion: 'TLSv1.2',
        },
      });
    } catch (error) {
      const safe = sanitizeMailError(error);
      this.logger.error(`Failed to initialize SMTP transporter: ${safe.message}`);
      return null;
    }
  }

  /** Returns the server-side recipient address for a validated enquiry type. */
  resolveRecipient(enquiryType: EnquiryType): string {
    switch (enquiryType) {
      case 'careers':
        return this.mailConfig.hrEmail || 'hr@grehasoft.com';
      case 'proposal':
      case 'general':
      default:
        return this.mailConfig.contactToEmail || 'info@grehasoft.com';
    }
  }

  /** Returns formatted authenticated From header (never the visitor's email). */
  private formatFromHeader(): string {
    const safeName = stripHeaderBreaks(this.mailConfig.fromName || 'Grehasoft').replace(/["\\]/g, '');
    const safeEmail = stripHeaderBreaks(this.mailConfig.fromEmail || this.mailConfig.user || 'info@grehasoft.com');
    return safeName ? `"${safeName}" <${safeEmail}>` : safeEmail;
  }

  /** Verifies SMTP server connectivity and authentication without exposing credentials. */
  async verifyConnection(): Promise<{ ok: boolean; error?: string }> {
    if (!this.transporter) {
      return { ok: false, error: 'SMTP transport is not configured.' };
    }
    try {
      await this.transporter.verify();
      this.logger.log(`SMTP connection verified (${this.mailConfig.host}:${this.mailConfig.port})`);
      return { ok: true };
    } catch (error) {
      const safe = sanitizeMailError(error);
      this.logger.error(`SMTP connection verification failed: ${safe.message}`);
      return { ok: false, error: safe.message };
    }
  }

  async sendGeneralContactEnquiry(
    input: Omit<SendEnquiryEmailInput, 'enquiryType'>,
  ): Promise<SendEmailResult> {
    return this.sendEnquiry({ ...input, enquiryType: 'general' });
  }

  async sendProposalEnquiry(
    input: Omit<SendEnquiryEmailInput, 'enquiryType'>,
  ): Promise<SendEmailResult> {
    return this.sendEnquiry({ ...input, enquiryType: 'proposal' });
  }

  async sendCareersEnquiry(
    input: Omit<SendEnquiryEmailInput, 'enquiryType'>,
  ): Promise<SendEmailResult> {
    return this.sendEnquiry({ ...input, enquiryType: 'careers' });
  }

  async sendEnquiry(input: SendEnquiryEmailInput): Promise<SendEmailResult> {
    if (!this.transporter) {
      throw new MailDeliveryError(
        'Email delivery service is currently unavailable.',
        'SMTP transport is not configured.',
        'ENOTCONFIGURED',
      );
    }

    const recipient = stripHeaderBreaks(this.resolveRecipient(input.enquiryType));
    const replyTo = stripHeaderBreaks(input.email);
    const { subject, html, text } = buildContactEmailTemplate(input);

    try {
      const info = await this.transporter.sendMail({
        from: this.formatFromHeader(),
        to: recipient,
        replyTo,
        subject,
        html,
        text,
      });

      const messageId = typeof info?.messageId === 'string' ? info.messageId : '';
      this.logger.log(
        `Enquiry email sent [submissionId=${input.submissionId}, type=${input.enquiryType}, to=${recipient}, messageId=${messageId}]`,
      );

      return { messageId, recipient };
    } catch (error) {
      const safe = sanitizeMailError(error);
      this.logger.error(
        `Enquiry email failed [submissionId=${input.submissionId}, type=${input.enquiryType}, to=${recipient}]: ${safe.message}`,
      );
      throw new MailDeliveryError(
        'Failed to deliver enquiry email.',
        safe.message,
        safe.code,
      );
    }
  }

  async sendAdminAlert(input: AdminAlertTemplateInput): Promise<boolean> {
    if (!this.transporter) {
      this.logger.warn(`Skipping admin alert (${input.event}): SMTP transport is not configured.`);
      return false;
    }

    const recipient = stripHeaderBreaks(this.mailConfig.adminAlertEmail || 'admin@grehasoft.com');
    const { subject, html, text } = buildAdminAlertTemplate(input);

    try {
      await this.transporter.sendMail({
        from: this.formatFromHeader(),
        to: recipient,
        subject,
        html,
        text,
      });
      this.logger.log(`Admin alert sent [event=${input.event}, to=${recipient}]`);
      return true;
    } catch (error) {
      const safe = sanitizeMailError(error);
      this.logger.error(`Failed to send admin alert [event=${input.event}]: ${safe.message}`);
      return false;
    }
  }
}
