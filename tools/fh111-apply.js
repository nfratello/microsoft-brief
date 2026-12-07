#!/usr/bin/env node
/* tools/fh111-apply.js — FH111: wire assets/js/analytics.js + page tags +
 * footer privacy line across every real page in this repo.
 *
 * Idempotent / re-runnable: each insertion checks for its own marker before
 * writing, so running this twice is a safe no-op on already-tagged files.
 *
 * Usage:
 *   node tools/fh111-apply.js --dry      (report only, no writes)
 *   node tools/fh111-apply.js            (apply for real)
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DRY = process.argv.includes('--dry');

const SKIP_DIRS = new Set(['tools', '_restyle_screens', 'node_modules', '.git', 'preview']);

/* preview/*.html are email-render templates (noindex, <base target="_blank">,
 * no share-line.js, not a real browsable page) — excluded via SKIP_DIRS. */

function walk(dir, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walk(full, out);
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      out.push(full);
    }
  }
  return out;
}

const INDUSTRY_FOLDERS = new Set([
  'defense', 'energy', 'federal', 'financial-services', 'healthcare', 'high-tech',
  'hospitality', 'manufacturing', 'professional-services', 'retail',
  'state-local-edu', 'telecom-media',
]);

const ISSUE_SLUG_ALIAS = {
  'hospitality-travel': 'hospitality',
  'manufacturing-mobility': 'manufacturing',
  'all-industries': 'none',
};

function classify(relPath) {
  const parts = relPath.split(path.sep);
  const file = parts[parts.length - 1];

  if (relPath === 'index.html') return { site: 'brief', industry: 'none', pageType: 'home' };
  if (relPath === path.join('brief', 'index.html')) return { site: 'brief', industry: 'none', pageType: 'other' };
  if (relPath === path.join('brief', 'latest', 'index.html')) return { site: 'brief', industry: 'none', pageType: 'edition' };

  if (parts[0] === 'coach') {
    if (file === 'index.html') return { site: 'coach', industry: 'none', pageType: 'home' };
    return { site: 'coach', industry: 'none', pageType: 'other' }; // week-01.html, week-02.html, ...
  }

  if (parts[0] === 'executive') {
    return { site: 'brief', industry: 'executive', pageType: 'edition' };
  }

  if (INDUSTRY_FOLDERS.has(parts[0])) {
    return { site: 'brief', industry: parts[0], pageType: 'edition' };
  }

  if (parts[0] === 'issues') {
    if (file === 'index.html') return { site: 'brief', industry: 'none', pageType: 'other' };
    const base = file.replace(/\.html$/, '');
    const m = /^\d{4}-\d{2}-\d{2}-(.+)$/.exec(base);
    let rest = m ? m[1] : base;
    rest = rest.replace(/-week-in-review$/, '').replace(/-executive$/, '').replace(/-\d{3}$/, '');
    const industry = ISSUE_SLUG_ALIAS[rest] || rest;
    return { site: 'brief', industry, pageType: 'issue' };
  }

  // events/, products/, welcome/, stories/, go/, sources/ and anything else.
  return { site: 'brief', industry: 'none', pageType: 'other' };
}

function relDepthPrefix(relPath) {
  const depth = relPath.split(path.sep).length - 1; // folders to climb from this file to repo root
  return depth > 0 ? '../'.repeat(depth) : '';
}

function applyToFile(full, relPath) {
  let html = fs.readFileSync(full, 'utf8');
  let changed = false;
  const report = { file: relPath, tagged: false, scriptAdded: false, footerAdded: false, skipped: null };

  // Skip email-render templates that slipped through (defensive, mirrors the
  // preview/ exclusion): noindex robots meta + no existing share-line.js tag.
  if (/name="robots"\s+content="noindex"|content="noindex"\s+name="robots"/.test(html) && !/share-line\.js/.test(html)) {
    report.skipped = 'noindex email-render template';
    return report;
  }

  const { site, industry, pageType } = classify(relPath);
  const prefix = relDepthPrefix(relPath);
  const scriptTag = `<script src="${prefix}assets/js/analytics.js" async></script>`;

  // 1) data-site / data-industry / data-page-type on <html>.
  if (!/data-page-type=/.test(html)) {
    html = html.replace(/<html([^>]*)>/, (m, attrs) => {
      changed = true;
      report.tagged = true;
      return `<html${attrs} data-site="${site}" data-industry="${industry}" data-page-type="${pageType}">`;
    });
  }

  // 2) <script src=".../assets/js/analytics.js" async> in <head>, right
  //    before </head> (after the frontier-style.css link in practice).
  if (!/assets\/js\/analytics\.js/.test(html)) {
    if (/<\/head>/.test(html)) {
      html = html.replace(/<\/head>/, `${scriptTag}</head>`);
      changed = true;
      report.scriptAdded = true;
    }
  }

  // 3) Footer privacy line — insert once, right before the closing </footer>,
  //    or right before the trailing <script defer src=".../share-line.js">
  //    if there is no <footer> element at all on this page.
  const PRIVACY_LINE =
    '<p class="clarity-note" style="font-size:12px;color:#6b7280;margin:8px 0 0">This site uses Microsoft Clarity to understand how pages are used. <a href="https://privacy.microsoft.com/privacystatement">Privacy statement</a>.</p>';
  if (!/clarity-note/.test(html)) {
    if (/<\/footer>/.test(html)) {
      html = html.replace(/<\/footer>/, `${PRIVACY_LINE}</footer>`);
      changed = true;
      report.footerAdded = true;
    } else if (/<script defer="" src="[^"]*share-line\.js"><\/script>/.test(html)) {
      html = html.replace(/<script defer="" src="([^"]*share-line\.js)"><\/script>/, `${PRIVACY_LINE}<script defer="" src="$1"></script>`);
      changed = true;
      report.footerAdded = true;
    }
  }

  if (changed && !DRY) fs.writeFileSync(full, html, 'utf8');
  return report;
}

const files = walk(ROOT, []);
const reports = [];
for (const full of files) {
  const relPath = path.relative(ROOT, full);
  reports.push(applyToFile(full, relPath));
}

const skipped = reports.filter((r) => r.skipped);
const tagged = reports.filter((r) => r.tagged);
const scripted = reports.filter((r) => r.scriptAdded);
const footered = reports.filter((r) => r.footerAdded);
const untouched = reports.filter((r) => !r.skipped && !r.tagged && !r.scriptAdded && !r.footerAdded);

console.log(`${DRY ? '[DRY RUN] ' : ''}Processed ${reports.length} HTML file(s).`);
console.log(`  data-* attrs added: ${tagged.length}`);
console.log(`  analytics.js tag added: ${scripted.length}`);
console.log(`  footer privacy line added: ${footered.length}`);
console.log(`  skipped (email templates): ${skipped.length}`);
console.log(`  already up to date / no-op: ${untouched.length}`);
if (skipped.length) {
  console.log('\nSkipped files:');
  skipped.forEach((r) => console.log(`  ${r.file} (${r.skipped})`));
}
if (untouched.length && untouched.length < 20) {
  console.log('\nUntouched files (already tagged, or no <head>/<footer> match):');
  untouched.forEach((r) => console.log(`  ${r.file}`));
}
