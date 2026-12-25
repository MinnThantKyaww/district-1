# music3.py <plan.json> <out.wav>: an original piece at 90 bpm (16 film frames a beat) that follows the film, the sound of every transition, the places' own ambience and the game's own sounds
import numpy as np, subprocess, sys, json, os
sr=48000; P=json.load(open(sys.argv[1])); D=P['D']; n=int(D*sr); rng=np.random.default_rng(7); TAIL=sr*7
SND='../../public/sounds/'; beat=60/90; bar=4*beat
f=lambda m:440*2**((m-69)/12)
class Bus:
    def __init__(s): s.b=np.zeros((2,n+TAIL))
    def add(s,x,t,pan=0,g=1):
        i=int(t*sr)
        if i<0: x=x[...,-i:]; i=0
        if i>=n: return
        if x.ndim==1:
            p=(np.asarray(pan)+1)*np.pi/4; x=np.stack([x*np.cos(p),x*np.sin(p)])
        x=x[:,:n+TAIL-i]; s.b[:,i:i+x.shape[1]]+=x*g
mus,drm,fx,amb=Bus(),Bus(),Bus(),Bus()
T=lambda d:np.arange(int(d*sr))/sr
def pluck(m,d=2.6,b=1.0):
    t=T(d); x=sum(a*np.sin(2*np.pi*f(m)*k*np.sqrt(1+2e-4*k*k)*t)*np.exp(-t*(1.3+.9*k)) for k,a in ((1,1),(2,.42*b),(3,.2*b),(4,.12*b),(6,.05*b))); return x*np.minimum(1,t/.004)*.16
def pad(m,d,b=.28):
    t=T(d+2.2); e=np.minimum(1,t/1.2)*np.minimum(1,np.maximum(0,(d+2.2-t))/2.2)
    return sum(np.sin(2*np.pi*f(m)*(1+x)*t+p)+b*np.sin(4*np.pi*f(m)*(1+x)*t+p*2)+b*.4*np.sin(6*np.pi*f(m)*(1+x)*t+p) for x,p in ((-.0016,0),(.0017,2),(0,4)))*e*.016
def noise(d,lo,hi):   # band of noise
    N=int(d*sr); X=np.fft.rfft(rng.standard_normal(N)); q=np.fft.rfftfreq(N,1/sr); X*=1/(1+(lo/np.maximum(q,1))**4)/(1+(q/hi)**4); x=np.fft.irfft(X,N); return x/np.abs(x).max()
def sweep(d,f0,f1,peak,w=.9):   # noise whose pitch slides f0 -> f1, loudest at `peak` (0..1)
    N=int(d*sr); hop=1024; out=np.zeros(N+4096); win=np.hanning(4096)
    for i in range(0,N,hop):
        u=i/N; c=f0*(f1/f0)**u; X=np.fft.rfft(rng.standard_normal(4096)); q=np.maximum(np.fft.rfftfreq(4096,1/sr),1); X*=np.exp(-(np.log2(q/c)/w)**2); out[i:i+4096]+=np.fft.irfft(X)*win
    x=out[:N]; u=np.arange(N)/N; e=np.where(u<peak,(u/peak)**2.4,(np.maximum(0,1-u)/(1-peak))**1.8); x/=np.sqrt((x**2).mean())+1e-9; return x*e*.1
