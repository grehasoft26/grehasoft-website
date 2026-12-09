// Footer contact links and mobile menu accessibility. Run: npx tsx --test tests/contact-links.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { formatPhoneDisplay, mailtoHref, telHref } from '../lib/contact-links';

test('the footer phone shows in international format and links to tel:+91…', () => {
  assert.equal(formatPhoneDisplay('918921540183'), '+91 89215 40183');
  assert.equal(formatPhoneDisplay('+91 89215 40183'), '+91 89215 40183');
  assert.equal(telHref('918921540183'), 'tel:+918921540183');
  assert.equal(telHref('+91-8921540183'), 'tel:+918921540183');
});

test('WordPress may return the phone as a number: it is still formatted and linked', () => {
  assert.equal(formatPhoneDisplay(918921540183), '+91 89215 40183');
  assert.equal(telHref(918921540183), 'tel:+918921540183');
  assert.equal(mailtoHref(42), null);
});

test('other phone formats are shown as stored; no digits means no link', () => {
  assert.equal(formatPhoneDisplay('0484 123 4567'), '0484 123 4567');
  assert.equal(telHref('0484 123 4567'), 'tel:04841234567');
  assert.equal(telHref(''), null);
  assert.equal(telHref(undefined), null);
  assert.equal(formatPhoneDisplay(null), '');
});

test('the footer email links with mailto: only when it is an email address', () => {
  assert.equal(mailtoHref('info@grehasoft.com'), 'mailto:info@grehasoft.com');
  assert.equal(mailtoHref(' info@grehasoft.com '), 'mailto:info@grehasoft.com');
  assert.equal(mailtoHref('not an email'), null);
  assert.equal(mailtoHref(undefined), null);
});

test('the footer renders the phone and email through the link helpers', () => {
  const footer = fs.readFileSync('components/Footer.tsx', 'utf8');
  assert.match(footer, /href=\{telHref\(footer\?\.phone\)!\}/);
  assert.match(footer, /\{formatPhoneDisplay\(footer\?\.phone\)\}/);
  assert.match(footer, /href=\{mailtoHref\(footer\?\.email\)!\}/);
});

test('mobile menu buttons are labelled and expose the menu state', () => {
  const navbar = fs.readFileSync('components/Navbar.tsx', 'utf8');
  assert.match(navbar, /aria-label="Open menu"\s+aria-expanded=\{isMobileMenuOpen\}\s+aria-controls="mobile-menu"/);
  assert.match(navbar, /aria-label="Close menu"\s+aria-expanded=\{isMobileMenuOpen\}\s+aria-controls="mobile-menu"/);
  assert.match(navbar, /<motion\.div\s+id="mobile-menu"/);
});
