/**
 * Schema (JSON-LD) checks for one rendered page. Pure functions: no network, no file system.
 * Used by scripts/audit-schema.mjs and tests/schema-audit.test.ts.
 */

export const SITE_ORIGIN = 'https://grehasoft.com';
export const SITEWIDE_IDS = ['organization', 'localbusiness', 'website'].map((n) => `${SITE_ORIGIN}/#${n}`);
/** Hosts allowed in schema URLs: the production site and the WordPress media host. */
export const ALLOWED_HOSTS = new Set(['grehasoft.com', 'cms.grehasoft.com']);
const GENERIC_BREADCRUMB_NAMES = new Set(['', 'details', 'detail', 'page', 'undefined', 'null', 'post', 'item']);
/** WebPage and its subtypes: at most one primary page node per URL. */
const WEBPAGE_TYPES = new Set(['WebPage', 'AboutPage', 'CollectionPage', 'ContactPage', 'ItemPage', 'ProfilePage', 'SearchResultsPage']);
/** Article types: headline and date required, image and publisher logo recommended (Google Article guidelines). */
const ARTICLE_TYPES = new Set(['Article', 'BlogPosting', 'NewsArticle']);

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…' };
export function decodeEntities(text) {
  return String(text ?? '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}
/** Lower-cased plain text with tags removed, quotes unified and whitespace collapsed. */
export const normalizeText = (s) =>
  decodeEntities(String(s ?? '').replace(/<[^>]+>/g, ' '))
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const typesOf = (n) => [].concat(n?.['@type'] ?? []).filter((t) => typeof t === 'string');

/** Every object anywhere in a value (depth-first), including nested ones. */
function allObjects(value, out = []) {
  if (Array.isArray(value)) value.forEach((v) => allObjects(v, out));
  else if (isObject(value)) {
    out.push(value);
    Object.values(value).forEach((v) => allObjects(v, out));
  }
  return out;
}
/** Every string value with its key, anywhere in a value. */
function allStrings(value, key = '', out = []) {
  if (Array.isArray(value)) value.forEach((v) => allStrings(v, key, out));
  else if (isObject(value)) Object.entries(value).forEach(([k, v]) => allStrings(v, k, out));
  else if (typeof value === 'string') out.push([key, value]);
  return out;
}

/** The JSON-LD script blocks of a page, parsed (`error` set for a block that is not valid JSON). */
export function extractJsonLd(html) {
  return [...String(html).matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m, index) => {
    try {
      return { index, data: JSON.parse(m[1]) };
    } catch (e) {
      return { index, error: e.message };
    }
  });
}

/** Top-level nodes: each block object, or each member of its `@graph`. */
export function topNodes(blocks) {
  return blocks
    .filter((b) => !b.error)
    .flatMap((b) => [].concat(b.data))
    .flatMap((d) => (isObject(d) && Array.isArray(d['@graph']) ? [...(d['@type'] ? [d] : []), ...d['@graph']] : [d]))
    .filter(isObject);
}

/**
 * The visible breadcrumb trail of a page (`<nav aria-label="Breadcrumb">`, as the service heroes render it): the text
 * of each item in order, separators and icons left out. Null when the page has no such breadcrumb.
 */
export function visibleBreadcrumb(htmlWithoutScripts) {
  const nav = String(htmlWithoutScripts).match(/<nav[^>]*aria-label="Breadcrumb"[^>]*>([\s\S]*?)<\/nav>/i);
  if (!nav) return null;
  return nav[1]
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .split(/<[^>]+>/)
    .map((t) => normalizeText(t))
    .filter((t) => t && !/^[›»>/|·•-]+$/.test(t));
}

/** FAQ questions visible on the page: accordion buttons and <summary> elements whose text is a question. */
export function visibleFaqQuestions(htmlWithoutScripts) {
  return [
    ...[...htmlWithoutScripts.matchAll(/<button[^>]*aria-expanded="[^"]*"[^>]*>([\s\S]*?)<\/button>/g)].map((m) => normalizeText(m[1])),
    ...[...htmlWithoutScripts.matchAll(/<summary[^>]*>([\s\S]*?)<\/summary>/g)].map((m) => normalizeText(m[1])),
  ].filter((q) => q.length > 8 && q.endsWith('?'));
}

const meta = (html, name) => (String(html).match(new RegExp(`<meta[^>]*name="${name}"[^>]*content="([^"]*)"`)) || [])[1] ?? null;
const canonicalOf = (html) => (String(html).match(/<link[^>]*rel="canonical"[^>]*href="([^"]*)"/) || [])[1] ?? null;

/**
 * Audits one page. Returns { path, errors: [{check, message}], warnings: [...], info }.
 *
 * Errors: invalid JSON; sitewide entity not defined exactly once; conflicting values for one @id; @id references
 * with no definition; more than one FAQPage; FAQ schema that differs from the visible FAQs (or visible FAQs with no
 * FAQPage); URLs on non-production hosts; more than one BreadcrumbList; generic or out-of-order breadcrumb items;
 * a BreadcrumbList that differs from the visible `<nav aria-label="Breadcrumb">` trail (or is missing for one);
 * Article types without headline or datePublished; canonical missing or off the production host.
 * Warnings: FAQ answers not in the server HTML (collapsed accordions may mount them only when opened); breadcrumb
 * that does not end at the canonical URL; Article without image or publisher logo (recommended, not required).
 */
export function auditPage({ path, status, html }) {
  const errors = [];
  const warnings = [];
  const err = (check, message) => errors.push({ check, message });
  const warn = (check, message) => warnings.push({ check, message });

  if (status !== 200) {
    err('status', `HTTP ${status}`);
    return { path, errors, warnings, info: {} };
  }

  const blocks = extractJsonLd(html);
  for (const b of blocks.filter((x) => x.error)) err('json', `block ${b.index} is not valid JSON: ${b.error}`);
  const nodes = topNodes(blocks);
  const objects = allObjects(blocks.filter((b) => !b.error).map((b) => b.data));

  // Definitions: objects with an @id and at least one property besides @id/@type/@context.
  const defs = new Map();
  for (const o of objects) {
    if (typeof o['@id'] !== 'string') continue;
    const props = Object.keys(o).filter((k) => !['@id', '@type', '@context'].includes(k));
    if (!props.length) continue;
    if (!defs.has(o['@id'])) defs.set(o['@id'], []);
    defs.get(o['@id']).push(o);
  }

  // Sitewide entities: exactly one full definition (with a name) of each.
  for (const id of SITEWIDE_IDS) {
    const full = (defs.get(id) || []).filter((o) => typeof o.name === 'string');
    if (full.length !== 1) err('sitewide', `${id} has ${full.length} full definitions (expected 1)`);
  }

  // Organization / LocalBusiness completeness (contact email, social profiles, opening hours).
  const orgDef = (defs.get(`${SITE_ORIGIN}/#organization`) || []).find((o) => typeof o.name === 'string');
  if (orgDef) {
    if (!orgDef.email) warn('org-detail', 'Organization has no email');
    if (!Array.isArray(orgDef.sameAs) || !orgDef.sameAs.length) warn('org-detail', 'Organization has no sameAs profiles');
  }
  const bizDef = (defs.get(`${SITE_ORIGIN}/#localbusiness`) || []).find((o) => typeof o.name === 'string');
  if (bizDef) {
    if (!bizDef.email) warn('org-detail', 'LocalBusiness has no email');
    const hours = [].concat(bizDef.openingHoursSpecification || []).filter(isObject);
    if (!hours.length) warn('org-detail', 'LocalBusiness has no openingHoursSpecification');
    for (const h of hours) {
      if (!h.opens || !h.closes || !Array.isArray(h.dayOfWeek) || !h.dayOfWeek.length) {
        err('hours', 'OpeningHoursSpecification is missing dayOfWeek, opens or closes');
      }
    }
  }

  // WebPage / subtype nodes: at most one top-level WebPage node per canonical page URL.
  const webPages = nodes.filter((n) => typesOf(n).some((t) => WEBPAGE_TYPES.has(t)));
  const webPageUrls = new Map();
  for (const wp of webPages) {
    if (typeof wp.url !== 'string') continue;
    const key = wp.url.replace(/\/+$/, '') || SITE_ORIGIN;
    webPageUrls.set(key, (webPageUrls.get(key) || 0) + 1);
  }
  for (const [u, count] of webPageUrls) {
    if (count > 1) err('webpage', `${count} WebPage nodes describe ${u} (expected at most 1)`);
  }

  // Top-level Service nodes: at most one primary Service node per page URL (sub-services belong inside hasOfferCatalog).
  const topServices = nodes.filter((n) => typesOf(n).includes('Service'));
  const serviceUrls = new Map();
  for (const svc of topServices) {
    const rawUrl = typeof svc.url === 'string' ? svc.url : typeof svc['@id'] === 'string' ? svc['@id'].split('#')[0] : '';
    if (!rawUrl) continue;
    const key = rawUrl.replace(/\/+$/, '') || SITE_ORIGIN;
    serviceUrls.set(key, (serviceUrls.get(key) || 0) + 1);
  }
  for (const [u, count] of serviceUrls) {
    if (count > 1) err('service', `${count} top-level Service nodes describe ${u} (expected at most 1)`);
  }

  // Conflicting values for the same @id (same key, different value).
  for (const [id, list] of defs) {
    const seen = new Map();
    for (const o of list) {
      for (const [k, v] of Object.entries(o)) {
        if (k === '@context') continue;
        const json = JSON.stringify(v);
        if (seen.has(k) && seen.get(k) !== json) err('conflict', `${id} has conflicting values for "${k}"`);
        seen.set(k, json);
      }
    }
  }

  // Every @id reference must resolve to a definition on the page.
  const refs = new Set(objects.filter((o) => typeof o['@id'] === 'string').map((o) => o['@id']));
  for (const id of refs) if (!defs.has(id)) err('reference', `@id ${id} is referenced but not defined`);

  // URLs only on production hosts (`@context` and external `sameAs` profiles excepted).
  for (const [key, value] of allStrings(blocks.filter((b) => !b.error).map((b) => b.data))) {
    if (key === '@context' || key === 'sameAs' || !/^https?:\/\//i.test(value)) continue;
    let host;
    try {
      host = new URL(value).host;
    } catch {
      err('url', `invalid URL in "${key}": ${value}`);
      continue;
    }
    if (!ALLOWED_HOSTS.has(host)) err('url', `non-production host in "${key}": ${value}`);
  }

  // FAQ: one FAQPage at most, matching the visible FAQs.
  const main = String(html).replace(/<script[\s\S]*?<\/script>/g, ' ');
  const visibleText = normalizeText(main);
  const visibleQs = visibleFaqQuestions(main);
  const faqPages = nodes.filter((n) => typesOf(n).includes('FAQPage'));
  if (faqPages.length > 1) err('faq', `${faqPages.length} FAQPage nodes (expected at most 1)`);
  const schemaQs = faqPages.flatMap((n) => [].concat(n.mainEntity || [])).map((q) => ({ q: normalizeText(q?.name), a: normalizeText(q?.acceptedAnswer?.text) }));
  if (visibleQs.length && !faqPages.length) err('faq', `${visibleQs.length} visible FAQs but no FAQPage`);
  if (faqPages.length && !visibleQs.length && !schemaQs.every((s) => visibleText.includes(s.q))) err('faq', 'FAQPage present but its questions are not on the page');
  // A visible question may carry a label inside its button (e.g. "Q 1"), so containment counts as a match.
  const sameQuestion = (v, q) => Boolean(q) && (v === q || v.includes(q) || q.includes(v));
  for (const s of schemaQs) if (!visibleQs.some((v) => sameQuestion(v, s.q)) && !visibleText.includes(s.q)) err('faq', `schema question not on the page: "${s.q.slice(0, 80)}"`);
  if (faqPages.length) for (const v of visibleQs) if (!schemaQs.some((s) => sameQuestion(v, s.q))) err('faq', `visible question missing from the schema: "${v.slice(0, 80)}"`);
  const hiddenAnswers = schemaQs.filter((s) => s.a && !visibleText.includes(s.a)).length;
  if (hiddenAnswers) warn('faq-answer', `${hiddenAnswers}/${schemaQs.length} FAQ answers are not in the server HTML`);

  // Breadcrumbs: one top-level list, no nested BreadcrumbList duplicates, sequential positions, descriptive names, production URLs.
  const canonical = canonicalOf(html);
  const topSet = new Set(nodes);
  const nestedCrumbs = objects.filter((o) => !topSet.has(o) && typesOf(o).includes('BreadcrumbList'));
  if (nestedCrumbs.length) {
    err('breadcrumb', `${nestedCrumbs.length} nested BreadcrumbList object(s) found inside other nodes (reference the top-level @id instead)`);
  }
  const crumbs = nodes.filter((n) => typesOf(n).includes('BreadcrumbList'));
  if (crumbs.length > 1) err('breadcrumb', `${crumbs.length} BreadcrumbList nodes (expected at most 1)`);
  const visibleTrail = visibleBreadcrumb(main);
  if (visibleTrail && visibleTrail.length > 1) {
    if (!crumbs.length) err('breadcrumb', `visible breadcrumb (${visibleTrail.join(' › ')}) has no BreadcrumbList`);
    else {
      const schemaTrail = [].concat(crumbs[0].itemListElement || []).map((i) => normalizeText(i?.name));
      if (schemaTrail.join(' › ') !== visibleTrail.join(' › ')) {
        err('breadcrumb', `BreadcrumbList (${schemaTrail.join(' › ')}) differs from the visible breadcrumb (${visibleTrail.join(' › ')})`);
      }
    }
  }
  for (const list of crumbs) {
    const items = [].concat(list.itemListElement || []);
    items.forEach((item, i) => {
      if (item?.position !== i + 1) err('breadcrumb', `item ${i + 1} has position ${item?.position}`);
      const name = String(item?.name ?? '').trim();
      if (GENERIC_BREADCRUMB_NAMES.has(name.toLowerCase())) err('breadcrumb', `item ${i + 1} has a generic name "${name}"`);
      const url = typeof item?.item === 'string' ? item.item : item?.item?.['@id'];
      if (i < items.length - 1 && !url) err('breadcrumb', `item ${i + 1} ("${name}") has no URL`);
    });
    const last = items[items.length - 1];
    const lastUrl = typeof last?.item === 'string' ? last.item : last?.item?.['@id'];
    if (canonical && lastUrl && lastUrl !== canonical) warn('breadcrumb-end', `breadcrumb ends at ${lastUrl}, canonical is ${canonical}`);
  }

  // Articles: headline and date are errors when missing; image and publisher logo are recommended by Google, so
  // their absence is a warning (some posts have no image in WordPress).
  for (const n of nodes.filter((x) => typesOf(x).some((t) => ARTICLE_TYPES.has(t)))) {
    if (!n.headline) err('article', 'article has no headline');
    if (!n.datePublished) err('article', 'article has no datePublished');
    if (!n.image) warn('article-image', 'article has no image');
    const pub = isObject(n.publisher) ? n.publisher : null;
    const pubNode = pub && pub['@id'] ? (defs.get(pub['@id']) || []).find((o) => o.logo) || (pub.logo ? pub : null) : pub;
    if (!pubNode || !pubNode.logo) warn('article-logo', 'article publisher has no logo');
  }

  // Canonical on the production host.
  if (!canonical) err('canonical', 'no canonical link');
  else if (!canonical.startsWith(`${SITE_ORIGIN}/`) && canonical !== SITE_ORIGIN) err('canonical', `canonical off the production host: ${canonical}`);

  return {
    path,
    errors,
    warnings,
    info: {
      blocks: blocks.length,
      types: [...new Set(nodes.flatMap(typesOf))].sort(),
      faqQuestions: schemaQs.length,
      visibleFaqs: visibleQs.length,
      robots: meta(html, 'robots'),
      canonical,
    },
  };
}
