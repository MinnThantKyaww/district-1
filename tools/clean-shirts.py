# Two men (md2, md5) wear the red-jacket model's shape in a new colour, but the recolouring in scripts/make-people.py left patches of the
# old dark red on chest and sleeves. This paints every red part of the jacket in the new colour, with the folds of the clean original.
# Run once: Blender -b --factory-startup --python tools/clean-shirts.py
import json, os, struct, tempfile
import bpy
import numpy as np
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../public/models/people_small/')
def split(n):
    b = open(D + n + '.glb', 'rb').read(); L = struct.unpack('<I', b[12:16])[0]
    return json.loads(b[20:20 + L]), b[20 + L + 8:]
def picture(n):
    j, data = split(n); v = j['bufferViews'][j['images'][0]['bufferView']]; o = v.get('byteOffset', 0)
    f = os.path.join(tempfile.mkdtemp(), n + '.webp'); open(f, 'wb').write(data[o:o + v['byteLength']])
    im = bpy.data.images.load(f); w, h = im.size
    return im, np.array(im.pixels[:], dtype=np.float32).reshape(h, w, 4), j, data, v
_, clean, *_ = picture('m10')
part = clean[:1024, :1024, :3]                      # the clothes' quarter of the picture
r, rest = part[..., 0], part[..., 1:].max(-1)
red = np.clip(((r - rest) / np.maximum(r, 0.02) - 0.3) / 0.15, 0, 1) * (r > 0.06)
lum = part @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
shade = np.clip(lum / np.median(lum[red > 0.9]), 0.45, 1.7) ** 0.35
for n, cloth in {'md2': (0.55, 0.74, 0.55), 'md5': (0.96, 0.95, 0.92)}.items():
    im, px, j, data, v = picture(n)
    q = px[:1024, :1024, :3]; w = red[..., None]
    q[:] = q * (1 - w) + np.clip(np.array(cloth, dtype=np.float32) * shade[..., None], 0, 1) * w
    im.pixels.foreach_set(px.ravel()); im.update()
    f = os.path.join(tempfile.mkdtemp(), n + '.webp'); im.save(filepath=f, quality=90)
    new = open(f, 'rb').read(); size = len(new); new += b'\0' * (-size % 16)
    o = v.get('byteOffset', 0); ends = o + v['byteLength']
    offs = [e for x in j['bufferViews'] for e in (x, x.get('extensions', {}).get('EXT_meshopt_compression')) if e and e.get('buffer', 0) == 0 and e.get('byteOffset', 0) >= ends]
    nxt = min(e['byteOffset'] for e in offs)         # what follows the picture moves as one block
    for e in offs: e['byteOffset'] += o + len(new) - nxt
    v['byteLength'] = size
    body = data[:o] + new + data[nxt:]; body += b'\0' * (-len(body) % 4)
    j['buffers'][0]['byteLength'] = len(body)
    head = json.dumps(j, separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
    open(D + n + '.glb', 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(head) + len(body)) + struct.pack('<II', len(head), 0x4E4F534A) + head + struct.pack('<II', len(body), 0x004E4942) + body)
    print('IMG', n, size, len(body), im.file_format, px.shape)
