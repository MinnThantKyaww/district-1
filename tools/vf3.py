# A small electric city car after the VinFast VF 3 (3.19 x 1.68 x 1.62 m, wheelbase 2.075 m), measured from the maker's own side,
# front and rear photos (shop.vinfastauto.com, mmkauto.vn, arenaev.com). Shapes only: no photo is used in the model.
# Blender -b --factory-startup --python tools/vf3.py -- public/models/vf3.glb
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carkit import *
out = sys.argv[sys.argv.index('--') + 1]
AX, R, CZ = 1.0375, 0.312, 0.312
hood = pchip([(-1.6, 1.13), (-0.6, 1.10), (0.4, 1.075), (0.78, 1.052), (1.2, 1.03), (1.36, 1.0), (1.47, 0.955), (1.6, 0.86)])
side = pchip([(0.15, 0.74), (0.35, 0.762), (0.60, 0.778), (0.84, 0.786), (0.96, 0.764), (1.08, 0.735), (1.3, 0.69)])
nose = pchip([(0.2, 1.455), (0.45, 1.485), (0.7, 1.50), (0.88, 1.498), (0.96, 1.485), (1.1, 1.45)])
tail = pchip([(0.2, -1.44), (0.45, -1.465), (0.7, -1.478), (0.85, -1.482), (1.0, -1.462), (1.13, -1.39), (1.25, -1.34)])
def lower(s, y, z):
    a = np.abs(y); plan = 0.03*np.clip((s - 0.55)/0.95, 0, 1)**2 + 0.02*np.clip((-s - 0.7)/0.8, 0, 1)**2
    q = smax(a - side(z) + plan, z - hood(s) + 0.035*(a/0.75)**4, 0.05)
    f = smax(s - nose(z) + 0.085*(a/0.76)**3.2, tail(z) - s + 0.075*(a/0.76)**3.2, 0.02)
    return smax(smax(q, f, 0.085), 0.2 - z, 0.05)
glassw = pchip([(0.9, 0.742), (1.05, 0.712), (1.25, 0.66), (1.47, 0.592), (1.6, 0.55)])
roof = pchip([(-1.4, 1.505), (-1.25, 1.53), (-0.85, 1.553), (-0.45, 1.555), (0.0, 1.545), (0.27, 1.522), (0.43, 1.49), (0.6, 1.44)])
def cabin(s, y, z):
    a = np.abs(y); n1 = 1/math.hypot(1, 0.725); n2 = 1/math.hypot(1, 0.135)
    ws = (s - (0.755 - (z - 1.04)*0.725) + 0.10*(a/0.7)**2.4)*n1; rw = (-(s + 1.368) + (z - 1.138)*0.135 + 0.05*(a/0.66)**3)*n2
    return smax(smax(smax((a - glassw(z))*0.96, z - roof(s) + 0.045*(a/0.58)**3, 0.055), ws, 0.045), smax(rw, 0.8 - z, 0.01), 0.045)
roofline = pchip([(-1.45, 1.372), (-1.2, 1.374), (-1.04, 1.388), (-0.86, 1.448), (-0.6, 1.456), (0.2, 1.462), (0.36, 1.468), (0.5, 1.47)])
FF = [(0.585, 0.1), (0.585, 0.36), (0.635, 0.555), (0.735, 0.745), (0.90, 0.812), (1.18, 0.812), (1.345, 0.755), (1.47, 0.60), (1.75, 0.55), (1.75, 0.1)]
RF = [(-0.56, 0.1), (-0.572, 0.39), (-0.655, 0.685), (-0.78, 0.812), (-1.225, 0.82), (-1.385, 0.755), (-1.50, 0.62), (-1.75, 0.60), (-1.75, 0.1)]
def clad(s, y, z):
    a = np.abs(y); d = np.minimum(poly(s, z, FF[::-1]), poly(s, z, RF)); d = np.minimum(d, z - 0.342)
    front = np.maximum(z - (0.585 + 0.125*np.clip((a - 0.36)/0.36, 0, 1)**1.5), 1.33 - s); rear = np.maximum(z - (0.672 + 0.03*np.clip((a - 0.5)/0.2, 0, 1)), s + 1.36)
    return np.minimum(d, np.minimum(front, rear))
