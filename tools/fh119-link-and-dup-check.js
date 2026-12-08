// FH119 step: verify every local link/asset referenced on the 14 new Issue
// No. 5 / Executive No. 4 pages resolves to an existing file in the repo
// (proxy for "every link opens"). Also checks for literal duplicate <img src>
// within a single page (B4). Adapted from tools/fh62-link-and-dup-check.js.
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const pages = [
  'issues/2026-12-09-all-industries-005.html', 'issues/2026-12-09-defense-005.html',
  'issues/2026-12-09-energy-005.html', 'issues/2026-12-09-executive-004.html',
  'issues/2026-12-09-federal-005.html', 'issues/2026-12-09-financial-services-005.html',
  'issues/2026-12-09-healthcare-005.html', 'issues/2026-12-09-high-tech-005.html',
  'issues/2026-12-09-hospitality-005.html', 'issues/2026-12-09-manufacturing-005.html',
  'issues/2026-12-09-professional-services-005.html', 'issues/2026-12-09-retail-005.html',
  'issues/2026-12-09-state-local-edu-005.html', 'issues/2026-12-09-telecom-media-005.html',
];

let brokenTotal = 0;
let dupTotal = 0;
for (const rel of pages) {
  const p = path.join(ROOT, rel);
  const html = fs.readFileSync(p, 'utf8');
  const dir = path.dirname(p);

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
