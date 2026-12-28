# Speaks pinyin syllables with MeloTTS, or with Kokoro where that is clearer. Tones are given for every syllable, so readings are never guessed.
import os,json,hashlib,re,collections,sys
import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); SRC=os.environ.get('PANDA_SRC',HERE+'/src')+'/'; M=SRC+'melo/'; CACHE=SRC+'spoken/'
sess=None; TOK={}; PH={}; EN={}
def setup():
    global sess
    import onnxruntime as ort
    from pypinyin import pinyin,Style
    o=ort.SessionOptions(); o.intra_op_num_threads=1; o.inter_op_num_threads=1; sess=ort.InferenceSession(M+'model.onnx',o)
    for l in open(M+'tokens.txt',encoding='utf8'):
        a=l.rstrip('\n').rsplit(' ',1); TOK[a[0]]=int(a[1])
    c={}
    for l in open(M+'lexicon.txt',encoding='utf8'):
        p=l.split(); n=(len(p)-1)//2
        if len(p[0])==1 and '一'<=p[0]<='鿿':
            y=pinyin(p[0],style=Style.TONE3,neutral_tone_with_five=True,v_to_u=False)[0][0]
            if y[-1]==p[1+n]: c.setdefault(y[:-1],collections.Counter())[' '.join(p[1:1+n])]+=1
        elif p[0].isascii(): EN[p[0]]=(p[1:1+n],[int(x) for x in p[1+n:]])
    PH.update({k:v.most_common(1)[0][0].split() for k,v in c.items()})
    PH.update({'r':['EE','er'],'m':['m','u'],'hm':['h','en'],'ng':['EE','en'],'dei':['d','ei'],'zhei':['zh','ei'],'shei':['sh','ei'],'ei':['EE','ei'],'dia':['d','ia'],'pia':['p','ia'],'fiao':['f','iao']})
def sandhi(w):
    # w: syllables of one word, like ['ni3','hao3']; returns how it is really said
    w=list(w)
    for i in range(len(w)-1):
        a,b=w[i],w[i+1]
        if a[-1]=='3' and b[-1]=='3' and a!='r3': w[i]=a[:-1]+'2'
    return w
def wave(units,speed=1.0):
    ph=['_'];tn=[0]
    for u in units:
        if u in ',.?!': ph+=[u];tn+=[0]
        elif u.startswith('en:'): a,t=EN[u[3:]]; ph+=a; tn+=t
        else:
            p=PH[u[:-1]]; t=5 if u=='r5' else int(u[-1]); ph+=p; tn+=[t]*len(p)
    ph.append('_');tn.append(0)
    x=[0];t=[0]
    for a,b in zip(ph,tn): x+=[TOK[a],0]; t+=[b,0]
    y=sess.run(None,{'x':np.array([x],np.int64),'x_lengths':np.array([len(x)],np.int64),'tones':np.array([t],np.int64),'sid':np.array([1],np.int64),'noise_scale':np.array([.4],np.float32),'length_scale':np.array([1/speed],np.float32),'noise_scale_w':np.array([.5],np.float32)})[0].reshape(-1)
    return y
