#!/usr/bin/env node
// FH72: new subscribe flow (Microsoft by email, everyone else on LinkedIn).
// Rewrites the shared "sub-card" subscribe button (industry/executive/product
// root pages), the "latest" edition subscribe form, and the events-page
// subscribe box + 3-step list, so the main CTA is "Subscribe on LinkedIn" and
// the old work-email flow becomes a smaller, Microsoft-employees-only option.
// Does not touch anything under issues/ or preview/.
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const LI_URL = 'https://www.linkedin.com/newsletters/microsoft-ai-solutions-7099476757598126082/';

const SUBCARD_FILES = [
  'energy/index.html', 'defense/index.html', 'federal/index.html', 'executive/index.html',
  'financial-services/index.html', 'high-tech/index.html', 'healthcare/index.html',
  'hospitality/index.html', 'retail/index.html', 'professional-services/index.html',
  'state-local-edu/index.html', 'products/security/index.html', 'products/power-platform/index.html',
  'products/dynamics-365/index.html', 'products/copilot-studio/index.html', 'products/copilot/index.html',
  'products/azure/index.html', 'telecom-media/index.html', 'manufacturing/index.html'
];

const LATEST_FILES = [
  'defense/latest/index.html', 'energy/latest/index.html', 'executive/latest/index.html',
  'federal/latest/index.html', 'financial-services/latest/index.html', 'healthcare/latest/index.html',
  'high-tech/latest/index.html', 'hospitality/latest/index.html', 'manufacturing/latest/index.html',
  'professional-services/latest/index.html', 'retail/latest/index.html', 'state-local-edu/latest/index.html',
  'telecom-media/latest/index.html',
  // Per-industry Ignite 2026 recap pages share the exact same "lh"/box/form subscribe pattern.
  'defense/ignite/index.html', 'energy/ignite/index.html', 'federal/ignite/index.html',
  'financial-services/ignite/index.html', 'healthcare/ignite/index.html', 'high-tech/ignite/index.html',
  'hospitality/ignite/index.html', 'manufacturing/ignite/index.html', 'professional-services/ignite/index.html',
  'retail/ignite/index.html', 'state-local-edu/ignite/index.html', 'telecom-media/ignite/index.html',
  'events/ignite/recap/index.html'
];

const EVENTS_FILES = ['events/index.html', 'events/ignite/index.html', 'events/ppcc/index.html', 'events/convergence/index.html'];

const OLD_JS_LINES = [
  `['sgo','go'].forEach(function(id){var b=document.getElementById(id);if(!b||b.tagName!=='A'||b.dataset.one)return;var m=(b.textContent||'').match(/Subscribe to the (.+?) Brief/);`,
  ` var h2=document.querySelector('#subscribe h2'),pm=h2&&h2.textContent.match(/^Get (.+?) news in your weekly Brief/);var ed=m?m[1]:(pm?pm[1]:'All Industries');ed=SH[ed]||ed;if(pm)m=pm;var n=b.cloneNode(true);n.dataset.one='1';n.removeAttribute('aria-disabled');n.href=href(ed);`,
  ` if(!m){n.innerHTML='Subscribe free <span aria-hidden="true">\\u2192</span>'}b.parentNode.replaceChild(n,b)});`
];

const NEW_JS_LINES = [
  `['sgo','go'].forEach(function(id){var b=document.getElementById(id);if(!b||b.tagName!=='A'||b.dataset.one)return;`,
  ` var h2=document.querySelector('#subscribe h2'),hm=h2&&h2.textContent.match(/^Get (?:the )?(.+?)(?: news in your weekly Brief| Brief(?: every week)?)$/);var ed=hm?hm[1]:'All Industries';ed=SH[ed]||ed;var n=b.cloneNode(true);n.dataset.one='1';n.removeAttribute('aria-disabled');n.href=href(ed);`,
  ` b.parentNode.replaceChild(n,b)});`
];

