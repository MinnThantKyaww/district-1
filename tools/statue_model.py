# Trần Hưng Đạo statue (Mê Linh square) modelled in Blender and exported to public/models/statue.glb.
# Run inside Blender (MCP: exec(open(path).read())) or headless:
#   /Applications/Blender.app/Contents/MacOS/Blender --background --python tools/statue_model.py
# Blender axes: Z up, the figure faces +X (the river), his right side is -Y. Heights in metres, feet on z = 0.
# Reference: the user's Street Views and web text (bronze about 6 m, left hand on the sword, right hand pointing
# down to the river). The armour, face and relief scenes are readings of small photos, so they are guesses.
import bpy, bmesh, math, os, random
from mathutils import Vector, Matrix

ROOT = '/Users/minn/Desktop/District 1'
OUT = os.path.join(ROOT, 'public/models/statue.glb')
rnd = random.Random(7)

def lin(h):
    def f(c):
        c /= 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (f((h >> 16) & 255), f((h >> 8) & 255), f(h & 255), 1.0)

DARK, BASE, MID, LIGHT, HI, VERD = 0x2b2823, 0x3a352d, 0x464035, 0x595041, 0x726653, 0x434c43
V = Vector

class Part:
    """collects triangles and a colour per face, then becomes one object"""
    def __init__(self):
        self.verts, self.faces, self.cols = [], [], []
    def add(self, verts, faces, col):
        n = len(self.verts)
        self.verts += [V(v) for v in verts]
        for f in faces:
            self.faces.append([i + n for i in f])
            self.cols.append(col)
    def build(self, name):
        me = bpy.data.meshes.new(name)
        me.from_pydata([tuple(v) for v in self.verts], [], self.faces)
        me.update()
        for poly in me.polygons: poly.use_smooth = True
        me.set_sharp_from_angle(angle=math.radians(50))
        attr = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
        i = 0
        for poly, col in zip(me.polygons, self.cols):
            r, g, b, a = lin(col)
            for li in poly.loop_indices:
                co = me.vertices[me.loops[li].vertex_index].co
                # a little patina: greener and paler in broad soft patches
                k = 0.88 + 0.24 * (0.5 + 0.5 * math.sin(co.x * 5.1 + co.z * 3.3) * math.cos(co.y * 4.2 - co.z * 2.1))
                attr.data[li].color = (r * k, g * k, b * k, 1.0)
        me.color_attributes.active_color_index = 0
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        return ob

def skin(p, rings, col, cap0=True, cap1=True):
    n = len(rings[0])
    verts = [v for r in rings for v in r]
    faces = []
    for k in range(len(rings) - 1):
        for i in range(n):
            j = (i + 1) % n
            faces.append([k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i])
    if cap0: faces.append([i for i in range(n)][::-1])
    if cap1: faces.append([(len(rings) - 1) * n + i for i in range(n)])
    p.add(verts, faces, col)

def loft(p, prof, col, n=32, pleats=0, amp=0.0, cap0=True, cap1=True):
    """upright body of revolution: prof = [(z, rx, ry, cx, cy)], pleats fold the radius"""
    rings = []
    for k, (z, rx, ry, cx, cy) in enumerate(prof):
        a_amp = amp * (1 - k / max(1, len(prof) - 1) * 0.85)
        ring = []
        for i in range(n):
            a = 2 * math.pi * i / n
            f = 1 + a_amp * math.sin(a * pleats) if pleats else 1
            ring.append(V((cx + math.cos(a) * rx * f, cy + math.sin(a) * ry * f, z)))
        rings.append(ring)
    skin(p, rings, col, cap0, cap1)

def tube(p, pts, radii, col, n=10, folds=0.0, cap=True):
    """a limb or strap along points, with its own radius at each point"""
    pts = [V(q) for q in pts]
    rings, up = [], V((0, 0, 1))
    for k, q in enumerate(pts):
        d = (pts[min(k + 1, len(pts) - 1)] - pts[max(k - 1, 0)]).normalized()
        u = up.cross(d)
        if u.length < 0.1: u = V((1, 0, 0)).cross(d)
        u.normalize(); w = d.cross(u).normalized()
        r = radii[k]
        rings.append([q + (u * math.cos(a) + w * math.sin(a)) * r * (1 + (folds * math.sin(a * 4 + k * 1.7) if folds else 0))
                      for a in [2 * math.pi * i / n for i in range(n)]])
    skin(p, rings, col, cap, cap)

