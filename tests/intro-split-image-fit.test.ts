// IntroSplit default image: zoom out to fit, never crop. Run: npx tsx --test tests/intro-split-image-fit.test.ts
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

const intro = (id: string, visual: IntroSplitSection['visual']): IntroSplitSection => ({
  layout: 'intro_split',
  variant: 'visual-right',
  settings: { id, background: 'white', heading: 'Heading' },
  body: { kind: 'paragraphs', paragraphs: ['Lead.', 'Body.'] },
  visual,
});
const portrait = { kind: 'image' as const, url: 'https://cms.grehasoft.com/wp-content/uploads/a.webp', alt: 'A', width: 1024, height: 1536 };

function parts(section: IntroSplitSection) {
  const all = walk(IntroSplit({ section, headingId: 'h' }));
  const visual = all.find((e) => e.type === Visual);
  const wrapper = all.find((e) => Array.isArray(e.props?.children) ? false : e.props?.children === visual);
  const grid = all.find((e) => typeof e.props?.className === 'string' && e.props.className.startsWith('grid gap-8'));
  return { visualCls: visual?.props.className ?? '', wrapperCls: wrapper?.props.className ?? '', gridCls: grid?.props.className ?? '', all };
}

test('default intro image: frame still spans the text column, image is centred and only scaled down to fit (no crop)', () => {
  for (const id of ['business-app-intro', 'logo-design-intro', 'custom-ecommerce-development', 'bp-intro', undefined]) {
    const { visualCls, wrapperCls, gridCls, all } = parts(intro(id as string, portrait));
    // Text column and frame unchanged: the row stretches and the card fills the right column.
    assert.match(gridCls, /lg:items-stretch/);
    assert.ok(all.some((e) => typeof e.props?.className === 'string' && e.props.className.includes('relative lg:absolute lg:inset-0')));
    // Wrapper fills the frame and centres the image.
    for (const c of ['lg:flex', 'lg:h-full', 'lg:w-full', 'lg:items-center', 'lg:justify-center']) assert.ok(wrapperCls.split(/\s+/).includes(c), `${id}: wrapper ${c}`);
    // Image keeps its aspect ratio and is capped by the frame: no fill, no cover, no enlargement.
    for (const c of ['lg:!h-auto', 'lg:!w-auto', 'lg:max-h-full', 'lg:max-w-full', 'lg:!object-contain', '!rounded-[18px]']) assert.ok(visualCls.split(/\s+/).includes(c), `${id}: image ${c}`);
    assert.doesNotMatch(visualCls, /object-cover|lg:!h-full|lg:!w-full|scale-|lg:!w-\[/);
    // Below lg the image is unchanged: full width, natural height.
    assert.match(visualCls, /^block h-auto w-full /);
  }
});

test('Twitter and Branding keep their own image layouts; SVG illustrations are untouched', () => {
  const tw = parts(intro('twitter-intro', { ...portrait, width: 1122, height: 1402 }));
  assert.equal(tw.visualCls, 'block h-auto w-full !rounded-[18px] min-[1100px]:!h-full min-[1100px]:!object-contain');
  assert.match(tw.wrapperCls, /min-\[1100px\]:aspect-\[4\/5\] min-\[1100px\]:h-full/);

  const br = parts(intro('branding-intro', { ...portrait, width: 1448, height: 1086 }));
  assert.equal(br.visualCls, 'block h-auto w-full !rounded-[18px] !object-contain lg:absolute lg:left-[-10.66%] lg:top-0 lg:!h-full lg:!w-[115%] lg:max-w-none');
  assert.match(br.wrapperCls, /w-full lg:aspect-\[519\/447\]/);

  const svg = parts(intro('custom-website-development', { kind: 'illustration', name: 'website-workspace', label: 'Website' }));
  assert.equal(svg.visualCls, 'block h-auto w-full');
  assert.match(svg.wrapperCls, /w-full/);
  assert.doesNotMatch(svg.wrapperCls, /lg:flex/);
});

test('default intros keep their framed card and glows', () => {
  const { all } = parts(intro('logo-design-intro', portrait));
  assert.ok(all.some((e) => typeof e.props?.className === 'string' && e.props.className.includes('rounded-[24px]')));
  assert.equal(all.filter((e) => typeof e.props?.className === 'string' && e.props.className.includes('blur-2xl')).length, 2);
});