def sub(d,f0,f1,k): t=T(d); ph=2*np.pi*(f1*t+(f0-f1)*(1-np.exp(-t*k))/k); return np.sin(ph)*np.exp(-t*2.6/d*1.4)*np.minimum(1,t/.004)
def drop(m,g=1): t=T(.5); return np.sin(2*np.pi*(f(m)*t*(1+.55*t*4)))*np.exp(-t*13)*np.minimum(1,t/.003)*g
def kick(): t=T(.38); return np.sin(2*np.pi*(46*t+60*(1-np.exp(-t*30))/30*2))*np.exp(-t*9)*np.minimum(1,t/.002)
def hat(g=1): t=T(.08); return np.diff(rng.standard_normal(len(t)),prepend=0)*np.exp(-t*60)*g
def clap(): t=T(.24); return noise(.24,900,5200)*(np.exp(-t*26)+.5*np.exp(-np.maximum(0,t-.018)*30)*(t>.018))
def rev(x): return x[::-1].copy()
# ---- how the energy goes: [seconds, level]; 0 intro, 1 day, 2 sunset (soft), 3 night (full), 4 game (drive), 5 slow motion, 6 ending
sec=P['sections']; lev=lambda t:[l for s,l in sec if s<=t+1e-6][-1]
ch=[(50,[62,66,69,73]),(47,[59,62,66,69]),(43,[59,62,67,69]),(45,[57,61,64,69])]
mel=[[(0,81),(1.5,78),(2,76),(3,74)],[(0,73),(1,74),(2.5,78)],[(0,76),(1,74),(2,71),(3,74)],[(0,76),(2,73),(3,69)],[(0,81),(.5,83),(1.5,81),(2.5,78)],[(0,78),(1.5,76),(2,74),(3,71)],[(0,74),(1,76),(2,78),(3,81)],[(0,83),(1.5,81),(3,76)]]
k=0
while k*bar<D-3:
    t=k*bar; b,c=ch[k%4]; l=lev(t); late=t>D-9
    for m in c: mus.add(pad(m,bar,.28 if l<3 else .42),t,rng.uniform(-.6,.6),1.15 if l in (3,6) else 1)
    if l>=3 and l!=5:
        for m in (c[0]+12,c[2]+12): mus.add(pad(m,bar,.5),t,rng.uniform(-.8,.8),.55)
    for q in ((0,) if l<3 or l==5 else (0,1.5,2.5)):
        tb=T(bar if l<3 else beat*1.3); mus.add(np.sin(2*np.pi*f(b-12+12*(b<45))*tb)*np.exp(-tb*(.8 if l<3 else 1.7))*np.minimum(1,tb/.012)*(.15 if l<3 else .17),t+q*beat)
    if l!=5:
        for i in range(8 if l<3 else 16):
            st=beat/2 if l<3 else beat/4
            if l<3 and late and i%2: continue
            if l>=3 and i%4==1: continue
            mus.add(pluck(c[[0,2,1,3,2,3,1,2][i%8]]+(12 if i%8 in(3,6) else 0),1.6,.5 if l<3 else .8),t+i*st+rng.uniform(0,.01),(-.55,.55)[i%2],.34 if l<3 else .25)
        if k>=1 and t<D-5:
            for q,m in mel[(k-1)%8]:
                if l==2 and q%1: continue
                mus.add(pluck(m,3.0),t+q*beat+rng.uniform(0,.012),.12,.95 if l!=3 else .85)
                if l>=3: mus.add(pluck(m+12,2.2,.5),t+q*beat+.012,-.25,.28)
    if l in (1,3,4,6) and not late:
        for q in ((0,2.5) if l==1 else (0,1.5,2.5) if l==3 else (0,1,2,3) if l==4 else (0,2)): drm.add(kick(),t+q*beat,0,.30 if l==1 else .42)
        if l>=3:
            for q in (1,3): drm.add(clap(),t+q*beat,.08,.10)
        for i in range(8 if l<3 else 16): drm.add(hat(.018 if i%2 else .008) if l<3 else hat(.022 if i%4==2 else .009),t+i*beat*(.5 if l<3 else .25),.35)
    k+=1
