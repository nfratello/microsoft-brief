// FH94 step 4c: reads assets/data/subscribers.json (the single source of truth for the
// LinkedIn subscriber count) and writes the rounded-down-to-the-nearest-hundred "Join N+ readers"
// text into every page that shows it. Re-run this after editing subscribers.json by hand.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const dataPath = path.join(root, 'assets', 'data', 'subscribers.json');
const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
const rounded = Math.floor(data.linkedin_subscribers / 100) * 100;
const readersText = `Join <b>${rounded.toLocaleString('en-US')}+</b> readers`;

const targets = [
  path.join(root, 'index.html'),
];

let changed = 0;
for (const file of targets) {
  let html = fs.readFileSync(file, 'utf8');
  const before = html;
  const matched = /Join <b>[0-9,]+\+?<\/b> readers/.test(html);
  html = html.replace(/Join <b>[0-9,]+\+?<\/b> readers/, readersText);
  if (!matched) {
    console.log('no "Join N+ readers" text found in', path.relative(root, file));
  } else if (html !== before) {
    fs.writeFileSync(file, html, 'utf8');
    changed++;
    console.log('updated', path.relative(root, file));
  } else {
    console.log('already up to date:', path.relative(root, file));
  }
}
console.log(`subscribers.json: ${data.linkedin_subscribers} as of ${data.as_of} -> shown as "${rounded.toLocaleString('en-US')}+"`);
console.log(`${changed} file(s) updated.`);