PF = [(0.0, 0.675), (0.50, 0.675), (0.625, 0.735), (0.665, 0.80), (0.665, 0.885), (0.63, 0.915), (0.0, 0.915)]
PR = [(0.0, 0.785), (0.60, 0.785), (0.675, 0.815), (0.69, 0.99), (0.0, 1.0)]
def f(s, y, z):
    a = np.abs(y); lo = lower(s, y, z); cab = cabin(s, y, z)
    cab = np.minimum(cab, np.maximum(cab - 0.009, roofline(s) - z))              # the roof cap stands proud, with a lip over the tailgate
    d = join(lo, cab, 0.018)
    rg = clad(s, y, z); th = 0.034 + 0.018*np.clip((0.75 - z)/0.4, 0, 1); d = join(d, smax(lo - th, rg, 0.022), 0.004)
    d = np.maximum(d, -np.maximum(poly(y, z, half(PF), 0.012), nose(z) - 0.085*(a/0.76)**3.2 - 0.02 - s))
    d = np.maximum(d, -np.maximum(poly(y, z, half(PR), 0.012), s - (tail(z) + 0.075*(a/0.76)**3.2 + 0.018)))
    rec = np.maximum(poly(y, z, [(-0.50, 0.375), (0.50, 0.375), (0.545, 0.53), (-0.545, 0.53)], 0.01), 1.485 - s); d = np.maximum(d, -rec)
    for x in (AX, -AX):
        well = np.maximum(np.sqrt((s - x)**2 + (z - CZ)**2) - 0.368, 0.50 - a); d = smax(d, -well, 0.012)
    return d
B = Body(f); V, F = B.mesh((-1.72, -1, 0.1), (1.72, 0.92, 1.66), 0.013); L = np.zeros(len(F), int); print('raw', len(F))
PAINT, CLAD, ROOF, GLASS, BLACK, WELL, FACE, BACK = range(8)
g3 = lambda fn: (lambda P: fn(P[:, 0], P[:, 1], P[:, 2]))
def cut(fn, new, only): 
    global V, F, L; V, F, L = slice_mesh(V, F, L, g3(fn), new, only)
belt = lambda s: np.interp(s, [-1.6, -1.325, -1.305, -1.09, -1.045, -0.57, 0.385, 0.62, 0.8], [1.137, 1.137, 1.262, 1.262, 1.108, 1.082, 1.052, 1.052, 1.062])
cut(lambda s, y, z: clad(s, y, z) - 0.011, CLAD, [PAINT])
cut(lambda s, y, z: np.maximum(np.minimum(np.hypot(s - AX, z - CZ), np.hypot(s + AX, z - CZ)) - 0.3755, 0.45 - np.abs(y)), WELL, [CLAD, PAINT])
cut(lambda s, y, z: np.where(z > 1.03, roofline(s) - z, 1.), ROOF, [PAINT])
cut(lambda s, y, z: np.where((s < 0.9) & (z > 1.02), belt(s) - z, 1.), GLASS, [PAINT])
cut(lambda s, y, z: np.maximum(poly(y, z, half(PF), 0.021), 1.3 - s), FACE, [PAINT, CLAD]); cut(lambda s, y, z: np.maximum(poly(y, z, half(PR), 0.021), s + 1.3), BACK, [PAINT, CLAD])
# black pillars between the panes
W1 = [(0.375, 1.075), (0.245, 1.438), (-0.505, 1.432), (-0.505, 1.104)]; W2 = [(-0.605, 1.108), (-0.605, 1.43), (-0.83, 1.42), (-1.0, 1.365), (-1.19, 1.345), (-1.19, 1.29), (-1.075, 1.285), (-1.02, 1.13)]
WS = [(-0.63, 1.075), (0.63, 1.075), (0.505, 1.44), (-0.505, 1.44)]; WR = [(-0.585, 1.165), (0.585, 1.165), (0.505, 1.345), (-0.505, 1.345)]
def panes(s, y, z):
    sd = np.where(np.abs(y) > 0.52, np.minimum(poly(s, z, W1, 0.012), poly(s, z, W2, 0.012)), 1.); fr = np.where(s > 0.2, poly(y, z, WS, 0.02), 1.); bk = np.where(s < -1.2, poly(y, z, WR, 0.02), 1.)
    return -np.minimum(sd, np.minimum(fr, bk))
