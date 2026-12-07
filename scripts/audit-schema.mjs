#!/usr/bin/env node
/**
 * Schema (JSON-LD) audit of the rendered site. Read-only: GET requests only.
 *
 *   node scripts/audit-schema.mjs [--base http://localhost:3000] [--previews] [--json report.json] [--route /path ...]
 *
 * Routes: every URL in <base>/sitemap.xml (fetched from the base, whatever host the sitemap names), every blog category
 * page linked from an audited page (e.g. a post's breadcrumb), and with --previews the `app/*-new` preview routes.
 * --route audits only the given paths.
 * Checks are in scripts/schema-audit/checks.mjs. Exits with 1 when any page has an error.
 */
import fs from 'node:fs';
import path from 'node:path';
import { auditPage } from './schema-audit/checks.mjs';

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const BASE = opt('--base', 'http://localhost:3000').replace(/\/$/, '');
const JSON_OUT = opt('--json', null);
const CONCURRENCY = Number(opt('--concurrency', '3'));
const TIMEOUT_MS = Number(opt('--timeout', '300000'));
const onlyRoutes = args.flatMap((a, i) => (args[i - 1] === '--route' ? [a] : []));

async function get(pathname) {
  const res = await fetch(BASE + pathname, { redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT_MS) });
  return { status: res.status, html: await res.text() };
}

async function discoverRoutes() {
  if (onlyRoutes.length) return onlyRoutes;
  const routes = new Set();
  const { status, html: xml } = await get('/sitemap.xml');
  if (status !== 200) throw new Error(`sitemap.xml returned HTTP ${status}`);
  for (const [, loc] of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) routes.add(new URL(loc.trim()).pathname);
  if (args.includes('--previews')) {
    for (const dir of fs.readdirSync(path.resolve('app'))) if (dir.endsWith('-new')) routes.add(`/${dir}`);
  }
  return [...routes];
}

async function main() {
  const routes = await discoverRoutes();
  console.log(`Auditing ${routes.length} routes (plus linked blog categories) on ${BASE} ...`);
  const results = [];
  const queued = new Set(routes);
  let next = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (next < routes.length) {
        const route = routes[next++];
        try {
          const page = await get(route);
          results.push(auditPage({ path: route, ...page }));
          // Blog category pages are not in the sitemap: queue the ones this page links to.
          if (!onlyRoutes.length) {
            for (const [, href] of page.html.matchAll(/href="(\/blogs\/category\/[a-z0-9-]+)\/?"/g)) {
              if (!queued.has(href)) {
                queued.add(href);
                routes.push(href);
              }
            }
          }
        } catch (e) {
          results.push({ path: route, errors: [{ check: 'fetch', message: e.message }], warnings: [], info: {} });
        }
      }
    }),
  );
  results.sort((a, b) => a.path.localeCompare(b.path));

  const failed = results.filter((r) => r.errors.length);
  const byCheck = {};
  for (const r of results) for (const e of r.errors) (byCheck[e.check] ??= new Set()).add(r.path);
  const warnByCheck = {};
  for (const r of results) for (const w of r.warnings) (warnByCheck[w.check] ??= new Set()).add(r.path);

  console.log(`\nPages: ${results.length}   passed: ${results.length - failed.length}   with errors: ${failed.length}`);
  for (const [check, pages] of Object.entries(byCheck)) console.log(`  error   ${check.padEnd(14)} ${pages.size} pages`);
  for (const [check, pages] of Object.entries(warnByCheck)) console.log(`  warning ${check.padEnd(14)} ${pages.size} pages`);
  for (const r of failed) {
    console.log(`\n${r.path}`);
    for (const e of r.errors.slice(0, 8)) console.log(`  ✖ [${e.check}] ${e.message}`);
    if (r.errors.length > 8) console.log(`  … ${r.errors.length - 8} more`);
  }
  const robots = {};
  for (const r of results) robots[r.info.robots ?? 'none'] = (robots[r.info.robots ?? 'none'] || 0) + 1;
  console.log('\nRobots meta:', JSON.stringify(robots));

  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(results, null, 1));
  process.exitCode = failed.length ? 1 : 0;
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 2;
});
