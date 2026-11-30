// FH62 step 3: for each article in merge/news-images.json, fetch the live page,
// extract its og:image meta tag, and download that image to the repo's save_as
// path AND to the OneDrive Issue4/news mirror. If og:image is missing or is a
// logo-only placeholder, record it for removal of the <!--newsimg:ID--> block.
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const ONEDRIVE_NEWS = 'C:/Users/nifra/OneDrive - Microsoft/Documents/Cowork/Microsoft Brief/Issue4/news';
const newsImages = JSON.parse(fs.readFileSync('C:/Users/nifra/AppData/Local/Temp/fh62-patch/merge/news-images.json', 'utf8'));

const LOGO_HINTS = /logo|mscorp-logo|microsoft-logo|favicon|og-default|default-social|sharing-logo/i;

async function fetchHtml(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return await res.text();
}

function extractOgImage(html) {
  const m = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)
    || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
  return m ? m[1] : null;
}

async function main() {
  const results = [];
  for (const item of newsImages) {
    const relSave = item.save_as.replace(/^site\//, '');
    const repoPath = path.join(ROOT, relSave);
    const onedrivePath = path.join(ONEDRIVE_NEWS, `${item.id}.jpg`);
    try {
      const html = await fetchHtml(item.article);
      const ogImage = extractOgImage(html);
      if (!ogImage) {
        results.push({ id: item.id, article: item.article, status: 'MISSING_OGIMAGE' });
        console.log(item.id, 'MISSING og:image');
        continue;
      }
      if (LOGO_HINTS.test(ogImage)) {
        results.push({ id: item.id, article: item.article, status: 'LOGO_ONLY', ogImage });
        console.log(item.id, 'LOGO-ONLY og:image ->', ogImage);
        continue;
      }
      const imgRes = await fetch(ogImage, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } });
      if (!imgRes.ok) {
        results.push({ id: item.id, article: item.article, status: 'FETCH_FAILED', ogImage, httpStatus: imgRes.status });
        console.log(item.id, 'FETCH FAILED', imgRes.status, ogImage);
        continue;
      }
      const buf = Buffer.from(await imgRes.arrayBuffer());
      fs.mkdirSync(path.dirname(repoPath), { recursive: true });
      fs.mkdirSync(path.dirname(onedrivePath), { recursive: true });
      fs.writeFileSync(repoPath, buf);
      fs.writeFileSync(onedrivePath, buf);
      results.push({ id: item.id, article: item.article, status: 'USED', ogImage, bytes: buf.length });
      console.log(item.id, 'USED', ogImage, buf.length, 'bytes');
    } catch (e) {
      results.push({ id: item.id, article: item.article, status: 'ERROR', error: e.message });
      console.log(item.id, 'ERROR', e.message);
    }
  }
  fs.writeFileSync(path.join(ROOT, 'tools', 'fh62-news-images-results.json'), JSON.stringify(results, null, 1));
  console.log('\nDone. Results saved to tools/fh62-news-images-results.json');
  console.log('Used:', results.filter(r => r.status === 'USED').length, '/ Total:', results.length);
}

main().catch(e => { console.error(e); process.exit(1); });
