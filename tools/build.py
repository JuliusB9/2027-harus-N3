import json,re,sys,os,csv,subprocess,math
from collections import Counter,defaultdict
from multiprocessing import Pool
import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); os.chdir(os.environ.get('DARUMA_SRC',HERE+'/src'))
import scan, pyopenjtalk as pj
C=HERE+'/content/'; OUT=os.environ.get('DARUMA_OUT',os.path.dirname(HERE))+'/'
kata=lambda s:''.join(chr(ord(c)+96) if 'ぁ'<=c<='ゖ' else c for c in s)
hira=lambda s:''.join(chr(ord(c)-96) if 'ァ'<=c<='ヶ' else c for c in s)
# ---- romaji
B={}
for row,r in [('あいうえお','a i u e o'),('かきくけこ','ka ki ku ke ko'),('さしすせそ','sa shi su se so'),('たちつてと','ta chi tsu te to'),('なにぬねの','na ni nu ne no'),('はひふへほ','ha hi fu he ho'),('まみむめも','ma mi mu me mo'),('やゆよ','ya yu yo'),('らりるれろ','ra ri ru re ro'),('わをんゔ','wa o n vu'),('がぎぐげご','ga gi gu ge go'),('ざじずぜぞ','za ji zu ze zo'),('だぢづでど','da ji zu de do'),('ばびぶべぼ','ba bi bu be bo'),('ぱぴぷぺぽ','pa pi pu pe po'),('ぁぃぅぇぉ','a i u e o')]:
    for k,x in zip(row,r.split()): B[k]=x
for k,r in zip('きしちにひみりぎじびぴ','ky sh ch ny hy my ry gy j by py'.split()):
    for y,v in zip('ゃゅょ','auo'): B[k+y]=r+v
B.update({'てぃ':'ti','でぃ':'di','ふぁ':'fa','ふぃ':'fi','ふぇ':'fe','ふぉ':'fo','うぃ':'wi','うぇ':'we','しぇ':'she','ちぇ':'che','じぇ':'je','でゅ':'dyu','ゔぁ':'va','とぅ':'tu'})
M=dict(zip('aiueo','āīūēō'))
def romaji(s):
    s=hira(s);o='';d=False;i=0
    while i<len(s):
        c=s[i]
        if c=='っ': d=True;i+=1;continue
        if c=='ー':
            if o and o[-1] in M:o=o[:-1]+M[o[-1]]
            i+=1;continue
        r=B.get(s[i:i+2]) if len(s[i:i+2])==2 else None
        if r:i+=2
        else: r=B.get(c,c if ord(c)<128 else '');i+=1
        if r and not r[0].isalpha(): o+=r;continue
        if d and r:r=('t' if r.startswith('ch') else r[0])+r;d=False
        o+=r
    return o
# ---- sentence reading, split into phrases
SUB=[('何ですか','なんですか'),('何と言','なんと言'),('何分','ナンプン'),('バスなら十分','バスならジュップン'),('十分だけ','ジュップンだけ'),('袋はいりません','袋は要りません'),('三匹','さんびき'),('重そう','おもそう'),('ドアが開きます','ドアがあきます'),('画面が開かない','画面がひらかない'),('N4','エヌよん'),('IT','アイティー'),('七月十日','シチガツトオカ'),('明後日','あさって'),('A:',''),('B:','')]
def sub(t):
    for x,y in SUB: t=t.replace(x,y)
    return t
