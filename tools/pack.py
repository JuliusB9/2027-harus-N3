# Builds data/*.json and audio/*.mp3 from tools/content and the downloaded sources. See README.md.
import json,re,csv,random,os,sys
from collections import defaultdict
from build import *
D=OUT+'data/'
def dump(n,rows):
    open(D+n+'.json','w',encoding='utf8').write('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in rows)+'\n]\n')
def sections(f):
    cur=None
    for l in open(C+f,encoding='utf8'):
        l=l.rstrip('\n')
        if l.startswith('# '): cur=l[2:].split('|'); cur=(cur[0],cur[-1],[]); yield cur
        elif l and cur: cur[2].append(l)
def main():
    os.makedirs(D,exist_ok=True); bank=Bank(); A={}
    # kana
    kana=[]
    for k,r in B.items():
        if len(k)==2 and k[1] not in 'ゃゅょ' or k in 'ぁぃぅぇぉゔ': continue
        kana.append([k,bank.add('kana',kata(k),0.8,per=200)])
    greet=[('がんばって！','You can do it!'),('よろしく！','Nice to meet you!'),('はじめよう！',"Let's start!"),('いっしょに、れんしゅう！',"Let's practise together!"),('ななころび、やおき','Fall seven times, get up eight.')]
    greet=[[a,romaji(a.replace('、',' ')),b,bank.add('kana',a,per=200)] for a,b in greet]
    cheer=[]
    for tier,_,lines in list(sections('cheers.txt')):
        for l in lines:
            jp,kn,ro,en=l.split('|'); cheer.append([int(tier),jp,kn,ro,en,bank.add('cheer',spoken(jp.strip('！。'),kn.strip('！。').replace(' ','')),0.95)])
    # words
    packs={'words-themes':[]}; index={'word':[],'kanji':[],'phrase':[]}
    secs=[(a,b,list(c)) for a,b,c in list(sections('themes.txt'))]
    first={'food','fruit','drinks','animals','nature','home','places','people','hobby','daily','chat','feelings','online','travel','health'}
    for sid,name,lines in secs:
        for l in lines:
            w,en=l.split('|'); e,_,k=w.partition('/'); k=k or e
            packs['words-themes'].append([sid,'w:'+k,e,k if e!=k else e,romaji(k),en,bank.add('t'+sid,spoken(e,k) if e!=k else spoken(k,k))])
        index['word'].append({'id':sid,'g':'Everyday' if sid in first else 'Work & IT','name':name,'n':len(lines),'pack':'words-themes'})
    seen=set(); vocab={}
    for lv in(5,4,3):
        rows=[]
        for x in csv.DictReader(open(f'n{lv}.csv',encoding='utf8')):
            cl=lambda s:re.sub(r'[\(（\[【].*?[\)）\]】]','',re.split('[;；、,/・]',s.replace('～','').replace('~','').strip())[0]).strip()
            e,k=cl(x['expression']),cl(x['reading']) or cl(x['expression'])
            if not e or not re.fullmatch('[ぁ-ゖァ-ヶー]+',k) or (e,k) in seen: continue
            m=re.sub(r'\s+',' ',x['meaning']).strip().rstrip('.;,'); 
            while len(m)>58 and re.search('[,;]',m): m=re.split(r'[,;](?=[^,;]*$)',m)[0]
            seen.add((e,k)); vocab[(e,k)]=(m,lv); rows.append((e,k,m))
        random.Random(7).shuffle(rows)
        for i in range(0,len(rows),50):
            sid=f'n{lv}-{i//50+1}'; ch=rows[i:i+50]
            for e,k,m in ch:
                key=bank.add(f'n{lv}w',spoken(e,k)); vocab[(e,k)]=(m,lv,key)
                packs.setdefault(f'words-n{lv}',[]).append([sid,f'j:{e}|{k}',e,k,romaji(k),m,key])
            index['word'].append({'id':sid,'g':f'N{lv}','name':f'Set {i//50+1}','n':len(ch),'pack':f'words-n{lv}'})
    # kanji
    K=scan.K
    RAD={'亻':'person','氵':'water','扌':'hand','艹':'grass','⻌':'road','辶':'road','⻖':'hill','⻏':'town','阝':'hill','忄':'heart','⺗':'heart','犭':'animal','⺨':'animal','礻':'altar','衤':'clothes','刂':'knife','宀':'roof','广':'cliff roof','疒':'sickness','冖':'cover','囗':'enclosure','灬':'fire','飠':'food','𩙿':'food','罒':'net','攵':'strike','夂':'slow legs','彳':'step','冫':'ice','匚':'box','儿':'legs','隹':'small bird','頁':'head','⺕':'broom hand','彐':'broom hand','⺍':'sparks','𠂉':'bent person','𠂊':'bent person','⺤':'claw','爫':'claw','龶':'growing plant','𡗗':'three people under one line','⺌':'small','业':'row','戋':'spears','マ':'katakana ma','ム':'nose','⺮':'bamboo','𥫗':'bamboo','⺹':'old person','耂':'old person','⺷':'sheep','糸':'thread','貝':'shell, money','寸':'inch','又':'right hand','殳':'weapon','斤':'axe','欠':'open mouth','厶':'nose','勹':'wrap','厂':'cliff','尸':'body','幺':'tiny thread','廴':'long stride','弋':'stake','彡':'hair strokes','巾':'cloth','卩':'kneeling person','㔾':'kneeling person','丶':'dot','丨':'stick','丿':'slash','亠':'lid','凵':'open box','勿':'must not','豕':'pig','豸':'beast','酉':'sake jar','釆':'separate','雨':'rain','革':'leather','音':'sound','月':'moon, flesh','木':'tree','日':'sun','言':'words','⻊':'foot','𧾷':'foot','牜':'cow','王':'king','玉':'jewel','禾':'grain','穴':'hole','虍':'tiger','行':'go','門':'gate','立':'stand','士':'samurai','土':'earth','寺':'temple','口':'mouth','目':'eye','田':'rice field','力':'power','大':'big','小':'small','心':'heart','火':'fire','石':'stone','竹':'bamboo','羊':'sheep','舟':'boat','虫':'bug','車':'car','馬':'horse','魚':'fish','鳥':'bird','金':'metal','食':'food','戈':'spear','方':'direction','矢':'arrow','皿':'dish','示':'altar','衣':'clothes','十':'ten','刀':'sword','子':'child','女':'woman','山':'mountain','弓':'bow','工':'craft','己':'self','干':'dry','止':'stop','毛':'fur','水':'water','牛':'cow','犬':'dog','瓦':'tile','生':'life','白':'white','皮':'skin','羽':'feather','耳':'ear','自':'self','舌':'tongue','色':'colour','見':'see','角':'horn','谷':'valley','豆':'bean','赤':'red','走':'run','足':'foot','身':'body','里':'village','長':'long','非':'not','面':'face','風':'wind','飛':'fly','首':'neck','高':'tall','黒':'black','龰':'foot','兄':'older brother','吾':'I, five mouths','翟':'pheasant'}
    fixcap={'japan','china','england','america','france','germany','india','buddhist','buddha','chinese','japanese','korea','monday','tuesday','asia','english'}
    def mean(k,n=3):
        out=[]
        for m in K[k]['meanings']:
            m=re.sub(r'\(.*?\)','',m).strip().lower(); m=' '.join(w.capitalize() if w in fixcap else w for w in m.split())
            if m and m not in out: out.append(m)
        return ', '.join(out[:n])
    st={}
    for l in open(C+'stories.txt',encoding='utf8'): st[l[0]]=l[2:].strip()
    byk=defaultdict(list)
    for (e,k),v in vocab.items():
        for c in set(e): byk[c].append((e,k,*v))
    # hand-written meanings from the first version, now in English
    PIC=json.load(open(C+'pictures.json',encoding='utf8'))
    en={k:m for g in PIC for k,m in g[2]}
    fmt=lambda r:(lambda p:p[0]+(f'({p[1]})' if len(p)>1 else ''))(r.strip('-').split('.'))
    def rec(k):
        v=K[k]; kun=list(dict.fromkeys(fmt(x) for x in v['readings_kun'])); on=list(dict.fromkeys(kata(x.strip('-')) for x in v['readings_on']))
        ex=sorted(byk.get(k,[]),key=lambda x:(x[3]*-1,len(x[0])))
        full=[x.replace('(','').replace(')','') for x in kun]; say=None
        solo=[x for x in ex if x[0]==k]
        if solo: say=solo[0][1]
        if not say:
            for x in ex:
                if x[1] in full and x[0][0]==k: say=x[1];break
        say=say or (hira(on[0]) if on else full[0])
        # put the reading we teach first, and keep the list short
        kun.sort(key=lambda x:x.replace('(','').replace(')','')!=say); on.sort(key=lambda x:hira(x)!=say)
        comps=[c for c in scan.comps(k) if not c.startswith('CDP')]
        parts=[[c,RAD.get(c) or (mean(c,1) if c in K and K[c]['meanings'] else '')] for c in dict.fromkeys(comps)] if len(comps)>1 else []
        if any(not p[1] for p in parts): parts=[p for p in parts if p[1]]
        if len(comps)>1 and len(set(comps))==1 and parts: parts=parts*len(comps)
        exs=[[x[0],x[1],romaji(x[1]),x[2],x[4]] for x in ex if not(x[0]==k)][:4]
        if solo: exs=[[solo[0][0],solo[0][1],romaji(solo[0][1]),solo[0][2],solo[0][4]]]+exs[:3]
        s=open(f'kvg/kanji/{ord(k):05x}.svg',encoding='utf8').read()
        paths=[re.sub(r'(\.\d)\d+',r'\1',p) for _,p in re.findall(r'<path id="[^"]*-s(\d+)"[^>]* d="([^"]+)"',s)]
        lv=v['jlpt_new']
        return {'k':k,'l':lv,'m':en.get(k) or mean(k),'say':say,'ro':romaji(say),'kun':kun[:5],'on':on[:4],'p':parts,'t':st.get(k,''),'ex':exs,'s':paths,'a':bank.add(f'n{lv}k' if lv else 'xk',spoken(k,say) if solo else spoken(say,say))}
    pic=[]
    for sid,name,items in PIC:
        for k,_ in items: r=rec(k); r['set']=sid; pic.append(r)
        index['kanji'].append({'id':sid,'g':'Pictures','name':name,'n':len(items),'pack':'kanji-pictures'})
    packs['kanji-pictures']=pic; allk={r['k']:r for r in pic}
    for lv in(5,4,3,2,1):
        ks=sorted((k for k in K if K[k]['jlpt_new']==lv),key=lambda k:(K[k]['freq'] or 9999))
        for i,k in enumerate(ks):
            r=rec(k); allk[k]=r; r['set']=f'k{lv}-{i//20+1}'; packs.setdefault(f'kanji-n{lv}',[]).append(r)
        for i in range(0,len(ks),20): index['kanji'].append({'id':f'k{lv}-{i//20+1}','g':f'N{lv}','name':''.join(ks[i:i+4]),'n':len(ks[i:i+20]),'pack':f'kanji-n{lv}'})
    # phrases
    packs['phrases']=[]
    for sid,name,lines in list(sections('phrases.txt')):
        for l in lines:
            jp,e=l.split('|'); kn,ro=reading(jp); packs['phrases'].append([sid,'p:'+jp,jp,kn,ro,e,bank.add('p'+sid,sub(jp),0.92)])
        index['phrase'].append({'id':sid,'g':'Work & IT' if sid in('office','qa','meeting','email','interview') else 'Everyday','name':name,'n':len(lines),'pack':'phrases'})
    # JLPT
    for sid,_,lines in list(sections('jlpt.txt')):
        out=[]
        for l in lines:
            p=l.split('|'); t=p[0]
            if t in'GV':
                assert len(p)==4,l; o=p[2].split(';'); assert len(set(o))==4,l; full=p[1].replace('＿',o[0]); assert '＿' in p[1]
                kn,ro=reading(full); out.append({'t':t,'q':p[1],'o':o,'x':p[3],'kn':kn,'ro':ro,'a':bank.add('q'+sid.lower(),sub(full).replace('「','').replace('」',''),0.92)})
            else:
                assert len(p)==5,l; o=p[3].split(';'); assert len(set(o))==4,l; kn,ro=reading(p[1])
                if t=='R': a=bank.add('q'+sid.lower(),sub(p[1]),0.95)
                else: a=bank.add('q'+sid.lower(),[[sub(m.group(2)),2 if m.group(1)=='A' else -5] for m in re.finditer(r'([AB]):(.*?)(?=[AB]:|$)',p[1])],0.95)
                out.append({'t':t,'s':p[1],'q':p[2],'o':o,'x':p[4],'kn':kn,'ro':ro,'a':a})
        packs['jlpt-'+sid.lower()]=out; index.setdefault('jlpt',{})[sid]={x:sum(q['t']==x for q in out) for x in'GVRL'}
    bank.render()
    at=bank.at
    def fill(x):
        if isinstance(x,list): return [fill(y) for y in x]
        if isinstance(x,dict): return {k:fill(v) for k,v in x.items()}
        return at.get(x,x) if isinstance(x,str) else x
    for n,rows in packs.items(): dump(n,fill(rows))
    rd=defaultdict(set)
    for (e,k) in vocab: rd[e].add(k)
    for r in packs['words-themes']: rd[r[2]].add(r[3])
    for k,r in allk.items():
        rd[k]|={hira(x) for x in K[k]['readings_on']}|{x.strip('-').split('.')[0] for x in K[k]['readings_kun']}|{x.strip('-').replace('.','') for x in K[k]['readings_kun']}
    json.dump({k:sorted(x.strip('-') for x in v) for k,v in rd.items()},open(D+'readings.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
    index['kana']={k:at[a] for k,a in kana}; index['cheer']=[c[:5]+[at[c[5]]] for c in cheer]; index['greet']=[g[:3]+[at[g[3]]] for g in greet]
    json.dump(index,open(D+'index.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
    print({n:len(r) for n,r in packs.items()}); print('kanji total',len(allk),'words',len(vocab)+len(packs['words-themes']))
    print('no story N5/N4:',''.join(k for k,r in allk.items() if r['l'] in(5,4) and not r['t']),'| no reading:',[k for k,r in allk.items() if not r['say']][:9])
    for k in '休学円新聞働確': print({x:allk[k][x] for x in('k','m','say','kun','on','p')},allk[k]['ex'][:2])
if __name__=='__main__': main()
