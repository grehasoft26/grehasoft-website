// Run: npx tsx --test tests/contact-forms.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire, registerHooks } from 'node:module';
import React from 'react';
import {
  CONTACT_FIELD_LIMITS,
  resolveContactEnquiryType,
  validateContactForm,
  validateProposalForm,
} from '../lib/contact-form';
import { submitContactForm } from '../lib/backend-api';

const ROOT = path.resolve(import.meta.dirname, '..');
const require = createRequire(import.meta.url);
const { renderToStaticMarkup } = require('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith('.module.css')) {
      return {
        format: 'module',
        source: 'export default new Proxy({}, { get: (_, key) => String(key) });',
        shortCircuit: true,
      };
    }
    if (url.endsWith('.css')) {
      return { format: 'module', source: 'export default {};', shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});

const { default: Contact } = await import('../components/Contact');

test('validateContactForm trims inputs, validates lengths/formats, and accepts valid data', () => {
  const emptyErrors = validateContactForm({
    name: '   ',
    email: 'invalid-email',
    phone: '123',
    subject: '   ',
    message: '   short   ',
  });

  assert.equal(emptyErrors.name, 'Full Name is required');
  assert.equal(emptyErrors.email, 'Invalid email format');
  assert.equal(emptyErrors.phone, 'Invalid phone number');
  assert.equal(emptyErrors.subject, 'Subject is required');
  assert.equal(emptyErrors.message, 'Message must be at least 10 characters');

  const overMaxErrors = validateContactForm({
    name: 'A'.repeat(CONTACT_FIELD_LIMITS.name + 1),
    email: `${'a'.repeat(246)}@test.com`,
    phone: '+91 89215 40183',
    subject: 'S'.repeat(CONTACT_FIELD_LIMITS.subject + 1),
    message: 'M'.repeat(CONTACT_FIELD_LIMITS.message + 1),
  });
  assert.match(overMaxErrors.name || '', /120/);
  assert.match(overMaxErrors.email || '', /254/);
  assert.match(overMaxErrors.subject || '', /200/);
  assert.match(overMaxErrors.message || '', /5000/);

  const validErrors = validateContactForm({
    name: '  Anjali Nair  ',
    email: '  anjali@example.com ',
    phone: ' +91 89215 40183 ',
    subject: ' Website Development ',
    message: '  We want to revamp our corporate website cleanly. ',
  });
  assert.deepEqual(validErrors, {});
});

test('validateProposalForm validates required fields, trimmed requirements >= 10, and upper bounds', () => {
  const invalid = validateProposalForm({
    name: '',
    email: 'bad',
    phone: 'abc',
    requirements: '   too short   ',
    nda: false,
    website: '',
  });
  assert.equal(invalid.name, 'Full Name is required');
  assert.equal(invalid.email, 'Invalid email format');
  assert.equal(invalid.phone, 'Invalid phone number');
  assert.equal(invalid.requirements, 'Requirements must be at least 10 characters');

  const valid = validateProposalForm({
    name: 'Rahul Menon',
    email: 'rahul@company.com',
    phone: '+91 9876543210',
    requirements: 'Need an end-to-end CRM integration with Hostinger deployment.',
    nda: true,
    website: '',
  });
  assert.deepEqual(valid, {});
});

test('resolveContactEnquiryType selects careers only when query param type=careers is present', () => {
  assert.equal(resolveContactEnquiryType(''), 'general');
  assert.equal(resolveContactEnquiryType('?type=careers'), 'careers');
  assert.equal(resolveContactEnquiryType('?type=CAREERS'), 'careers');
  assert.equal(resolveContactEnquiryType('?type=other'), 'general');
});

