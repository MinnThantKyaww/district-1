# scan3.py [shots]: every finished frame small; reports missing, black or suddenly different pictures
import os,sys,json,numpy as np
from PIL import Image
done=json.load(open('scan3.json')) if os.path.exists('scan3.json') else {}
want=json.load(open('need.json'))
for s in sorted(os.listdir('out/final')):
    d='out/final/'+s; F=sorted(os.listdir(d))
    if s in want and len(F)<want[s] or done.get(s,{}).get('n')==len(F): continue
    p=None; m=[]; b=[]; j=[]
    for f in F:
        im=Image.open(f'{d}/{f}'); im.draft('RGB',(480,270)); a=np.asarray(im.convert('L').resize((192,108)),np.float32)
        m.append(a.mean()); b.append((a<6).mean()); 
        if p is not None: j.append(np.abs(a-p).mean())
        p=a
    j=np.array(j); med=np.median(j); bad=[int(i+1) for i in np.where(j>max(6*med,14))[0]]
    done[s]=dict(n=len(F),mean=[round(float(min(m)),1),round(float(max(m)),1)],black=round(float(max(b)),3),jump=bad[:8]); print(s,done[s])
json.dump(done,open('scan3.json','w'))