def path(a, b, c, steps=8):
    a, b, c = V(a), V(b), V(c)
    return [a.lerp(b, t).lerp(b.lerp(c, t), t) for t in [i / steps for i in range(steps + 1)]]

def ramp(r0, r1, steps=8):
    return [r0 + (r1 - r0) * i / steps for i in range(steps + 1)]

def blob(p, c, sx, sy, sz, col, seg=14, ringsn=9):
    rings = []
    for k in range(1, ringsn):
        t = math.pi * k / ringsn - math.pi / 2
        rings.append([V(c) + V((math.cos(t) * math.cos(a) * sx, math.cos(t) * math.sin(a) * sy, math.sin(t) * sz))
                      for a in [2 * math.pi * i / seg for i in range(seg)]])
    skin(p, rings, col)

def cube(p, c, sx, sy, sz, col, rot=None):
    m = rot or Matrix.Identity(3)
    vs = [V(c) + m @ V((x * sx / 2, y * sy / 2, z * sz / 2)) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    p.add(vs, [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]], col)

def plate(p, centre, out, up, w, h, t, col):
    """one armour scale: a rounded-bottom plate with thickness, facing `out`"""
    out = V(out).normalized(); up = V(up).normalized(); side = up.cross(out).normalized(); up = out.cross(side).normalized()
    shape = [(-0.5, 0.5), (0.5, 0.5), (0.5, -0.15), (0.3, -0.42), (0.0, -0.52), (-0.3, -0.42), (-0.5, -0.15)]
    c = V(centre)
    front = [c + side * x * w + up * y * h + out * t * (1.0 if y < 0 else 0.45) for x, y in shape]
    back = [c + side * x * w + up * y * h for x, y in shape]
    n = len(shape)
    faces = [list(range(n))[::-1]] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]
    p.add(front + back, faces, col)

def ring_band(p, z, rx, ry, r, col, cx=0.0, cy=0.0, n=40, m=8):
    pts = [V((cx + math.cos(a) * rx, cy + math.sin(a) * ry, z)) for a in [2 * math.pi * i / n for i in range(n)]]
    rings = []
    for i, q in enumerate(pts + [pts[0]]):
        a = 2 * math.pi * i / n
        o = V((math.cos(a), math.sin(a), 0))
        rings.append([q + o * math.cos(b) * r + V((0, 0, math.sin(b) * r)) for b in [2 * math.pi * j / m for j in range(m)]])
    skin(p, rings, col, False, False)

def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)

