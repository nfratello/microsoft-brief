// FH119 step: the new /latest/ pages from the Issue No. 5 patch were generated
// by the sender's build pipeline from an older page template and shipped with
// the pre-shared-header nav ("Customer stories" / "How it's built", no
// "Becoming Frontier"/"The Hub"/"The Coach"), and dropped the frontier-style.css
// link, analytics.js and share-line.js script references entirely. Restores the
// exact current header/css-link/analytics/share-line blocks from each page's own
// pre-patch (git HEAD) version — which passed header-check before this publish —
// onto the new patched body content, so only the header/script scaffolding is
// replaced and all of the new Issue No. 5 copy/links/images stay untouched.
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');

const LATEST_PAGES = [
  'brief/latest/index.html', 'defense/latest/index.html', 'energy/latest/index.html',
  'executive/latest/index.html', 'federal/latest/index.html', 'financial-services/latest/index.html',
  'healthcare/latest/index.html', 'high-tech/latest/index.html', 'hospitality/latest/index.html',
  'manufacturing/latest/index.html', 'professional-services/latest/index.html', 'retail/latest/index.html',
  'state-local-edu/latest/index.html', 'telecom-media/latest/index.html',
];

const LINK_RE = /<link[^>]*href="[^"]*frontier-style\.css"[^>]*\/?>/;
const ANALYTICS_RE = /<script[^>]*src="[^"]*assets\/js\/analytics\.js"[^>]*><\/script>/;
const HEADER_RE = /<header[^>]*class="gh"[^>]*>[\s\S]*?<\/header>/;
const SHARE_SCRIPT_RE = /<script[^>]*src="[^"]*assets\/js\/share-line\.js"[^>]*><\/script>/;

let fixed = 0, skipped = 0;
for (const rel of LATEST_PAGES) {
  const p = path.join(ROOT, rel);
  const oldHtml = execFileSync('git', ['show', `HEAD:${rel.replace(/\\/g, '/')}`], { cwd: ROOT, encoding: 'utf8' });
  let html = fs.readFileSync(p, 'utf8');
  const before = html;

  const oldLink = oldHtml.match(LINK_RE);
  const oldAnalytics = oldHtml.match(ANALYTICS_RE);
  const oldHeader = oldHtml.match(HEADER_RE);
  const oldShare = oldHtml.match(SHARE_SCRIPT_RE);
  if (!oldLink || !oldAnalytics || !oldHeader || !oldShare) {
    throw new Error(`${rel}: pre-patch HEAD version is missing an expected block (link/analytics/header/share)`);
  }

  if (LINK_RE.test(html)) html = html.replace(LINK_RE, oldLink[0]);
  else html = html.replace('</head>', `${oldLink[0]}</head>`);

  if (ANALYTICS_RE.test(html)) html = html.replace(ANALYTICS_RE, oldAnalytics[0]);
  else html = html.replace('</head>', `${oldAnalytics[0]}</head>`);

  if (HEADER_RE.test(html)) html = html.replace(HEADER_RE, oldHeader[0]);
  else html = html.replace(/(<body[^>]*>)/, `$1${oldHeader[0]}`);

  if (SHARE_SCRIPT_RE.test(html)) html = html.replace(SHARE_SCRIPT_RE, oldShare[0]);
  else html = html.replace('</body></html>', `${oldShare[0]}</body></html>`);

  if (html !== before) {
    fs.writeFileSync(p, html, 'utf8');
    fixed++;
    console.log('fixed', rel);
  } else {
    skipped++;
    console.log('already ok', rel);
  }
}
console.log(`\n${fixed} fixed, ${skipped} already ok.`);
