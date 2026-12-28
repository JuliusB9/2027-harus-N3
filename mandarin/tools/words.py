# Turns the HSK lists and dictionary data into rows of [word, pinyin, meaning, level, traditional].
import json,re,csv,os,unicodedata
from collections import defaultdict
HERE=os.path.dirname(os.path.abspath(__file__)); SRC=os.environ.get('PANDA_SRC',HERE+'/src')+'/'; C=HERE+'/content/'
TONE={0x304:1,0x301:2,0x30c:3,0x300:4}
def split_tone(s):
    d=unicodedata.normalize('NFD',s); t=5; o=''
    for ch in d:
        if ord(ch) in TONE: t=TONE[ord(ch)]
        else: o+=ch
    return unicodedata.normalize('NFC',o),t
def num(s): b,t=split_tone(s); return b.lower().replace('ü','v')+str(t)
def mark(b,t):
    if t==5: return b
    b=b.replace('v','ü'); i=max(b.find('a'),b.find('e'))
    if i<0: i=b.find('o') if 'ou' in b else max((b.rfind(c) for c in 'iouü'))
    return unicodedata.normalize('NFC',b[:i+1]+'\u0304\u0301\u030c\u0300'[t-1]+b[i+1:])
def retone(s):
    b,t=split_tone(s); r=mark(b.lower(),t); return r[0].upper()+r[1:] if b[0].isupper() else r
INI='zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw]'; FIN='iang|iong|uang|ang|eng|ong|ing|ian|iao|uan|uai|üan|ai|ei|ui|ao|ou|iu|ie|üe|ue|an|en|in|un|ün|er|ia|ua|uo|a|o|e|i|u|ü'
def split_syl(s):
    # some entries run syllables together: bùnéng, xiǎohuār
    b=''.join(split_tone(c)[0] for c in s).lower()
    m=re.fullmatch(f'((?:{INI})?(?:{FIN}))'*1+'',b)
    if m or b in('r','m','n','ng','hm'): return [s]
    def walk(i):
        if i==len(b): return [[]]
        out=[]
        for L in range(6,0,-1):
            x=b[i:i+L]
            if len(x)==L and (re.fullmatch(f'(?:{INI})?(?:{FIN})',x) or (x=='r' and i+1==len(b))) and sum(split_tone(c)[1]<5 for c in s[i:i+L])<=1: out+=[[s[i:i+L]]+r for r in walk(i+L)]
        return out
    # a syllable that starts with a vowel in the middle of a word would carry an apostrophe, so avoid those
    return min(walk(0) or [[s]],key=lambda r:(sum(split_tone(x)[0][0] in 'aeiouü' for x in r[1:]),len(r)))
def join(syl):
    o=''
    for s in syl:
        o+=("'" if o and split_tone(s)[0][0].lower() in 'aeo' and not o.endswith(' ') else '')+s
    return o
flat=lambda s:re.sub(r"[^a-zü\u0304\u0301\u030c\u0300]",'',unicodedata.normalize('NFD',s.lower()).replace('u\u0308','ü'))
BAD=re.compile(r'^(\"|surname |variant of|old variant|archaic variant|euphemistic variant|unofficial variant|used in |see |see also|also written|erhua variant|Japanese variant|\(archaic|archaic|CL:|also pr\.|Taiwan pr|abbr\. for|\(Tw\)|\(dialect\)|\(slang\)|\(literary\)|\(old\)|\(loanword\)$)',re.I)
RUDE=re.compile(r'penis|vagina|slang|lesbian|prostitut|vulgar|fuck|erotic|coitus|genital|brothel|whore|masturbat|homosexual|boob|sex worker|sexual inter|mistress',re.I)
def gloss(ms,n=3,mx=46):
    out=[]
    for strict in (1,0):
        for m in ms:
            if (strict and BAD.match(m)) or RUDE.search(m): continue
            m=re.sub(r'\([^()]*\)','',re.sub(r'\([^()]*\)','',m)) if strict or '(' not in m[:1] else m.strip('()')
            m=re.sub(r'\([^()]*$|^[^()]{0,60}\)(?=.)','',m) if m.count('(')!=m.count(')') else m
            m=re.sub(r'\[[^\]]*\]','',m); m=re.sub(r'^\(?[A-Za-z. ]{1,12}\) ?','',m); m='' if re.search(r'^(e\.g|classifier for|\W)',m) and strict else m; m=re.sub(r'\s+',' ',m).replace(' ,',',').replace(' ;',';').strip(' ;,.')
            for p in (x.strip() for x in m.split(';')):
                if p and p.lower() not in [o.lower() for o in out] and len(out)<n and len(', '.join(out+[p]))<=mx: out.append(p)
        if out: break
    return ', '.join(out) or re.sub(r'\s+',' ',ms[0])[:60]