# ---------------------------------------------------------------- the figure
def figure():
    p = Part()
    # cast base with a rock under the leading foot
    loft(p, [(0, 1.75, 1.75, 0, 0), (0.12, 1.72, 1.72, 0, 0), (0.22, 1.55, 1.55, 0, 0)], DARK, 28)
    blob(p, (0.85, -0.45, 0.24), 0.62, 0.45, 0.2, DARK, 9, 5)

    # legs and tall boots: the right leg (-Y) a step forward, the left braced behind
    for hip, knee, ankle in [((0.05, -0.34, 2.75), (0.55, -0.46, 1.62), (0.78, -0.48, 0.55)),
                             ((-0.05, 0.34, 2.75), (-0.32, 0.5, 1.55), (-0.62, 0.6, 0.38))]:
        tube(p, path(hip, knee, ankle), [0.34, 0.37, 0.4, 0.42, 0.43, 0.42, 0.38, 0.27, 0.2], BASE, 20, 0.1)
        k = V(knee); a = V(ankle)
        tube(p, [a + V((0, 0, -0.1)), a.lerp(k, 0.35), a.lerp(k, 0.8)], [0.22, 0.25, 0.27], DARK, 14)
        ring_band(p, a.lerp(k, 0.8).z, 0.27, 0.27, 0.045, LIGHT, a.lerp(k, 0.8).x, a.lerp(k, 0.8).y, 18, 6)
        # foot with an upturned toe and a thick sole
        foot = [a + V((-0.14, 0, -0.14)), a + V((0.12, 0, -0.2)), a + V((0.42, 0, -0.24)), a + V((0.62, 0, -0.17))]
        tube(p, foot, [0.2, 0.2, 0.15, 0.05], DARK, 12)
        cube(p, a + V((0.17, 0, -0.34)), 0.72, 0.36, 0.07, MID)

    # long robe: open over the right leg, falling to the ankles on the left and behind, blown back in deep folds
    def drape(a0, a1, profile, col, n=56, pleats=11, amp=0.09):
        rows = []
        for k, (z, rx, ry, cx) in enumerate(profile):
            t = k / (len(profile) - 1)
            row = []
            for i in range(n + 1):
                a = a0 + (a1 - a0) * i / n
                f = 1 + amp * (1 - t * 0.8) * math.sin(a * pleats + t * 2.2)
                row.append(V((cx + math.cos(a) * rx * f, math.sin(a) * ry * f, z)))
            rows.append(row)
        m = n + 1
        faces = [[k * m + i, k * m + i + 1, (k + 1) * m + i + 1, (k + 1) * m + i] for k in range(len(rows) - 1) for i in range(n)]
        outer = [v for r in rows for v in r]
        p.add(outer, faces, col)
        p.add([V((v.x * 0.96, v.y * 0.96, v.z)) for v in outer], [f[::-1] for f in faces], DARK)
        tube(p, rows[0], [0.035] * m, LIGHT, 6)
        for i in (0, n): tube(p, [r[i] for r in rows], [0.035] * len(rows), LIGHT, 6)
    # right side open (a = -90 deg is his right, 0 is the front)
    drape(math.radians(-10), math.radians(285),
          [(0.6, 1.12, 1.18, -0.5), (1.2, 0.95, 1.05, -0.32), (2.0, 0.72, 0.85, -0.14), (2.7, 0.57, 0.72, -0.04), (3.22, 0.5, 0.62, 0)], BASE)

    # armour skirt: large hanging flaps with raised borders and a plain geometric cross bar (no dragon motifs)
    def flap(ang, ztop, zbot, wtop, wbot, r0, r1, col):
        o = V((math.cos(ang), math.sin(ang), 0)); s = V((-o.y, o.x, 0))
        top = o * r0 + V((0, 0, ztop)); bot = o * r1 + V((0, 0, zbot))
        q = [top - s * wtop / 2, top + s * wtop / 2, bot + s * wbot / 2, bot + V((0, 0, -0.12)), bot - s * wbot / 2]
        front = [v + o * 0.07 for v in q]
        p.add(q + front, [[0, 1, 2, 3, 4], [9, 8, 7, 6, 5]] + [[i, 5 + i, 5 + (i + 1) % 5, (i + 1) % 5] for i in range(5)], col)
        tube(p, front + front[:1], [0.04] * 6, HI, 6, 0, False)
        inner = [top.lerp(bot, 0.2) - s * wtop * 0.3, top.lerp(bot, 0.2) + s * wtop * 0.3, top.lerp(bot, 0.82) + s * wbot * 0.3, top.lerp(bot, 0.82) - s * wbot * 0.3]
        inner = [v + o * 0.085 for v in inner]
        tube(p, inner + inner[:1], [0.03] * 5, LIGHT, 6, 0, False)
        tube(p, [inner[0].lerp(inner[3], 0.4), inner[1].lerp(inner[2], 0.4)], [0.035, 0.035], LIGHT, 6)
    flap(math.radians(-68), 3.1, 1.98, 0.62, 0.82, 0.6, 0.86, MID)
    flap(math.radians(-20), 3.1, 2.12, 0.42, 0.5, 0.56, 0.8, BASE)
    flap(math.radians(68), 3.1, 2.1, 0.55, 0.72, 0.64, 0.92, MID)
    # front sash panel hanging between the legs, with soft folds
    tube(p, path((0.5, -0.02, 3.1), (0.68, 0.06, 2.2), (0.55, 0.2, 1.15), 10), ramp(0.17, 0.27, 10), BASE, 14, 0.22)

    # torso: a smooth breastplate with a raised neckline, side straps and a knotted neck cloth
    loft(p, [(3.0, 0.46, 0.55, 0, 0), (3.5, 0.5, 0.58, 0.03, 0), (4.05, 0.62, 0.74, 0.05, 0), (4.45, 0.56, 0.8, 0.01, 0), (4.72, 0.3, 0.44, 0, 0)], MID, 40)
    for s in (-1, 1):
        tube(p, [(0.36, s * 0.52, 4.5), (0.6, s * 0.36, 4.1), (0.55, s * 0.34, 3.55), (0.48, s * 0.4, 3.28)], [0.04] * 4, LIGHT, 6)
        tube(p, path((0.45, s * 0.34, 4.66), (0.7, s * 0.15, 4.45), (0.66, 0, 4.36)), ramp(0.07, 0.05), LIGHT, 8, 0.25)
        tube(p, path((0.66, 0, 4.36), (0.76, s * 0.12, 4.12), (0.7, s * 0.2, 3.85)), ramp(0.06, 0.02), LIGHT, 8, 0.25)
    blob(p, (0.68, 0, 4.38), 0.09, 0.12, 0.1, HI, 12, 8)
    # belt with a plain clasp and two short knotted ends
    ring_band(p, 3.18, 0.53, 0.62, 0.075, DARK, 0.02)
    ring_band(p, 3.27, 0.53, 0.62, 0.025, LIGHT, 0.02)
    ring_band(p, 3.09, 0.54, 0.63, 0.025, LIGHT, 0.02)
    blob(p, (0.58, 0, 3.18), 0.09, 0.16, 0.13, HI, 14, 8)
    for s in (-1, 1):
        tube(p, path((0.62, s * 0.1, 3.12), (0.84, s * 0.2, 2.85), (0.86, s * 0.24, 2.45)), ramp(0.055, 0.03), DARK, 8, 0.2)

    # collar and small layered shoulder guards
    loft(p, [(4.55, 0.48, 0.64, 0, 0), (4.68, 0.34, 0.45, 0, 0), (4.84, 0.24, 0.26, 0.02, 0)], BASE, 28)
    ring_band(p, 4.57, 0.48, 0.64, 0.035, LIGHT)
    for s in (-1, 1):
        blob(p, (0, s * 0.77, 4.5), 0.37, 0.3, 0.2, MID, 22, 12)
        for t in range(3):
            y, z = s * (0.86 + t * 0.09), 4.38 - t * 0.17
            for i in range(9):
                a = (i - 4) * 0.3
                o = V((math.sin(a), s * math.cos(a), 0.35)).normalized()
                plate(p, (math.sin(a) * 0.34, y - s * (1 - math.cos(a)) * 0.18, z), o, (0, 0, 1), 0.13, 0.22, 0.04, MID if t % 2 else BASE)

    # cloak from the shoulders down the back to the calves
    cols, rows = 30, 14
    front, back = [], []
    for k in range(rows + 1):
        t = k / rows
        for i in range(cols + 1):
            u = i / cols - 0.5
            fold = math.sin(u * math.pi * 11 + t * 2.0) * 0.09 * (0.25 + t)
            x = -0.52 - t * 0.6 - t * t * 0.35 + fold + abs(u) * 0.35
            y = u * (1.3 + t * 1.0) + t * 0.2
            z = 4.55 - t * 3.4 + math.sin(u * 9) * 0.07 * t
            front.append(V((x, y, z))); back.append(V((x - 0.05, y, z)))
    faces = []
    n = cols + 1
    for k in range(rows):
        for i in range(cols):
            a = k * n + i
            faces.append([a, a + 1, a + n + 1, a + n])
    p.add(front, faces, DARK); p.add(back, [f[::-1] for f in faces], DARK)
    for edge in ([front[rows * n + i] for i in range(n)], [front[k * n] for k in range(rows + 1)], [front[k * n + cols] for k in range(rows + 1)]):
        tube(p, edge, [0.035] * len(edge), BASE, 6)

    # head: face with brow, eyes, nose, moustache and a long beard
    head = V((0.1, 0, 5.08))
    tube(p, [(0.02, 0, 4.7), (0.07, 0, 4.92)], [0.2, 0.18], BASE, 12)
    blob(p, head, 0.3, 0.29, 0.36, MID, 22, 14)
    tube(p, [head + V((0.29, 0, 0.09)), head + V((0.37, 0, -0.04)), head + V((0.33, 0, -0.09))], [0.035, 0.06, 0.045], MID, 8)
    for s in (-1, 1):
        tube(p, [head + V((0.27, s * 0.03, 0.1)), head + V((0.29, s * 0.12, 0.14)), head + V((0.23, s * 0.21, 0.11))], [0.04, 0.045, 0.02], DARK, 6)   # brow
        blob(p, head + V((0.27, s * 0.11, 0.05)), 0.03, 0.045, 0.024, DARK, 8, 5)
        blob(p, head + V((0.02, s * 0.29, 0.0)), 0.06, 0.035, 0.09, MID, 8, 6)
        tube(p, path(head + V((0.32, s * 0.02, -0.12)), head + V((0.34, s * 0.17, -0.14)), head + V((0.27, s * 0.22, -0.4))), ramp(0.04, 0.008), DARK, 6)   # moustache
    for i in range(17):
        u = (i - 8) / 8
        a = head + V((0.25 - abs(u) * 0.12, u * 0.2, -0.2 - (1 - abs(u)) * 0.05))
        c = head + V((0.42 - abs(u) * 0.14 + rnd.uniform(-0.02, 0.02), u * 0.12, -0.95 + abs(u) * 0.35))
        tube(p, path(a, a.lerp(c, 0.5) + V((0.12, u * 0.05, 0)), c), ramp(0.038, 0.006), DARK, 6)

    # helmet: bowl with ribs, brim, finial and plume, ear flaps and neck guard
    loft(p, [(5.26, 0.36, 0.35, 0.08, 0), (5.34, 0.37, 0.36, 0.08, 0), (5.5, 0.32, 0.31, 0.08, 0), (5.66, 0.2, 0.2, 0.08, 0), (5.76, 0.08, 0.08, 0.08, 0)], BASE, 28)
    ring_band(p, 5.28, 0.39, 0.38, 0.045, HI, 0.08)
    ring_band(p, 5.38, 0.375, 0.365, 0.02, LIGHT, 0.08)
    ring_band(p, 5.74, 0.11, 0.11, 0.03, HI, 0.08, 0, 16, 6)
    for q in range(8):
        a = q * math.pi / 4
        o = V((math.cos(a), math.sin(a), 0))
        tube(p, [V((0.08, 0, 0)) + o * r + V((0, 0, z)) for r, z in [(0.37, 5.34), (0.325, 5.51), (0.2, 5.67), (0.07, 5.77)]], [0.022, 0.022, 0.02, 0.015], HI, 6)
    loft(p, [(5.76, 0.07, 0.07, 0.08, 0), (5.86, 0.11, 0.11, 0.08, 0), (5.95, 0.05, 0.05, 0.08, 0), (6.18, 0.008, 0.008, 0.08, 0)], HI, 12)
    for i in range(14):
        a = 2 * math.pi * i / 14
        o = V((math.cos(a), math.sin(a), 0))
        tube(p, path(V((0.08, 0, 5.94)) + o * 0.04, V((0.08, 0, 6.02)) + o * 0.2, V((0.0, 0, 5.72)) + o * 0.27), ramp(0.022, 0.004), DARK, 5)
    plate(p, (0.44, 0, 5.36), (1, 0, 0.2), (0, 0, 1), 0.2, 0.2, 0.06, HI)
    for s in (-1, 1):
        for t in range(3):
            plate(p, (0.02 - t * 0.02, s * (0.35 + t * 0.035), 5.17 - t * 0.15), (0, s, 0.2), (0, 0, 1), 0.28 - t * 0.02, 0.2, 0.045, MID if t % 2 else LIGHT)
    for t in range(3):
        for i in range(7):
            a = math.pi + (i - 3) * 0.3
            o = V((math.cos(a), math.sin(a), 0.25)).normalized()
            plate(p, (0.08 + math.cos(a) * (0.36 + t * 0.05), math.sin(a) * (0.35 + t * 0.05), 5.17 - t * 0.15), o, (0, 0, 1), 0.13, 0.2, 0.04, MID if t % 2 else LIGHT)

    for i in range(9):
        a = math.pi + (i - 4) * 0.27
        o = V((math.cos(a), math.sin(a), 0.1)).normalized()
        plate(p, (0.02 + math.cos(a) * 0.46, math.sin(a) * 0.5, 4.95 - abs(i - 4) * 0.035), o, (-0.35, 0, 1), 0.2, 0.62, 0.05, BASE)

    def hand(wrist, fwd, side, curl, point=False):
        wrist, fwd = V(wrist), V(fwd).normalized()
        side = V(side).normalized(); down = fwd.cross(side).normalized()
        if down.z > 0: down = -down
        tube(p, [wrist, wrist + fwd * 0.14, wrist + fwd * 0.25], [0.12, 0.15, 0.12], MID, 10)
        for f in range(4):
            off = side * (f - 1.5) * 0.072
            a = wrist + fwd * 0.24 + off
            if point and f == 0:
                tube(p, [a, a + fwd * 0.2, a + fwd * 0.38 + down * 0.02], [0.047, 0.04, 0.026], LIGHT, 8)
            else:
                tube(p, [a, a + fwd * 0.12 + down * 0.08 * curl, a + fwd * 0.03 + down * 0.18 * curl], [0.042, 0.038, 0.028], MID, 8)
        tb = wrist + fwd * 0.08 - side * 0.14
        tube(p, [tb, tb + fwd * 0.14 + down * 0.07, tb + fwd * 0.18 + down * 0.14 + side * 0.06], [0.055, 0.042, 0.03], MID, 8)

    def arm(sh, el, wr):
        sh, el, wr = V(sh), V(el), V(wr)
        tube(p, [sh, sh.lerp(el, 0.5), el], [0.28, 0.24, 0.23], BASE, 16, 0.09)
        # wide hanging sleeve, then a plated vambrace
        tube(p, [sh.lerp(el, 0.55), el + V((0, 0, -0.08)), el + V((-0.05, 0, -0.5))], [0.22, 0.27, 0.05], BASE, 14, 0.12)
        tube(p, [el, el.lerp(wr, 0.5), wr], [0.2, 0.17, 0.13], MID, 14)
        for t in (0.12, 0.5, 0.92):
            c = el.lerp(wr, t)
            tube(p, [c, c + (wr - el).normalized() * 0.06], [0.21 - t * 0.06, 0.21 - t * 0.062], HI, 14, 0, False)

    # right arm out over the river, a little downward, index finger extended
    arm((0.05, -0.82, 4.4), (0.66, -1.08, 3.98), (1.46, -0.92, 3.98))
    hand((1.46, -0.92, 3.98), (1, 0.08, -0.14), (0, 1, 0), 1.0, True)
    # left arm bent, the hand on the sword hilt at the hip
    arm((0.02, 0.82, 4.4), (-0.12, 1.24, 3.62), (0.3, 1.0, 3.42))
    hand((0.3, 1.0, 3.42), (1, -0.25, -0.03), (0, 0, -1), 1.5)

    # sword held upright at the left hip: the grip above the fist, the sheathed blade hanging almost straight down
    grip1, grip0 = V((0.46, 0.93, 3.06)), V((0.5, 0.91, 3.86))
    tube(p, [grip0, grip1], [0.065, 0.075], DARK, 10)
    for k in range(10):
        c = grip0.lerp(grip1, (k + 0.3) / 10)
        tube(p, [c, c + (grip1 - grip0).normalized() * 0.03], [0.082, 0.082], LIGHT, 10, 0, False)
    blob(p, grip0 + V((0, 0, 0.07)), 0.09, 0.09, 0.11, HI, 12, 8)
    blob(p, grip1, 0.14, 0.22, 0.07, HI, 14, 8)
    sheath = path(grip1, (0.3, 1.0, 2.2), (-0.02, 1.08, 1.35), 12)
    tube(p, sheath, ramp(0.105, 0.075, 12), DARK, 10)
    for k in (1, 4, 8, 12):
        d = (sheath[k] - sheath[k - 1]).normalized()
        tube(p, [sheath[k] - d * 0.07, sheath[k] + d * 0.04], [0.132 - k * 0.003] * 2, LIGHT, 12)
    blob(p, sheath[-1], 0.09, 0.09, 0.09, LIGHT, 10, 6)
    return p.build('Figure')

