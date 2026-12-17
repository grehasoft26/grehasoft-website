export const CONTACT_FIELD_LIMITS = {
  name: 120,
  email: 254,
  phone: 25,
  subject: 200,
  message: 5000,
  proposalRequirements: 4500,
} as const;

export const CONTACT_EMAIL_RE = /\S+@\S+\.\S+/;
export const CONTACT_PHONE_RE = /^[0-9+\-\s()]{7,25}$/;

export interface ContactFormValues {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

export type ContactFormErrors = Partial<Record<keyof ContactFormValues, string>>;

export function validateContactForm(values: ContactFormValues): ContactFormErrors {
  const errors: ContactFormErrors = {};
  const name = values.name.trim();
  const email = values.email.trim();
  const phone = values.phone.trim();
  const subject = values.subject.trim();
  const message = values.message.trim();

  if (!name) {
    errors.name = 'Full Name is required';
  } else if (name.length > CONTACT_FIELD_LIMITS.name) {
    errors.name = `Name must not exceed ${CONTACT_FIELD_LIMITS.name} characters`;
  }

  if (!email) {
    errors.email = 'Email is required';
  } else if (!CONTACT_EMAIL_RE.test(email)) {
    errors.email = 'Invalid email format';
  } else if (email.length > CONTACT_FIELD_LIMITS.email) {
    errors.email = `Email must not exceed ${CONTACT_FIELD_LIMITS.email} characters`;
  }

  if (!phone) {
    errors.phone = 'Phone number is required';
  } else if (!CONTACT_PHONE_RE.test(phone)) {
    errors.phone = 'Invalid phone number';
  }

  if (!subject) {
    errors.subject = 'Subject is required';
  } else if (subject.length > CONTACT_FIELD_LIMITS.subject) {
    errors.subject = `Subject must not exceed ${CONTACT_FIELD_LIMITS.subject} characters`;
  }

  if (!message) {
    errors.message = 'Message is required';
  } else if (message.length < 10) {
    errors.message = 'Message must be at least 10 characters';
  } else if (message.length > CONTACT_FIELD_LIMITS.message) {
    errors.message = `Message must not exceed ${CONTACT_FIELD_LIMITS.message} characters`;
  }

  return errors;
}

export interface ProposalFormValues {
  name: string;
  email: string;
  phone: string;
  requirements: string;
  nda: boolean;
  website: string;
}

export type ProposalFieldName = 'name' | 'email' | 'phone' | 'requirements';

export function validateProposalForm(
  values: ProposalFormValues,
): Partial<Record<ProposalFieldName, string>> {
  const errors: Partial<Record<ProposalFieldName, string>> = {};
  const name = values.name.trim();
  const email = values.email.trim();
  const phone = values.phone.trim();
  const requirements = values.requirements.trim();

  if (!name) {
    errors.name = 'Full Name is required';
  } else if (name.length > CONTACT_FIELD_LIMITS.name) {
    errors.name = `Name must not exceed ${CONTACT_FIELD_LIMITS.name} characters`;
  }

  if (!email) {
    errors.email = 'Email is required';
  } else if (!CONTACT_EMAIL_RE.test(email)) {
    errors.email = 'Invalid email format';
  } else if (email.length > CONTACT_FIELD_LIMITS.email) {
    errors.email = `Email must not exceed ${CONTACT_FIELD_LIMITS.email} characters`;
  }

  if (!phone) {
    errors.phone = 'Phone number is required';
  } else if (!CONTACT_PHONE_RE.test(phone)) {
    errors.phone = 'Invalid phone number';
  }

  if (!requirements) {
    errors.requirements = 'Please describe your requirements';
  } else if (requirements.length < 10) {
    errors.requirements = 'Requirements must be at least 10 characters';
  } else if (requirements.length > CONTACT_FIELD_LIMITS.proposalRequirements) {
    errors.requirements = `Requirements must not exceed ${CONTACT_FIELD_LIMITS.proposalRequirements} characters`;
  }

  return errors;
}

export function resolveContactEnquiryType(search: string): 'general' | 'careers' {
  const params = new URLSearchParams(search);
  return params.get('type')?.toLowerCase() === 'careers' ? 'careers' : 'general';
}
