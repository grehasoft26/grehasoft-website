// Cardless intro images that fill the text column's height. Run: npx tsx --test tests/intro-fill-image.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type React from 'react';
import IntroSplit from '../components/service-sections/sections/IntroSplit';
import { Visual } from '../components/service-sections/parts';
import type { IntroSplitSection } from '../lib/service-sections/types';

type El = React.ReactElement<{ className?: string; children?: React.ReactNode; visual?: unknown }>;

/** Every element in the tree IntroSplit returns (it renders plain elements and components without hooks). */
function walk(node: React.ReactNode, out: El[] = []): El[] {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) {
    node.forEach((n) => walk(n, out));
    return out;
  }
  const el = node as El;
  out.push(el);
  if (el.props?.children) walk(el.props.children, out);
  return out;
}

const image = { kind: 'image' as const, url: 'https://cms.example.com/intro.webp', alt: 'Intro', width: 519, height: 292 };
const intro = (id: string): IntroSplitSection => ({
  layout: 'intro_split',
  variant: 'visual-right',
  settings: { id, background: 'white', heading: 'Heading' },
  body: { kind: 'paragraphs', paragraphs: ['Lead.', 'Body.'] },
  visual: image,
});
const parts = (id: string) => {
  const els = walk(IntroSplit({ section: intro(id), headingId: 'h' }));
  const visual = els.find((e) => e.type === Visual);
  assert.ok(visual, 'image rendered');
  const i = els.indexOf(visual);
  // The visual's wrapper, then the card/container, then the column, walking back up the tree.
  const ancestors = els.slice(0, i).filter((e) => typeof e.type === 'string' && e.props.className);
  return { visual, ancestors, all: els };
};

const FILL_IDS = [
  'wordpress-expertise',
  'graphic-design-solutions',
  'logo-design-intro',
  'webapp-intro',
  'static-html-website-solutions',
  'hybrid-app-intro',
  'database-intro',
  'ui-ux-intro',
  'ios-app-intro',
  'youtube-marketing-services',
  'brochure-design-intro',
  'pwa-intro',
  'mobile-app-intro',
  'instagram-marketing-services',
  'android-app-intro',
  'seo-services-business-growth',
  'api-intro',
];
/** Shown whole (object-contain) at every width instead of the xl cover fill. */
const CONTAIN_IDS = ['pwa-intro', 'api-intro', 'youtube-marketing-services'];

for (const id of FILL_IDS.filter((x) => !CONTAIN_IDS.includes(x))) {
  test(`${id}: no image card; image fills the text height from xl, shown whole and centred at lg`, () => {
    const { visual, ancestors, all } = parts(id);
    const container = ancestors[ancestors.length - 2];
    const wrapper = ancestors[ancestors.length - 1];
    const column = ancestors[ancestors.length - 3];
    assert.equal(container.props.className, 'relative w-full overflow-hidden rounded-[18px] xl:absolute xl:inset-0');
    for (const card of ['border', 'p-3', 'shadow-', 'ring-1', 'bg-[linear-gradient']) assert.ok(!container.props.className?.includes(card), card);
    assert.ok(wrapper.props.className?.includes('xl:h-full'));
    assert.ok(column.props.className?.includes('lg:flex lg:items-center xl:block'));
    assert.equal(visual.props.className, 'block h-auto w-full !rounded-[18px] xl:!h-full xl:!object-cover xl:object-center');
    // No decorative glows.
    assert.ok(!all.some((e) => e.props.className?.includes('blur-2xl')));
  });
}

test('other image intros keep the framed card', () => {
  const { all } = parts('some-other-intro');
  assert.ok(all.some((e) => e.props.className?.includes('rounded-[24px] border p-3')));
  assert.ok(!all.some((e) => e.props.className?.includes('xl:!object-cover')));
  assert.ok(all.some((e) => e.props.className?.includes('blur-2xl')));
});

for (const id of CONTAIN_IDS) {
  test(`${id}: compact card at the text column's height; whole image (object-contain) centred inside`, () => {
    const { visual, ancestors, all } = parts(id);
    const container = ancestors[ancestors.length - 2];
    const wrapper = ancestors[ancestors.length - 1];
    assert.equal(container.props.className, 'relative w-full rounded-[20px] border p-2 sm:p-2.5 lg:absolute lg:inset-0 border-[#0753F6]/10 bg-[#F7F9FD]');
    assert.ok(!/shadow/.test(container.props.className ?? ''), 'no shadow');
    assert.ok(wrapper.props.className?.includes('lg:flex lg:h-full lg:w-full lg:items-center lg:justify-center'));
    assert.equal(visual.props.className, 'block h-auto w-full !rounded-[14px] !object-contain lg:!h-auto lg:!w-auto lg:max-h-full lg:max-w-full');
    assert.ok(!/object-cover/.test(visual.props.className ?? ''));
    assert.ok(!all.some((e) => e.props.className?.includes('blur-2xl')), 'no glows');
  });
}
