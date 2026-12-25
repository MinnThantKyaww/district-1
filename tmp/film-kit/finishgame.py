# finishgame.py: puts the recorded gameplay into the film's folders and finds the slow-motion jump and the sound pieces
import json,os,shutil,subprocess,sys
MAP=[('51pick','play1','A'),('52ride','play2','B'),('53leap','play3','B'),('54give','play4','C')]
for s,p,z in MAP:
    src=f'out/{p}{z}'; F=sorted(os.listdir(src)) if os.path.isdir(src) else []
    if len(F)<24: sys.exit(f'gameplay part {s} is missing or too short ({len(F)} pictures in {src}): look at play.log')
    d='out/final/'+s; shutil.rmtree(d,ignore_errors=True); os.makedirs(d)
    for i,f in enumerate(F): shutil.copy(f'{src}/{f}',f'{d}/{i:04d}.jpg')
T=[r for r in json.load(open('out/play3-track.json')) if r['z']=='B']
a=next((i for i,r in enumerate(T) if str(r.get('note','')).startswith('jump over')),None); b=next((i for i,r in enumerate(T) if str(r.get('note','')).startswith('landed')),None)
if a is None or b is None: sys.exit('no jump over a car in the recording: run the gameplay again')
json.dump([a,b+9],open('leap.json','w')); print('slow motion',a,b+9)
subprocess.run([sys.executable,'gametrack.py'],check=True); subprocess.run(['node','gamesound.cjs','gametrack.json','game.f32'],check=True)
g,o=0,{}
for s,_,_ in MAP: n=len(os.listdir('out/final/'+s)); o[s]=[round(g/24,4),round(n/24,4),.8]; g+=n
json.dump(o,open('game.json','w')); print(o)
