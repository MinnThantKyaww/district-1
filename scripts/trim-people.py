# Drop poses that nobody wears from each people GLB (people.js ready() already ignores a pose with no one in it,
# so this only removes bytes the game never reads). Input: assets-src/people-trim-src (the untrimmed copies from git commit 78823b1: git show 78823b1:public/models/people_small/<name>.glb), output: public/models/people_small.
# Run: python3 scripts/trim-people.py [outdir]
# scripts/people-used-poses.json = { model: [pose, ...] } read from the running game (every look.pose, walk0-7 / aero0-23 / play0-n folded to walk / aero / play).
import json, struct, re, sys, os, glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets-src', 'people-trim-src')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'public', 'models', 'people_small')
used = json.load(open(os.path.join(ROOT, 'scripts', 'people-used-poses.json')))

def read(path):
    b = open(path, 'rb').read()
    off = 12; chunks = []
    while off < len(b):
        l, t = struct.unpack('<II', b[off:off + 8]); chunks.append((t, b[off + 8:off + 8 + l])); off += 8 + l
    j = json.loads(chunks[0][1]); bin_ = chunks[1][1]
    return j, bin_

def write(path, j, bin_):
    js = json.dumps(j, separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4)
    bin_ += b'\0' * (-len(bin_) % 4)
    total = 12 + 8 + len(js) + 8 + len(bin_)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, total) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bin_), 0x004E4942) + bin_)

def pose_of(node):
    return re.sub(r'(walk|aero|play)\d+', r'\1', node['name'].split('_')[0])

def trim(model, keep):
    j, bin_ = read(os.path.join(SRC, model + '.glb'))
    nodes, scene = j['nodes'], j['scenes'][0]['nodes']
    assert all('children' not in n for n in nodes), 'node tree not flat'
    keep_nodes = [i for i in scene if pose_of(nodes[i]) in keep]
    assert keep_nodes, model
    # meshes, accessors and buffer views that stay
    mesh_ids = sorted({nodes[i]['mesh'] for i in keep_nodes})
    acc_ids = set()
    for m in mesh_ids:
        for p in j['meshes'][m]['primitives']:
            acc_ids |= set(p['attributes'].values())
            if 'indices' in p: acc_ids.add(p['indices'])
    acc_ids = sorted(acc_ids)
    bv_ids = sorted({j['accessors'][a]['bufferView'] for a in acc_ids} | {im['bufferView'] for im in j.get('images', []) if 'bufferView' in im})
    # new binary buffer: kept compressed streams (buffer 0) and the plain image, with new offsets; the fallback buffer is virtual
    new_bin = bytearray(); new_bv = []; fb = 0
    maps = {}
    for old in bv_ids:
        v = dict(j['bufferViews'][old]); ext = v.get('extensions', {}).get('EXT_meshopt_compression')
        if ext:
            e = dict(ext); data = bin_[e['byteOffset']:e['byteOffset'] + e['byteLength']]
            new_bin += b'\0' * (-len(new_bin) % 4); e['byteOffset'] = len(new_bin); new_bin += data
            v['extensions'] = {'EXT_meshopt_compression': e}
            fb += -fb % 4; v['byteOffset'] = fb; fb += v['byteLength']   # fallback buffer (buffer 1): virtual, same length as before
        else:
            data = bin_[v['byteOffset']:v['byteOffset'] + v['byteLength']]
            new_bin += b'\0' * (-len(new_bin) % 4); v['byteOffset'] = len(new_bin); new_bin += data
        maps[old] = len(new_bv); new_bv.append(v)
    acc_map = {a: i for i, a in enumerate(acc_ids)}
    new_acc = []
    for a in acc_ids:
        x = dict(j['accessors'][a]); x['bufferView'] = maps[x['bufferView']]; new_acc.append(x)
    mesh_map = {m: i for i, m in enumerate(mesh_ids)}
    new_meshes = []
    for m in mesh_ids:
        mm = json.loads(json.dumps(j['meshes'][m]))
        for p in mm['primitives']:
            p['attributes'] = {k: acc_map[v] for k, v in p['attributes'].items()}
            if 'indices' in p: p['indices'] = acc_map[p['indices']]
        new_meshes.append(mm)
    new_nodes = []
    for i in keep_nodes:
        n = dict(nodes[i]); n['mesh'] = mesh_map[n['mesh']]; new_nodes.append(n)
    images = [dict(im, bufferView=maps[im['bufferView']]) if 'bufferView' in im else im for im in j.get('images', [])]
    k = dict(j)
    k.update(nodes=new_nodes, scenes=[dict(j['scenes'][0], nodes=list(range(len(new_nodes))))], meshes=new_meshes, accessors=new_acc, bufferViews=new_bv, images=images)
    buffers = [dict(b) for b in j['buffers']]
    buffers[0]['byteLength'] = len(new_bin) + (-len(new_bin) % 4)
    for b in buffers[1:]: b['byteLength'] = fb
    k['buffers'] = buffers
    return k, bytes(new_bin), len(nodes), len(new_nodes)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    before = after = 0
    for model, poses in sorted(used.items()):
        k, b, n0, n1 = trim(model, set(poses))
        write(os.path.join(OUT, model + '.glb'), k, b)
        s0 = os.path.getsize(os.path.join(SRC, model + '.glb')); s1 = os.path.getsize(os.path.join(OUT, model + '.glb'))
        before += s0; after += s1
        print(f'{model:6s} nodes {n0:3d} -> {n1:3d}   {s0/1048576:5.2f} -> {s1/1048576:5.2f} MB')
    print(f'TOTAL {before/1048576:.1f} -> {after/1048576:.1f} MB (saved {(before-after)/1048576:.1f} MB)')