test('submitContactForm handles backend success envelopes and throws on HTTP failure responses', async () => {
  const originalFetch = globalThis.fetch;
  const calls: Array<{ url: string; init?: RequestInit }> = [];

  try {
    globalThis.fetch = (async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      return new Response(
        JSON.stringify({
          success: true,
          statusCode: 201,
          data: {
            success: true,
            submissionId: 'sub-uuid-1',
            status: 'sent',
            message: 'Message sent successfully!',
          },
          timestamp: new Date().toISOString(),
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      );
    }) as typeof fetch;

    const okResult = await submitContactForm({
      name: 'Test User',
      email: 'test@example.com',
      phone: '+91 89215 40183',
      subject: 'Project Inquiry',
      message: 'Valid enquiry message body text.',
      enquiryType: 'general',
      sourceUrl: 'https://grehasoft.com/contact-us',
    });

    assert.equal(okResult.success, true);
    assert.equal(okResult.status, 'sent');
    assert.equal(calls.length, 1);
    assert.match(calls[0].url, /\/contact$/);
    const parsedBody = JSON.parse(String(calls[0].init?.body));
    assert.equal(parsedBody.enquiryType, 'general');

    // Non-2xx failure (e.g. SMTP 503 or rate limit 429) must reject
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({ success: false, statusCode: 503, message: 'Email unavailable' }),
        { status: 503, headers: { 'Content-Type': 'application/json' } },
      )) as typeof fetch;

    await assert.rejects(
      () =>
        submitContactForm({
          name: 'Test User',
          email: 'test@example.com',
          message: 'Valid enquiry message body text.',
        }),
      /HTTP 503/,
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Contact component renders accessible fields, honeypot, maxLength, loading/success/error states without alert()', () => {
  const html = renderToStaticMarkup(
    React.createElement(Contact, {
      initialData: {
        subtitle: 'GET IN TOUCH',
        title: 'Ready to Start Your Next Project?',
        description: 'Reach out to our team.',
        email: 'info@grehasoft.com',
        phone: '+918921540183',
        address: 'Infopark Phase 1, Kakkanad, Kochi',
        working_hours: 'Mon - Sat: 9:00 AM - 6:00 PM',
        support_title: 'Need Immediate Help?',
        support_description: 'Chat with our team.',
        form_title: 'Send Us a Message',
        button_text: 'Send Message',
      },
    }),
  );

  assert.match(html, /type="email"/);
  assert.match(html, /type="tel"/);
  assert.match(html, /name="website"/);
  assert.match(html, /maxLength="120"/);
  assert.match(html, /maxLength="254"/);
  assert.match(html, /maxLength="25"/);
  assert.match(html, /maxLength="200"/);
  assert.match(html, /maxLength="5000"/);
  assert.match(html, /noValidate=""/);

  const contactSrc = fs.readFileSync(path.join(ROOT, 'components/Contact.tsx'), 'utf8');
  assert.doesNotMatch(contactSrc, /\balert\s*\(/);
  assert.match(contactSrc, /submittingRef\.current/);
  assert.match(contactSrc, /role="status"/);
  assert.match(contactSrc, /role="alert"/);
  assert.match(contactSrc, /Message sent successfully!/);
  assert.match(contactSrc, /Sending\.\.\./);
});

test('ConsultationPopup and Careers pages include proposal routing, honeypot, and hr@grehasoft.com updates', () => {
  const popupSrc = fs.readFileSync(path.join(ROOT, 'components/ConsultationPopup.tsx'), 'utf8');
  assert.match(popupSrc, /enquiryType:\s*"proposal"/);
  assert.match(popupSrc, /name="website"/);
  assert.match(popupSrc, /maxLength=\{CONTACT_FIELD_LIMITS\.name\}/);
  assert.match(popupSrc, /maxLength=\{CONTACT_FIELD_LIMITS\.proposalRequirements\}/);
  assert.match(popupSrc, /submittingRef\.current/);
  assert.match(popupSrc, /role="alert"/);

  const careersSrc = fs.readFileSync(path.join(ROOT, 'app/careers/page.tsx'), 'utf8');
  assert.doesNotMatch(careersSrc, /careers@grehasoft\.com/);
  assert.match(careersSrc, /mailto:hr@grehasoft\.com/);
  assert.match(careersSrc, /\/contact-us\?type=careers/);
});
