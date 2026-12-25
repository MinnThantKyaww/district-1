# Smooth vehicle bodies for the city, made in Blender (run headless by the other tools/*.py files).
# A body is a distance function f(s, y, z): s forward, y to the left, z up, metres. It is meshed with OpenVDB, cut exactly along
# paint lines and window outlines, thinned with Blender's Decimate, then every point is put back on the true surface and takes its
# normal from the function, so a light mesh still shades like a smooth pressed panel. Written out as a small GLB, one mesh per material.
import bpy, json, math, struct
from mathutils import kdtree, geometry, Vector
import numpy as np
import openvdb as vdb

def pchip(pts):
    x = np.array([p[0] for p in pts], float); y = np.array([p[1] for p in pts], float)
    h = np.diff(x); d = np.diff(y) / h; m = np.zeros(len(x)); m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(x) - 1):
        if d[i-1] * d[i] > 0:
            a, b = 2*h[i] + h[i-1], h[i] + 2*h[i-1]; m[i] = (a + b) / (a / d[i-1] + b / d[i])
    def f(q):
        q = np.clip(q, x[0], x[-1]); i = np.clip(np.searchsorted(x, q, 'right') - 1, 0, len(h) - 1); t = (q - x[i]) / h[i]
        return (2*t**3 - 3*t**2 + 1)*y[i] + (t**3 - 2*t**2 + t)*h[i]*m[i] + (3*t**2 - 2*t**3)*y[i+1] + (t**3 - t**2)*h[i]*m[i+1]
    return f
def dist(G, e=1e-3):   # an implicit shape as a distance: G over its slope
    def f(s, y, z):
        g = G(s, y, z)
        a = (G(s+e, y, z) - G(s-e, y, z)) / (2*e); b = (G(s, y+e, z) - G(s, y-e, z)) / (2*e); c = (G(s, y, z+e) - G(s, y, z-e)) / (2*e)
        return g / np.maximum(np.sqrt(a*a + b*b + c*c), 0.35)
    return f
def join(a, b, k):     # smooth union
    h = np.clip(0.5 + 0.5*(b - a)/k, 0, 1); return b + (a - b)*h - k*h*(1 - h)
def cut_out(a, b, k):  # smooth: a without b
    return -join(-a, b, k)
def cap(s, a, b, n=3., p=2.2):   # 1 up to a, rounding to 0 at b
    t = np.clip((s - a)/(b - a), 0, 1); return np.maximum(1 - t**n, 0)**(1/p)
def poly(px, pz, pts, r=0.):     # signed distance to a rounded outline
    pts = np.array(pts, float); d = np.full(np.shape(px), 1e9); sg = np.ones(np.shape(px)); n = len(pts)
    for i in range(n):
        a, b = pts[i], pts[i-1]; e = b - a; wx, wz = px - a[0], pz - a[1]
        t = np.clip((wx*e[0] + wz*e[1]) / (e @ e), 0, 1); d = np.minimum(d, (wx - e[0]*t)**2 + (wz - e[1]*t)**2)
        c1 = pz >= a[1]; c2 = pz < b[1]; c3 = e[0]*wz > e[1]*wx
        sg = np.where((c1 & c2 & c3) | (~c1 & ~c2 & ~c3), -sg, sg)
    return sg*np.sqrt(d) - r
def outline(pts, r, n=90):       # points along that rounded outline (walked by angle from its middle)
    c = np.mean(pts, 0); out = []
    for a in np.linspace(0, 2*np.pi, n, endpoint=False):
        d = np.array([np.cos(a), np.sin(a)]); lo, hi = 0., 3.
        for _ in range(26):
            m = (lo + hi)/2; q = c + d*m
            if poly(np.array([q[0]]), np.array([q[1]]), pts, r)[0] < 0: lo = m
            else: hi = m
        out.append(c + d*lo)
    out = np.array(out); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[out, out[:1]], axis=0), axis=1))]
    q = np.linspace(0, L[-1], n, endpoint=False); o2 = np.r_[out, out[:1]]
    return np.c_[np.interp(q, L, o2[:, 0]), np.interp(q, L, o2[:, 1])]

