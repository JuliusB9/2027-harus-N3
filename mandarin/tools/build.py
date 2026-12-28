# Builds ../data and ../audio. Steps: python build.py speak  (computer voice, slow)
#                                      python build.py        (writes data and audio)
import os,re,json,sys,subprocess,collections,unicodedata,difflib
import numpy as np
import voice,read
from words import load,num,mark,split_tone,split_syl
HERE=voice.HERE; SRC=voice.SRC; C=HERE+'/content/'; OUT=os.path.dirname(HERE)+'/'; H=SRC+'audiocmn/64k/'; WORD=0.92; LINE=0.95
han=lambda s:re.findall('[一-鿿]',s)
def content(f):
    head=None
    for l in open(C+f,encoding='utf8'):
        l=l.rstrip('\n')
        if l.startswith('# '): head=l[2:].split('|')
        elif l.strip(): yield head,l.split('|')
rows,_=load(); read.setup(); W={r[0]:r for r in rows}
FREQ={d['simplified']:d['frequency'] for d in json.load(open(SRC+'hskvocab/complete.json',encoding='utf8'))}
def syls(p,n=None):
    r=n and p[-1]=='r' and split_tone(p[-2:])[0]!='er'
    return [num(y) for x in re.findall(r"[^\s'-]+",(p[:-1] if r else p).lower()) for y in split_syl(x)]+(['r5'] if r else [])
# words whose first clip was unclear to a speech recogniser, and what to use instead: [speaker, ending, speed]
VOICES=json.load(open(C+'voices.json',encoding='utf8')) if os.path.exists(C+'voices.json') else {}
def human(w,s):
    f=H+(f'syllabs/cmn-{s[0].replace("ü","v")}.mp3' if len(s)==1 else f'hsk/cmn-{w}.mp3')
    return f if os.path.exists(f) and (w if len(s)>1 else s[0]) not in VOICES else None
def line(units,low=False):
    # one part per sentence, so long texts get a natural pause
    out=[[]]
    for u in units:
        if u in '.?!' and out[-1]: out[-1].append(u); out.append([])
        elif u not in '.?!': out[-1].append(u)
    out=[o for o in out if any(x[-1].isdigit() for x in o)]
    for o in out:
        if o[-1] not in '.?!': o.append('.')
    return [(['low'] if low else [])+o for o in out]
