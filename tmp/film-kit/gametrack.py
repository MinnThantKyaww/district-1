# gametrack.py: joins the tracks of the game shots in film order, for the game's own sounds
import json,os
T=[]
for k,(s,p,z) in enumerate((('51pick','play1','A'),('52ride','play2','B'),('53leap','play3','B'),('54give','play4','C'))):
    n=len(os.listdir('out/final/'+s));t=[r for r in json.load(open(f'out/{p}-track.json')) if r['z']==z]
    t=t[:n]+[dict(t[-1]) for _ in range(n-len(t))]
    for r in t: r['z']='ABCD'[k]
    T+=t
json.dump(T,open('gametrack.json','w'));print(len(T))