cut(panes, BLACK, [GLASS])
M = Model(); YEL = 0xffffff; BLK = 0x101214; CLADC = 0x26282b
for lab, mat, col, n in ((PAINT, 'Paint', YEL, 4200), (CLAD, 'Dark', CLADC, 3400), (ROOF, 'Roof', 0xf1f1ee, 1300), (GLASS, 'Glass', 0x2c343c, 700), (BLACK, 'Roof', BLK, 1100), (WELL, 'Dark', 0x08090a, 420), (FACE, 'Dark', 0x1b1d20, 420), (BACK, 'Roof', 0x0d0e10, 420)):
    v, t = thin(V, F[L == lab], n); v = B.snap(v, 2, 0.006); M.panel(mat, B, v, t, col)
def onside(sz): sz = np.array(sz); return B.ray(np.c_[sz[:, 0], np.full(len(sz), 1.2), sz[:, 1]], [0, -1, 0])[0]
def onfront(yz, sg=1): yz = np.array(yz); return B.ray(np.c_[np.full(len(yz), 2.0*sg), yz[:, 0], yz[:, 1]], [-sg, 0, 0])[0]
def ontop(sy): sy = np.array(sy); return B.ray(np.c_[sy[:, 0], sy[:, 1], np.full(len(sy), 1.9)], [0, 0, -1])[0]
GAP = 0x0a0b0c
for pts, sg in ((PF, 1), (PR, -1)):
    o = outline(half(pts), 0.017, 120); M.ribbon('Dark', B, onfront(o, sg), 0.012, 0x17191b, 0.003, closed=True, bow=0.003)