def load():
    official={}
    for r in csv.DictReader(open(SRC+'ivankra/hsk30-expanded.csv',encoding='utf8')): official.setdefault(r['Simplified'],[]).append(r['Pinyin'])
    over={}
    for l in open(C+'words.txt',encoding='utf8'):
        l=l.split('#')[0].strip()
        if l: w,p,m=(l.split('|')+['',''])[:3]; over[w]=(p,m)
    seen={}; rows=[]; doubt=[]
    lists=[('newest',i,i) for i in range(1,8)]+[('old',i,8) for i in range(1,7)]+[('new',i,8) for i in range(1,8)]
    from pypinyin import pinyin,Style
    for kind,i,lv in lists:
        for r in json.load(open(SRC+f'hskvocab/wordlists/exclusive/{kind}/{i}.json',encoding='utf8')):
            w=r['simplified']
            if w in seen: continue
            seen[w]=1; F=r['forms']; op=[flat(p) for p in official.get(w,[])[:1]]
            guess=flat(''.join(x[0] for x in pinyin(w)))
            def score(f):
                p=f['transcriptions']['pinyin']; ms=f['meanings']; good=[m for m in ms if not BAD.match(m)]
                return (over.get(w,('',))[0] and flat(over[w][0])==flat(p), flat(p) in op, bool(good), p[0].islower(), flat(p)==guess, len(good))
            f=max(F,key=score); syl=[retone(y) for x in unicodedata.normalize('NFC',f['transcriptions']['pinyin']).replace('u:','ü').replace('˙',' ').replace("'",' ').replace('r5',' r').split() for y in split_syl(x)]
            ms=f['meanings']; good=[m for m in ms if not BAD.match(m)]
            if not good: # the entry only points at another one, so borrow that entry's meaning
                m2=re.search(r'variant of ([一-鿿]+)',' '.join(ms)); 
            e=over.get(w,('',''))[1] or gloss(ms)
            if len(F)>1 and not op and not over.get(w): doubt.append(w)
            py=over.get(w,('',))[0]; syl=[retone(y) for x in py.replace("'",' ').replace('r5',' r').split() for y in split_syl(x)] if py and flat(py)!=flat(join(syl)) else syl; e=re.sub(r'(, )?\b\d+\b(?=,|$)','',e).strip(', ') or e
            assert len(syl)==len(w) or w in ('',),(w,syl)
            rows.append([w,py or (lambda x:x[0]+x[1:].lower())(join(syl)),e,lv,f['traditional'],[num(s) for s in syl]])
    return rows,doubt
if __name__=='__main__':
    rows,doubt=load(); print(len(rows))
    import sys
    a,b=int(sys.argv[1]),int(sys.argv[2])
    if len(sys.argv)>3: rows=[r for r in rows if re.search(sys.argv[3],r[2])]
    print(' | '.join(f'{r[0]} {r[1]} {r[2]}' for r in rows if a<=r[3]<=b)); print('DOUBT',len(doubt),' '.join(doubt[:300]))
