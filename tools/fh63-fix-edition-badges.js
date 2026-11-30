// FH63 Part A: restore the pre-FH62 edition-card badge markup across the
// 12 industry pages. FH62's new editions-section patch generated
// `.bcind` badges with the `title`/`aria-label` attributes missing and the
// display text unwrapped (a raw text node instead of `<span class="bcit">`).
// Root cause: `.bcind>:last-child` CSS (meant to ellipsis-truncate the
// `.bcit` text span) instead matches `.bci` (the icon circle) when it is
// the only element child, overriding `.bci`'s own
// `display:grid;place-items:center` icon-centering with
// `display:inline-block`, pushing the emoji to the top-left.
// Fix: wrap the display text back in `<span class="bcit">` (short edition
// name, from scripts/edition-names.js, the single canonical map) and add
// back `title`/`aria-label` (full edition name) on the outer `.bcind`.
'use strict';
const fs = require('fs');
const path = require('path');
const { shortName } = require('../scripts/edition-names');

const industries = [
  'defense', 'energy', 'federal', 'financial-services', 'healthcare',
  'high-tech', 'hospitality', 'manufacturing', 'professional-services',
  'retail', 'state-local-edu', 'telecom-media',
];

// decode the handful of HTML entities that appear in these long names
function decodeEntities(s) {
  return s.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
}
function encodeAttr(s) {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

// "All industries" (sentence case, as already used on these cards and in
// issues/index.html's ISSUES data) isn't a SHORT_NAME map key (the map has
// "All Industries") -- treat it as already-short, same as the map's intent.
function shortFor(fullDecoded) {
  if (fullDecoded === 'All industries') return 'All industries';
  return shortName(fullDecoded);
}

// Matches the broken pattern: <span class="bcind"><span class="bci">...
// </span>RAW TEXT</span> (no title/aria-label, no bcit wrapper). Already-
// fixed badges (with a title attribute) won't match this and are skipped.
const badgeRe = /<span class="bcind"><span class="bci"><span data-fi="([^"]+)" aria-hidden="true">([^<]*)<\/span><\/span>([^<]*)<\/span>/g;

let totalBadges = 0;
let totalFiles = 0;

for (const ind of industries) {
  const file = path.join(__dirname, '..', ind, 'index.html');
  const html = fs.readFileSync(file, 'utf8');
  let count = 0;
  const next = html.replace(badgeRe, (whole, fi, em, rawText) => {
    count++;
    const fullDecoded = decodeEntities(rawText);
    const full = encodeAttr(fullDecoded);
    const short = encodeAttr(shortFor(fullDecoded));
    return `<span class="bcind" title="${full}" aria-label="${full}"><span class="bci"><span data-fi="${fi}" aria-hidden="true">${em}</span></span><span class="bcit">${short}</span></span>`;
  });
  if (count > 0) {
    fs.writeFileSync(file, next, 'utf8');
  }
  totalFiles++;
  totalBadges += count;
  console.log(`${ind}: ${count} badge(s) fixed`);
}

console.log(`Done. Files checked: ${totalFiles}, badges fixed: ${totalBadges}`);