KS=None; KT={}; KP={}
def kokoro(units,sid,speed):
    """the second voice model, at 44.1 kHz; it takes bopomofo with a tone number"""
    global KS
    K=SRC+'kokoro/'
    if KS is None:
        import onnxruntime as ort
        from pypinyin import pinyin,Style
        o=ort.SessionOptions(); o.intra_op_num_threads=1; o.inter_op_num_threads=1
        for l in open(K+'tokens.txt',encoding='utf8'): a=l.rstrip('\n').rsplit(' ',1); KT[a[0]]=int(a[1])
        c={}
        for l in open(K+'lexicon-zh.txt',encoding='utf8'):
            p=l.split()
            if len(p[0])==1:
                y=pinyin(p[0],style=Style.TONE3,neutral_tone_with_five=True,v_to_u=False)[0][0]
                if y[-1]==p[-1]: c.setdefault(y[:-1],collections.Counter())[' '.join(p[1:-1])]+=1
        KP.update({k:v.most_common(1)[0][0].split() for k,v in c.items()})
        KS=(ort.InferenceSession(K+'model.onnx',o),np.memmap(K+'voices.bin',np.float32,'r').reshape(103,510,1,256))
    t=[]
    for u in units:
        if u in ',.?!': t.append(KT[u])
        elif u=='r5': t.insert(-1,KT['R'])
        else: t+=[KT[a] for a in KP[u[:-1]]]+[KT[u[-1]]]
    y=KS[0].run(None,{'tokens':np.array([[0]+t+[0]],np.int64),'style':np.array(KS[1][sid][len(t)]),'speed':np.array([speed],np.float32)})[0].reshape(-1)
    # it opens with a short "uh" before the first consonant: cut at the dip that follows it
    w=240; e=np.array([np.abs(y[i:i+w]).max() for i in range(0,len(y)-w,w)])/np.abs(y).max(); a=int(np.argmax(e>.04)); top=a+int(np.argmax(e[a:a+10])); m=top
    while m<a+20 and m+1<len(e) and (e[m]>.5*e[top] or e[m+1]<e[m]): m+=1
    if m<a+20 and e[m]<=.5*e[top]: y=y[m*w:].copy(); y[:w]*=np.linspace(0,1,w)
    return np.interp(np.arange(0,len(y)-1,24000/44100),np.arange(len(y)),y)
def trim(y,sr=44100):
    m=np.abs(y).max() or 1; w=int(sr*.01); e=np.array([np.abs(y[i:i+w]).max() for i in range(0,len(y),w)])/m
    on=np.where(e>.035)[0]; return y[max(0,on[0]*w-int(sr*.02)):(on[-1]+1)*w+int(sr*.05)]/m
def path(units,speed): return CACHE+hashlib.sha1(json.dumps([units,speed]).encode()).hexdigest()[:20]+'.npy'
def make(job):
    units,speed=job; f=path(units,speed)
    if not os.path.exists(f):
        if sess is None: setup()
        parts=[]
        for u in (units if units and isinstance(units[0],list) else [units]):
            # 'low' marks the second speaker of a conversation: said faster, then stretched, which lowers the voice
            if u[0]=='low': y=wave(u[1:],speed/.82); y=np.interp(np.arange(0,len(y)-1,.82),np.arange(len(y)),y)
            elif u[0][0]=='@': y=kokoro(u[1:],int(u[0][1:]),speed)
            else: y=wave(u,speed)
            parts+=[trim(y),np.zeros(int(44100*.4))]
        np.save(f+'.tmp.npy',(np.concatenate(parts[:-1])*28000).astype(np.int16)); os.replace(f+'.tmp.npy',f)
    return f
def run(jobs,n=4):
    from multiprocessing import Pool
    os.makedirs(CACHE,exist_ok=True); jobs=[j for j in jobs if not os.path.exists(path(*j))]
    with Pool(n) as p:
        for i,_ in enumerate(p.imap_unordered(make,jobs,chunksize=8)):
            if i%250==0: print(i,'of',len(jobs),flush=True)
def word_units(syl,ch):
    # 不 and 一 change tone with what follows
    w=[s.replace('ü','v') for s in syl]; c=[x for x in ch]
    if len(c)==len(w):
        for i in range(len(w)-1):
            n=w[i+1][-1]
            if c[i]=='不' and w[i]=='bu4' and n=='4': w[i]='bu2'
            if c[i]=='一' and w[i]=='yi1' and (i==0 or c[i-1] not in '第十') and c[i+1] not in '月号一二三四五六七八九十': w[i]='yi2' if n=='4' else 'yi4' if n in '123' else w[i]
    return sandhi(w)
