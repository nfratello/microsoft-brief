// tools/fh121-apply-linkedin-cta.js
// FH121: replace every subscribe/sign-up CTA with "Follow on LinkedIn" +
// "Read on the web", repo-wide. Run: node tools/fh121-apply-linkedin-cta.js
//
// Strategy: central, idempotent regex passes over every .html file (except
// node_modules), grouped by the shared markup pattern they target (nav CTA,
// "latest" subscribe section + sticky bar + its inline script, industry
// landing-page sub-card, footer sentence, issue-page top strip). Bespoke
// pages (brief/index.html, executive/index.html, root index.html,
// subscribe/, preferences/) are handled by separate dedicated scripts
// because their markup is not shared boilerplate.
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const LI_URL = 'https://aka.ms/MicrosoftBriefNewsletter';
const SKIP_DIRS = new Set(['node_modules', '.git', '.github']);

function walk(dir, out) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(ent.name)) continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else if (ent.name.endsWith('.html')) out.push(p);
  }
}

function relLatest(filePath) {
  // Depth-aware relative path from filePath's directory to brief/latest/.
  const dir = path.dirname(filePath);
  const rel = path.relative(dir, path.join(ROOT, 'brief', 'latest'));
  return rel.split(path.sep).join('/') + '/';
}

function relPreferences(filePath) {
  const dir = path.dirname(filePath);
  const rel = path.relative(dir, path.join(ROOT, 'preferences'));
  return rel.split(path.sep).join('/') + '/';
}

const report = {};
function bump(file, rule, n) {
  if (!n) return;
  report[file] = report[file] || {};
  report[file][rule] = (report[file][rule] || 0) + n;
}

function countReplace(str, regex, replacer) {
  let n = 0;
  const next = str.replace(regex, (...args) => {
    n++;
    return typeof replacer === 'function' ? replacer(...args) : replacer;
  });
  return { next, n };
}

const files = [];
walk(ROOT, files);

