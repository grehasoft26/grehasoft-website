import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { SERVICE_URL_ALIASES } from '../lib/internal-href';

// The `app/<slug>-new` preview routes were removed once every service page went live. Each one previewed a service
// that production now serves from WordPress (ACF `service_sections_json` + `schema_json`) through app/[slug], or
// through one of the static production routes below.
const FORMER_PREVIEW_SLUGS = [
  'ai-marketing-service-agency', 'android-app-development', 'api-development-integration', 'backend-development',
  'booking-system-development', 'branding-and-graphic-design', 'branding-packages', 'brochure-flyer-design',
  'business-app-development', 'business-card-design', 'crm-software-development',
  'custom-business-software-development', 'custom-web-app-development', 'database-development', 'digital-marketing',
  'ecommerce-development', 'erp-software-development', 'facebook', 'frontend-development', 'google-business-profile',
  'graphic-design', 'hybrid-app-development', 'instagram', 'inventory-management-software', 'ios-app-development',
  'landing-page-design', 'lead-generation-services', 'linkedin', 'lms-development', 'logo-design',
  'mobile-app-development', 'pinterest', 'progressive-web-app-development', 'search-engine-marketing', 'seo',
  'server-cloud-solutions', 'shopify-development', 'social-media-marketing', 'software-web-apps',
  'static-html-websites', 'technology-services', 'twitter', 'ui-ux-design', 'utility-app-development',
  'website-design', 'website-development', 'website-redesign-services', 'woocommerce-development',
  'wordpress-development', 'workflow-automation', 'youtube-marketing',
];
const STATIC_SERVICE_ROUTES = ['ai-marketing-service-agency', 'google-business-profile', 'lead-generation-services'];

const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(path.resolve(process.cwd(), dir), { withFileTypes: true }).flatMap((entry) => {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return sourceFiles(rel);
    return /\.(tsx?|jsx?|mjs)$/.test(entry.name) ? [rel] : [];
  });
}

test('no `-new` preview route remains under app/', () => {
  const previews = fs.readdirSync(path.resolve(process.cwd(), 'app')).filter((d) => d.endsWith('-new'));
  assert.deepEqual(previews, []);
  assert.equal(FORMER_PREVIEW_SLUGS.length, 51);
});

test('every former preview service has a production route at its WordPress slug', () => {
  assert.ok(fs.existsSync(path.resolve(process.cwd(), 'app/[slug]/page.tsx')));
  for (const slug of FORMER_PREVIEW_SLUGS) {
    const live = (SERVICE_URL_ALIASES as Record<string, string>)[`/${slug}`]?.slice(1) ?? slug;
    if (STATIC_SERVICE_ROUTES.includes(live)) {
      assert.ok(fs.existsSync(path.resolve(process.cwd(), `app/${live}/page.tsx`)), `${live} static route`);
    } else {
      // Served by app/[slug]; a static folder of the same name would shadow it.
      assert.ok(!fs.existsSync(path.resolve(process.cwd(), `app/${live}`)), `${live} is served by app/[slug]`);
    }
  }
});

test('production service routes render the WordPress ACF schema through the shared pipeline at the canonical URL', () => {
  const route = read('app/[slug]/page.tsx');
  assert.match(route, /resolveServiceCanonicalUrl\(\s*readWordPressCanonical\(service\),\s*`\/\$\{slug\}`,/);
  assert.ok(route.includes('prepareAcfJsonLd(rewriteServiceUrlAliases(acf.schema_json), `service/${slug}`, pageUrl)'));
  assert.match(route, /resolveServiceSchema\(\{\s*wpRawSchema: preparedAcf,\s*fallbackSchema: null,\s*expectedCanonicalUrl: pageUrl,/);
  assert.ok(!/index:\s*false/.test(route), 'app/[slug] sets no route-level noindex');

  for (const slug of STATIC_SERVICE_ROUTES) {
    const src = read(`app/${slug}/page.tsx`);
    assert.ok(src.includes(`const SERVICE_SLUG = '${slug}'`), slug);
    assert.ok(src.includes('getService(SERVICE_SLUG)'), slug);
    assert.ok(src.includes('prepareAcfJsonLd('), slug);
    assert.ok(src.includes('resolveServiceSchema('), slug);
    assert.ok(src.includes('resolveServiceCanonicalUrl('), slug);
    assert.ok(!/index:\s*false/.test(src), `${slug} sets no route-level noindex`);
  }
});

test('no runtime source, redirect, or proxy refers to a `-new` preview route', () => {
  const files = [...sourceFiles('app'), ...sourceFiles('components'), ...sourceFiles('lib'), 'next.config.js', 'proxy.ts'];
  const pattern = new RegExp(`/(${FORMER_PREVIEW_SLUGS.join('|')})-new\\b`);
  for (const rel of files) {
    assert.doesNotMatch(read(rel), pattern, rel);
  }
});
