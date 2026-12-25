# fx.py: the film's transitions, made from finished frames (uint8 arrays H x W x 3)
import numpy as np, os
from PIL import Image, ImageFilter
K=2 if os.environ.get('K4')=='1' else 1   # 4K or Full HD
H,W=1080*K,1920*K
io=lambda x:np.where(x<.5,4*x**3,1-(-2*x+2)**3/2)          # slow, fast, slow
def shift(a,d,ax): return np.roll(a,d,ax)
def box(strip,n,ax):   # moving average along one side, exact
    n=max(1,int(n)); 
    if n==1: return strip
    c=np.cumsum(strip,axis=ax,dtype=np.int32); s=[slice(None)]*3; t=list(s); s[ax]=slice(n,None); t[ax]=slice(None,-n)
    return ((c[tuple(s)]-c[tuple(t)])//n).astype(np.uint8)
def whip(A,B,u,d):
    """a fast pan: d = 'l','r','u','d' is where the camera looks to; u 0..1; pictures mirror into each other"""
    ax=1 if d in 'lr' else 0; S=W if ax else H; rev=d in 'lu'
    f=lambda X:np.flip(X,ax) if rev else X; m=lambda X:np.flip(X,ax)
    tiles=[f(A),m(f(A)),m(f(B)),f(B)]; pos=lambda x:3*S*float(io(np.clip(x,0,1))); x0=pos(u); v=int(min(900*K,max(1,.75*(pos(u+.035)-pos(u-.035)))))
    idx=np.arange(int(x0)-v//2,int(x0)-v//2+S+v); idx=np.clip(idx,0,4*S-1); k0,k1=idx[0]//S,idx[-1]//S
    big=np.concatenate(tiles[k0:k1+1],ax); r=np.take(big,idx-k0*S,ax); o=box(r,v,ax); o=np.take(o,np.arange(S),ax,mode='clip'); return np.flip(o,ax) if rev else o
def slide(X,dy):   # look up by dy pixels, the sky mirrored above it
    if dy<=0: return X
    dy=int(dy); return np.concatenate([X[:dy][::-1],X[:H-dy]],0)
def vblur(X,n):
    if n<2: return X
    P=np.pad(X,((n//2+1,n-n//2),(0,0),(0,0)),'edge'); return box(P,n,0)[:H]
def sky(A,B,u):
    """tilt up into the sky, come down somewhere else"""
    e=lambda x:float(io(np.clip(x,0,1))); T=.62*H
    ya=lambda x:T*2*e(x/2) if x<1 else T*(1+(x-1)); g=lambda x:T*e(min(1,x*1.0))*1.0
    a=T*min(1,2*e(u)) ; b=T*min(1,2*(1-e(u))); v=int(abs(e(u+.02)-e(u-.02))*2*T*.7)
    k=np.clip((u-.34)/.32,0,1); k=k*k*(3-2*k)
    out=np.zeros((H,W,3),np.float32)
    if k<1: out+=(1-k)*vblur(slide(A,a),v)
    if k>0: out+=k*vblur(slide(B,b),v)
    return out.astype(np.uint8)
def scale(X,s,cx,cy):
    def ix(n,c):
        q=((np.arange(n)-c)/s+c); q=np.abs(q); q=np.where(q>n-1,2*(n-1)-q,q); return np.clip(q,0,n-1).astype(np.int32)
    return X[ix(H,cy)][:,ix(W,cx)]
def zoom(A,B,u,cx=W/2,cy=H/2):
    """push through one picture into the next"""
    e=float(io(u)); n=9; d=abs(float(io(min(1,u+.05)))-float(io(max(0,u-.05)))); out=np.zeros((H,W,3),np.float32)
    k=np.clip((u-.40)/.20,0,1)
    for i in range(n):
        j=(i/(n-1)-.5)*d*.8
        if k<1: out+=(1-k)*scale(A,np.exp(1.5*max(0,e+j)),cx,cy)
        if k>0: out+=k*scale(B,np.exp(-1.0*max(0,1-e-j)),W/2,H/2)
    return (out/n).astype(np.uint8)
_y,_x=np.mgrid[0:H,0:W].astype(np.float32)
def ripple(A,B,u,cx=W*.5,cy=H*.72):
    """a ring runs over the picture like a drop on water; the next place is inside it"""
    dx,dy=(_x-cx)/K,(_y-cy)/K*1.7; r=np.sqrt(dx*dx+dy*dy)+1e-3; R=-160+(2500)*(u**1.35); q=(r-R)
    env=np.exp(-(q/150)**2)*min(1,(1-u)*4); am=34*np.sin(q*.052)*env; sx=np.clip(_x+dx/r*am*K,0,W-1).astype(np.int32); sy=np.clip(_y+dy/r*am/1.7*K,0,H-1).astype(np.int32)
    m=np.clip(.5-q/70,0,1)[...,None]; m=m*m*(3-2*m); o=A[sy,sx]*(1-m)+B[sy,sx]*m; o+=(np.clip(np.sin(q*.052+.9),0,1)**6*env*70)[...,None]
    return np.clip(o,0,255).astype(np.uint8)
def bloom(X):
    s=Image.fromarray(X).resize((240,135),Image.BILINEAR).filter(ImageFilter.GaussianBlur(9)).resize((W,H),Image.BILINEAR); return np.asarray(s,np.float32)
def flash(A,B,u,tint=(255,226,178)):
    """a burst of warm light, out of it the next place"""
    k=float(np.clip(u/.42,0,1)**2.2 if u<.42 else np.clip((1-u)/.58,0,1)**1.8); X=A if u<.42 else B; o=X.astype(np.float32); g=bloom(X)*1.6+np.array(tint,np.float32)*.55; o=o*(1-.35*k)+k*g
    return np.clip(o,0,255).astype(np.uint8)
def leak(A,B,u):
    """a soft dissolve under a sweep of sunlight"""
    k=np.clip((u-.15)/.7,0,1); k=k*k*(3-2*k); o=A*(1-k)+B*k; c=(-.3+1.6*u)*W; a=np.exp(-(((_x-c)+(_y-H/2)*.45)/(420*K))**2)*np.sin(np.pi*u)*.75
    L=a[...,None]*np.array([255,158,72],np.float32); return np.clip(255-(255-o)*(255-L)/255,0,255).astype(np.uint8)
def fade(A,B,u): k=u*u*(3-2*u); return (A*(1-k)+B*k).astype(np.uint8)
def dip(A,B,u): X,k=(A,1-u*2) if u<.5 else (B,u*2-1); return (X*np.float32(k*k*(3-2*k))).astype(np.uint8)
def bars(X,k):   # wide-film bars, k 0..1
    h=int(round(134*K*k)); 
    if h>0: X=X.copy(); X[:h]=0; X[H-h:]=0
    return X
