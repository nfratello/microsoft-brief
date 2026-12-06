// FH94 step 5: add the footer "Built with Copilot | aka.ms/<site> | Orchestrated by
// Nick Fratello" credit line to every real Brief/Coach web page (not emailed issues,
// not the weekly "latest"/"ignite" issue-preview pages, which keep their own footer).
// Reuses the EXACT fw-bar markup already present in each page's own header (so the
// copy-to-clipboard behavior is the same shared assets/js/share-line.js code, not a
// re-implementation) and appends the "Orchestrated by" line next to it, in the footer.
const fs = require('fs');

const files = [
  'index.html',
  'brief/index.html',
  'issues/index.html',
  'coach/index.html',
  'coach/week-01.html',
  'coach/week-02.html',
  'defense/index.html',
  'energy/index.html',
  'federal/index.html',
  'financial-services/index.html',
  'healthcare/index.html',
  'high-tech/index.html',
  'hospitality/index.html',
  'manufacturing/index.html',
  'professional-services/index.html',
  'retail/index.html',
  'state-local-edu/index.html',
  'telecom-media/index.html',
  'executive/index.html',
  'products/azure/index.html',
  'products/copilot/index.html',
  'products/copilot-studio/index.html',
  'products/dynamics-365/index.html',
  'products/power-platform/index.html',
  'products/security/index.html',
  'sources/index.html',
  'stories/index.html',
  'events/index.html',
  'events/convergence/index.html',
  'events/ppcc/index.html',
  'go/index.html',
  'welcome/index.html',
];

let changed = 0, skipped = 0;
for (const rel of files) {
  if (!fs.existsSync(rel)) { console.log('MISSING FILE:', rel); skipped++; continue; }
  const html = fs.readFileSync(rel, 'utf8');
  if (html.indexOf('Orchestrated by') !== -1) { console.log('already has credit:', rel); continue; }

  // Grab the header's own fw-bar block verbatim (first one, inside <header>).
  const headerMatch = html.match(/<header[\s\S]*?<\/header>/);
  if (!headerMatch) { console.log('NO HEADER:', rel); skipped++; continue; }
  const fwBarMatch = headerMatch[0].match(/<span class="fw-bar">[\s\S]*?<\/button><\/span>/);
  if (!fwBarMatch) { console.log('NO fw-bar IN HEADER:', rel); skipped++; continue; }
  const fwBar = fwBarMatch[0];
  const credit = fwBar.replace(
    /<\/button><\/span>$/,
    '</button><span aria-hidden="true" class="fwdiv"></span><span class="fwt">Orchestrated by <a href="https://linkedin.com/in/nickfratello" rel="noopener" target="_blank">Nick Fratello</a></span></span>'
  );

  let newHtml;
  const footerMatch = html.match(/<footer[\s\S]*?<\/footer>/);
  if (footerMatch) {
    const newFooter = footerMatch[0].replace('</footer>', '<p class="fw-credit">' + credit + '</p></footer>');
    newHtml = html.replace(footerMatch[0], newFooter);
  } else {
    // coach pages: no <footer> tag, use the trailing <p class="note">...</p> as the anchor.
    const noteMatch = html.match(/<p class="note">[\s\S]*?<\/p>/);
    if (!noteMatch) { console.log('NO FOOTER/NOTE:', rel); skipped++; continue; }
    const withCredit = noteMatch[0] + '<p class="fw-credit">' + credit + '</p>';
    newHtml = html.replace(noteMatch[0], withCredit);
  }
  fs.writeFileSync(rel, newHtml, 'utf8');
  console.log('updated:', rel);
  changed++;
}
console.log(`\n${changed} updated, ${skipped} skipped/need manual look.`);
