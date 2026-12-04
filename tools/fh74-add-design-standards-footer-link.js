#!/usr/bin/env node
// FH74: add a "Design standards" footer link (https://aka.ms/FrontierDesignStandards,
// new tab) right after whatever existing footer link each page already uses, across
// every Microsoft Brief page that carries a footer or footer-equivalent note.
//
// Four footer templates exist in this repo (discovered by inspection):
//  A. <footer class="wrap">...<a href="https://privacy.microsoft.com/privacystatement">Privacy</a></footer>
//     (site section root pages — industry/executive/products/sources/stories/issues index)
//  B. <footer class="ft"><div class="wrap">...<a href="{path}brief/#built">How it's built</a></div></footer>
//     (home page + "latest"/"ignite" recap pages)
//  C. Email-style issue/preview/coach-week pages: a styled Privacy link with no
//     surrounding <footer> tag (table-based, email-client-safe markup).
//  D. brief/index.html's own unique footer ("Connect on LinkedIn", no Privacy link).
//
// Pages with no footer or footer-equivalent note at all (go/, welcome/, preview/index.html —
// pure utility/redirect stubs) are intentionally skipped; see Scout_Report_FH74.md.
'use strict';
const fs = require('fs');
const { listHtmlFiles, REPO_ROOT } = require('./lib.js');

const LINK = '<a href="https://aka.ms/FrontierDesignStandards" target="_blank" rel="noopener">Design standards</a>';

const PATTERNS = [
  {
    name: 'A: plain Privacy link (footer class="wrap")',
    re: /<a href="https:\/\/privacy\.microsoft\.com\/privacystatement">Privacy<\/a>/,
    replace: (m) => m + ' \u00b7 ' + LINK,
  },
  {
    name: 'B: "How it\'s built" link (footer class="ft")',
    re: /<a href="([^"]*brief\/#built)">How it's built<\/a>/,
    replace: (m) => m + ' \u00b7 ' + LINK,
  },
  {
    name: 'C: styled Privacy link (email-style pages: issues, preview, coach weeks)',
    re: /<a href="https:\/\/privacy\.microsoft\.com\/privacystatement" style="([^"]*)">Privacy<\/a>/,
    replace: (m, style) =>
      m + ' \u00b7 <a href="https://aka.ms/FrontierDesignStandards" target="_blank" rel="noopener" style="' + style + '">Design standards</a>',
  },
];

const changed = [];
const skipped = [];

for (const file of listHtmlFiles(REPO_ROOT)) {
  const rel = file.slice(REPO_ROOT.length + 1).replace(/\\/g, '/');
  // brief/index.html and the 5 footer-less pages (coach/index.html, events/*) are
  // handled as hand-edited special cases (see Scout_Report_FH74.md); skip them here.
  if (rel === 'brief/index.html') continue;
  if (rel === 'coach/index.html') continue;
  if (rel.startsWith('events/') && !rel.includes('ignite/recap')) continue;
  if (rel === 'go/index.html' || rel === 'welcome/index.html' || rel === 'preview/index.html') continue;

  let html = fs.readFileSync(file, 'utf8');
  if (html.includes('aka.ms/FrontierDesignStandards')) { skipped.push(rel + ' (already applied)'); continue; }

  let matched = false;
  for (const p of PATTERNS) {
    if (p.re.test(html)) {
      html = html.replace(p.re, p.replace);
      matched = true;
      break;
    }
  }
  if (matched) {
    fs.writeFileSync(file, html);
    changed.push(rel);
  } else {
    skipped.push(rel + ' (no matching footer pattern found)');
  }
}

console.log('Changed (' + changed.length + '):\n' + changed.map((f) => ' - ' + f).join('\n'));
console.log('\nSkipped (' + skipped.length + '):\n' + skipped.map((f) => ' - ' + f).join('\n'));
