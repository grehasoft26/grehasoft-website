import { describe, it, beforeEach } from 'node:test';
import * as assert from 'node:assert/strict';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Transporter } from 'nodemailer';
import { MailDeliveryError, MailService, sanitizeMailError } from './mail.service';
import {
  buildContactEmailTemplate,
  escapeHtml,
  stripHeaderBreaks,
} from './templates/contact-email.template';

function createConfigService(overrides: Record<string, any> = {}): ConfigService {
  const baseMail = {
    host: 'smtp.hostinger.com',
    port: 465,
    secure: true,
    user: 'info@grehasoft.com',
    pass: 'super-secret-smtp-password',
    fromName: 'Grehasoft',
    fromEmail: 'info@grehasoft.com',
    contactToEmail: 'info@grehasoft.com',
    hrEmail: 'hr@grehasoft.com',
    adminAlertEmail: 'admin@grehasoft.com',
    connectionTimeoutMs: 10000,
    greetingTimeoutMs: 10000,
    socketTimeoutMs: 15000,
    ...overrides,
  };

  return {
    get: (key: string) => (key === 'mail' ? baseMail : undefined),
  } as unknown as ConfigService;
}

describe('MailService & contact-email.template', () => {
  beforeEach(() => {
    Logger.overrideLogger(false);
  });

  it('escapes HTML and strips CR/LF header injection characters', () => {
    assert.equal(
      escapeHtml('<script>alert("xss")</script> & \'test\''),
      '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;test&#39;',
    );
    assert.equal(
      stripHeaderBreaks("Hello\r\nBcc: evil@attacker.com\nSubject: Hijacked"),
      'Hello Bcc: evil@attacker.com Subject: Hijacked',
    );

    const rendered = buildContactEmailTemplate({
      submissionId: 'sub-123',
      enquiryType: 'general',
      name: 'Alice\r\nBcc: attacker@evil.com',
      email: 'alice@example.com',
      phone: '+91 9876543210',
      subject: 'Quote\r\nCc: leak@evil.com',
      message: 'Need a <b>website</b> & CRM integration.',
      sourceUrl: 'https://grehasoft.com/contact-us',
      submittedAt: new Date('2026-12-17T06:00:00.000Z'),
    });

    assert.doesNotMatch(rendered.subject, /[\r\n]/);
    assert.match(rendered.html, /&lt;b&gt;website&lt;\/b&gt; &amp; CRM integration\./);
    assert.doesNotMatch(rendered.html, /<b>website<\/b>/);
    assert.match(rendered.text, /Customer Name\s+: Alice Bcc: attacker@evil\.com/);
    assert.match(rendered.text, /https:\/\/grehasoft\.com\/contact-us/);
  });

  it('builds Hostinger SSL SMTP transporter config when no mock transporter is injected', () => {
    const service = new MailService(createConfigService());
    const transporter = (service as any).transporter;
    assert.ok(transporter, 'Expected nodemailer transporter to be initialized');
    assert.equal(transporter.options.host, 'smtp.hostinger.com');
    assert.equal(transporter.options.port, 465);
    assert.equal(transporter.options.secure, true);
    assert.equal(transporter.options.connectionTimeout, 10000);
    assert.equal(transporter.options.greetingTimeout, 10000);
    assert.equal(transporter.options.socketTimeout, 15000);
    assert.equal(transporter.options.auth.user, 'info@grehasoft.com');
  });

  it('verifies SMTP connection and masks sensitive error info on failure', async () => {
    const okService = new MailService(createConfigService(), {
      verify: async () => true,
    } as unknown as Transporter);
    assert.deepEqual(await okService.verifyConnection(), { ok: true });

    const authFailService = new MailService(createConfigService(), {
      verify: async () => {
        const err: any = new Error('Invalid login: AUTH PLAIN c3VwZXItc2VjcmV0');
        err.code = 'EAUTH';
        err.responseCode = 535;
        throw err;
      },
    } as unknown as Transporter);

    const failRes = await authFailService.verifyConnection();
    assert.equal(failRes.ok, false);
    assert.match(failRes.error || '', /SMTP authentication failed/);
    assert.doesNotMatch(failRes.error || '', /super-secret|c3VwZXItc2VjcmV0/);
  });

  it('routes recipients by enquiryType and enforces authenticated From + visitor Reply-To', async () => {
    const sentPayloads: any[] = [];
    const mockTransporter = {
      sendMail: async (mailOptions: any) => {
        sentPayloads.push(mailOptions);
        return { messageId: `<msg-${sentPayloads.length}@grehasoft.com>` };
      },
    } as unknown as Transporter;

    const service = new MailService(createConfigService(), mockTransporter);

    await service.sendGeneralContactEnquiry({
      submissionId: 'uuid-1',
      name: 'Visitor One',
      email: 'visitor1@gmail.com',
      phone: '+91 9876543210',
      subject: 'Web Dev',
      message: 'Looking for a corporate website redesign.',
      sourceUrl: 'https://grehasoft.com/contact-us',
      submittedAt: new Date(),
    });

    await service.sendProposalEnquiry({
      submissionId: 'uuid-2',
      name: 'Visitor Two',
      email: 'visitor2@company.com',
      phone: '+91 9988776655',
      subject: 'Request Proposal – ERP Project',
      message: 'Project: ERP\nRequirements: Custom ERP module.',
      sourceUrl: 'https://grehasoft.com/portfolio/erp',
      submittedAt: new Date(),
    });

    await service.sendCareersEnquiry({
      submissionId: 'uuid-3',
      name: 'Applicant Three',
      email: 'applicant@example.com',
      phone: '+91 9123456789',
      subject: 'Senior Software Developer',
      message: 'Applying for the Senior Software Developer position.',
      sourceUrl: 'https://grehasoft.com/contact-us?type=careers',
      submittedAt: new Date(),
    });

    await service.sendAdminAlert({
      event: 'Retry Queue Alert',
      submissionId: 'uuid-4',
      summary: 'SMTP timeout alert',
      occurredAt: new Date(),
    });

    assert.equal(sentPayloads.length, 4);
    assert.equal(sentPayloads[0].from, '"Grehasoft" <info@grehasoft.com>');
    assert.equal(sentPayloads[0].to, 'info@grehasoft.com');
    assert.equal(sentPayloads[0].replyTo, 'visitor1@gmail.com');

    assert.equal(sentPayloads[1].from, '"Grehasoft" <info@grehasoft.com>');
    assert.equal(sentPayloads[1].to, 'info@grehasoft.com');
    assert.equal(sentPayloads[1].replyTo, 'visitor2@company.com');

    assert.equal(sentPayloads[2].from, '"Grehasoft" <info@grehasoft.com>');
    assert.equal(sentPayloads[2].to, 'hr@grehasoft.com');
    assert.equal(sentPayloads[2].replyTo, 'applicant@example.com');

    assert.equal(sentPayloads[3].from, '"Grehasoft" <info@grehasoft.com>');
    assert.equal(sentPayloads[3].to, 'admin@grehasoft.com');
    assert.equal(sentPayloads[3].replyTo, undefined);
  });

  it('throws sanitized MailDeliveryError on SMTP auth failure or socket timeout', async () => {
    const authService = new MailService(createConfigService(), {
      sendMail: async () => {
        const err: any = new Error('535 Authentication failed for smtps://user:secretpass@smtp.hostinger.com');
        err.code = 'EAUTH';
        err.responseCode = 535;
        throw err;
      },
    } as unknown as Transporter);

    await assert.rejects(
      () =>
        authService.sendGeneralContactEnquiry({
          submissionId: 'uuid-auth',
          name: 'Test User',
          email: 'user@example.com',
          message: 'Valid enquiry message content.',
          submittedAt: new Date(),
        }),
      (err: unknown) => {
        assert.ok(err instanceof MailDeliveryError);
        assert.equal(err.code, 'EAUTH');
        assert.doesNotMatch(err.sanitizedReason, /secretpass/);
        return true;
      },
    );

    const timeoutService = new MailService(createConfigService(), {
      sendMail: async () => {
        const err: any = new Error('Connection timeout');
        err.code = 'ETIMEDOUT';
        throw err;
      },
    } as unknown as Transporter);

    await assert.rejects(
      () =>
        timeoutService.sendGeneralContactEnquiry({
          submissionId: 'uuid-timeout',
          name: 'Test User',
          email: 'user@example.com',
          message: 'Valid enquiry message content.',
          submittedAt: new Date(),
        }),
      (err: unknown) => {
        assert.ok(err instanceof MailDeliveryError);
        assert.equal(err.code, 'ETIMEDOUT');
        assert.match(err.sanitizedReason, /timed out/i);
        return true;
      },
    );

    const sanitizedUrlError = sanitizeMailError(
      new Error('Failed connecting smtps://info:MySecretPassword@smtp.hostinger.com AUTH PLAIN abc123'),
    );
    assert.doesNotMatch(sanitizedUrlError.message, /MySecretPassword|abc123/);
  });
});
