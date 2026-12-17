import { describe, it, beforeEach } from 'node:test';
import * as assert from 'node:assert/strict';
import {
  ConflictException,
  Logger,
  Module,
  ServiceUnavailableException,
  ValidationPipe,
} from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import type { Transporter } from 'nodemailer';
import type { Repository } from 'typeorm';
import { MailDeliveryError, MailService } from '../mail/mail.service';
import { ContactController, SubmitContactDto } from './contact.controller';
import { ContactSubmission } from './entities/contact-submission.entity';
import { PagesService } from './pages.service';

function createMailServiceWithMock(
  sendImpl?: (options: any) => Promise<any>,
): { mailService: MailService; sent: any[] } {
  const sent: any[] = [];
  const configService = {
    get: (key: string) =>
      key === 'mail'
        ? {
            host: 'smtp.hostinger.com',
            port: 465,
            secure: true,
            user: 'info@grehasoft.com',
            pass: 'unit-test-only',
            fromName: 'Grehasoft',
            fromEmail: 'info@grehasoft.com',
            contactToEmail: 'info@grehasoft.com',
            hrEmail: 'hr@grehasoft.com',
            adminAlertEmail: 'admin@grehasoft.com',
            connectionTimeoutMs: 10000,
            greetingTimeoutMs: 10000,
            socketTimeoutMs: 15000,
          }
        : undefined,
  } as unknown as ConfigService;

  const transporter = {
    sendMail: async (opts: any) => {
      sent.push(opts);
      if (sendImpl) return sendImpl(opts);
      return { messageId: `<test-${sent.length}@grehasoft.com>` };
    },
    verify: async () => true,
  } as unknown as Transporter;

  return { mailService: new MailService(configService, transporter), sent };
}

function createFakeRepo() {
  const rows = new Map<string, ContactSubmission>();
  const events: string[] = [];

  const repo = {
    create: (data: Partial<ContactSubmission>) =>
      ({
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      }) as ContactSubmission,
    save: async (entity: ContactSubmission) => {
      events.push(`save:${entity.emailStatus}:${entity.retryCount}`);
      rows.set(entity.id, { ...entity });
      return { ...entity };
    },
    findOne: async ({ where }: { where: { id: string } }) => {
      const found = rows.get(where.id);
      return found ? { ...found } : null;
    },
  } as unknown as Repository<ContactSubmission>;

  return { repo, rows, events };
}

