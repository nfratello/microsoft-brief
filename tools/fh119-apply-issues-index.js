// FH119 step: replace ONLY the `const ISSUES=[...]` array literal and the
// `<div class="stats">...</div>` block in issues/index.html with the
// patch-provided replacements (84 issues, 13 editions, 4 Executive). Header,
// footer and all scripts are left completely untouched (bracket-aware
// string-slice replacement for the array, exact div match for stats).
// Adapted from tools/fh62-apply-issues-index.js for the Issue No. 5 patch.
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const indexPath = path.join(ROOT, 'issues', 'index.html');

const newIssuesArr = JSON.parse(fs.readFileSync(
  'C:/Users/nifra/AppData/Local/Temp/FH119_extract/merge/issues-index-ISSUES.json', 'utf8'
));
const newStatsHtml = fs.readFileSync(
  'C:/Users/nifra/AppData/Local/Temp/FH119_extract/merge/issues-index-stats.html', 'utf8'
).trim();

let html = fs.readFileSync(indexPath, 'utf8');

// 1) Find exact bounds of `const ISSUES=[...]` via bracket/string-aware scan.
const marker = 'const ISSUES=';
const startIdx = html.indexOf(marker);
if (startIdx === -1) throw new Error('const ISSUES= marker not found');
const arrStart = startIdx + marker.length;
if (html[arrStart] !== '[') throw new Error('expected [ at arrStart, got ' + html[arrStart]);

let depth = 0;
let i = arrStart;
let inStr = false;
let strCh = '';
for (; i < html.length; i++) {
  const ch = html[i];
  if (inStr) {
    if (ch === '\\') { i++; continue; }
    if (ch === strCh) inStr = false;
    continue;
  }
  if (ch === '"' || ch === "'") { inStr = true; strCh = ch; continue; }
  if (ch === '[' || ch === '{') depth++;
  else if (ch === ']' || ch === '}') {
    depth--;
    if (depth === 0) { i++; break; }
  }
}
const arrEnd = i;
const oldArrText = html.slice(arrStart, arrEnd);
const oldParsed = JSON.parse(oldArrText);
console.log('existing ISSUES array entries:', oldParsed.length);

html = html.slice(0, arrStart) + JSON.stringify(newIssuesArr) + html.slice(arrEnd);

// 2) Replace the .stats div (exact match of the live block only).
const statsRe = /<div class="stats">.*?<\/div>/s;
if (!statsRe.test(html)) throw new Error('stats div not found');
html = html.replace(statsRe, newStatsHtml);

fs.writeFileSync(indexPath, html, 'utf8');
console.log('ISSUES array entries now:', newIssuesArr.length);
console.log('stats replaced with:', newStatsHtml);
