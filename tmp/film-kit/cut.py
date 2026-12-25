# cut.py out.mp4 [small] [from to]: the cinematic cut. Every cut sits on a beat (16 frames); pictures come from out/final (or v1/film), previews stand in for missing shots with `small`
import sys,os,json,subprocess,numpy as np
from multiprocessing import Pool
from PIL import Image
import fx
FPS=24;B=16;out=sys.argv[1];small='small' in sys.argv
G1,G2,G3,G4=[max(1,round(len(os.listdir(f'out/final/{g}'))/B)) if os.path.isdir(f'out/final/{g}') else round(len(os.listdir(f'out/final-hd/{g}'))/B) if os.path.isdir(f'out/final-hd/{g}') else 0 for g in ('51pick','52ride','53leap','54give')]
# shot, beats, how we get into it
E=[('00river',12,'open'),('03park',5,'leak'),('09landing',5,'soft'),('04arch',4,'soft'),('38marina',6,'soft'),('37temple',7,'sky'),('26road',5,'soft'),('26boat',5,'soft'),('26cafes',4,'soft'),('36yard',4,'soft'),('39aero',4,'soft'),('35banhmi',3,'soft'),('34market',3,'soft'),('32play',4,'soft'),('33djoy',4,'soft'),('01open',6,'soft'),('43sleeper',6,'leak'),('42lake',8,'ripple'),('30lake',4,'leak'),('31swans',3,'fade'),('32deer',5,'fade'),
 ('15melt',10,'sky'),('12sunfl',5,'leak'),('06garden',8,'ripple'),('06fish',6,'soft'),('11isle',14,'soft'),('16ripples',9,'soft'),('07beer',6,'ripple'),('08square',12,'soft'),('09wharf',6,'soft'),('27front',5,'soft'),('10bike',6,'leak'),
 ('51pick',G1,'dip'),('52ride',G2,'soft'),('53leap',G3,'soft'),('54give',G4,'flash'),
 ('13pool',14,'leak'),('20melt',10,'soft'),
 ('40drone',10,'flash'),('21tunnel',4,'soft'),('22cafe',5,'soft'),('46bus',4,'soft'),('48deck',6,'soft'),('27led',8,'soft'),('23lights',6,'leak'),('41harbour',6,'soft'),('28river',5,'fade'),('45lotte',6,'soft'),('47merid',5,'soft'),('44majes',6,'soft'),('29hue',5,'soft'),('29lake',3,'ripple'),('24marina',7,'flash'),
 ('25zoom',10,'sky2'),('25final',10,'fade'),('99photo',8,'fade')]
HALF=dict(soft=7,whip=8,zoom=9,ripple=13,flash=12,leak=12,fade=7,sky=5,sky2=10,dip=8)
kind=lambda k:'whip' if k[:4]=='whip' else k
def find(s):
    for d in ('out/final/','out/final-hd/','v1/film/'):   # final-hd: the Full HD pictures, for a shot not filmed in 4K yet
        if os.path.isdir(d+s) and len(os.listdir(d+s))>20: return d+s
    return None
S=[]
for s,b,k in E:
    p=find(s)
    if p and b: S.append(dict(s=s,p=p,n=len(os.listdir(p)),L=b*B,k=k))
t=0
for i,q in enumerate(S): q['a']=t; t+=q['L']; q['z']=t
S[0]['k']='open';N=t
UPOUT={'01open','38marina','32deer'};UPIN={'37temple','15melt'}
for i,q in enumerate(S):   # which picture of the shot stands at its first frame in the film
    hi=0 if i==0 else (0 if kind(q['k']) in ('whip','zoom') else HALF[q['k']]); hi=min(hi,max(0,q['n']-q['L']))
    q['o']=hi
    if q['s'] in UPOUT: q['o']=max(0,q['n']-q['L']-5)
    if q['s'] in UPIN: q['o']=5