for i,m in enumerate((38,50,62,66,69,74,78,81)): mus.add(pluck(m,5.5),D-5.3+i*.06,(-.4,.4)[i%2],.95)
# ---- the transitions ----
# no wind: every cut gets the same soft chime as the light transition, a little run of plucked notes in the key of the bar, landing on the cut
def chime(t,g=1,up=True):
    c=ch[int(max(0,t)//bar)%4][1]; m=[c[0]+12,c[2]+12,c[3]+12,c[1]+24,c[2]+24]; m=sorted(m); m=m if up else m[::-1]
    for i,q in enumerate(m): fx.add(pluck(q,2.6,.35),t-.30+i*.075,(-.6,.6)[i%2],.24*g)
for t,k in P['cuts']:
    if k=='fade': continue
    chime(t)
    if k=='flash': fx.add(sub(1.8,85,34,7),t,0,.50)
    elif k=='ripple':
        for i,m in enumerate((86,81,90)): fx.add(drop(m),t-.2+i*.17,rng.uniform(-.6,.6),.12)
for t in P.get('rise',[]):   # one bar of notes that climb into the night, then a deep soft landing
    for i,q in enumerate((57,62,66,69,74,78,81,86)): fx.add(pluck(q,2.4,.5),t-bar+i*bar/8,(-.5,.5)[i%2],.22+.03*i)
    fx.add(sub(2.4,90,32,6),t,0,.6)
for t in P.get('boom',[]):   # far fireworks
    fx.add(noise(1.6,30,170)*np.exp(-T(1.6)*4.5),t,rng.uniform(-.5,.5),.30); c=rng.standard_normal(int(1.6*sr))*(rng.random(int(1.6*sr))<.004)*np.exp(-T(1.6)*2.6); fx.add(c,t+.18,rng.uniform(-.6,.6),.09)
for t in P.get('water',[]): fx.add(drop(rng.integers(76,92)),t,rng.uniform(-.7,.7),.12)
if P.get('title') is not None: t=P['title']; fx.add(sub(2.6,80,36,5),t,0,.5); [fx.add(pluck(m,4,.6),t+i*.05,(-.5,.5)[i%2],.5) for i,m in enumerate((50,62,69,74,81))]
if P.get('slow'):   # the leap: the world goes quiet, a low heartbeat, then the landing
    a,b=P['slow']; fx.add(sub(1.6,110,30,4),a,0,.55)
    q=a+.5
    while q<b-.35: fx.add(sub(.35,70,42,20),q,0,.55); fx.add(sub(.35,60,40,20),q+.2,0,.35); q+=.85
    fx.add(sub(1.4,120,36,9),b,0,.8)
# ---- the places ----
def rec(file,a,b,g,fade=1.5):
    a=max(0,a); b=min(D,b); d=b-a
    if d<.2: return
    p=subprocess.run(['ffmpeg','-v','error','-stream_loop','-1','-i',SND+file,'-t',str(d),'-ac','2','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout
    x=np.frombuffer(p,np.float32).reshape(-1,2).T.astype(np.float64); x=x*.06/np.sqrt((x**2).mean()+1e-9); t=np.arange(x.shape[1])/sr; amb.add(x*np.minimum(1,t/fade)*np.minimum(1,np.maximum(0,(d-t))/fade),a,0,g)
for file,a,b,g in P['amb']: rec(file,a,b,g)
for file,a,b,g in P.get('song',[]): rec(file,a,b,g,.12)   # a song sung in the place itself
# ---- room, balance ----
def wet(x,s,dec,g):
    ir=int(s*sr); h=rng.standard_normal((2,ir))*np.exp(-np.arange(ir)/sr*dec); h/=np.sqrt((h**2).sum(1,keepdims=True)); N=2**int(np.ceil(np.log2(x.shape[1]+ir))); return x+g*np.fft.irfft(np.fft.rfft(x,N)*np.fft.rfft(h,N),N)[:,:x.shape[1]]
M=wet(mus.b,2.6,2.5,.36); tt=np.arange(n+TAIL)/sr
if P.get('slow'):   # music goes under water while time is slow
    a,b=P['slow']; k=np.clip((tt-a)/.25,0,1)*np.clip((b-tt)/.06,0,1); X=np.fft.rfft(M); q=np.fft.rfftfreq(M.shape[1],1/sr); lo=np.fft.irfft(X/(1+(q/320)**2),M.shape[1]); M=M*(1-k)+lo*k*1.1
duck=np.ones(n+TAIL)
for a,b,g in P.get('duck',[]): duck*=1-(1-g)*np.clip((tt-a)/.8,0,1)*np.clip((b-tt)/.8,0,1)
O=(M+drm.b)*duck+wet(fx.b,1.6,3.2,.18)*.9+amb.b
if P.get('game'):   # the game's own sounds: start in the film, start in game.f32, length, loudness
    G=np.fromfile('game.f32',np.float32).reshape(-1,2).T.astype(np.float64)
    for st,g0,ln,g in P['game']:
        q=G[:,int(g0*sr):int((g0+ln)*sr)]; k=np.arange(q.shape[1])/sr; q=q*np.minimum(1,k/.2)*np.minimum(1,np.maximum(0,ln-k)/.2)*g; i=int(st*sr); q=q[:,:n-i]; O[:,i:i+q.shape[1]]+=q
O=O[:,:n]; t=tt[:n]; O=O*np.minimum(1,t/.5)*np.minimum(1,(D-t)/2.4); O=np.tanh(O/np.percentile(np.abs(O),99.95)*1.1)*.84
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-c:a','pcm_s16le',sys.argv[2]],input=O.T.astype(np.float32).tobytes(),check=True); print('sound',round(D,1),'rms',round(float(np.sqrt((O**2).mean())),3),'peak',round(float(np.abs(O).max()),2))
