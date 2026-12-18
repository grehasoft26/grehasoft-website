// Regression tests verifying Sparkles removal across the frontend registry, CardGrid fallback, WP Builder, and fixtures.
// Run: npx tsx --test tests/service-sections-sparkles-icons.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import {
  Award,
  BarChart3,
  Check,
  CheckCircle2,
  Clapperboard,
  Cloud,
  Database,
  Film,
  GitBranch,
  LineChart,
  ListChecks,
  Megaphone,
  Plug,
  Puzzle,
  ScrollText,
  UserCheck,
  UserPlus,
  Workflow,
} from 'lucide-react';
import { ICONS, getIcon } from '../components/service-sections/parts';
import CardGrid from '../components/service-sections/sections/CardGrid';

const require = createRequire(import.meta.url);
const { renderToStaticMarkup } = require('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

const NEWLY_REGISTERED_ICONS = [
  ['Plug', Plug, 'lucide-plug'],
  ['Award', Award, 'lucide-award'],
  ['Workflow', Workflow, 'lucide-workflow'],
  ['Database', Database, 'lucide-database'],
  ['BarChart3', BarChart3, 'lucide-chart-column'],
  ['CheckCircle2', CheckCircle2, 'lucide-circle-check'],
  ['Cloud', Cloud, 'lucide-cloud'],
  ['GitBranch', GitBranch, 'lucide-git-branch'],
  ['UserPlus', UserPlus, 'lucide-user-plus'],
  ['LineChart', LineChart, 'lucide-chart-line'],
  ['Puzzle', Puzzle, 'lucide-puzzle'],
  ['UserCheck', UserCheck, 'lucide-user-check'],
  ['Clapperboard', Clapperboard, 'lucide-clapperboard'],
  ['ScrollText', ScrollText, 'lucide-scroll-text'],
  ['Film', Film, 'lucide-film'],
  ['ListChecks', ListChecks, 'lucide-list-checks'],
  ['Megaphone', Megaphone, 'lucide-megaphone'],
] as const;

const PHASE1_REPLACEMENT_ICONS = [
  'SearchCheck',
  'Layers',
  'CheckSquare',
  'Globe',
  'Palette',
  'Code2',
  'ClipboardList',
  'Clock',
  'Tag',
  'Rocket',
  'LayoutTemplate',
  'PenTool',
  'LayoutGrid',
  'Headset',
  'BadgeCheck',
  'Smartphone',
  'Gauge',
  'Search',
  'Target',
  'Network',
] as const;

test('all 17 previously missing WordPress icon names and Phase 1 replacements resolve cleanly while Sparkles is absent from ICONS', () => {
  assert.equal('Sparkles' in ICONS, false, 'Sparkles must not be registered in frontend ICONS');
  assert.equal(getIcon('Sparkles', CheckCircle2), CheckCircle2, 'Unknown "Sparkles" name must safely fall back');
  assert.equal(getIcon(undefined), Check, 'Default getIcon() fallback must remain Check');

  for (const name of PHASE1_REPLACEMENT_ICONS) {
    assert.ok(ICONS[name], `Phase 1 replacement icon "${name}" must remain registered in ICONS`);
  }

  for (const [name, expectedComponent] of NEWLY_REGISTERED_ICONS) {
    assert.equal(ICONS[name], expectedComponent, `ICONS["${name}"] should map to its Lucide component`);
    assert.equal(getIcon(name, CheckCircle2), expectedComponent, `getIcon("${name}", CheckCircle2) must resolve to ${name}`);
    assert.notEqual(getIcon(name, Check), Check, `getIcon("${name}", Check) must not fall back to Check`);
  }
});

test('CardGrid dark variant renders mapped Lucide icons and falls back to CheckCircle2 (zero lucide-sparkles)', () => {
  const html = renderToStaticMarkup(
    React.createElement(CardGrid, {
      headingId: 'mapped-dark-h',
      section: {
        layout: 'card_grid',
        variant: 'dark',
        settings: { background: 'navy', heading: 'Mapped Dark Cards' },
        items: [
          ...NEWLY_REGISTERED_ICONS.map(([name]) => ({
            icon: name,
            title: `Card ${name}`,
            text: `Text for ${name}`,
          })),
          {
            icon: 'Sparkles',
            title: 'Legacy Unknown Icon Card',
            text: 'Should fall back to CheckCircle2',
          },
        ],
      },
    }),
  );

  const sparkMatches = html.match(/lucide-sparkles/g) || [];
  assert.equal(sparkMatches.length, 0, 'CardGrid dark variant must never emit lucide-sparkles');
  assert.ok(html.includes('lucide-circle-check'), 'Fallback dark card must emit lucide-circle-check');
  assert.ok(html.includes('from-[#0753F6] to-[#0336A8]'), 'Blue gradient badge styling must remain unchanged');
  assert.ok(html.includes('from-[#1AB728] to-[#0E7A20]'), 'Green gradient badge styling must remain unchanged');
  for (const cls of ['lucide-plug', 'lucide-award', 'lucide-workflow', 'lucide-database', 'lucide-cloud', 'lucide-clapperboard', 'lucide-scroll-text', 'lucide-film', 'lucide-list-checks', 'lucide-megaphone']) {
    assert.ok(html.includes(cls), `Expected rendered SVG class "${cls}"`);
  }
});

test('CardGrid.tsx uses CheckCircle2 fallback and WordPress Builder dropdown no longer offers Sparkles', () => {
  const cardGridSrc = fs.readFileSync(path.resolve(process.cwd(), 'components/service-sections/sections/CardGrid.tsx'), 'utf8');
  assert.ok(cardGridSrc.includes('getIcon(item.icon, CheckCircle2)'), 'DarkGlassCards must fall back to CheckCircle2');
  assert.ok(!/Sparkles/.test(cardGridSrc), 'CardGrid.tsx must contain no Sparkles references');

  const builderSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/plugins/grehasoft-service-sections-builder/assets/builder.js'),
    'utf8',
  );
  const iconsArrayMatch = builderSrc.match(/var ICONS = \[([\s\S]*?)\];/);
  assert.ok(iconsArrayMatch, 'Expected var ICONS array in WordPress builder.js');
  assert.ok(!iconsArrayMatch[1].includes("'Sparkles'"), 'WordPress builder.js ICONS dropdown must not contain Sparkles');

  const pluginPhpSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress/plugins/grehasoft-service-sections-builder/grehasoft-service-sections-builder.php'),
    'utf8',
  );
  assert.ok(pluginPhpSrc.includes("define( 'GS_SSB_VERSION', '1.0.4' )"), 'Plugin GS_SSB_VERSION should be bumped to 1.0.4');
});

