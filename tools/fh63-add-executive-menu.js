// FH63 Part B: add an "Executive" item to the shared Brief row-2 menu
// (<nav class="lb" aria-label="The Brief sections">) on every page that
// carries it, positioned between "Industry Editions" and "Events", linking
// to the page's own relative "executive/" path (derived from that same
// page's existing "Events" link so no path depth has to be guessed), and
// marked class="on" when the page itself lives under /executive/. Follows
// the fh50/fh53/fh56/fh62 one-time repair-script convention: find every
// occurrence of the shared block, patch it in place, nothing else touched.
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SKIP_DIRS = new Set(['node_modules', '.git', '.github', 'preview', '_restyle_screens']);

function walk(dir, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walk(path.join(dir, entry.name), out);
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

const files = walk(ROOT, []);
const navRe = /<nav class="lb" aria-label="The Brief sections">.*?<\/nav>/s;
const eventsHrefRe = /<a href="([^"]*)events\/">Events<\/a>/;
const editionsRe = /<a href="[^"]*#editions">Industry Editions<\/a>/;

let changed = 0;
let skippedNoNav = 0;
let skippedAlready = 0;

for (const file of files) {
  const html = fs.readFileSync(file, 'utf8');
  const navMatch = html.match(navRe);
  if (!navMatch) { skippedNoNav++; continue; }
  const nav = navMatch[0];

  if (/>Executive<\/a>/.test(nav)) { skippedAlready++; continue; }

  const evMatch = nav.match(eventsHrefRe);
  const edMatch = nav.match(editionsRe);
  if (!evMatch || !edMatch) {
    console.error(`SKIP (pattern mismatch): ${path.relative(ROOT, file)}`);
    continue;
  }
  const prefix = evMatch[1]; // same relative prefix as the Events link
  const isExecutivePage = path.relative(ROOT, file).split(path.sep).includes('executive');
  const execLink = `<a href="${prefix}executive/"${isExecutivePage ? ' class="on"' : ''}>Executive</a>`;

  const newNav = nav.replace(editionsRe, edMatch[0] + execLink);
  const newHtml = html.replace(navRe, newNav);
  fs.writeFileSync(file, newHtml, 'utf8');
  changed++;
}

console.log(`Updated: ${changed}`);
console.log(`No lb nav found (skipped): ${skippedNoNav}`);
console.log(`Already had Executive (skipped): ${skippedAlready}`);