def reading(t):
    kana=[];pron=[];prev=None
    for w in pj.run_frontend(sub(t)):
        su,pos,g,rd=w['string'],w['pos'],w['pos_group1'],w['read'].replace('’','')
        if pos=='記号' or re.fullmatch('[、。？！?!「」・]+',su):
            if kana and su not in '「」': kana[-1]+=su; pron[-1]+={'。':'.','、':',','？':'?','！':'!'}.get(su,'')
            prev=None; continue
        k=su if re.fullmatch('[ァ-ヶー]+',su) else hira(su) if re.fullmatch('[ぁ-ゖー]+',su) else hira(rd)
        k=k.replace('あづけ','あずけ'); q=k
        if pos=='助詞' and su[-1] in 'はへを': q=k[:-1]+{'は':'わ','へ':'え','を':'お'}[su[-1]]
        join=pos in('助詞','助動詞') or g in('接尾','非自立') or (kana and w.get('chain_flag')==1)
        if kana and kana[-1][-1] in '。、？！': join=False
        gap=(pos=='助詞' and g!='接続助詞') or (pos=='助動詞' and k[:2] in('です','でし','だ','だっ') and prev=='名詞')
        if join and kana: kana[-1]+=k; pron[-1]+=(' ' if gap and not kana[-1][:-len(k)].endswith('っ') else '')+q
        else: kana.append(k); pron.append(q)
        prev=pos
    k=' '.join(kana)
    for x in('ナンプン','ジュップン','シチガツトオカ'): k=k.replace(x,hira(x))
    return k,' '.join(romaji(x) for x in pron).replace('okagesa made','okagesama de')
def norm(p):
    p=re.sub('(?<=[オコソトノホモヨロゴゾドボポョォ])ウ','ー',p);p=re.sub('(?<=[エケセテネヘメレゲゼデベペェ])イ','ー',p)
    return p.replace('ヅ','ズ').replace('ヂ','ジ').replace('ヲ','オ').replace("’",'')
def spoken(expr,read):
    ref=norm(pj.g2p(kata(read),kana=True))
    for c in (expr,read):
        if norm(pj.g2p(c,kana=True))==ref: return c
    return kata(read)
# ---- audio
def synth(a):
    text,speed,shift=a
    parts=[]
    for t,s in (text if isinstance(text,list) else [(text,shift)]):
        x,sr=pj.tts(t,speed=speed,half_tone=s); x=np.asarray(x,dtype=np.float64)
        on=np.where(np.abs(x)>250)[0]
        if len(on): x=x[max(0,on[0]-1200):on[-1]+2400]
        parts+= [x,np.zeros(int(sr*.35))]
    x=np.concatenate(parts[:-1]); m=np.abs(x).max() or 1
    return (x/m*26000).astype(np.int16)
class Bank:
    def __init__(s): s.jobs={}; s.files=defaultdict(list); s.where={}
    def add(s,group,text,speed=1.0,shift=0.0,per=50):
        key=json.dumps([text,speed],ensure_ascii=False)
        if key not in s.jobs:
            n=len(s.files[group]); s.files[group].append(key); s.jobs[key]=(text,speed,shift); s.where[key]=(f'{group}{n//per}',n%per)
        return key
    def render(s,only=None):
        os.makedirs(OUT+'audio',exist_ok=True); keys=list(s.jobs)
        with Pool() as p: wav=dict(zip(keys,p.map(synth,[s.jobs[k] for k in keys],chunksize=20)))
        by=defaultdict(list)
        for k in keys: by[s.where[k][0]].append(k)
        s.at={}; procs=[]
        for f,ks in by.items():
            t=0.15;buf=[np.zeros(int(48000*.15),np.int16)]
            for k in ks:
                d=len(wav[k])/48000; s.at[k]=[f,round(t,2),round(d,2)]; buf+=[wav[k],np.zeros(int(48000*.3),np.int16)]; t+=d+int(48000*.3)/48000
            pr=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar','48000','-ac','1','-i','-','-ar','24000','-c:a','libmp3lame','-b:a','32k','-reservoir','0','-write_xing','0','-id3v2_version','0',OUT+f'audio/{f}.mp3'],stdin=subprocess.PIPE); pr.communicate(np.concatenate(buf).tobytes()); assert pr.returncode==0
        print('audio files',len(by),'clips',len(keys),'MB',round(sum(os.path.getsize(OUT+f'audio/{f}.mp3') for f in by)/1e6,1))
