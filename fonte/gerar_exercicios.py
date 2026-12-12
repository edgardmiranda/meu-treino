import json,unicodedata,re,sys,os
def slug(s):
    s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+','-',s).strip('-')[:60]
out=[];ids=set()
for line in open(os.path.join(os.path.dirname(__file__),"exercicios.txt"),encoding="utf8"):
    line=line.rstrip('\n')
    if not line or line.startswith('#'): continue
    p=line.split('|')
    assert len(p)==9,(line,len(p))
    n,en,g,m,eq,tp,reg,a,al=p
    i=slug(n)
    assert i not in ids,i; ids.add(i)
    o={'id':i,'n':n,'en':en,'g':g,'eq':eq,'tp':'composto' if tp=='c' else 'isolado','reg':{'k':'kg','s':'seg','r':'rep'}[reg]}
    if m: o['m']=m.split(',')
    if a: o['a']=a
    if al: o['al']=al.split(';')
    out.append(o)
json.dump(out,open(os.path.join(os.path.dirname(__file__),"..","exercicios.json"),"w",encoding="utf8"),ensure_ascii=False,separators=(',',':'))
import collections
print(len(out)); print(collections.Counter(o['g'] for o in out))
print(sorted(set(o.get('a','-') for o in out)))
print(len(set(o.get('a','-') for o in out)))
print(sum(1 for o in out if 'a' not in o),'sem animação')