class Body:
    def __init__(self, f): self.f = f
    def at(self, P): return self.f(P[:, 0], P[:, 1], P[:, 2])
    def grad(self, P, e=1.5e-3):
        g = np.stack([self.at(P + d) - self.at(P - d) for d in np.eye(3)*e], 1); return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)
    def snap(self, P, n=4, most=0.02):
        P = P.copy()
        for _ in range(n): P -= self.grad(P)*np.clip(self.at(P), -most, most)[:, None]
        return P
    def ray(self, P, D, far=2.0, n=160):   # first hit from P along D
        P = np.atleast_2d(np.array(P, float)); D = np.broadcast_to(np.array(D, float), P.shape); t = np.zeros(len(P)); done = np.zeros(len(P), bool)
        step = far/n; lo = np.zeros(len(P)); hi = np.full(len(P), far)
        for k in range(1, n + 1):
            v = self.at(P + D*(k*step)); hit = (v < 0) & ~done; lo[hit] = (k-1)*step; hi[hit] = k*step; done |= hit
        for _ in range(24):
            m = (lo + hi)/2; v = self.at(P + D*m[:, None]) < 0; hi = np.where(v, m, hi); lo = np.where(v, lo, m)
        return P + D*hi[:, None], done
    def mesh(self, lo, hi, h):
        s = np.arange(lo[0], hi[0], h); y = np.arange(h/2, hi[1], h); z = np.arange(lo[2], hi[2], h)   # half, then mirrored
        A = np.empty((len(s), len(y), len(z)), np.float32); Y, Z = np.meshgrid(y, z, indexing='ij')
        for i in range(0, len(s), 24):
            S = s[i:i+24][:, None, None]*np.ones_like(Y)[None]; A[i:i+24] = self.f(S, np.broadcast_to(Y, S.shape), np.broadcast_to(Z, S.shape))
        A = np.concatenate([A[:, ::-1], A], 1); A = np.clip(A, -4*h, 4*h)
        g = vdb.FloatGrid(4*h); g.copyFromArray(A); g.transform = vdb.createLinearTransform(1.0)
        V, T, Q = g.convertToPolygons(0.0, 0.0)
        V = V*h + np.array([s[0], -y[-1], z[0]]); F = np.r_[T.reshape(-1, 3), Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]].astype(np.int64)
        V = self.snap(V.astype(float), 3, h)
        n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); c = V[F].mean(1)
        if (n*self.grad(c)).sum() < 0: F = F[:, ::-1]
        return V, F

def slice_mesh(V, F, L, g, new, only=None):
    """cut the triangles exactly where g = 0; faces with g < 0 (and label in `only`) get label `new`"""
    v = g(V); near = np.abs(v) < 6e-4; v = np.where(near, 0., v)
    ok = np.ones(len(F), bool) if only is None else np.isin(L, only)
    sg = np.sign(v)[F]; cross = ok & (sg.min(1) < 0) & (sg.max(1) > 0)
    V = list(map(tuple, V)); cache = {}; NF, NL = [], []
    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in cache:
            t = v[a]/(v[a] - v[b]); cache[k] = len(V); V.append(tuple(np.array(V[a])*(1 - t) + np.array(V[b])*t))
        return cache[k]
    for f, l in zip(F[cross], L[cross]):
        for side in (-1, 1):
            poly_ = []
            for i in range(3):
                a, b = f[i], f[(i+1) % 3]
                if v[a]*side >= 0: poly_.append(a)
                if v[a]*v[b] < 0: poly_.append(mid(a, b))
            for i in range(1, len(poly_) - 1): NF.append((poly_[0], poly_[i], poly_[i+1])); NL.append(new if side < 0 else l)
    keep = ~cross; L2 = L.copy(); inside = keep & ok & (sg.min(1) < 0); L2[inside] = new
    F2 = np.r_[F[keep], np.array(NF, np.int64).reshape(-1, 3)]; Ln = np.r_[L2[keep], np.array(NL, L.dtype)]
    return np.array(V), F2, Ln

def tidy(V, F):
    u, i = np.unique(F, return_inverse=True); return V[u], i.reshape(F.shape)
def thin(V, F, tris):
    V, F = tidy(V, F); m = bpy.data.meshes.new('t'); m.from_pydata(V.tolist(), [], F.tolist()); m.update(); m.validate()
    o = bpy.data.objects.new('t', m); bpy.context.collection.objects.link(o)
    d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, tris/len(F)); d.use_collapse_triangulate = True
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles()
    P = np.empty(len(e.vertices)*3); e.vertices.foreach_get('co', P); T = np.empty(len(e.loop_triangles)*3, np.int64); e.loop_triangles.foreach_get('vertices', T)
    bpy.data.objects.remove(o); P = P.reshape(-1, 3)
    kd = kdtree.KDTree(len(V)); [kd.insert(v, i) for i, v in enumerate(V.tolist())]; kd.balance()   # points the thinning threw off a flat strip go home
    for i, q in enumerate(P):
        c, _, d = kd.find(q)
        if d > 0.06 or (d > 0.02 and np.abs(V - q).min(0).max() > 0.01): P[i] = c[:]
    return P, T.reshape(-1, 3)

