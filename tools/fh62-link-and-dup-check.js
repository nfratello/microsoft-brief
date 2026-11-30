// FH62 step 6: verify every local link/asset referenced on the 14 new pages
// resolves to an existing file in the repo (proxy for "every link opens").
// Also checks for literal duplicate <img src> within a single page (B4).
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const pages = [
  'issues/2026-12-01-all-industries-004.html', 'issues/2026-12-01-defense-004.html',
  'issues/2026-12-01-energy-004.html', 'issues/2026-12-01-executive-003.html',
  'issues/2026-12-01-federal-004.html', 'issues/2026-12-01-financial-services-004.html',
  'issues/2026-12-01-healthcare-004.html', 'issues/2026-12-01-high-tech-004.html',
  'issues/2026-12-01-hospitality-004.html', 'issues/2026-12-01-manufacturing-004.html',
  'issues/2026-12-01-professional-services-004.html', 'issues/2026-12-01-retail-004.html',
  'issues/2026-12-01-state-local-edu-004.html', 'issues/2026-12-01-telecom-media-004.html',
];

let brokenTotal = 0;
let dupTotal = 0;
for (const rel of pages) {
  const p = path.join(ROOT, rel);
  const html = fs.readFileSync(p, 'utf8');
  const dir = path.dirname(p);

  // Collect local (non-http, non-anchor, non-mailto) href/src attributes.
  const attrs = [...html.matchAll(/\s(?:href|src)="([^"]+)"/g)].map(m => m[1]);
  const broken = [];
  for (const a of attrs) {
    if (/^(https?:)?\/\//.test(a) || a.startsWith('#') || a.startsWith('mailto:') || a.startsWith('tel:') || a.startsWith('data:')) continue;
    const clean = a.split('#')[0].split('?')[0];
    if (!clean) continue;
    const resolved = path.resolve(dir, clean);
    if (!fs.existsSync(resolved)) broken.push(a);
  }
  if (broken.length) {
    console.log(`${rel}: BROKEN LINKS -> ${broken.join(', ')}`);
    brokenTotal += broken.length;
  }

  // Duplicate <img src> within the same page.
  const imgSrcs = [...html.matchAll(/<img[^>]+src="([^"]+)"/g)].map(m => m[1]);
  const seen = new Map();
  for (const s of imgSrcs) seen.set(s, (seen.get(s) || 0) + 1);
  const dups = [...seen.entries()].filter(([, c]) => c > 1);
  if (dups.length) {
    console.log(`${rel}: DUPLICATE IMG SRC -> ${dups.map(([s, c]) => `${s} x${c}`).join(', ')}`);
    dupTotal += dups.length;
  }
}
console.log(`\nBroken local links: ${brokenTotal}. Duplicate-image-within-page cases: ${dupTotal}.`);
