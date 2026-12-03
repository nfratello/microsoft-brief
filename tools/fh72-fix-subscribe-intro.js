#!/usr/bin/env node
/* FH72 follow-up fix: the per-edition subscribe-card intro line still described
 * the old "tap Subscribe and your email app opens" flow, even after FH72
 * replaced the button itself with "Subscribe on LinkedIn". Left as-is, the
 * sentence directly contradicts the button sitting right below it. Update the
 * intro line to describe the new LinkedIn-first flow, matching the tone/length
 * of the original. Idempotent: running twice is a no-op on already-fixed files. */
'use strict';
const fs = require('fs');
const { listHtmlFiles } = require('./lib');

const OLD = 'Tap Subscribe and your email app opens with a ready-to-send note. Use your work email so we can tailor it to your company. Reply STOP anytime.';
const NEW = 'Subscribe on LinkedIn for this edition\u2019s headlines, or tap below if you&#x27;re a Microsoft employee for your industry edition by email. Reply STOP anytime.';
const OLD2 = 'Tap Subscribe and your email app opens with a ready-to-send note. Use your work email. Reply STOP anytime.';
const NEW2 = 'Subscribe on LinkedIn for this edition\u2019s headlines, or tap below if you&#x27;re a Microsoft employee for it by email. Reply STOP anytime.';

let changed = 0;
for (const file of listHtmlFiles()) {
  const html = fs.readFileSync(file, 'utf8');
  if (html.includes(OLD)) {
    fs.writeFileSync(file, html.split(OLD).join(NEW), 'utf8');
    changed++;
    console.log('fixed (variant 1)', file);
  } else if (html.includes(OLD2)) {
    fs.writeFileSync(file, html.split(OLD2).join(NEW2), 'utf8');
    changed++;
    console.log('fixed (variant 2)', file);
  }
}
console.log(`\n${changed} file(s) updated.`);
