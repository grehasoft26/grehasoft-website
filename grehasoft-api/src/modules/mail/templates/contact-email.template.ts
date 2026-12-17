export type EnquiryType = 'general' | 'proposal' | 'careers';

export interface ContactEmailTemplateInput {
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

export interface AdminAlertTemplateInput {
  event: string;
  submissionId?: string;
  summary: string;
  occurredAt: Date;
}

const ENQUIRY_TYPE_LABELS: Record<EnquiryType, string> = {
  general: 'General Contact Enquiry',
  proposal: 'Proposal Request',
  careers: 'Careers Enquiry',
};

const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/** Escapes HTML special characters so user input cannot inject markup into emails. */
export function escapeHtml(value: string): string {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch] ?? ch);
}

/** Strips CR, LF, and NUL bytes from header-bound strings to prevent SMTP header injection. */
export function stripHeaderBreaks(value: string): string {
  return String(value ?? '')
    .replace(/[\r\n\0]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** Restricts source URLs displayed as links to http/https/relative paths. */
function normalizeSourceLabel(sourceUrl?: string): { display: string; href?: string } {
  const cleaned = stripHeaderBreaks(sourceUrl || '');
  if (!cleaned) {
    return { display: 'Direct API / Not specified' };
  }
  if (/^https?:\/\//i.test(cleaned)) {
    return { display: cleaned, href: cleaned };
  }
  return { display: cleaned };
}

function formatSubmittedTimestamp(date: Date): string {
  const ist = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(date);

  return `${ist} IST (${date.toISOString()})`;
}

export function buildContactEmailTemplate(input: ContactEmailTemplateInput): {
  subject: string;
  html: string;
  text: string;
} {
  const typeLabel = ENQUIRY_TYPE_LABELS[input.enquiryType] || ENQUIRY_TYPE_LABELS.general;
  const cleanName = stripHeaderBreaks(input.name);
  const cleanEmail = stripHeaderBreaks(input.email);
  const cleanPhone = stripHeaderBreaks(input.phone || '') || 'Not provided';
  const cleanSubject = stripHeaderBreaks(input.subject || '') || 'Website Enquiry';
  const cleanMessage = String(input.message ?? '').trim();
  const source = normalizeSourceLabel(input.sourceUrl);
  const formattedTime = formatSubmittedTimestamp(input.submittedAt);

  const emailSubject = stripHeaderBreaks(`[Grehasoft - ${typeLabel}] ${cleanSubject}`);

  const escapedId = escapeHtml(input.submissionId);
  const escapedType = escapeHtml(typeLabel);
  const escapedName = escapeHtml(cleanName);
  const escapedEmail = escapeHtml(cleanEmail);
  const escapedPhone = escapeHtml(cleanPhone);
  const escapedSubject = escapeHtml(cleanSubject);
  const escapedMessageHtml = escapeHtml(cleanMessage).replace(/\r?\n/g, '<br />');
  const escapedTime = escapeHtml(formattedTime);
  const escapedSourceDisplay = escapeHtml(source.display);
  const sourceHtml = source.href
    ? `<a href="${escapeHtml(source.href)}" style="color:#0753f6;text-decoration:underline;word-break:break-all;">${escapedSourceDisplay}</a>`
    : escapedSourceDisplay;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(emailSubject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f7fb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f7fb;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;background-color:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e5e7eb;">
          <tr>
            <td style="background:linear-gradient(135deg,#05044a 0%,#0753f6 100%);padding:24px 28px;color:#ffffff;">
              <div style="font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#1ab728;margin-bottom:6px;">
                Grehasoft Smart IT Solutions
              </div>
              <h1 style="margin:0;font-size:20px;line-height:1.3;font-weight:700;color:#ffffff;">
                ${escapedType}
              </h1>
              <p style="margin:6px 0 0;font-size:13px;color:rgba(255,255,255,0.82);">
                Submission ID: ${escapedId}
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding:24px 28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin-bottom:20px;">
                <tr>
                  <td style="padding:10px 0;border-bottom:1px solid #eef2f7;width:155px;font-size:13px;font-weight:700;color:#4b5563;vertical-align:top;">Enquiry Type</td>
                  <td style="padding:10px 0;border-bottom:1px solid #eef2f7;font-size:14px;color:#111827;">${escapedType}</td>
                </tr>
                <tr>
                  <td style="padding:10px 0;border-bottom:1px solid #eef2f7;width:155px;font-size:13px;font-weight:700;color:#4b5563;vertical-align:top;">Customer Name</td>
                  <td style="padding:10px 0;border-bottom:1px solid #eef2f7;font-size:14px;font-weight:600;color:#111827;">${escapedName}</td>
                </tr>
                <tr>
                  <td style="padding:10px 0;border-bottom:1px solid #eef2f7;width:155px;font-size:13px;font-weight:700;color:#4b5563;vertical-align:top;">Customer Email</td>
                  <td style="padding:10px 0;border-bottom:1px solid #eef2f7;font-size:14px;color:#111827;">
                    <a href="mailto:${escapedEmail}" style="color:#0753f6;text-decoration:none;">${escapedEmail}</a>
                  </td>
                </tr>
                <tr>
                  <td style="padding:10px 0;border-bottom:1px solid #eef2f7;width:155px;font-size:13px;font-weight:700;color:#4b5563;vertical-align:top;">Phone Number</td>
                  <td style="padding:10px 0;border-bottom:1px solid #eef2f7;font-size:14px;color:#111827;">${escapedPhone}</td>
                </tr>
                <tr>
                  <td style="padding:10px 0;border-bottom:1px solid #eef2f7;width:155px;font-size:13px;font-weight:700;color:#4b5563;vertical-align:top;">Subject</td>
                  <td style="padding:10px 0;border-bottom:1px solid #eef2f7;font-size:14px;color:#111827;">${escapedSubject}</td>
                </tr>
                <tr>
                  <td style="padding:10px 0;border-bottom:1px solid #eef2f7;width:155px;font-size:13px;font-weight:700;color:#4b5563;vertical-align:top;">Submitted At</td>
                  <td style="padding:10px 0;border-bottom:1px solid #eef2f7;font-size:13px;color:#374151;">${escapedTime}</td>
                </tr>
                <tr>
                  <td style="padding:10px 0;border-bottom:1px solid #eef2f7;width:155px;font-size:13px;font-weight:700;color:#4b5563;vertical-align:top;">Source Page</td>
                  <td style="padding:10px 0;border-bottom:1px solid #eef2f7;font-size:13px;color:#374151;">${sourceHtml}</td>
                </tr>
              </table>

              <div style="font-size:13px;font-weight:700;color:#4b5563;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:8px;">
                Message / Requirements
              </div>
              <div style="background-color:#f8fafc;border:1px solid #e5e7eb;border-left:4px solid #0753f6;border-radius:8px;padding:16px;font-size:14px;line-height:1.65;color:#111827;word-break:break-word;">
                ${escapedMessageHtml}
              </div>
            </td>
          </tr>

          <tr>
            <td style="background-color:#f9fafb;border-top:1px solid #e5e7eb;padding:14px 28px;font-size:12px;color:#6b7280;">
              Sent via Grehasoft Website Contact System. Use Reply in your email client to respond directly to ${escapedName} (${escapedEmail}).
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    `GREHASOFT — ${typeLabel.toUpperCase()}`,
    `==================================================`,
    `Submission ID : ${input.submissionId}`,
    `Enquiry Type  : ${typeLabel}`,
    `Customer Name : ${cleanName}`,
    `Customer Email: ${cleanEmail}`,
    `Phone Number  : ${cleanPhone}`,
    `Subject       : ${cleanSubject}`,
    `Submitted At  : ${formattedTime}`,
    `Source Page   : ${source.display}`,
    ``,
    `Message / Requirements:`,
    `--------------------------------------------------`,
    cleanMessage,
    `--------------------------------------------------`,
  ].join('\n');

  return { subject: emailSubject, html, text };
}

export function buildAdminAlertTemplate(input: AdminAlertTemplateInput): {
  subject: string;
  html: string;
  text: string;
} {
  const cleanEvent = stripHeaderBreaks(input.event);
  const cleanSummary = stripHeaderBreaks(input.summary);
  const formattedTime = formatSubmittedTimestamp(input.occurredAt);
  const subject = stripHeaderBreaks(`[Grehasoft Ops Alert] ${cleanEvent}`);

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><title>${escapeHtml(subject)}</title></head>
<body style="font-family:Arial,sans-serif;background:#f4f7fb;padding:20px;color:#111827;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:10px;padding:24px;">
    <h2 style="margin:0 0 12px;color:#05044a;font-size:18px;">Operational Alert: ${escapeHtml(cleanEvent)}</h2>
    <p style="margin:0 0 8px;font-size:14px;"><strong>Occurred At:</strong> ${escapeHtml(formattedTime)}</p>
    ${input.submissionId ? `<p style="margin:0 0 8px;font-size:14px;"><strong>Submission ID:</strong> ${escapeHtml(input.submissionId)}</p>` : ''}
    <div style="margin-top:14px;padding:12px 14px;background:#fef2f2;border-left:4px solid #dc2626;border-radius:6px;font-size:14px;">
      ${escapeHtml(cleanSummary)}
    </div>
  </div>
</body>
</html>`;

  const text = [
    `Grehasoft Operational Alert: ${cleanEvent}`,
    `Occurred At: ${formattedTime}`,
    input.submissionId ? `Submission ID: ${input.submissionId}` : null,
    `Summary: ${cleanSummary}`,
  ]
    .filter(Boolean)
    .join('\n');

  return { subject, html, text };
}
