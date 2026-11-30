const fs = require('fs');
const pages = [
  'issues/2026-12-01-all-industries-004.html','issues/2026-12-01-defense-004.html','issues/2026-12-01-energy-004.html',
  'issues/2026-12-01-executive-003.html','issues/2026-12-01-federal-004.html','issues/2026-12-01-financial-services-004.html',
  'issues/2026-12-01-healthcare-004.html','issues/2026-12-01-high-tech-004.html','issues/2026-12-01-hospitality-004.html',
  'issues/2026-12-01-manufacturing-004.html','issues/2026-12-01-professional-services-004.html','issues/2026-12-01-retail-004.html',
  'issues/2026-12-01-state-local-edu-004.html','issues/2026-12-01-telecom-media-004.html'
];
let any = false;
for (const p of pages) {
  const html = fs.readFileSync(p, 'utf8');
  const srcs = [...html.matchAll(/<img[^>]+src="([^"]+)"/g)].map(m => m[1]).filter(s => /th-|em-.*hero|news\//.test(s));
  const seen = {};
  for (const s of srcs) seen[s] = (seen[s] || 0) + 1;
  const dups = Object.entries(seen).filter(([, c]) => c > 1);
  if (dups.length) { console.log(p, dups); any = true; }
}
console.log('done - story/hero photo dup check across 14 pages. any dups:', any);