# ---------------------------------------------------------------- the relief panels (Bạch Đằng 1288: boats, stakes, waves, soldiers)
def relief(name, variant):
    p = Part()
    r = random.Random(40 + variant)
    W, H = 1.7, 2.4
    B, D, M, L = 0x7a4a34, 0x57301f, 0x93603f, 0xb07a50
    # panels stand in the XZ plane, facing -Y (which exports to +Z)
    cube(p, (0, 0.03, H / 2), W, 0.06, H, D)
    for z in (0.04, H - 0.04): cube(p, (0, -0.045, z), W, 0.09, 0.08, L)
    for x in (-W / 2 + 0.04, W / 2 - 0.04): cube(p, (x, -0.045, H / 2), 0.08, 0.09, H - 0.16, L)

    def man(x, z, s, col, lean):
        blob(p, (x + lean * s * 0.5, -0.07 * s, z + 0.34 * s), 0.055 * s, 0.05 * s, 0.062 * s, col, 8, 6)
        tube(p, [(x, -0.03, z + 0.05 * s), (x + lean * s * 0.4, -0.055 * s, z + 0.27 * s)], [0.085 * s, 0.07 * s], col, 8)
        loft(p, [(z + 0.375 * s, 0.075 * s, 0.05 * s, x + lean * s * 0.5, -0.06 * s), (z + 0.43 * s, 0.004, 0.004, x + lean * s * 0.52, -0.06 * s)], M, 8)
        for d in (-1, 1):
            tube(p, [(x + d * 0.03 * s, -0.04, z + 0.07 * s), (x + d * 0.09 * s, -0.035, z - 0.1 * s)], [0.032 * s, 0.022 * s], col, 6)
            tube(p, [(x + d * 0.07 * s + lean * s * 0.3, -0.07 * s, z + 0.26 * s), (x + d * 0.16 * s + lean * s * 0.3, -0.07 * s, z + 0.18 * s + r.random() * 0.2 * s)], [0.028 * s, 0.018 * s], col, 6)

    def spear(x, z, ang, ln):
        a = V((x, -0.09, z)); b = a + V((math.sin(ang) * ln, 0, math.cos(ang) * ln))
        tube(p, [a, b], [0.011, 0.011], L, 5)
        tube(p, [b, b + (b - a).normalized() * 0.09], [0.028, 0.002], L, 6)

    # sky: banners and spears; middle: ranks of soldiers; below: a boat among stakes and waves
    for i in range(3):
        x = -0.62 + i * 0.46 + r.uniform(-0.05, 0.05); z = 1.82 + r.uniform(-0.08, 0.12)
        tube(p, [(x, -0.07, z - 0.5), (x, -0.07, z + 0.42)], [0.013, 0.013], L, 5)
        wave = [(x + k * 0.055, -0.08 - 0.025 * math.sin(k * 1.6), z + 0.3 - 0.008 * k * k) for k in range(6)]
        for k in range(5):
            a, b = V(wave[k]), V(wave[k + 1])
            p.add([a + V((0, 0, 0.11)), b + V((0, 0, 0.1)), b + V((0, 0, -0.1)), a + V((0, 0, -0.11))], [[0, 1, 2, 3]], M if i % 2 else B)
            p.add([a + V((0, 0.006, 0.11)), b + V((0, 0.006, 0.1)), b + V((0, 0.006, -0.1)), a + V((0, 0.006, -0.11))], [[3, 2, 1, 0]], D)
    for row, (z, s, n) in enumerate([(1.55, 0.72, 7), (1.22, 0.85, 6), (0.86, 1.0, 5)]):
        for i in range(n):
            x = -0.66 + 1.32 * (i + 0.5) / n + r.uniform(-0.05, 0.05)
            man(x, z + r.uniform(-0.04, 0.05), s, [B, M, L][(i + row + variant) % 3], (0.12 if variant == 0 else -0.12) + r.uniform(-0.08, 0.08))
            if r.random() < 0.6: spear(x + 0.08, z + 0.08, r.uniform(-0.45, 0.45), 0.5)
    # war boat
    flip = 1 if variant == 0 else -1
    hull = [(flip * -0.68, -0.09, 0.66), (flip * -0.45, -0.1, 0.45), (0, -0.11, 0.4), (flip * 0.45, -0.1, 0.45), (flip * 0.72, -0.09, 0.72)]
    tube(p, hull, [0.03, 0.09, 0.11, 0.09, 0.025], M, 10)
    tube(p, [(x, y - 0.03, z + 0.09) for x, y, z in hull], [0.012, 0.022, 0.024, 0.022, 0.012], L, 6)
    for i in range(6):
        x = -0.42 + i * 0.17
        tube(p, [(x, -0.14, 0.46), (x - 0.09 * flip, -0.13, 0.2)], [0.012, 0.012], L, 5)
    for k in range(4):
        z = 0.3 - k * 0.065
        pts = [(-0.75 + i * 0.075, -0.05 - (3 - k) * 0.006 - k * 0.012, z + 0.035 * math.sin(i * 1.25 + k * 2)) for i in range(21)]
        tube(p, pts, [0.022] * 21, [M, B, L, M][k], 6)
    for i in range(9):
        x = -0.68 + i * 0.17 + r.uniform(-0.03, 0.03)
        tube(p, [(x, -0.09, 0.08), (x + r.uniform(-0.08, 0.08), -0.11, 0.3 + r.uniform(0, 0.14))], [0.038, 0.004], L, 7)
    return p.build(name)