test('all service-section import JSON fixtures parse validly and contain zero "icon": "Sparkles" entries', () => {
  const contentDir = path.resolve(process.cwd(), 'wordpress/content');
  const importFiles = fs
    .readdirSync(contentDir)
    .filter((name) => name.endsWith('-import.json'))
    .sort();

  assert.ok(importFiles.length >= 24, `Expected at least 24 service-section import fixtures, found ${importFiles.length}`);

  const remainingSparkles: string[] = [];
  for (const fileName of importFiles) {
    const raw = fs.readFileSync(path.join(contentDir, fileName), 'utf8');
    const parsed = JSON.parse(raw) as Array<Record<string, unknown>>;
    assert.ok(Array.isArray(parsed) && parsed.length > 0, `${fileName} must parse as a non-empty array`);

    for (const sec of parsed) {
      const sid = (sec.section_settings as { section_id?: string } | undefined)?.section_id || '(unknown)';
      for (const key of ['items', 'steps', 'groups', 'points']) {
        const list = sec[key];
        if (!Array.isArray(list)) continue;
        list.forEach((entry: unknown, idx: number) => {
          const item = entry as { icon?: unknown; title?: unknown } | null;
          if (item && typeof item.icon === 'string' && item.icon.toLowerCase() === 'sparkles') {
            remainingSparkles.push(`${fileName} -> ${sid} -> ${key}[${idx}] (${String(item.title || '')})`);
          }
        });
      }
    }
  }

  assert.deepEqual(remainingSparkles, [], `Fixtures must not contain "icon": "Sparkles": ${remainingSparkles.join('; ')}`);
});