def cursor(im,i):   # the mouse pointer, on the same path the water was stirred with
    import math; from PIL import ImageDraw,ImageFilter
    t=i/24; W,H=im.size; k=W/1920; x=(0.5+0.3*math.sin(t*1.5))*W; y=(0.72+0.12*math.sin(t*2.6+0.6))*H
    P=[(0,0),(0,41),(9.5,32),(16,47),(23,44),(16.5,29.5),(29,29.5)]; S=3
    m=Image.new('L',(int(90*k)*S,int(90*k)*S),0); ImageDraw.Draw(m).polygon([((a+18)*k*S,(b+18)*k*S) for a,b in P],fill=255); m=m.resize((int(90*k),)*2,Image.LANCZOS)
    e=m.filter(ImageFilter.MaxFilter(5 if k<1.5 else 9)); sh=m.filter(ImageFilter.GaussianBlur(4*k)).point(lambda v:v//2); o=(int(x-18*k),int(y-18*k))
    im.paste((0,0,0),(o[0]+int(3*k),o[1]+int(5*k)),sh); im.paste((25,30,40),o,e); im.paste((255,255,255),o,m); return im
def pic(q,f):
    i=min(q['n']-1,max(0,q['o']+f-q['a'])); im=Image.open(f"{q['p']}/{i:04d}.jpg").convert('RGB'); im=cursor(im,i) if q['s']=='16ripples' else im
    return np.asarray(im if im.size==(fx.W,fx.H) else im.resize((fx.W,fx.H),Image.BICUBIC))
_T={}
def title(name):
    if name not in _T:
        f=f'titles-4k/{name}.png' if fx.K==2 else f'titles/{name}.png'
        if not os.path.exists(f): _T[name]=None
        else:
            im=Image.open(f); bb=im.getbbox(); a=np.asarray(im.crop(bb),np.float32); _T[name]=(bb,a[...,:3],a[...,3:]/255)
    return _T[name]
def caption(X,q,f):
    T=title(q['s'])
    if T is None: return X
    g=f-q['a']; L=q['L']; st,ri,ho=(84,24,14) if q['s']=='00river' else (54,24,0) if q['s']=='25final' else (10,12,12)
    k=min(1,max(0,(g-st)/ri)); 
    if ho: k=min(k,max(0,min(1,(L-ho-g+ (0 if q['s']!='00river' else -10))/ho)))
    if k<=0: return X
    e=1-(1-k)**3; off=46*fx.K if q['s']=='25final' else 0; dy=int(round(16*fx.K*(1-e))) if g<L/2 else 0; (x0,y0,x1,y1),c,a=T; y0+=dy+off; y1=min(fx.H,y1+dy+off); h=y1-y0; X=X.copy(); R=X[y0:y1,x0:x1].astype(np.float32); al=a[:h]*k; X[y0:y1,x0:x1]=(R*(1-al)+c[:h]*al).astype(np.uint8); return X
LEAP=next((q for q in S if q['s']=='53leap'),None);SLOW=json.load(open('leap.json')) if LEAP and os.path.exists('leap.json') else None   # frames of the shot where time is slow
def barsat(f):
    k=0
    if f<S[0]['z']+20: k=max(k,min(1,(S[0]['z']+20-f)/20))
    if LEAP and SLOW: a,z=LEAP['a']+SLOW[0]-LEAP['o'],LEAP['a']+SLOW[1]-LEAP['o']; k=max(k,min(1,max(0,(f-a+10)/12))*min(1,max(0,(z+8-f)/10)))
    q=next((q for q in S if q['s']=='25final'),None)
    if q:
        e=min(1,max(0,(f-q['a']-6)/26))
        if q is not S[-1]: e=min(e,max(0,1-(f-q['z']+7)/24))   # the bars open again for the photo at the end
        k=max(k,e)
    return k*k*(3-2*k)
def frame(f):
    i=next(i for i,q in enumerate(S) if f<q['z']); q=S[i]; X=None
    for j in (i,i+1):
        if 0<j<len(S):
            k=S[j]['k'];h=HALF[kind(k)];c=S[j]['a']
            if c-h<=f<c+h:
                P,Q=S[j-1],S[j];u=(f-c+h+.5)/(2*h);A=caption(pic(P,f),P,f);Bb=pic(Q,f);m=kind(k)
                X=fx.whip(A,Bb,u,k[4]) if m=='whip' else fx.zoom(A,Bb,u) if m=='zoom' else fx.ripple(A,Bb,u) if m=='ripple' else fx.flash(A,Bb,u) if m=='flash' else fx.leak(A,Bb,u) if m=='leak' else fx.dip(A,Bb,u) if m=='dip' else fx.fade(A,Bb,u)
    if X is None: X=caption(pic(q,f),q,f)
    X=fx.bars(X,barsat(f))
    g=min(1,f/18)*min(1,(N-1-f)/26)
    if g<1: X=(X*np.float32(g)).astype(np.uint8)
    if small: X=np.asarray(Image.fromarray(X).resize((640,360),Image.BILINEAR))
    return X.tobytes()
def plan():
    s=lambda f:round(f/FPS,4); at={q['s']:q for q in S}; P=dict(D=N/FPS,cuts=[[s(q['a']),q['k']] for q in S[1:]],title=s(84))
    first=lambda names:next((s(q['a']) for q in S if q['s'] in names),None); sec=[[0,0],[s(S[0]['z']),1]]
    sun,ngt,gam=first(['15melt']),first(['40drone']),first(['51pick','52ride']); G=[q for q in S if q['s'] in ('51pick','52ride','53leap','54give')]; ge=s(G[-1]['z']) if G else None   # the gameplay: from gam to ge
    if sun: sec.append([sun,2])
    if ngt: sec.append([ngt,3]); P['rise']=[ngt]
    if gam: sec+=[[gam,4],[ge,2 if (ngt or 0)>ge else 3]]
    if LEAP and SLOW: a,z=[s(LEAP['a']+x-LEAP['o']) for x in SLOW]; P['slow']=[a,z]; sec+=[[s(LEAP['a']),4],[a,5],[z,4]]
    if '25zoom' in at: sec.append([s(at['25zoom']['a']),6])
    P['sections']=sorted(sec); D=N/FPS; e1=(sun or D); e2=(ngt or D)
    P['amb']=[['river.m4a',0,D,.30],['birds.m4a',0,e1+3,.45],['night.m4a',e2-3,D,.22]]
    if gam: P['amb']+=[['birds.m4a',gam,ge,.40]]   # the ride is by day
    P['boom']=[s(at[k]['a']+x-at[k]['o']) for k,v in json.load(open('bursts.json')).items() if k in at for x in v] if os.path.exists('bursts.json') else []
    if '16ripples' in at: r=np.random.default_rng(2); P['water']=[s(at['16ripples']['a'])+.5+i*.36+float(r.uniform(-.08,.08)) for i in range(14)]
    if os.path.exists('game.json') and gam: P['game']=[[s(at[k]['a']),v[0]+at[k]['o']/FPS,*v[1:]] for k,v in json.load(open('game.json')).items() if k in at]; P['duck']=[[gam,ge,.62]]
    for n in ('05leap','14ride'):   # the game's sound comes forward in its short pieces too
        if n in at and 'duck' in P: P['duck'].append([s(at[n]['a']),s(at[n]['z']),.7])
    if '07beer' in at: a,z=s(at['07beer']['a']),s(at['07beer']['z']); P['song']=[['karaoke1.m4a',a+.1,min(a+4.15,D),1.25]]; P.setdefault('duck',[]).append([a-.3,z+.5,.65])   # the friends sing, softly, and the music steps back
    json.dump(P,open('plan.json','w')); return P
if __name__=='__main__':
    P=plan(); print(len(S),'shots',N,'frames',round(N/FPS,1),'s'); print(' '.join(f"{q['s']}@{q['a']/FPS:.1f}" for q in S))
    r=[int(x) for x in sys.argv if x.isdigit()] or [0,N]
    subprocess.run([sys.executable,'music3.py','plan.json','music3.wav'],check=True)
    sz='640x360' if small else f'{fx.W}x{fx.H}'
    ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',sz,'-r','24','-i','-','-ss',str(r[0]/FPS),'-i','music3.wav','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','veryfast' if small else 'medium' if fx.K==2 else 'slow','-crf','25' if small else '18','-maxrate','60M' if fx.K==2 else '16M','-bufsize','120M' if fx.K==2 else '32M','-profile:v','high','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-movflags','+faststart','-t',str((r[1]-r[0])/FPS),out],stdin=subprocess.PIPE)
    with Pool(int(os.environ.get('J','3'))) as p:
        for x in p.imap(frame,range(*r),chunksize=4): ff.stdin.write(x)
    ff.stdin.close(); ff.wait(); print(out,round(os.path.getsize(out)/1e6,1),'MB')
