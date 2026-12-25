# sub3.py preview|final [names]: jobs for the cinematic cut, all in the one queue, in film order
import json,sys,math,os
K4=os.environ.get('K4')=='1'
exec(open('shots3.py').read()); mode=sys.argv[1]; names=sys.argv[2:] or list(S3)
T=dict(x=218.6,z=189,ry=1.024);c,s=math.cos(T['ry']),math.sin(T['ry']);x0=T['x']-c*15;z0=T['z']+s*15;P=lambda d,y:[x0+c*d,y,z0-s*d]
S3['21tunnel'][3].extend([[P(-1,1.7),P(17,2.8),70],[P(7,1.9),P(24,2.6),68],[P(14.5,2.0),P(31,2.5),66]])
S3['22cafe'][3].extend([[[60.2,3.7,358.5],[64.6,2.2,336],66],[[61.8,3.3,351],[66,3,329],66],[[62.0,3.1,347.5],[66.8,3.8,325.5],66]])
for i,n in enumerate(S3):
    if n not in names: continue
    l,N,e,k,x=S3[n]; pre=mode=='preview'
    j=dict(name=('pre7/' if pre else 'final/')+n,frames=N,ease=e,keys=k,light=l,**x)
    if not j.pop('own',0) and 'follow' not in j: j['T']=(9000 if pre else 12000)+40*i
    if pre:
        j.update(gap=1000/24,warm=2,only=[0,N//4,N//2,3*N//4,N-1])
        if 'pointer' in j: j.pop('only'); j.update(frames=48,warm=20)
        if 'melt' in j: j.update(only=[j['melt'][0]]+[int(N*q) for q in (.3,.45,.6,.8,.99)],gap=1200)
    else: j.update(w=3840 if K4 else 1920,h=2160 if K4 else 1080,warm=4)
    json.dump(j,open(f"jobs/cine/{'a' if pre else 'b'}{i:02d}{n}.json",'w'))
# the two places and the bike ride that the first film already had, filmed again in the same look