for (const file of files) {
  const relFile = path.relative(ROOT, file).split(path.sep).join('/');
  // Bespoke pages handled by their own scripts — skip here.
  if (['index.html', 'brief/index.html', 'executive/index.html'].includes(relFile)) continue;
  if (relFile.startsWith('subscribe/') || relFile.startsWith('preferences/')) continue;

  let html = fs.readFileSync(file, 'utf8');
  const original = html;
  const latestHref = relLatest(file);

  // R1: nav/top "Subscribe" CTA buttons/links -> direct Follow on LinkedIn.
  {
    const r = countReplace(
      html,
      /<a class="(cta|sub)" href="(?:\.\.\/)*#(?:subscribe|join)">Subscribe<\/a>/g,
      (_m, cls) => `<a class="${cls} li-cta" href="${LI_URL}" target="_blank" rel="noopener">Follow on LinkedIn</a>`
    );
    html = r.next; bump(relFile, 'nav-cta', r.n);
  }

  // R1b: issue-page top strip "Subscribe" text link (e.g. "All issues · Subscribe").
  {
    const r = countReplace(
      html,
      /<a href="\.\.\/" style="color:(#[0-9a-f]{6});">Subscribe<\/a>/gi,
      (_m, color) =>
        `<a href="${LI_URL}" style="color:${color};" target="_blank" rel="noopener">Follow on LinkedIn</a> &middot; <a href="../brief/latest/" style="color:${color};">Read on the web</a>`
    );
    html = r.next; bump(relFile, 'issue-strip', r.n);
  }

  // R2: "latest" page subscribe form box -> Follow on LinkedIn + Read on web.
  {
    const r = countReplace(
      html,
      /<form class="f" id="lf" novalidate>[\s\S]*?<\/form>\s*<p class="err" id="lerr"[^>]*><\/p><p class="fine" id="lfine">[^<]*<\/p>\s*<div class="done" id="ldone">[\s\S]*?<\/div>/,
      () =>
        `<div class="f" id="lf" style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center"><a class="btn li-cta" href="${LI_URL}" target="_blank" rel="noopener">Follow on LinkedIn <span aria-hidden="true">&rarr;</span></a><a class="btn ghost" href="${latestHref}">Read on the web</a></div>\n  <p class="fine" id="lfine">Free &middot; Public information only &middot; a new edition every week on LinkedIn</p>`
    );
    html = r.next; bump(relFile, 'latest-form', r.n);
  }

  // R3: floating sticky "Subscribe" bar on "latest" pages.
  {
    const r = countReplace(
      html,
      /<div class="sb" id="lsb" aria-hidden="false"><div class="wrap sbi"><span>Like this\? Get the ([^<]*) every Tuesday\.<\/span><button class="btn" type="button" id="lsbb">Subscribe <span aria-hidden="true">&rarr;<\/span><\/button><\/div><\/div>/,
      (_m, who) =>
        `<div class="sb" id="lsb" aria-hidden="false"><div class="wrap sbi"><span>Like this? Follow ${who} on LinkedIn.</span><a class="btn li-cta" id="lsbb" href="${LI_URL}" target="_blank" rel="noopener">Follow on LinkedIn <span aria-hidden="true">&rarr;</span></a></div></div>`
    );
    html = r.next; bump(relFile, 'sticky-bar', r.n);
  }

  // R4: latest-js cleanup — drop the dead mailto submit handler and the
  // lsbb scroll-to-form click handler (lsbb is now a real link, no JS
  // needed). Leaves the IntersectionObserver show/hide logic intact.
  {
    const r1 = countReplace(
      html,
      /\$\('lf'\)\.addEventListener\('submit',function\(e\)\{[\s\S]*?\$\('ldone'\)\.classList\.add\('on'\);location\.href=h\}\);\s*/,
      ''
    );
    html = r1.next; bump(relFile, 'latest-js-submit', r1.n);
    const r2 = countReplace(
      html,
      /\$\('lsbb'\)\.addEventListener\('click',function\(\)\{lh\.scrollIntoView\(\{behavior:'smooth',block:'start'\}\);setTimeout\(function\(\)\{\$\('lem'\)\.focus\(\{preventScroll:true\}\)\},400\)\}\);\s*/,
      ''
    );
    html = r2.next; bump(relFile, 'latest-js-lsbb', r2.n);
  }

  // R5: industry landing-page hero "Subscribe free" primary button.
  {
    const r = countReplace(
      html,
      /<a class="btn pri" href="#subscribe">Subscribe free (?:&rarr;|→)<\/a>/g,
      `<a class="btn pri li-cta" href="${LI_URL}" target="_blank" rel="noopener">Follow on LinkedIn <span aria-hidden="true">→</span></a>`
    );
    html = r.next; bump(relFile, 'hero-subscribe-free', r.n);
  }

  // R6: industry landing-page #subscribe sub-card (picker + mailto + exec
  // toggle) -> Follow on LinkedIn + Read on the web only. Matches the
  // "Subscribe free" eyebrow/h2 through the closing of the first inner div
  // (before the "#share" block), for both the hospitality-style and
  // executive-style wording variants.
  {
    const re = /<section class="wrap" id="subscribe" style="padding-block-start:0"><div class="sub-card"><div><div class="eyebrow">Subscribe free<\/div><h2>([^<]*)<\/h2><p class="note"[^>]*>[\s\S]*?<\/p>\s*([\s\S]*?)<\/div>\s*(<div id="share">)/;
    const m = html.match(re);
    if (m) {
      const headline = m[1];
      const replacement =
        `<section class="wrap" id="subscribe" style="padding-block-start:0"><div class="sub-card"><div><div class="eyebrow">Follow on LinkedIn</div><h2>${headline}</h2><p class="note" style="font-size:15px">Email delivery ended on December 9, 2026. Follow the newsletter to get a new edition every week on LinkedIn.</p>\n` +
        `<div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:14px"><a class="btn pri li-cta" href="${LI_URL}" target="_blank" rel="noopener">Follow on LinkedIn <span aria-hidden="true">→</span></a><a class="btn ghost" href="${latestHref}">Read on the web</a></div></div>\n` +
        `${m[3]}`;
      html = html.replace(re, replacement);
      bump(relFile, 'sub-card', 1);
    }
  }

  // R3b: sticky bar variant on "ignite" pages (attribute order differs
  // from the main "latest" template).
  {
    const r = countReplace(
      html,
      /<div aria-hidden="false" class="sb" id="lsb"><div class="wrap sbi"><span>Like this\? Get the ([^<]*) every Tuesday\.<\/span><button class="btn" id="lsbb" type="button">Subscribe <span aria-hidden="true">→<\/span><\/button><\/div><\/div>/,
      (_m, who) =>
        `<div aria-hidden="false" class="sb" id="lsb"><div class="wrap sbi"><span>Like this? Follow ${who} on LinkedIn.</span><a class="btn li-cta" id="lsbb" href="${LI_URL}" target="_blank" rel="noopener">Follow on LinkedIn <span aria-hidden="true">&rarr;</span></a></div></div>`
    );
    html = r.next; bump(relFile, 'sticky-bar-ignite', r.n);
  }

  // R6b: "ignite" recap page variant of the subscribe box — distinct
  // markup from the main "latest" template (old-URL LinkedIn button +
  // "Microsoft employees: get your industry editions by email" mailto form).
  {
    const re = /<a class="btn pri li" href="https:\/\/www\.linkedin\.com\/newsletters\/[^"]*" rel="noopener" style="margin-bottom:14px;display:inline-flex" target="_blank">Subscribe on LinkedIn <span aria-hidden="true">→<\/span><\/a>\s*<div aria-live="polite" class="box" style="font-size:13px">\s*<p class="note" style="font-weight:700;margin:0 0 8px">Microsoft employees: get your industry editions by\s*email<\/p>\s*<form class="f" id="lf" novalidate=""[\s\S]*?<\/form>\s*<p class="err" id="lerr" role="alert"><\/p><p class="fine" id="lfine">([^<]*)<\/p>\s*<div class="done" id="ldone">[\s\S]*?<\/div>\s*<\/div>/;
    const m = html.match(re);
    if (m) {
      const fine = m[1].replace(/Reply STOP anytime/, 'Follow on LinkedIn');
      html = html.replace(
        re,
        `<a class="btn pri li-cta" href="${LI_URL}" rel="noopener" style="margin-bottom:14px;display:inline-flex" target="_blank">Follow on LinkedIn <span aria-hidden="true">→</span></a><a class="btn ghost" href="${latestHref}" style="margin-bottom:14px;display:inline-flex">Read on the web</a><p class="fine" id="lfine">${fine}</p>`
      );
      bump(relFile, 'ignite-subbox', 1);
    }
  }

  // R6c: events/index.html subscribe box (one-off, same intent as the
  // industry sub-card but different markup).
  {
    const re = /<section class="sb" id="subscribe"><div><div class="kick">Free · weekly · 5\s*minutes<\/div><h2>([^<]*)<\/h2><p>([^<]*)<\/p><div class="ctas"><a class="btn p li" href="https:\/\/www\.linkedin\.com\/newsletters\/[^"]*" rel="noopener" target="_blank">Subscribe on\s*LinkedIn<\/a><a class="btn g" href="\.\.\/">See a sample\s*issue<\/a><a class="btn g sec" href="mailto:[^"]*" style="font-size:13px">Microsoft employees: get your industry editions by\s*email<\/a><\/div><\/div>/;
    const m = html.match(re);
    if (m) {
      html = html.replace(
        re,
        `<section class="sb" id="subscribe"><div><div class="kick">Free · a new edition every week on LinkedIn</div><h2>${m[1]}</h2><p>${m[2]}</p><div class="ctas"><a class="btn p li-cta" href="${LI_URL}" rel="noopener" target="_blank">Follow on LinkedIn</a><a class="btn g" href="${latestHref}">Read on the web</a></div></div>`
      );
      bump(relFile, 'events-subbox', 1);
    }
  }

  // R7: footer "Subscribers opt in with their work email..." sentence.
  {
    const r = countReplace(
      html,
      /Subscribers opt in with their work email and can unsubscribe anytime\./g,
      'Follow the newsletter on LinkedIn for every new edition.'
    );
    html = r.next; bump(relFile, 'footer-sentence', r.n);
  }

  // R8: copy sweep — banned email-delivery phrasing.
  const copySwaps = [
    [/delivered to your inbox/gi, 'a new edition every week on LinkedIn'],
    [/get it by email/gi, 'follow on LinkedIn'],
    [/subscribe by email/gi, 'follow on LinkedIn'],
    [/every Tuesday in your inbox/gi, 'every week on LinkedIn'],
    [/What lands in your inbox/g, "What's in every edition"],
    [/subscribe%20free%20with%20your%20work%20email%3A%20/g, 'follow%20on%20LinkedIn%3A%20'],
  ];
  for (const [re, rep] of copySwaps) {
    const r = countReplace(html, re, rep);
    html = r.next; bump(relFile, 'copy-sweep', r.n);
  }

  // R9: archived issue-page "forward/Join The Brief" pill (mid-page share
  // box) — the pill image stays, only the mailto link target changes.
  // This is the issue page's "subscribe box" equivalent. Attribute order
  // on the anchor/img varies week to week (hand-edited email HTML), so
  // match loosely on the mailto subject and replace only the href/target.
  {
    const r = countReplace(
      html,
      /<a href="mailto:[^"]*subject=Subscribe[^"]*"([^>]*)>/g,
      () => `<a href="${LI_URL}" style="text-decoration:none;" target="_blank" rel="noopener">`
    );
    html = r.next; bump(relFile, 'issue-pill', r.n);
  }

  // R10: archived issue-page bottom legal block — "opted in with work
  // email" sentence + mailto Preferences/STOP links -> point at the real
  // /preferences/ page (keeps the same functional footer, no live mailto).
  {
    const prefHref = relPreferences(file) === 'preferences/' ? 'preferences/' : relPreferences(file);
    const r1 = countReplace(
      html,
      /You're receiving this because you opted in with your work email\./g,
      'This edition is also on LinkedIn.'
    );
    html = r1.next; bump(relFile, 'issue-footer-copy', r1.n);
    const r2 = countReplace(
      html,
      /<a href="mailto:[^"]*subject=Preferences" style="([^"]*)">Manage preferences<\/a> · <a href="mailto:[^"]*subject=STOP" style="([^"]*)">Unsubscribe \(reply STOP\)<\/a>/g,
      (_m, s1, s2) =>
        `<a href="${prefHref}" style="${s1}">Manage preferences</a> &middot; <a href="${prefHref}" style="${s2}">Unsubscribe</a>`
    );
    html = r2.next; bump(relFile, 'issue-footer-links', r2.n);
  }

  // R11: whole "one-step-js" inline script is dead code once its target
  // elements (#go/#sgo/#hyn/#hypg) were removed by the sub-card sweep
  // above — delete it outright rather than leave inert source containing
  // "Subscribe"/"mailto" text that would otherwise show up in the check-2
  // site-text search.
  {
    const r = countReplace(html, /<script id="one-step-js">[\s\S]*?<\/script>\s*/, '');
    html = r.next; bump(relFile, 'one-step-js-removed', r.n);
  }

  // R12: events sub-page variant (events/ignite, events/ppcc,
  // events/convergence) subscribe box — "Subscribe on LinkedIn" (no arrow
  // span) + secondary link + share row + numbered steps list that repeats
  // "Subscribe on LinkedIn" as step 1. Also fixes the "short weekly email"
  // description sentence shared by all three pages.
  {
    const re = /<a class="btn p li" href="https:\/\/www\.linkedin\.com\/newsletters\/[^"]*" rel="noopener" target="_blank">Subscribe on\s*LinkedIn<\/a>/g;
    const r = countReplace(html, re, `<a class="btn p li-cta" href="${LI_URL}" rel="noopener" target="_blank">Follow on LinkedIn</a>`);
    html = r.next; bump(relFile, 'events-subpage-cta', r.n);
  }
  {
    const r = countReplace(
      html,
      /is a short weekly email with what’s new from Microsoft/g,
      'is a short weekly read on LinkedIn with what’s new from Microsoft'
    );
    html = r.next; bump(relFile, 'events-subpage-email-desc', r.n);
  }
  {
    const r = countReplace(
      html,
      /<ol class="s123"><li><b>1<\/b>Subscribe on\s*LinkedIn<\/li>/g,
      '<ol class="s123"><li><b>1</b>Follow on LinkedIn</li>'
    );
    html = r.next; bump(relFile, 'events-subpage-steps', r.n);
  }

  // R13: issues archive page "Get the next issue in your inbox" CTA banner
  // (appears twice — js/no-js render paths). Text-only mention of
  // "Subscribe on LinkedIn", not an actual button; convert the heading/copy
  // and don't touch the "Choose your edition" link itself.
  {
    const r = countReplace(
      html,
      /<h2>Get the next issue in\s*your\s*inbox<\/h2><p>Free, weekly, five minutes\. Subscribe on\s*LinkedIn, or pick your edition for the Microsoft-employee email\s*list\.<\/p>/g,
      '<h2>Get the next edition on LinkedIn</h2><p>Free, weekly, five minutes. Follow the newsletter on LinkedIn, or pick your edition below.</p>'
    );
    html = r.next; bump(relFile, 'issues-archive-cta-banner', r.n);
  }

  if (html !== original) fs.writeFileSync(file, html, 'utf8');
}

const changedFiles = Object.keys(report);
console.log(`Touched ${changedFiles.length} files.`);
for (const f of changedFiles) {
  const rules = report[f];
  console.log(`  ${f}: ` + Object.entries(rules).map(([k, v]) => `${k}=${v}`).join(', '));
}
fs.writeFileSync(path.join(__dirname, 'fh121-sweep-report.json'), JSON.stringify(report, null, 2));