k = M.mark()
# panel gaps, seals and trims (left side; mirrored below)
M.ribbon('Dark', B, onside(line([(0.60, 1.04), (0.596, 0.9), (0.572, 0.36)], 26)), 0.007, GAP); M.ribbon('Dark', B, onside(line([(-0.585, 1.08), (-0.61, 1.0), (-0.628, 0.87), (-0.60, 0.72)], 26)), 0.007, GAP)
M.ribbon('Dark', B, onside(line([(0.57, 0.352), (-0.56, 0.352)], 24)), 0.008, GAP)
M.ribbon('Dark', B, onside(np.c_[np.linspace(0.62, -1.04, 46), belt(np.linspace(0.62, -1.04, 46))]), 0.013, 0x121315, 0.003)
M.ribbon('Dark', B, onside(line([(-1.045, 1.108), (-1.09, 1.262), (-1.3, 1.262)], 26)), 0.008, GAP, 0.002)
M.ribbon('Dark', B, onside(np.c_[np.linspace(0.33, -1.27, 50), roofline(np.linspace(0.33, -1.27, 50)) - 0.004]), 0.009, GAP)
for w in (W1, W2): M.ribbon('Dark', B, onside(outline(w, 0.012, 70)), 0.012, 0x0b0c0d, 0.0025, closed=True)
M.ribbon('Dark', B, ontop(line([(0.80, 0.02), (0.775, 0.3), (0.70, 0.56), (0.68, 0.655)], 22)), 0.010, GAP)          # cowl
M.ribbon('Dark', B, ontop(line([(0.66, 0.672), (1.0, 0.668), (1.25, 0.655), (1.40, 0.62)], 30)), 0.006, GAP)          # bonnet edge
M.ribbon('Dark', B, onfront(line([(0.0, 0.936), (0.45, 0.936), (0.60, 0.94)], 16)), 0.006, GAP)
M.ribbon('Dark', B, onfront(line([(0.60, 1.13), (0.575, 1.0)], 8), -1), 0.006, GAP); M.ribbon('Dark', B, onfront(line([(0.56, 0.772), (0.55, 0.715), (0.0, 0.708)], 22), -1), 0.006, GAP)
port = [(-0.90, 0.87), (-1.04, 0.87), (-1.04, 1.0), (-0.90, 1.0)]; M.ribbon('Dark', B, onside(outline(port, 0.015, 40)), 0.005, GAP, closed=True)
# door handle in its dark cup
h = onside([(-0.455, 0.918)])[0]; n = B.grad(h[None])[0]
M.ribbon('Dark', B, onside(line([(-0.345, 0.918), (-0.565, 0.918)], 12)), 0.052*np.array([.5, .85, 1, 1, 1, 1, 1, 1, 1, 1, .85, .5]), 0x0c0d0e, 0.002)
M.tube('Dark', onside(line([(-0.36, 0.921), (-0.55, 0.921)], 9)) + n*np.array([.006, .02, .026, .028, .028, .028, .026, .02, .006])[:, None], 0.0125, 0x222427, 8)
# mirror: a squared block on a foot
mc = np.array([0.415, 0.872, 1.135])
rbox(M, 'Dark', mc, (0.115, 0.185, 0.175), 0x1f2124, 0.03, 3); M.box('Chrome', mc - [0.0585, 0, 0], (0.004, 0.15, 0.14), 0x9fb4c4); M.tube('Dark', [(0.41, 0.70, 1.045), (0.415, 0.77, 1.05), (0.415, 0.86, 1.07)], 0.02, 0x1f2124, 8, flat=1.6)
# headlamp: silver bowl, two lenses, daylight bar that runs on into the V
face = lambda y, z, l=0.: np.c_[nose(np.array(z)) - 0.085*(np.abs(y)/0.76)**3.2 - 0.02 + l, y, z]
plate3(M, 'Chrome', [(0.415, 0.752), (0.60, 0.752), (0.655, 0.80), (0.655, 0.888), (0.405, 0.888)], 0x7d868e, 0.006, fn=face)
for y0, y1 in ((0.425, 0.495), (0.505, 0.575), (0.585, 0.64)): plate3(M, 'Head', [(y0, 0.765 + 0.03*(y0 > .58)), (y1, 0.765 + 0.04*(y0 > .58)), (y1, 0.824), (y0, 0.824)], 0xffffff, 0.012, fn=face)
plate3(M, 'Head', bar([(0.40, 0.872), (0.53, 0.873), (0.648, 0.872)], 0.02), 0xffffff, 0.013, fn=face)
plate3(M, 'Chrome', bar([(0.165, 0.852), (0.29, 0.853), (0.41, 0.853)], 0.022), 0xdfe3e6, 0.016, fn=face); plate3(M, 'Chrome', [(0.172, 0.863), (0.128, 0.858), (0.062, 0.765), (0.088, 0.765), (0.14, 0.841), (0.172, 0.841)], 0xdfe3e6, 0.016, fn=face)
plate3(M, 'Chrome', [(0.052, 0.862), (0.034, 0.862), (0.0, 0.792), (0.0, 0.757)], 0xe8ebee, 0.02, fn=face)
# pressed diamonds across the panel
for i in range(9):
    for j in range(6):
        y, z = 0.03 + i*0.056 + (j % 2)*0.028, 0.695 + j*0.0385
        if poly(np.array([y]), np.array([z]), half(PF), -0.03)[0] > 0 or (y > 0.385 and z > 0.735): continue
        c = face(np.array([y]), np.array([z]), 0.011)[0]; q = face(np.array([y - .026, y, y + .026, y]), np.array([z, z + .036, z, z - .036]), 0.001); v = np.r_[q, [c]]; M.smooth('Dark', v, np.array([(1, 0, 4), (2, 1, 4), (3, 2, 4), (0, 3, 4)]), 0x24272a, 5)