def lin(c):
    c = np.array([(c >> 16 & 255), (c >> 8 & 255), c & 255])/255; return np.where(c <= 0.04045, c/12.92, ((c + 0.055)/1.055)**2.4)
class Model:
    def __init__(self): self.parts = {}
    def add(self, mat, V, F, N, color=0xffffff):   # N per corner (n, 3, 3) or per vertex
        V = np.asarray(V, float); F = np.asarray(F, np.int64)
        if not len(F): return
        N = np.asarray(N, float); N = N if N.ndim == 3 else N[F]
        C = np.broadcast_to(lin(color), (len(F), 3, 3))
        self.parts.setdefault(mat, []).append((V[F], N, C))
    def panel(self, mat, body, V, F, color, lift=0.):   # a piece of the body's own surface
        P = V[F]; c = P.mean(1, keepdims=True); q = (P*0.86 + c*0.14).reshape(-1, 3); N = body.grad(q).reshape(-1, 3, 3)
        self.parts.setdefault(mat, []).append((P + N*lift, N, np.broadcast_to(lin(color), P.shape)))
    def smooth(self, mat, V, F, color, angle=40):
        V = np.asarray(V, float); F = np.asarray(F, np.int64); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
        un = fn/np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-12); by = [[] for _ in V]; cs = math.cos(math.radians(angle))
        for i, f in enumerate(F):
            for a in f: by[a].append(i)
        N = np.empty((len(F), 3, 3))
        for i, f in enumerate(F):
            for k, a in enumerate(f):
                n = sum((fn[j] for j in by[a] if un[j] @ un[i] > cs), np.zeros(3)); l = np.linalg.norm(n); N[i, k] = n/l if l > 1e-12 else un[i]
        self.add(mat, V, F, N, color)
    def tube(self, mat, P, r, color, sides=6, closed=False, flat=1., up=None, ends=True):
        P = np.asarray(P, float); n = len(P); T = np.roll(P, -1, 0) - np.roll(P, 1, 0)
        if not closed: T[0] = P[1] - P[0]; T[-1] = P[-1] - P[-2]
        T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-9); r = np.broadcast_to(np.asarray(r, float), (n,)); V, N = [], []
        u = None if up is None else np.broadcast_to(np.asarray(up, float), (n, 3))
        a = np.cross(T[0], [0, 0, 1.]) if abs(T[0][2]) < 0.9 else np.cross(T[0], [0, 1., 0]); a /= np.linalg.norm(a)
        for i in range(n):
            if u is not None: b = u[i] - T[i]*(u[i] @ T[i]); b /= np.linalg.norm(b); a = np.cross(b, T[i])
            else: a = a - T[i]*(a @ T[i]); a /= np.linalg.norm(a); b = np.cross(T[i], a)
            for k in range(sides):
                q = 2*math.pi*(k + 0.5)/sides; d = a*math.cos(q) + b*math.sin(q)*flat; V.append(P[i] + d*r[i]); e = a*math.cos(q)*flat + b*math.sin(q); N.append(e/np.linalg.norm(e))
        F = []
        for i in range(n if closed else n - 1):
            j = (i + 1) % n
            for k in range(sides): l = (k + 1) % sides; F += [(i*sides + k, i*sides + l, j*sides + l), (i*sides + k, j*sides + l, j*sides + k)]
        V = np.array(V); F = np.array(F); N = np.array(N); c = V[F]; g = np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0])
        if (g*N[F].mean(1)).sum() < 0: F = F[:, ::-1]
        self.add(mat, V, F, N, color)
        if ends and not closed:
            for i, sgn in ((0, -1), (n - 1, 1)):
                ring = [i*sides + k for k in range(sides)]; E = np.r_[V[ring], [P[i]]]; Fc = [(k, (k + 1) % sides, sides) for k in range(sides)]
                E3 = E[np.array(Fc)]; g = np.cross(E3[:, 1] - E3[:, 0], E3[:, 2] - E3[:, 0]).sum(0)
                if g @ (T[i]*sgn) < 0: Fc = [f[::-1] for f in Fc]
                self.add(mat, E, Fc, np.broadcast_to(T[i]*sgn, (sides + 1, 3)), color)
    def ribbon(self, mat, body, P, w, color, lift=0.0015, closed=False, bow=0.):
        P = body.snap(np.asarray(P, float), 6, 0.05); N = body.grad(P); T = np.roll(P, -1, 0) - np.roll(P, 1, 0)
        if not closed: T[0] = P[1] - P[0]; T[-1] = P[-1] - P[-2]
        S = np.cross(N, T); S /= np.linalg.norm(S, axis=1, keepdims=True); w = np.broadcast_to(np.asarray(w, float), (len(P),))[:, None]; n = len(P)
        a, b = P + S*w/2, P - S*w/2; a, b = body.snap(a, 3, 0.01) + N*lift, body.snap(b, 3, 0.01) + N*lift; V = np.r_[a, P + N*(lift + bow), b]; NN = np.r_[N, N, N]
        F = []
        for i in range(n if closed else n - 1):
            j = (i + 1) % n
            for o in (0, n): F += [(o + i, o + j, o + n + j), (o + i, o + n + j, o + n + i)]
        F = np.array(F); c = V[F]; g = np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0]); bad = (g*NN[F].mean(1)).sum(1) < 0; F[bad] = F[bad][:, ::-1]
        self.add(mat, V, F, NN, color)
    def spin(self, mat, prof, seg, color, place, axis='y', angle=35):   # a turned part: prof [(radius, along)], turned round the car's y axis at `place`
        V = [[r*math.cos(2*math.pi*k/seg), t, r*math.sin(2*math.pi*k/seg)] for r, t in prof for k in range(seg)]; F = []
        for i in range(len(prof) - 1):
            for k in range(seg): l = (k + 1) % seg; F += [(i*seg + k, i*seg + l, (i+1)*seg + l), (i*seg + k, (i+1)*seg + l, (i+1)*seg + k)]
        V = np.array(V); F = np.array(F)
        if axis != 'y':
            d = np.array(axis, float); d /= np.linalg.norm(d); a = np.cross(d, [0, 0, 1.]); a /= np.linalg.norm(a); b = np.cross(d, a); V = V[:, :1]*a + V[:, 1:2]*d + V[:, 2:]*b
        V = V + np.array(place); T = V[F]; ar = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1); F = F[ar > 1e-10]
        self.smooth(mat, *weld(V, F), color, angle)
    def box(self, mat, c, size, color, rot=None):
        x = np.array([[a, b, d] for a in (-1, 1) for b in (-1, 1) for d in (-1, 1)])*np.array(size)/2
        if rot is not None: x = x @ np.array(rot).T
        Q = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]; F = [t for q in Q for t in ((q[0], q[1], q[2]), (q[0], q[2], q[3]))]
        self.smooth(mat, x + np.array(c), np.array(F), color, 20)
    def text(self, mat, s, size, color, put, font='/System/Library/Fonts/Supplemental/Arial Narrow Bold.ttf', wide=1.):   # put((n,2) letters in metres, centred) -> points, normals
        c = bpy.data.curves.new('x', 'FONT'); c.body = s; c.size = size; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.resolution_u = 3; c.font = bpy.data.fonts.load(font)
        o = bpy.data.objects.new('x', c); bpy.context.collection.objects.link(o); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles()
        P = np.empty(len(e.vertices)*3); e.vertices.foreach_get('co', P); T = np.empty(len(e.loop_triangles)*3, np.int64); e.loop_triangles.foreach_get('vertices', T)
        bpy.data.objects.remove(o); P = P.reshape(-1, 3)[:, :2]*np.array([wide, 1]); T = T.reshape(-1, 3); V, N = put(P)
        c3 = V[T]; g = np.cross(c3[:, 1] - c3[:, 0], c3[:, 2] - c3[:, 0]); bad = (g*N[T].mean(1)).sum(1) < 0; T[bad] = T[bad][:, ::-1]
        self.add(mat, V, T, N, color)
    def mirror(self, first):   # copy every part added since `first` (a count per material) to the other side
        for k, l in self.parts.items():
            for V, N, C in l[first.get(k, 0):]: l.append((V[:, ::-1]*[1, -1, 1], N[:, ::-1]*[1, -1, 1], C))
    def mark(self): return {k: len(l) for k, l in self.parts.items()}
    def save(self, path):
        buf = b''; acc, views, meshes, nodes, mats, tot = [], [], [], [], [], 0
        def put(a, comp, typ, target, mm=False):
            nonlocal buf
            views.append(dict(buffer=0, byteOffset=len(buf), byteLength=a.nbytes, target=target)); d = dict(bufferView=len(views) - 1, componentType=comp, count=len(a) if typ != 'SCALAR' else a.size, type=typ)
            if mm: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
            buf += a.tobytes() + b'\0'*(-a.nbytes % 4); acc.append(d); return len(acc) - 1
        for name, l in self.parts.items():
            V, N, C = [np.concatenate([p[i] for p in l]).reshape(-1, 3) for i in range(3)]
            V, N = V[:, [1, 2, 0]], N[:, [1, 2, 0]]           # the city's axes: x across, y up, z forward (even swap, so faces keep their side)
            N = N/np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
            k = np.c_[np.round(V, 5), np.round(N, 2), np.round(C, 3)]; _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
            idx = inv.astype(np.uint32); tot += len(idx)//3; at = dict(POSITION=put(V[i].astype(np.float32), 5126, 'VEC3', 34962, True), NORMAL=put(N[i].astype(np.float32), 5126, 'VEC3', 34962), COLOR_0=put(C[i].astype(np.float32), 5126, 'VEC3', 34962))
            mats.append(dict(name=name)); meshes.append(dict(name=name, primitives=[dict(attributes=at, indices=put(idx, 5125, 'SCALAR', 34963), material=len(mats) - 1)])); nodes.append(dict(name=name, mesh=len(meshes) - 1)); print('  ', name, len(idx)//3, 'tris')
        j = json.dumps(dict(asset=dict(version='2.0', generator='District 1 tools/carkit.py in Blender'), scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes, materials=mats, accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(buf))])).encode(); j += b' '*(-len(j) % 4)
        with open(path, 'wb') as f: f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(buf)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(buf), b'BIN\0') + buf)
        print(path, tot, 'tris', round((28 + len(j) + len(buf))/1e3), 'KB')
