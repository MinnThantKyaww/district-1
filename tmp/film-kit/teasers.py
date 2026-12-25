# teasers.py: short pieces of the recorded gameplay for earlier in the film (cut.py: 05leap, 14ride), and their place in the game's sound
import os, json, shutil
F = 'out/final/'; g = json.load(open('game.json')) if os.path.exists('game.json') else {}
side = json.load(open('leap.json'))[0] if os.path.exists('leap.json') else 56   # where the side view of the jump starts
for n, (src, a, c) in {'05leap': ('53leap', side, 71), '14ride': ('52ride', 128, 78)}.items():
    if not os.path.isdir(F + src): continue
    f = sorted(os.listdir(F + src))[a:a + c]
    if len(f) < 64: print(n, 'left out: the recording is too short'); continue
    shutil.rmtree(F + n, ignore_errors=True); os.makedirs(F + n)
    for i, x in enumerate(f): shutil.copyfile(F + src + '/' + x, F + n + f'/{i:04d}.jpg')
    if src in g: g[n] = [round(g[src][0] + a / 24, 4), round(64 / 24, 4), .8]
if g: json.dump(g, open('game.json', 'w'))
print('game pieces', {n: g.get(n) for n in ('05leap', '14ride')})
