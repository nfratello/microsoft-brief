// Frontier page check (Design Standards v3.10, checklist 16, 28, 29).
// node checkwrap.mjs page.html [more.html | https://url]   -> prints WRAP CHECK OK, exit 1 on any failure
// Checks at 390, 768, 1024, 1440, 1920 px: product names split across lines, one-word last lines,
// and seller-only terms in visible text. Needs Playwright (npm i playwright). Optional: CHROME=/path/to/chrome
// Local adaptation: this environment only has playwright-core installed (see tools/lib.js), launched
// via the msedge channel rather than a bundled Chromium build — same approach as every other tools/*.js
// script in this repo, so no new dependency is introduced.
let chromium; try{({chromium}=await import('playwright'))}catch{({chromium}=await import('playwright-core'))}
const PRODUCTS=['Dynamics 365','Microsoft 365','Microsoft Copilot','Microsoft Foundry','Microsoft Teams','Microsoft Fabric','Copilot Studio','Copilot Cowork','Agent 365','Power Platform','Power Apps','Power Automate','Power BI','Work IQ','Business Central','Contact Center','Customer Service','Customer Insights','Supply Chain Management','Field Service','Project Operations'];
const WIDTHS=[390,768,1024,1440,1920];
const exe=process.env.CHROME;
const b=await chromium.launch(exe?{executablePath:exe}:{channel:'msedge'});
const SELLER=[/seller kit/i,/discovery questions/i,/talk track/i,/objection handling/i,/\benablement\b/i,/\bpitch\b/i,/built for sellers/i,/for account teams/i,/questions to start the conversation/i,/rooms? of the house/i];
let fails=0;
for (const f of process.argv.slice(2)){
 for (const w of WIDTHS){
  const p=await b.newPage({viewport:{width:w,height:900}});
  await p.goto(f.startsWith('http')?f:'file://'+process.cwd()+'/'+f); await p.waitForTimeout(400);
  const r=await p.evaluate((PRODUCTS)=>{
   const out=[]; const vis=el=>{const s=getComputedStyle(el);return s.display!=='none'&&s.visibility!=='hidden'&&el.getClientRects().length};
   const lines=rects=>{const tops=[];for(const r of rects){if(r.width<1)continue;if(!tops.some(t=>Math.abs(t-r.top)<r.height*0.5))tops.push(r.top)}return tops.length};
   const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
   while(n=walker.nextNode()){const t=n.nodeValue.replace(/\u00a0/g,' ');if(!n.parentElement||!vis(n.parentElement))continue;
    for(const p of PRODUCTS){let i=t.indexOf(p);while(i>=0){const rg=document.createRange();rg.setStart(n,i);rg.setEnd(n,i+p.length);
     if(lines(rg.getClientRects())>1)out.push(['split',p,n.parentElement.tagName+'.'+n.parentElement.className,t.slice(0,60)]);i=t.indexOf(p,i+1)}}}
   for(const el of document.querySelectorAll('h1,h2,h3,h4,p,li,figcaption,button,b,.lede,.go,.tagline')){
    if(!vis(el)||el.closest('nav,footer,.rs,.chips'))continue; const txt=el.innerText.trim(); if(txt.split(/\s+/).length<3)continue;
    const rg=document.createRange();rg.selectNodeContents(el);const rs=[...rg.getClientRects()].filter(r=>r.width>1);if(!rs.length)continue;
    const lastTop=Math.max(...rs.map(r=>r.top));
    // words on the last line
    const w2=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let m,words=0;
    while(m=w2.nextNode()){const re=/\S+/g;let x;while(x=re.exec(m.nodeValue.replace(/\u00a0/g,' '))){const q=document.createRange();q.setStart(m,x.index);q.setEnd(m,x.index+x[0].length);const qr=[...q.getClientRects()].filter(r=>r.width>1);if(qr.length&&Math.abs(qr[qr.length-1].top-lastTop)<qr[0].height*0.5)words++}}
    const nl=lines(rs); if(nl>1&&words===1)out.push(['orphan',el.tagName+'.'+el.className,txt.slice(-50)]);}
   return out;},PRODUCTS);
  for(const x of r){fails++;console.log(f.split('/').pop(),w+'px',...x)}
  if(w===1440){const t=await p.evaluate(()=>document.body.innerText);for(const re of SELLER){const m=t.match(re);if(m){fails++;console.log(f.split('/').pop(),'seller-only term:',m[0])}}}
  await p.close();}}
await b.close(); console.log(fails?`FAIL ${fails} line-break problems`:'WRAP CHECK OK'); process.exit(fails?1:0);
