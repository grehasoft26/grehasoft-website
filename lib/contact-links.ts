/**
 * Display text and link targets for the contact details shown in the footer. The values come from WordPress (footer
 * ACF) and are never changed there; only how they are shown and linked is decided here. ACF may return the phone as a
 * number rather than a string, so every helper accepts any value and reads it as text.
 */

const asText = (value: unknown): string => (value === null || value === undefined ? '' : String(value)).trim();

/** Indian number with country code, as WordPress stores it without the "+": 91 + 10 digits. */
const INDIAN_E164 = /^91(\d{5})(\d{5})$/;

/** The phone number as shown: `+91 89215 40183` for an Indian number with country code, otherwise as stored. */
export function formatPhoneDisplay(phone: unknown): string {
  const raw = asText(phone);
  const digits = raw.replace(/\D/g, '');
  const indian = digits.match(INDIAN_E164);
  return indian ? `+91 ${indian[1]} ${indian[2]}` : raw;
}

/**
 * `tel:` link for a phone number: international form (`tel:+918921540183`) when the stored value is international
 * (it starts with "+", or is an Indian number with its 91 country code), otherwise the digits as stored (e.g. a local
 * 0484 number). Null when there are no digits.
 */
export function telHref(phone: unknown): string | null {
  const raw = asText(phone);
  const digits = raw.replace(/\D/g, '');
  if (!digits) return null;
  return raw.startsWith('+') || INDIAN_E164.test(digits) ? `tel:+${digits}` : `tel:${digits}`;
}

/** `mailto:` link for an email address; null when the value is not an email address. */
export function mailtoHref(email: unknown): string | null {
  const value = asText(email);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? `mailto:${value}` : null;
}