// Build a CRLF/LF-tolerant regex from a literal multi-line snippet, since source
// files on disk use CRLF while this script's own line breaks are LF.
function toFlexRegex(lines) {
  const escaped = lines.map((line) => line.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return new RegExp(escaped.join('\\r?\\n'));
}

const OLD_JS_RE = toFlexRegex(OLD_JS_LINES);
const NEW_JS = NEW_JS_LINES.join('\r\n');

const BUTTON_RE = /<a class="btn pri" id="go" href="#subscribe">([^<]*)<\/a>/;

function subcardReplacement() {
  return '<a class="btn pri li" href="' + LI_URL + '" target="_blank" rel="noopener">Subscribe on LinkedIn <span aria-hidden="true">\u2192</span></a>' +
    '<p class="note" style="margin-top:10px;font-size:13px"><a id="go" href="#subscribe" style="font-weight:700">Microsoft employees: get your industry editions by email</a></p>';
}

let changed = [];

for (const rel of SUBCARD_FILES) {
  const file = path.join(ROOT, rel);
  let html = fs.readFileSync(file, 'utf8');
  const before = html;
  if (BUTTON_RE.test(html)) html = html.replace(BUTTON_RE, subcardReplacement());
  if (OLD_JS_RE.test(html)) html = html.replace(OLD_JS_RE, NEW_JS);
  if (html !== before) { fs.writeFileSync(file, html); changed.push(rel); }
  else console.error('NO CHANGE (already applied?): ' + rel);
}

// Latest edition pages: email-form subscribe box becomes the secondary option.
const LATEST_BOX_RE = /<div class="box" aria-live="polite">\s*\n(\s*)<form class="f" id="lf" novalidate>/;
for (const rel of LATEST_FILES) {
  const file = path.join(ROOT, rel);
  let html = fs.readFileSync(file, 'utf8');
  const before = html;
  if (!LATEST_BOX_RE.test(html)) { console.error('NO LATEST BOX MATCH: ' + rel); continue; }
  html = html.replace(LATEST_BOX_RE, (m, indent) =>
    '<a class="btn pri li" href="' + LI_URL + '" target="_blank" rel="noopener" style="margin-bottom:14px;display:inline-flex">Subscribe on LinkedIn <span aria-hidden="true">\u2192</span></a>\n' +
    '<div class="box" aria-live="polite" style="font-size:13px">\n' +
    indent + '<p class="note" style="font-weight:700;margin:0 0 8px">Microsoft employees: get your industry editions by email</p>\n' +
    indent + '<form class="f" id="lf" novalidate>');
  if (html !== before) { fs.writeFileSync(file, html); changed.push(rel); }
}

// Events pages: ctas button + the s123 three-step list.
const CTA_RE = /<a class="btn p" href="mailto:[^"]*">Subscribe with your work email<\/a>/;
const STEPS_RE = /<ol class="s123"><li><b>1<\/b>Send the pre-filled email from your work address<\/li><li><b>2<\/b>Tell us up to 3 industries you care about<\/li><li><b>3<\/b>Read your Brief every Tuesday, 5 minutes<\/li><\/ol>/;
const NEW_STEPS = '<ol class="s123"><li><b>1</b>Subscribe on LinkedIn</li><li><b>2</b>Pick your industry edition on this site anytime</li><li><b>3</b>New issue every Tuesday</li></ol>';
for (const rel of EVENTS_FILES) {
  const file = path.join(ROOT, rel);
  let html = fs.readFileSync(file, 'utf8');
  const before = html;
  html = html.replace(CTA_RE, '<a class="btn p li" href="' + LI_URL + '" target="_blank" rel="noopener">Subscribe on LinkedIn</a>');
  html = html.replace(STEPS_RE, NEW_STEPS);
  // Add the secondary Microsoft-employee mailto option next to "See a sample issue"
  // (idempotent: skip if it's already present from a prior run).
  if (!html.includes('Microsoft employees: get your industry editions by email')) {
    html = html.replace(/(<a class="btn g" href="\.\.\/">See a sample issue<\/a>)/, (m) =>
      m + '<a class="btn g sec" href="mailto:Nick.Fratello@microsoft.com?subject=Subscribe%3A%20Microsoft%20Brief%20%C2%B7%20Events&body=Please%20add%20me%20to%20the%20Microsoft%20Brief%20%28Events%29.%0AI%27m%20opting%20in%20with%20my%20work%20email.%20I%20can%20reply%20STOP%20anytime." style="font-size:13px">Microsoft employees: get your industry editions by email</a>');
  }
  if (html !== before) { fs.writeFileSync(file, html); changed.push(rel); }
  else console.error('NO EVENTS CHANGE: ' + rel);
}

// brief/index.html shares the same one-step-js fallback (for its #sgo button)
// but has no #go sub-card button, so it isn't in SUBCARD_FILES. Patch the JS only.
{
  const file = path.join(ROOT, 'brief/index.html');
  let html = fs.readFileSync(file, 'utf8');
  if (OLD_JS_RE.test(html)) {
    html = html.replace(OLD_JS_RE, NEW_JS);
    fs.writeFileSync(file, html);
    changed.push('brief/index.html (one-step-js only)');
  } else {
    console.error('brief/index.html: OLD_JS not found');
  }
}

console.log('Changed files:\n' + changed.map((f) => ' - ' + f).join('\n'));
