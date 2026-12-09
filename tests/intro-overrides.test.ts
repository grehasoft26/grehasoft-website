// Section-specific paragraph omissions. Run: npx tsx --test tests/intro-overrides.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { normalizeParagraph, sectionBody } from '../components/service-sections/introOverrides';

const P1 = 'A strong brand is much more than a logo—it is the personality, voice, and visual identity.\n';
const P2 = 'At Grehasoft, we provide comprehensive branding solutions. As a leading<strong> Branding Agency in Kochi</strong>, we help.\n';
const P3 = 'Our branding expertise covers brand strategy, logo design, corporate identity.';
const W = "Whether you're launching a startup, rebranding an established business, introducing a new product, or refreshing your company's identity, our experienced branding specialists create impactful visual systems that strengthen your market presence and support long-term business growth.";
const G = "At Grehasoft, we don't just design brands—we build meaningful identities that create trust, inspire confidence, and help businesses grow in today's competitive digital landscape.";
const html = [P1, P2, P3, W, G].map((p) => `<p>${p}</p>`).join('\n\n');

test('branding-intro drops exactly the two omitted paragraphs from WordPress HTML', () => {
  const out = sectionBody({ id: 'branding-intro' }, { kind: 'html', html });
  assert.equal(out.kind, 'html');
  const kept = out.kind === 'html' ? out.html : '';
  assert.equal((kept.match(/<p>/g) || []).length, 3);
  assert.ok(kept.includes(`<p>${P1}</p>`) && kept.includes(`<p>${P2}</p>`) && kept.includes(`<p>${P3}</p>`));
  assert.ok(!kept.includes('Whether you') && !kept.includes("we don't just design"));
});

test('matching ignores curly quotes, entities, whitespace and paragraph attributes', () => {
  const variant = `<p>${P3}</p>\n<p class="x">Whether you&#8217;re launching a startup, rebranding an established business,\n introducing a new product, or refreshing your company’s identity, our experienced branding specialists create impactful visual systems that strengthen your market presence and support long-term business growth.</p>\n<p>At Grehasoft, we don&rsquo;t just design brands&mdash;we build meaningful identities that create trust, inspire confidence, and help businesses grow in today’s competitive digital landscape.</p>`;
  const out = sectionBody({ id: 'branding-intro' }, { kind: 'html', html: variant });
  assert.deepEqual(out, { kind: 'html', html: `<p>${P3}</p>` });
  assert.equal(normalizeParagraph('a&nbsp; <b>b</b>\n c'), 'a b c');
});

test('plain-text paragraph bodies are filtered the same way', () => {
  const out = sectionBody({ id: 'branding-intro' }, { kind: 'paragraphs', paragraphs: [P3, W, G] });
  assert.deepEqual(out, { kind: 'paragraphs', paragraphs: [P3] });
});

test('reworded paragraphs and every other section are left untouched', () => {
  const edited = `<p>${W.replace('startup', 'start-up')}</p>`;
  assert.deepEqual(sectionBody({ id: 'branding-intro' }, { kind: 'html', html: edited }), { kind: 'html', html: edited });
  const body = { kind: 'html' as const, html };
  assert.equal(sectionBody({ id: 'bp-intro' }, body), body);
  assert.equal(sectionBody({ id: 'twitter-intro' }, body), body);
  assert.equal(sectionBody({}, body), body);
});

test('IntroSplit renders the overridden body', () => {
  const intro = fs.readFileSync('components/service-sections/sections/IntroSplit.tsx', 'utf8');
  assert.match(intro, /const body = sectionBody\(settings, section\.body\);/);
});
