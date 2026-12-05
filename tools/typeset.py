"""Frontier typesetting: keep product names on one line, no one-word last lines.
Usage: python3 typeset.py file.html [...]   (rewrites in place)  or  import fix_html(str)."""
import re, sys
from bs4 import BeautifulSoup, NavigableString, Comment
NB='\u00a0'
PRODUCTS=['Dynamics 365','Microsoft 365','Microsoft Copilot','Microsoft Foundry','Microsoft Teams','Microsoft Fabric',
 'Copilot Studio','Copilot Cowork','Agent 365','Power Platform','Power Apps','Power Automate','Power BI','Work IQ',
 'Business Central','Contact Center','Customer Service','Customer Insights','Supply Chain Management','Field Service',
 'Project Operations','Business apps']
PROD_RE=re.compile('|'.join(r'\b'+re.escape(p).replace(r'\ ',r'[ \u00a0]+')+r'\b' for p in sorted(PRODUCTS,key=len,reverse=True)))
UNIT_RE=re.compile(r'(\b\d[\d.,]*%?) (?=(?:hours?|hrs?|minutes?|mins?|seconds?|days?|weeks?|months?|years?|percent|points?|x|K|M|B|people|stores?|sites?|cases?|orders?)\b)')
SKIP={'script','style','code','pre','textarea','svg','title'}
BLOCKS=['h1','h2','h3','h4','h5','h6','p','li','figcaption','button','blockquote','dd','dt','td','th','label','summary']
CARDISH=re.compile(r'\b(title|lede|go|btn|button|card|num|tagline|tag)\b')
def _txt(soup):
    for t in soup.find_all(string=True):
        if isinstance(t,Comment) or any(p.name in SKIP for p in t.parents): continue
        yield t
def _join_last(el):
    """Join the last two words of el's visible text with a no-break space."""
    nodes=[t for t in el.find_all(string=True) if not isinstance(t,Comment) and not any(p.name in SKIP for p in t.parents) and t.strip()]
    if not nodes: return
    full=' '.join(n.strip() for n in nodes)
    words=full.split()
    if len(words)<3: return
    last=nodes[-1]; s=str(last)
    m=re.search(r'(\S+)([ ]+)(\S+)(\s*)$',s)
    if not m: return
    if len(m.group(1))+len(m.group(3))>26: return   # too long to glue safely on a phone
    last.replace_with(NavigableString(s[:m.start(2)]+NB+s[m.end(2):]))
def fix_html(src):
    soup=BeautifulSoup(src,'html.parser')
    for t in list(_txt(soup)):
        s=str(t); n=PROD_RE.sub(lambda m:re.sub(r'[ \u00a0]+',NB,m.group(0)),s); n=UNIT_RE.sub(r'\1'+NB,n)
        if n!=s: t.replace_with(NavigableString(n))
    for el in soup.find_all(BLOCKS): _join_last(el)
    for el in soup.find_all(['b','strong','span','a']):
        c=' '.join(el.get('class') or [])
        if el.name=='b' or CARDISH.search(c):
            if el.find(BLOCKS) is None: _join_last(el)
    out=str(soup)
    css='h1,h2,h3,h4,.lede,button,.go,b{text-wrap:balance}p,li,figcaption,td,.intro{text-wrap:pretty}.nobr{white-space:nowrap}'
    if 'text-wrap:balance' not in out and '</style>' in out: out=out.replace('</style>',css+'</style>',1)
    return out
if __name__=='__main__':
    for f in sys.argv[1:]:
        s=open(f,encoding='utf-8').read(); o=fix_html(s); open(f,'w',encoding='utf-8').write(o); print('typeset',f,len(s),'->',len(o))