# bumpers: slot, corner vents, lower guard
M.ribbon('Dark', B, onfront(line([(0.0, 0.572), (0.27, 0.572)], 12)), 0.02, 0x060708, 0.001)
for i in range(6): M.ribbon('Dark', B, onfront(line([(0.60, 0.40 + i*0.026), (0.655, 0.402 + i*0.026)], 5)), 0.010, 0x07080a, 0.001)
for z0, sg in ((0.262, 1), (0.262, -1)): M.ribbon('Dark', B, onfront(line([(0.0, z0), (0.40, z0), (0.50, z0 - 0.03)], 14), sg), 0.035, 0x0c0d0f, 0.002)
# tail lamps and the bar across the back
rear = lambda y, z, l=0.: np.c_[tail(np.array(z)) + 0.075*(np.abs(y)/0.76)**3.2 + 0.018 - l, y, z]
plate3(M, 'Tail', [(0.49, 0.812), (0.60, 0.812), (0.60, 0.925), (0.49, 0.925)], 0xffffff, 0.010, fn=rear); plate3(M, 'Tail', [(0.612, 0.822), (0.662, 0.842), (0.675, 0.925), (0.612, 0.925)], 0xffffff, 0.010, fn=rear)
plate3(M, 'Chrome', [(0.49, 0.94), (0.675, 0.94), (0.68, 0.972), (0.49, 0.972)], 0x8b939a, 0.008, fn=rear)
plate3(M, 'Chrome', bar([(0.165, 0.945), (0.32, 0.948), (0.485, 0.95)], 0.014), 0xdfe3e6, 0.014, fn=rear); plate3(M, 'Chrome', [(0.172, 0.953), (0.128, 0.950), (0.062, 0.862), (0.086, 0.862), (0.138, 0.937), (0.172, 0.938)], 0xdfe3e6, 0.014, fn=rear)
plate3(M, 'Chrome', [(0.052, 0.952), (0.034, 0.952), (0.0, 0.888), (0.0, 0.852)], 0xe8ebee, 0.018, fn=rear)
M.ribbon('Tail', B, onfront(line([(0.55, 0.60), (0.66, 0.605)], 6), -1), 0.022, 0xffffff, 0.002)
# wheels: tyre with tread grooves, black dish, six swept silver blades, cap
def wheel(x):
    y0 = 0.735; w = 0.185; T = 0x17181a
    prof = [(0.21, y0 - 0.004), (0.222, y0 + 0.004), (0.25, y0 + 0.010), (0.283, y0 + 0.006), (0.303, y0 - 0.008), (R, y0 - 0.026), (R, y0 - 0.062), (R - .007, y0 - 0.066), (R - .007, y0 - 0.074), (R, y0 - 0.078), (R, y0 - w + 0.026), (0.303, y0 - w + 0.008), (0.25, y0 - w - 0.004), (0.205, y0 - w)]
    M.spin('Dark', prof, 34, T, (x, 0, CZ)); M.spin('Chrome', [(0.212, y0 - 0.002), (0.206, y0 + 0.003), (0.199, y0 - 0.004), (0.196, y0 - 0.03)], 40, 0xb9bec3, (x, 0, CZ))
    M.spin('Dark', [(0.2, y0 - 0.016), (0.13, y0 - 0.012), (0.05, y0 - 0.006), (0.0, y0 - 0.006)], 30, 0x15171a, (x, 0, CZ))
    for i in range(6):
        a = i*math.pi/3 + 0.2; ca, sa = math.cos(a), math.sin(a)
        for pts, mat, col, hgt in (([(0.075, -0.028), (0.195, -0.012), (0.197, 0.032), (0.15, 0.040), (0.07, 0.024)], 'Dark', 0x1d2023, 0.010), ([(0.075, 0.026), (0.15, 0.042), (0.196, 0.034), (0.180, 0.098), (0.146, 0.104), (0.118, 0.066)], 'Chrome', 0xd7dbde, 0.013)):
            p = np.array(pts); q = np.c_[p[:, 0]*ca - p[:, 1]*sa, p[:, 0]*sa + p[:, 1]*ca]; n = len(q); c = q.mean(0); v = np.r_[np.c_[x + q[:, 0], np.full(n, y0 - 0.014 + hgt), CZ + q[:, 1]], np.c_[x + q[:, 0]*1.0, np.full(n, y0 - 0.02), CZ + q[:, 1]], [[x + c[0], y0 - 0.014 + hgt + 0.003, CZ + c[1]]]]
            t = np.array([(j, (j+1) % n, 2*n) for j in range(n)] + [u for j in range(n) for u in ((j, n + j, n + (j+1) % n), (j, n + (j+1) % n, (j+1) % n))]); ar = v[t]; g = np.cross(ar[:, 1] - ar[:, 0], ar[:, 2] - ar[:, 0]); bad = (g*(ar.mean(1) - (v[2*n] - [0, 0.012, 0]))).sum(1) < 0; t[bad] = t[bad][:, ::-1]; M.smooth(mat, v, t, col, 25)
    M.spin('Dark', [(0.042, y0 - 0.006), (0.04, y0 + 0.004), (0.03, y0 + 0.007), (0.0, y0 + 0.008)], 18, 0x202326, (x, 0, CZ))
