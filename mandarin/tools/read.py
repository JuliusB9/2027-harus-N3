# Pinyin for whole sentences: split into words, look each one up, then apply tone changes for the voice only.
import re,sys,logging
import jieba; jieba.setLogLevel(logging.ERROR)
from pypinyin import pinyin,Style
from words import load,num,mark,join
import voice
# Words whose reading or grouping the tools get wrong in our own sentences.
FIX={'印度尼西亚人':'Yìndùníxīyà rén','买单':'mǎidān','左转':'zuǒ zhuǎn','发给':'fā gěi','我们':'wǒmen','长大':'zhǎngdà','还书':'huán shū','查收':'cháshōu','慢走':'màn zǒu','试试':'shìshi','谈谈':'tántan','看看':'kànkan','问问':'wènwen','拍拍':'pāipai','重现':'chóngxiàn','重启':'chóngqǐ','都':'dōu','得':'de','地':'de','了':'le','着':'zhe','过':'guo','还':'hái','行':'xíng','长':'cháng','为':'wèi','只':'zhǐ','种':'zhǒng','好':'hǎo','那':'nà','哪':'nǎ','给':'gěi','会':'huì','谁':'shéi','什么':'shénme','什么样':'shénmeyàng','怎么':'zěnme','呢':'ne','吗':'ma','吧':'ba','啊':'a','您':'nín','和':'hé','要':'yào','把':'bǎ','被':'bèi','对':'duì','多':'duō','多长':'duō cháng','少':'shǎo','少放':'shǎo fàng','大':'dà','上':'shàng','下':'xià','里':'lǐ','家':'jiā','没':'méi','的':'de','地上':'dìshang','子':'zi','们':'men','几':'jǐ','天':'tiān','分':'fēn','两':'liǎng','看':'kàn','说':'shuō','听':'tīng','更':'gèng','中':'zhōng','间':'jiān','干什么':'gàn shénme','干':'gàn'}
D={}; FREQ=jieba.dt
def setup():
    rows,_=load(); jieba.initialize()
    for r in rows: D[r[0]]=r[1]
    for l in open(voice.HERE+'/content/fix.txt',encoding='utf8'):
        l=l.strip()
        if l and l[0]!='#': w,p=l.split('|'); FIX[w]=p
def cut(t):
    # fewest words from our own lists, common words first when it is a tie
    import math
    n=len(t); best=[(0,0,[])]+[None]*n
    for i in range(n):
        if best[i] is None: continue
        for j in range(i+1,min(n,i+9)+1):
            w=t[i:j]
            if j==i+1 or w in FIX or w in D:
                c=(best[i][0]+1,best[i][1]-math.log((FREQ.FREQ.get(w) or 0)+1),best[i][2]+[w])
                if best[j] is None or c[:2]<best[j][:2]: best[j]=c
    return best[n][2]
def syllables(p): return re.findall(r"[^\s']+",p)
def split_word(p,n,w=''):
    from words import split_syl,split_tone
    r=n>1 and p[-1]=='r' and (split_tone(p[-2:])[0]!='er' or (w[-1:]=='儿' and 'é' not in p[-2:])); out=[y for x in syllables(p[:-1] if r else p) for y in split_syl(x)]+(['r'] if r else [])
    return out if len(out)==n else None
def read(t,cap=True):
    """returns (pinyin text, units for the voice, dictionary syllables as numbers)"""
    show=[];say=[]
    for w in cut(t):
        if re.fullmatch('[一-鿿]+',w):
            p=FIX.get(w) or D.get(w) or join([x[0] for x in pinyin(w)])
            s=split_word(p,len(w),w)
            if not s: s=[x[0] for x in pinyin(w)]; print('??',w,p,s,file=sys.stderr)
            show.append(p); say+=[(c,'r5' if x=='r' else num(x)) for c,x in zip(w,s)]
        elif w.strip():
            m={'。':'.','，':',','？':'?','！':'!','、':',','：':':','；':';','“':'“','”':'”','…':'...'}.get(w,w)
            if show and m in '.,?!:;”': show[-1]+=m
            elif m=='“': show.append(m)
            else: show.append(m)
            say.append((w,{'.':'.','?':'?','!':'!'}.get(m,',') if m not in '“”' else ''))
    units=[];run=[];ch=''
    def flush():
        nonlocal run,ch
        if run: units.extend(voice.word_units(run,ch))
        run=[];ch=''
    for c,u in say:
        if u and u[-1].isdigit(): run.append(u); ch+=c
        else:
            flush()
            if u: units.append(u)
    flush()
    text=re.sub(r'“ ','“',' '.join(show)); text=text if not cap else re.sub(r'(^|[.?!:] )([“]?)(\w)',lambda m:m[1]+m[2]+m[3].upper(),text)
    return text,units,[u for c,u in say if u and u[-1].isdigit()]
if __name__=='__main__':
    setup()
    for f in sys.argv[1:]:
        for l in open('content/'+f,encoding='utf8'):
            if l[0]=='#': continue
            a=l.rstrip('\n').split('|')
            t=a[1].replace('＿',a[2 if a[0] in 'GV' else 0].split(';')[0]) if f=='hsk.txt' else a[0]
            print(re.sub('[AB]:','',t),'=',read(re.sub('[AB]:','',t))[0])
