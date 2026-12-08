// FH119 (same Scout decision as FH53/FH62): update the `.pills` industry-filter
// counts in issues/index.html so the runtime-built filter dropdown stays
// numerically accurate after the merge. Counts against the patch's own
// long-form-named ISSUES array (the exact data this page's filter JS does
// `i.edition===ed` against), not issues.json. Does not touch header, footer
// or any <script> block.
'use strict';
const fs = require('fs');

const idx = JSON.parse(
  fs.readFileSync('C:/Users/nifra/AppData/Local/Temp/FH119_extract/merge/issues-index-ISSUES.json', 'utf8')
);
const byEd = {};
for (const e of idx) byEd[e.edition] = (byEd[e.edition] || 0) + 1;
const execCount = idx.filter((e) => e.exec).length;
const total = idx.length;

function decodeEntities(s) {
  return s.replace(/&amp;/g, '&');
}

let html = fs.readFileSync('issues/index.html', 'utf8');
const pillsStart = html.indexOf('<div class="pills"');
const pillsEnd = html.indexOf('</div>', pillsStart) + '</div>'.length;
let pillsHtml = html.slice(pillsStart, pillsEnd);

const buttonRe = /(<button class="pill[^"]*" type="button" data-ed="([^"]*)"[^>]*>.*?<span class="ct">)(\d+)(<\/span>)/g;
pillsHtml = pillsHtml.replace(buttonRe, (full, pre, dataEd, oldCt, post) => {
  const decoded = decodeEntities(dataEd);
  let newCt;
  if (decoded === '') newCt = total;
  else if (decoded === '__exec') newCt = execCount;
  else newCt = byEd[decoded];
  if (newCt === undefined) {
    console.log('WARNING: no count found for data-ed=', JSON.stringify(decoded), '- leaving unchanged');
    return full;
  }
  return pre + newCt + post;
});

html = html.slice(0, pillsStart) + pillsHtml + html.slice(pillsEnd);
fs.writeFileSync('issues/index.html', html, 'utf8');
console.log('byEd:', byEd, 'execCount:', execCount, 'total:', total);