clear()
objs = [figure(), relief('ReliefA', 0), relief('ReliefB', 1)]
for o in objs:
    o.select_set(True)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_materials='NONE',
                          export_vertex_color='ACTIVE', export_texcoords=False, export_normals=True)
result = {'tris': {o.name: sum(len(f.vertices) - 2 for f in o.data.polygons) for o in objs}, 'bytes': os.path.getsize(OUT)}
print(result)

def preview(out, cam_at, look_at, lens=60):
    """workbench render of the vertex colours, to check the shapes"""
    sc = bpy.context.scene
    cam = bpy.data.cameras.new('c'); cam.lens = lens
    ob = bpy.data.objects.new('c', cam); sc.collection.objects.link(ob)
    ob.location = cam_at
    ob.rotation_euler = (V(look_at) - V(cam_at)).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = ob
    sc.render.engine = 'BLENDER_WORKBENCH'
    sh = sc.display.shading; sh.light = 'STUDIO'; sh.color_type = 'VERTEX'; sh.show_cavity = True; sh.show_shadows = False
    sc.render.resolution_x, sc.render.resolution_y = 900, 1100
    sc.render.filepath = out
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(ob, do_unlink=True)

PREVIEW = os.environ.get('STATUE_PREVIEW')
if PREVIEW:
    for o in objs[1:]: o.hide_render = True
    preview(PREVIEW + '/statue_front.png', (12, -4.5, 3.6), (0, 0, 3.1))
    preview(PREVIEW + '/statue_side.png', (3.5, -12.5, 3.6), (0, 0, 3.1))
    objs[0].hide_render = True; objs[1].hide_render = False
    preview(PREVIEW + '/relief.png', (0.5, -5, 1.3), (0, 0, 1.2), 70)