describe('PagesService Contact Workflow, DB Persistence & Validation', () => {
  beforeEach(() => {
    Logger.overrideLogger(false);
  });

  it('persists submission as pending before SMTP delivery and updates to sent with messageId', async () => {
    const { mailService, sent } = createMailServiceWithMock();
    const { repo, rows, events } = createFakeRepo();
    const service = new PagesService({} as any, {} as any, mailService, repo);

    const result = await service.submitContact({
      name: 'Ravi Kumar',
      email: 'ravi@example.com',
      phone: '+91 9876543210',
      subject: 'Web Application Enquiry',
      message: 'We need a custom Next.js and NestJS platform built.',
      enquiryType: 'general',
      sourceUrl: 'https://grehasoft.com/contact-us',
    });

    assert.equal(result.success, true);
    assert.equal(result.status, 'sent');
    assert.ok(result.submissionId);
    assert.equal(sent.length, 1);
    assert.equal(sent[0].to, 'info@grehasoft.com');
    assert.deepEqual(events, ['save:pending:0', 'save:sent:0']);

    const stored = rows.get(result.submissionId!);
    assert.ok(stored);
    assert.equal(stored.emailStatus, 'sent');
    assert.equal(stored.smtpMessageId, '<test-1@grehasoft.com>');
    assert.equal(stored.emailError, null);
  });

  it('preserves DB record with failed status when SMTP fails and rejects instead of reporting success', async () => {
    const { mailService } = createMailServiceWithMock(async () => {
      const err: any = new Error('SMTP connection timed out');
      err.code = 'ETIMEDOUT';
      throw err;
    });
    const { repo, rows, events } = createFakeRepo();
    const service = new PagesService({} as any, {} as any, mailService, repo);

    await assert.rejects(
      () =>
        service.submitContact({
          name: 'Priya Menon',
          email: 'priya@example.com',
          phone: '+91 9123456789',
          subject: 'Proposal Request',
          message: 'Please send us a proposal for mobile app development.',
          enquiryType: 'proposal',
        }),
      (err: unknown) => err instanceof ServiceUnavailableException,
    );

    assert.deepEqual(events, ['save:pending:0', 'save:failed:0']);
    const [stored] = Array.from(rows.values());
    assert.ok(stored);
    assert.equal(stored.emailStatus, 'failed');
    assert.equal(stored.recipient, 'info@grehasoft.com');
    assert.match(stored.emailError || '', /timed out/i);
  });

  it('allows controlled retry of failed submission and triggers admin alert when max retries exceeded', async () => {
    let shouldFail = true;
    const { mailService, sent } = createMailServiceWithMock(async () => {
      if (shouldFail) {
        const err: any = new Error('Temporary SMTP failure');
        err.code = 'ETIMEDOUT';
        throw err;
      }
      return { messageId: '<recovered-1@grehasoft.com>' };
    });
    const { repo, rows } = createFakeRepo();
    const service = new PagesService({} as any, {} as any, mailService, repo);

    await assert.rejects(() =>
      service.submitContact({
        name: 'Retry Applicant',
        email: 'candidate@example.com',
        subject: 'Frontend Developer Role',
        message: 'Applying for Frontend Developer position at Grehasoft.',
        enquiryType: 'careers',
      }),
    );

    const [saved] = Array.from(rows.values());
    assert.equal(saved.recipient, 'hr@grehasoft.com');
    assert.equal(saved.emailStatus, 'failed');

    shouldFail = false;
    const retried = await service.retryContactSubmission(saved.id);
    assert.equal(retried.success, true);
    assert.equal(retried.status, 'sent');
    assert.equal(retried.retryCount, 1);

    const updated = rows.get(saved.id)!;
    assert.equal(updated.emailStatus, 'sent');
    assert.equal(updated.smtpMessageId, '<recovered-1@grehasoft.com>');

    // Also verify max-retry ceiling sends admin alert to admin@grehasoft.com
    const exhaustedId = '00000000-0000-4000-8000-000000000099';
    rows.set(exhaustedId, {
      ...updated,
      id: exhaustedId,
      emailStatus: 'failed',
      retryCount: 5,
      emailError: 'Previous SMTP failure',
    });

    await assert.rejects(
      () => service.retryContactSubmission(exhaustedId),
      (err: unknown) => err instanceof ConflictException,
    );
    assert.equal(sent[sent.length - 1].to, 'admin@grehasoft.com');
  });

  it('prevents duplicate identical submissions within the deduplication window and ignores honeypot traps', async () => {
    const { mailService, sent } = createMailServiceWithMock();
    const { repo, rows } = createFakeRepo();
    const service = new PagesService({} as any, {} as any, mailService, repo);

    const honeypotRes = await service.submitContact({
      name: 'Spam Bot',
      email: 'bot@spam.test',
      message: 'Buy crypto now spam message content!',
      website: 'https://spam.example.com',
    });
    assert.equal(honeypotRes.status, 'ignored');
    assert.equal(sent.length, 0);
    assert.equal(rows.size, 0);

    const validPayload = {
      name: 'Arun Nair',
      email: 'arun@example.com',
      phone: '+91 9895001122',
      subject: 'SEO Consultation',
      message: 'We would like SEO consulting for our Kochi store.',
    };

    await service.submitContact(validPayload);
    await assert.rejects(
      () => service.submitContact(validPayload),
      (err: unknown) => err instanceof ConflictException,
    );
    assert.equal(sent.length, 1);
  });

  it('validates DTO constraints (trim, lengths, CR/LF header injection, extra fields) via Nest ValidationPipe', async () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    });

    // Rejects whitespace-only name & short trimmed message
    await assert.rejects(() =>
      pipe.transform(
        {
          name: '   ',
          email: 'valid@example.com',
          message: '   short   ',
        },
        { type: 'body', metatype: SubmitContactDto },
      ),
    );

    // Rejects CR/LF injection in subject
    await assert.rejects(() =>
      pipe.transform(
        {
          name: 'Valid User',
          email: 'valid@example.com',
          subject: "Hello\r\nBcc: attacker@evil.com",
          message: 'Valid enquiry message over 10 characters.',
        },
        { type: 'body', metatype: SubmitContactDto },
      ),
    );

    // Rejects client-supplied arbitrary recipient field
    await assert.rejects(() =>
      pipe.transform(
        {
          name: 'Valid User',
          email: 'valid@example.com',
          message: 'Valid enquiry message over 10 characters.',
          to: 'attacker@evil.com',
        },
        { type: 'body', metatype: SubmitContactDto },
      ),
    );

    // Rejects oversized name (> 120 chars)
    await assert.rejects(() =>
      pipe.transform(
        {
          name: 'A'.repeat(121),
          email: 'valid@example.com',
          message: 'Valid enquiry message over 10 characters.',
        },
        { type: 'body', metatype: SubmitContactDto },
      ),
    );

    // Accepts & trims valid payload
    const valid = await pipe.transform(
      {
        name: '  Meera Thomas  ',
        email: '  MEERA@EXAMPLE.COM ',
        phone: ' +91 89215 40183 ',
        subject: '  Website Quote  ',
        message: '  Need an eCommerce website with Hostinger deployment.  ',
        enquiryType: 'PROPOSAL',
      },
      { type: 'body', metatype: SubmitContactDto },
    );

    assert.equal(valid.name, 'Meera Thomas');
    assert.equal(valid.email, 'meera@example.com');
    assert.equal(valid.enquiryType, 'proposal');
  });

  it('enforces HTTP 429 rate limiting on POST /contact via ThrottlerGuard', async () => {
    const mockPagesService = {
      getContact: async () => [],
      submitContact: async () => ({
        success: true,
        submissionId: 'rate-test-id',
        status: 'sent',
        message: 'ok',
      }),
      retryContactSubmission: async () => ({ success: true }),
    };

    @Module({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        ThrottlerModule.forRoot([{ ttl: 60000, limit: 5 }]),
      ],
      controllers: [ContactController],
      providers: [
        { provide: PagesService, useValue: mockPagesService },
      ],
    })
    class RateLimitTestModule {}

    const app = await NestFactory.create(RateLimitTestModule, { logger: false });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.listen(0, '127.0.0.1');

    try {
      const address = app.getHttpServer().address();
      const url = `http://127.0.0.1:${address.port}/contact`;
      const body = JSON.stringify({
        name: 'Rate Tester',
        email: 'tester@example.com',
        message: 'Testing rate limiter with valid payload.',
      });

      const statuses: number[] = [];
      for (let i = 0; i < 6; i++) {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body,
        });
        statuses.push(res.status);
      }

      assert.deepEqual(statuses, [201, 201, 201, 201, 201, 429]);
    } finally {
      await app.close();
    }
  });
});
