import json,csv,re,sys,glob,os
from collections import Counter
K=json.load(open('kanji.json'))
ks=[k for k,v in K.items() if v['jlpt_new']]
def comps(k):
    s=open(f'kvg/kanji/{ord(k):05x}.svg',encoding='utf8').read()
    s=s[s.index('<g id="kvg:'+f'{ord(k):05x}"'):s.index('StrokeNumbers')]
    out=[];depth=0;stack=[]
    for m in re.finditer(r'<g ([^>]*)>|</g>|<path',s):
        t=m.group(0)
        if t=='</g>': 
            if stack: stack.pop()
        elif t=='<path':
            pass
        else:
            e=re.search(r'kvg:element="([^"]+)"',m.group(1)); part=re.search(r'kvg:part="(\d+)"',m.group(1)); 
            named=any(stack[1:])
            if stack and e and not named and not(part and part.group(1)!='1'): out.append(e.group(1))
            stack.append(bool(e))
    return out
if __name__=='__main__':
    miss=Counter();none=0;nofile=[]
    for k in ks:
        if not os.path.exists(f'kvg/kanji/{ord(k):05x}.svg'): nofile.append(k);continue
        c=comps(k)
        if len(c)<2: none+=1
        for x in c:
            if x not in K or not K[x]['meanings']: miss[x]+=1
    print(len(ks),'nofile',nofile,'no breakdown',none,'missing names',len(miss)); print(' '.join(f'{a}{b}' for a,b in miss.most_common(130)))
    print({k:comps(k) for k in '休語時間国電話飲食駅曜新聞'})
    for n in (5,4): print('N%d'%n,''.join(k for k in ks if K[k]['jlpt_new']==n))
