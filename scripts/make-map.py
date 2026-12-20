# Cuts the Ba Son area out of the saved OpenStreetMap download.
# Output is in metres around CENTER: x = east, z = south.
import json, math

CENTER = (10.7800, 106.7095)
KX, KY = 111320 * math.cos(math.radians(CENTER[0])), 110574
CLIP = 1400          # river and details are cut to this half-size (metres)

els = json.load(open('old-saigon/public/data/d1.json'))['elements']
N = {e['id']: (round((e['lon'] - CENTER[1]) * KX, 1), round(-(e['lat'] - CENTER[0]) * KY, 1))
     for e in els if e['type'] == 'node'}
W = {}
for e in els:
    if e['type'] == 'way' and (e['id'] not in W or e.get('tags')):
        W[e['id']] = e

def pts(ids): return [N[i] for i in ids if i in N]

def rings(segs):
    pool, out = [list(s) for s in segs if len(s) > 1], []
    while pool:
        cur = pool.pop(0)
        while cur[0] != cur[-1]:
            for i, s in enumerate(pool):
                if s[0] == cur[-1]: cur += s[1:]
                elif s[-1] == cur[-1]: cur += s[::-1][1:]
                else: continue
                pool.pop(i); break
            else: break
        if cur[0] == cur[-1]: out.append(pts(cur[:-1]))
    return out

def clip(poly, h=CLIP):
    for axis, sign in ((0, 1), (0, -1), (1, 1), (1, -1)):
        out = []
        for i, b in enumerate(poly):
            a = poly[i - 1]
            ina, inb = a[axis] * sign <= h, b[axis] * sign <= h
            if ina != inb:
                t = (h * sign - a[axis]) / (b[axis] - a[axis])
                out.append(tuple(round(a[k] + (b[k] - a[k]) * t, 1) for k in (0, 1)))
            if inb: out.append(b)
        poly = out
        if not poly: break
    return poly

near = lambda p, h=CLIP: any(abs(x) < h and abs(z) < h for x, z in p)
data = {'center': CENTER, 'river': [], 'islands': [], 'water': [], 'green': [], 'buildings': [], 'roads': [], 'bridge': []}

for e in els:
    t = e.get('tags', {})
    if e['type'] != 'relation': continue
    outer = rings([W[m['ref']]['nodes'] for m in e['members'] if m['ref'] in W and m.get('role') != 'inner'])
    inner = rings([W[m['ref']]['nodes'] for m in e['members'] if m['ref'] in W and m.get('role') == 'inner'])
    if e['id'] == 3850169:
        data['river'] = [clip(r) for r in outer]
        data['islands'] = [r for r in map(clip, inner) if len(r) > 2]
        continue
    key = 'water' if t.get('natural') == 'water' else 'green' if t.get('leisure') == 'park' else 'buildings' if 'building' in t else None
    if key: data[key] += [r for r in outer if near(r)]

for w in W.values():
    t, p = w.get('tags', {}), pts(w.get('nodes', []))
    if len(p) < 2 or not near(p): continue
    closed = w['nodes'][0] == w['nodes'][-1]
    if t.get('bridge') and t.get('highway') != 'construction' and ('Ba Son' in t.get('name', '') or t.get('name', '').startswith('Nhánh N')):
        data['bridge'].append({'id': w['id'], 'name': t['name'], 'pts': p, 'link': 'link' in t['highway']})
    elif 'highway' in t and not t.get('bridge') and not t.get('tunnel') and not closed or ('highway' in t and not t.get('bridge') and not t.get('tunnel') and t.get('area') != 'yes'):
        r = {'kind': t['highway'], 'pts': p}
        # one way for a motorbike, in the order of the points (roundabouts are one way too)
        if (t.get('oneway') in ('yes', '1', 'true') or t.get('junction') in ('roundabout', 'circular')) and t.get('oneway:motorcycle') != 'no': r['one'] = 1
        data['roads'].append(r)
    elif closed and t.get('natural') == 'water': data['water'].append(p[:-1])
    elif closed and (t.get('leisure') == 'park' or t.get('landuse') == 'grass'): data['green'].append(p[:-1])
    elif closed and 'building' in t: data['buildings'].append(p[:-1])

json.dump(data, open('public/data/bason.json', 'w'), separators=(',', ':'), ensure_ascii=False)
print({k: len(v) for k, v in data.items() if k != 'center'})
print('river ring sizes', [len(r) for r in data['river']], 'islands', [len(r) for r in data['islands']])
for b in data['bridge']: print(b['id'], b['name'], b['pts'][0], '->', b['pts'][-1])
