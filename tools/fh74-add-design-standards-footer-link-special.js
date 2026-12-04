#!/usr/bin/env node
// FH74 follow-up: hand-apply the Design standards footer link to the 6 pages whose
// footer/footer-equivalent note didn't match the automated script's three regex
// patterns (fh74-add-design-standards-footer-link.js). Written as a script (not
// manual string edits) so the existing non-breaking spaces (U+00A0) inside
// "Copilot\u00A0Cowork" / "Power\u00A0Platform" are preserved byte-for-byte.
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const LINK = '<a href="https://aka.ms/FrontierDesignStandards" target="_blank" rel="noopener">Design standards</a>';
const LINK_STYLED = (style) =>
  '<a href="https://aka.ms/FrontierDesignStandards" target="_blank" rel="noopener" style="' + style + '">Design standards</a>';

const JOBS = [
  {
    file: 'brief/index.html',
    re: /(Made with Microsoft&nbsp;Copilot\u00A0Cowork \+ Power\u00A0Platform)(<\/p>)/,
    replace: (m, pre, close) => pre + ' \u00b7 ' + LINK_STYLED('color:#0067b8;') + close,
  },
  {
    file: 'coach/index.html',
    re: /(Made with Microsoft&nbsp;Copilot\u00A0Cowork \+ Power\u00A0Platform\.)(<\/p><\/div>)/,
    replace: (m, pre, close) => pre + ' ' + LINK + close,
  },
  {
    file: 'events/index.html',
    re: /(is made with Microsoft&nbsp;Copilot\u00A0Cowork and Power\u00A0Platform\.)(<\/p><\/div>)/,
    replace: (m, pre, close) => pre + ' ' + LINK + close,
  },
  {
    file: 'events/ignite/index.html',
    re: /(is made with Microsoft&nbsp;Copilot\u00A0Cowork and Power\u00A0Platform\.)(<\/p><\/div>)/,
    replace: (m, pre, close) => pre + ' ' + LINK + close,
  },
  {
    file: 'events/ppcc/index.html',
    re: /(is made with Microsoft&nbsp;Copilot\u00A0Cowork and Power\u00A0Platform\.)(<\/p><\/div>)/,
    replace: (m, pre, close) => pre + ' ' + LINK + close,
  },
  {
    file: 'events/convergence/index.html',
    re: /(is made with Microsoft&nbsp;Copilot\u00A0Cowork and Power\u00A0Platform\.)(<\/p><\/div>)/,
    replace: (m, pre, close) => pre + ' ' + LINK + close,
  },
];

for (const job of JOBS) {
  const full = path.join(ROOT, job.file);
  const html = fs.readFileSync(full, 'utf8');
  if (!job.re.test(html)) { console.error('NO MATCH: ' + job.file); continue; }
  const out = html.replace(job.re, job.replace);
  fs.writeFileSync(full, out);
  console.log('OK: ' + job.file);
}