def weld(V, F, e=1e-5):
    k, i, inv = np.unique(np.round(V/e).astype(np.int64), axis=0, return_index=True, return_inverse=True); return V[i], inv.reshape(-1)[F]

smax = lambda a, b, k: -join(-a, -b, k)
half = lambda pts: pts + [(-x, z) for x, z in pts[::-1] if x > 0]
line = lambda pts, n=40: np.c_[[np.interp(np.linspace(0, 1, n), np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.array(pts, float), axis=0), axis=1))]/np.sum(np.linalg.norm(np.diff(np.array(pts, float), axis=0), axis=1)), np.array(pts, float)[:, i]) for i in range(len(pts[0]))]].T
bar = lambda pts, w: [(y, z + w/2) for y, z in pts] + [(y, z - w/2) for y, z in pts[::-1]]
def rbox(M, mat, c, sz, col, r=0.03, seg=5):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; m = o.modifiers.new('b', 'BEVEL'); o.scale = sz; bpy.ops.object.transform_apply(scale=True); m.width = r; m.segments = seg; m.limit_method = 'NONE'
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); v = np.array([x.co[:] for x in e.vertices]) + np.array(c); t = np.array([x.vertices[:] for x in e.loop_triangles]); bpy.data.objects.remove(o); M.smooth(mat, v, t, col, 50)
def plate3(M, mat, yz, col, front, th=0.012, fn=None):   # a flat piece standing on the lamp panel
    yz = np.array(yz, float); n = len(yz); top = fn(yz[:, 0], yz[:, 1], front); bot = fn(yz[:, 0], yz[:, 1], front - th); c = yz.mean(0); ct = fn(np.array([c[0]]), np.array([c[1]]), front)
    v = np.r_[top, bot, ct]; t = [tuple(q) for q in geometry.tessellate_polygon([[Vector((y, z, 0)) for y, z in yz]])] + [q for i in range(n) for q in ((i, n + i, n + (i+1) % n), (i, n + (i+1) % n, (i+1) % n))]; t = np.array(t); a = v[t]; g = np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0])
    sg = np.sign(ct[0][0]); area = np.sum(yz[:, 0]*np.roll(yz[:, 1], -1) - np.roll(yz[:, 0], -1)*yz[:, 1]); ed = np.roll(yz, -1, 0) - yz; no = np.c_[np.zeros(n), ed[:, 1], -ed[:, 0]]*np.sign(area)
    out = np.r_[np.tile([sg, 0., 0.], (len(t) - 2*n, 1)), np.repeat(no, 2, 0)]; bad = (g*out).sum(1) < 0; t[bad] = t[bad][:, ::-1]; M.smooth(mat, v, t, col, 25)