for x in (AX, -AX): wheel(x)
M.mirror(k)
# single pieces: plates, fin, wipers, floor
def flat_text(s, size, c, sg, col, mat='Dark'):
    M.text(mat, s, size, col, lambda P: (np.c_[np.full(len(P), c[0]), c[1] + P[:, 0]*sg, c[2] + P[:, 1]], np.tile([sg, 0., 0.], (len(P), 1))))
pf = onfront([(0, 0.455)])[0]; pr = onfront([(0, 0.50)], -1)[0]
for p, sg in ((pf, 1), (pr, -1)): M.box('Dark', p + [0.006*sg, 0, 0], (0.012, 0.40, 0.125), 0xf0f0ea); flat_text('VF 3', 0.115, (p[0] + 0.0135*sg, 0, p[2] + 0.002), sg, 0x17191c)
fin = ontop([(-1.12, 0)])[0]; v = fin + np.array([[0.07, 0, -0.004], [-0.075, 0.018, -0.004], [-0.075, -0.018, -0.004], [-0.055, 0, 0.056], [-0.075, 0, 0.05]]); M.smooth('Dark', v, np.array([(0, 1, 3), (0, 3, 2), (1, 4, 3), (2, 3, 4), (1, 2, 4)]), 0x1a1c1f, 30)
for y0, l in ((0.10, 0.50), (-0.42, 0.42)):
    p = B.ray(np.c_[np.full(7, 1.6), y0 + np.linspace(0, l, 7), np.linspace(1.085, 1.105, 7)], [-1, 0, 0])[0]; M.tube('Dark', p + B.grad(p)*0.016, 0.007, 0x0c0d0e, 5)
p = B.ray(np.c_[np.full(6, -1.7), np.linspace(0, 0.30, 6), np.linspace(1.165, 1.18, 6)], [1, 0, 0])[0]; M.tube('Dark', p + B.grad(p)*0.012, 0.007, 0x0c0d0e, 5)
M.box('Dark', (0, 0, 0.235), (2.9, 1.0, 0.07), 0x0b0c0d)
M.save(out)