class Clips:
    def __init__(s): s.group=collections.defaultdict(list); s.where={}
    def add(s,group,job):
        k=json.dumps(job,ensure_ascii=False)
        if k not in s.where: s.where[k]=(group,len(s.group[group])); s.group[group].append(job)
        return ['CLIP',k]
    def word(s,g,w,sy):
        f=human(w,sy)
        if len(sy)==1: g='s'+sy[0][0]
        who,end,speed=VOICES.get(w if len(sy)>1 else sy[0],['','.',WORD])
        return s.add(g,['file',f] if f else ['say',([who] if who else [])+voice.word_units(sy,w)+[end],speed])
    def text(s,g,t):
        parts=[p for p in re.split(r'(?=[AB]:)',t) if p]; u=[]
        for p in parts: u+=line(read.read(re.sub('^[AB]:','',p))[1],p.startswith('B:'))
        return s.add(g,['say',u if len(u)>1 else u[0],LINE])
    def jobs(s): return [(j[1],j[2]) for g in s.group.values() for j in g if j[0]=='say']
    def render(s,per=50):
        os.makedirs(OUT+'audio',exist_ok=True); at={}; files=[(g,i//per,js[i:i+per]) for g,js in s.group.items() for i in range(0,len(js),per)]
        from multiprocessing import Pool
        with Pool(4) as p:
            for (g,n,js),d in zip(files,p.imap(sprite,[(f'{g}{"-" if g[-1].isdigit() else ""}{n}',js) for g,n,js in files])):
                for j,x in zip(js,d): at[json.dumps(j,ensure_ascii=False)]=x
        for f in os.listdir(OUT+'audio'):
            if f[:-4] not in {x[0] for x in at.values()}: os.remove(OUT+'audio/'+f)
        print('audio files',len(files),'clips',len(at),'MB',round(sum(os.path.getsize(OUT+'audio/'+f) for f in os.listdir(OUT+'audio'))/1e6,1)); return at
def sound(j):
    """any clip as 48 kHz samples, all about equally loud"""
    if j[0]=='file': y=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',j[1],'-f','s16le','-ac','1','-ar','48000','-'],capture_output=True,check=True).stdout,np.int16)/32768
    else:
        y=np.load(voice.path(j[1],j[2]))/32768; y=np.interp(np.arange(0,len(y)-1,44100/48000),np.arange(len(y)),y)
    w=480; e=np.sqrt(np.array([np.mean(y[i:i+w]**2) for i in range(0,max(w,len(y)-w),w)])); on=np.where(e>max(.012*np.abs(y).max(),.002))[0]
    y=y[max(0,on[0]*w-960):(on[-1]+1)*w+2400]; e=e[on[0]:on[-1]+1]; y=y*(.17/np.sqrt(np.mean(e[e>e.max()*.1]**2)))
    m=np.abs(y).max(); y=y*min(1,.8/m); n=240; y[:n]*=np.linspace(0,1,n); y[-n*4:]*=np.linspace(1,0,n*4); return (y*32767).astype(np.int16)
def sprite(a):
    f,js=a; t=.15; buf=[np.zeros(7200,np.int16)]; at=[]
    for j in js:
        y=sound(j); d=len(y)/48000; at.append([f,round(t,2),round(d,2)]); buf+=[y,np.zeros(14400,np.int16)]; t+=d+.3
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar','48000','-ac','1','-i','-','-ar','24000','-c:a','libmp3lame','-b:a','32k','-reservoir','0','-write_xing','0','-id3v2_version','0',OUT+f'audio/{f}.mp3'],input=np.concatenate(buf).tobytes(),check=True); return at
A=Clips(); LV={i:f'HSK {i}' for i in range(1,7)}|{7:'HSK 7-9',8:'Older lists'}
# ---------- characters ----------
D={}
for l in open(SRC+'mmah/dictionary.txt',encoding='utf8'): d=json.loads(l); D[d['character']]=d
G={}
def med(ms):
    """centre lines of brush strokes, without the brush's small ticks at the ends, as smooth paths"""
    from math import hypot,atan2,degrees
    o=[]; L=lambda a,b:hypot(b[0]-a[0],b[1]-a[1])
    def turn(a,b,c): d=abs(degrees(atan2(c[1]-b[1],c[0]-b[0])-atan2(b[1]-a[1],b[0]-a[0])))%360; return min(d,360-d)
    for m in ms:
        p=[(x*109/1024,(900-y)*109/1024) for x,y in m]
        p=[q for i,q in enumerate(p) if not i or L(p[i-1],q)>.6] or p[:1]
        while len(p)>2 and L(p[0],p[1])<13 and turn(*p[:3])>18: p=p[1:]
        while len(p)>2 and L(p[-2],p[-1])<10 and 20<turn(*p[-3:])<75: p=p[:-1]
        f=lambda q:f'{round(q[0],1):g} {round(q[1],1):g}'; d='M'+f(p[0])
        for i in range(1,len(p)):
            if i<len(p)-1 and turn(p[i-1],p[i],p[i+1])<50: n=p[i+1]; e=n if i==len(p)-2 else ((p[i][0]+n[0])/2,(p[i][1]+n[1])/2); d+=f'Q{f(p[i])} {f(e)}'
            elif not(i==len(p)-1 and d.endswith(' '+f(p[i]))): d+='L'+f(p[i])
        o.append(d)
    return o
for l in open(SRC+'mmah/graphics.txt',encoding='utf8'): d=json.loads(l); G[d['character']]=med(d['medians'])
phr=[(h,a[0],a[1]) for h,a in content('phrases.txt')]; thm=[(h,a[0],a[1]) for h,a in content('themes.txt')]
level={}
for r in sorted(rows,key=lambda r:r[3]):
    for c in han(r[0]): level.setdefault(c,r[3])
for h,w,e in thm:
    for c in han(w): level.setdefault(c,8)
nostroke=[c for c in level if c not in G]
rd=collections.defaultdict(collections.Counter); inw=collections.defaultdict(list)
for r in rows:
    if len(han(r[0]))==len(r[0])==len(r[5]):
        for c,s in zip(r[0],r[5]):
            if s!='r5': rd[c][s]+=10**(8-r[3])*(1 if s[-1]!='5' else .01)
        for c in set(r[0]): inw[c].append(r)
PLACE={'⿰':'left','⿱':'top'}
def tidy(d,mx=46):
    d=re.sub(r'\([^()]*\)|\[[^\]]*\]','',d); out=[]
    for p in re.split('[;,]',d):
        p=re.sub(r'\s+',' ',p).strip(' .')
        if p and p not in out and len(', '.join(out+[p]))<=mx and len(out)<3 and not re.search('surname|variant|radical|kangxi',p,re.I): out.append(p)
    return ', '.join(out)
NAMES={}; MEAN={a[0]:a[1] for _,a in content('chars.txt')}
for h,a in content('parts.txt'):
    NAMES[a[0]]=a[1]
def partname(c): return NAMES.get(c) or (W[c][2].split(',')[0] if c in W and W[c][3]<4 else '') or tidy(D.get(c,{}).get('definition',''),24).split(',')[0]
PICTURE=set('木山川日月火水土石田雨竹人口目耳手足女子力心犬牛马鸟鱼虫贝米车门刀一二三四五六七八九十上下中大小入出')
STROKELIKE='？乛亅乚丨丿丶㇒㇏㇀𠃌𠃍乀⺄'
def parts(c):
    x=D.get(c,{}).get('decomposition','')
    if c in PICTURE or (D.get(c,{}).get('etymology') or {}).get('type')=='pictographic': return []
    if len(x)<3 or x[0] not in '⿰⿱⿲⿳⿴⿵⿶⿷⿸⿹⿺⿻' : return []
    body=x[1:]
    if re.search('[⿰-⿻]',body):
        # keep whole pieces only: look for a known character with the same inner structure
        inv=parts.inv; out=[]; i=0
        def take(i):
            if body[i] in '⿰⿱⿴⿵⿶⿷⿸⿹⿺⿻': j=take(take(i+1)); return j
            if body[i] in '⿲⿳': return take(take(take(i+1)))
            return i+1
        while i<len(body):
            j=take(i); piece=body[i:j]; out.append(piece if len(piece)==1 else inv.get(piece,'？')); i=j
    else: out=list(body)
    return [[p,partname(p)] for p in out if p not in STROKELIKE and p!=c and partname(p)] if sum(p not in STROKELIKE for p in out)>1 else []
parts.inv={}
for k,d in D.items(): parts.inv.setdefault(d.get('decomposition',''),k)
STORY={a[0]:a[1] for _,a in content('stories.txt')}
def story(c,ps):
    if c in STORY: return STORY[c].strip('-')
    e=D.get(c,{}).get('etymology') or {}; t=e.get('type'); h=re.sub(r'\s+',' ',(e.get('hint') or '').replace('\xa0',' ')).strip().replace(' ;',';').replace(' .','.')
    if t=='pictophonetic' and e.get('phonetic'):
        s,p=e.get('semantic'),e['phonetic']; py=(D.get(p,{}).get('pinyin') or [''])[0]; own=[mark_num(x) for x in rd[c]] or D[c]['pinyin']
        nm=(NAMES.get(s) or h or partname(s)) if s else ''
        o=f'{s} ({nm}) hints at the meaning. ' if s and nm else ''
        if not py: return o.strip()
        same=any(split_tone(py)[0]==split_tone(q)[0] for q in own); close=any(difflib.SequenceMatcher(None,split_tone(py)[0],split_tone(q)[0]).ratio()>.45 for q in own)
        return o+(f'{p} ({py}) gives the sound.' if same else f'{p} ({py}) hints at the sound.' if close else f'{p} ({py}) once gave the sound, which has changed since.')
    if h: h=h[0].upper()+h[1:]; return h+('' if h[-1]=='.' else '.')
    return ''
def mark_num(s): return mark(s[:-1],int(s[-1]))
def common(c): return min((r[3]*1e6-(FREQ.get(r[0]) and 1e5/FREQ[r[0]]) for r in inw[c]),default=9e9)
charsets=[]; chars={}
def main_reading(c):
    if c in W and W[c][3]<4: return W[c][5][0]
    s=rd[c].most_common(1)[0][0] if rd[c] else num(D[c]['pinyin'][0])
    if s[-1]=='5' and c in W: return W[c][5][0]
    if s[-1]=='5': s=next((num(p) for p in D[c]['pinyin'] if num(p)[:-1]==s[:-1]),s)
    return s
def charrow(c):
    s=main_reading(c); tr=[]
    for r in inw[c]:
        if len(r[4])==len(r[0]):
            t=r[4][r[0].index(c)]
            if len(r[0])>1: tr.append(t)
    if not tr and c in W and len(W[c][4])==1: tr=[W[c][4]]
    tr=[t for t,_ in collections.Counter(tr).most_common() if t!=c]
    ps=parts(c); ex=sorted((r for r in inw[c] if len(r[0])>1),key=lambda r:(r[3],FREQ.get(r[0],1e9)))[:4]
    en=MEAN.get(c) or (W[c][2] if c in W else tidy(D[c].get('definition','')))
    return {'k':c,'l':level[c],'m':en,'ro':mark_num(s),'n':s,'rs':[x for x,_ in rd[c].most_common() if x!=s and x[-1]!='5' and x[:-1]+'5'!=s][:4],'tr':tr[:2],'p':ps,'t':story(c,ps),
      'ex':[[r[0],r[1],r[2],A.word(f'w{r[3]}',r[0],r[5])] for r in ex],'s':G[c],'a':A.word('s',c,[s])}
def build():
    # ---------- words ----------
    data=collections.defaultdict(list); ix={k:[] for k in ('word','char','phrase','sound')}
    packs=lambda ws:sorted({level[c] for w in ws for c in han(w)})
    seen=collections.OrderedDict()
    for h,w,e in thm: seen.setdefault((h[0],h[1],h[2]),[]).append((w,e))
    for (i,g,n),ws in seen.items():
        ix['word'].append({'id':'t-'+i,'g':g,'name':n,'n':len(ws),'pack':'words-themes','cp':packs([w for w,_ in ws])})
        for w,e in ws:
            p=W[w][1] if w in W else read.read(w,False)[0]; s=W[w][5] if w in W else syls(p,1); assert len(s)==len(w),(w,p,s)
            data['words-themes'].append(['t-'+i,w,p,e,A.word(f'w{W[w][3]}' if w in W else 't',w,s),' '.join(s)])
    PER=50
    for lv in range(1,9):
        ws=sorted((r for r in rows if r[3]==lv),key=lambda r:FREQ.get(r[0],1e9)); n=max(1,round(len(ws)/PER)); cut=[round(k*len(ws)/n) for k in range(n+1)]
        for k in range(n):
            part=ws[cut[k]:cut[k+1]]; i=f'w{lv}-{k+1}'
            ix['word'].append({'id':i,'g':LV[lv],'name':f'Set {k+1}','eg':' '.join(r[0] for r in part[:3]),'n':len(part),'pack':f'words-{lv}','cp':packs([r[0] for r in part])})
            for r in part: data[f'words-{lv}'].append([i,r[0],r[1],r[2],A.word(f'w{lv}',r[0],r[5]),' '.join(r[5])])
    # ---------- characters ----------
    for h,a in content('pictures.txt'):
        cs=[c for c in a[0] if c in level]; miss=[c for c in a[0] if c not in level]; miss and print('not in lists',miss)
        ix['char'].append({'id':'p-'+h[0],'g':'Pictures','name':h[1],'n':len(cs),'pack':'chars-pictures'})
        for c in cs: data['chars-pictures'].append(charrow(c)|{'set':'p-'+h[0]})
    for lv in range(1,9):
        cs=sorted((c for c in level if level[c]==lv and c in G),key=common); n=max(1,round(len(cs)/20)); cut=[round(k*len(cs)/n) for k in range(n+1)]
        for k in range(n):
            part=cs[cut[k]:cut[k+1]]; i=f'c{lv}-{k+1}'
            ix['char'].append({'id':i,'g':LV[lv],'name':''.join(part[:4]),'n':len(part),'pack':f'chars-{lv}'})
            for c in part: data[f'chars-{lv}'].append(charrow(c)|{'set':i})
    # ---------- phrases, praise, greetings ----------
    cur={}
    for (i,g,n),z,e in phr:
        if i not in cur: cur[i]={'id':'f-'+i,'g':g,'name':n,'n':0,'pack':'phrases'}; ix['phrase'].append(cur[i])
        cur[i]['n']+=1; p,_,u=read.read(z); data['phrases'].append(['f-'+i,z,p,e,A.text('p'+i,z),' '.join(u)])
    ix['cheer']=[];ix['greet']=[]
    for h,(z,e) in content('cheers.txt'):
        x=[z,read.read(z)[0],e,A.text('cheer',z)]; (ix['greet'] if h[0]=='greet' else ix['cheer']).append(x if h[0]=='greet' else [int(h[0])]+x)
    # ---------- pinyin ----------
    for h,a in content('pinyin.txt'):
        ss=a[1].split(); ix['sound'].append({'id':a[0],'g':h[0],'name':a[2],'note':a[3],'items':[[s,mark_num(s),A.word('s',s,[s])] for s in ss]})
    # ---------- HSK questions ----------
    ix['hsk']={}
    for h,a in content('hsk.txt'):
        lv=h[0]; k=f'hsk-{lv}'; t=a[0]
        if t in 'GV':
            o=a[2].split(';'); full=a[1].replace('＿',o[0]); q={'t':t,'q':a[1],'o':o,'x':a[3],'py':read.read(full)[0],'a':A.text('q'+lv[0],full)}; assert len(set(o))==4 and a[1].count('＿')==1,a
        else:
            o=a[3].split(';'); assert len(set(o))==4,a
            py='\n'.join((p[:2]+' ' if p[1:2]==':' else '')+read.read(re.sub('^[AB]:','',p))[0] for p in re.split(r'(?=[AB]:)',a[1]) if p)
            q={'t':t,'s':a[1],'q':a[2],'o':o,'x':a[4],'py':py,'a':A.text('q'+lv[0],a[1])}
        data[k].append(q); ix['hsk'].setdefault(lv,collections.Counter())[t]+=1
    # ---------- every reading of every character, for Speak ----------
    from pypinyin import pinyin,Style
    R={}
    for c in D:
        if '一'<=c<='鿿':
            v=pinyin(c,style=Style.TONE3,heteronym=True,neutral_tone_with_five=True,v_to_u=True)[0]; R[c]=' '.join(dict.fromkeys(x.replace('v','ü') for x in v+list(rd[c]) if re.fullmatch('[a-zü]+[1-5]',x)))
    data['readings']=R
    # the voice files write ü as v; the app always gets ü
    for k in data: # an explanation in Chinese ends with a Chinese full stop
        if k[:3]=='hsk':
            for q in data[k]: q['x']=re.sub(r'(?<=[一-鿿])\.$','。',q['x'])
    ue=lambda o:re.sub(r'\b([ln])v(e?[1-5])\b',r'\1ü\2',o) if isinstance(o,str) else [ue(x) for x in o] if isinstance(o,list) else o if isinstance(o,collections.Counter) else {k:ue(v) for k,v in o.items()} if isinstance(o,dict) else o
    return ue(data),ue(ix)
if __name__=='__main__':
    data,ix=build(); step=(sys.argv+[''])[1]
    print('chars',len(level),'without strokes',nostroke); jobs=A.jobs()
    if step=='speak': voice.run(jobs); print('DONE'); sys.exit()
    left=[j for j in jobs if not os.path.exists(voice.path(*j))]; print('clips',sum(map(len,A.group.values())),'computer voice',len(jobs),'not made yet',len(left))
    if step=='count': sys.exit()
    at=A.render()
    fill=lambda o:at[o[1]] if isinstance(o,list) and len(o)==2 and o[0]=='CLIP' else [fill(x) for x in o] if isinstance(o,list) else {k:fill(v) for k,v in o.items()} if isinstance(o,dict) else o
    os.makedirs(OUT+'data',exist_ok=True); data['index']=ix
    for k,v in data.items(): open(OUT+f'data/{k}.json','w',encoding='utf8').write(json.dumps(fill(v),ensure_ascii=False,separators=(',',':')))
    print({k:round(os.path.getsize(OUT+f'data/{k}.json')/1e3) for k in data})
