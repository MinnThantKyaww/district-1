# A mid-size electric SUV after the VinFast VF 8 (4.75 x 1.93 x 1.67 m, wheelbase 2.95 m), measured from side, front and rear photos
# (ewingvinfastofplano.com, zigwheels.ae, autopro.com.vn, greencarscompare.com). Shapes only: no photo is used in the model.
# Blender -b --factory-startup --python tools/vf8.py -- public/models/vf8.glb
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carkit import *
out = sys.argv[sys.argv.index('--') + 1]
AX, R, CZ = 1.475, 0.366, 0.366
hood = pchip([(-2.5, 1.12), (-2.3, 1.175), (-2.1, 1.215), (-1.5, 1.21), (-0.5, 1.13), (0.8, 1.135), (1.05, 1.152), (1.3, 1.135), (1.6, 1.10), (1.88, 1.04), (2.08, 0.965), (2.2, 0.885), (2.35, 0.70)])
side = pchip([(0.15, 0.85), (0.30, 0.895), (0.45, 0.915), (0.62, 0.926), (0.80, 0.944), (0.93, 0.932), (1.06, 0.892), (1.16, 0.845), (1.3, 0.76)])
nose = pchip([(0.15, 2.24), (0.27, 2.325), (0.42, 2.335), (0.60, 2.32), (0.76, 2.285), (0.88, 2.235), (1.0, 2.12)])
tail = pchip([(0.15, -2.18), (0.30, -2.36), (0.45, -2.405), (0.62, -2.40), (0.70, -2.365), (0.92, -2.335), (0.98, -2.325), (1.14, -2.335), (1.20, -2.28), (1.32, -2.10)])
def lower(s, y, z):
    a = np.abs(y); swell = 0.020*np.exp(-((s - AX)/0.42)**2) + 0.026*np.exp(-((s + AX)/0.45)**2)
    waist = 0.028*np.exp(-((z - 0.60)/0.13)**2)*np.clip(1 - (s/1.15)**4, 0, 1)      # the hollow along the doors
    plan = 0.055*np.clip((s - 1.3)/0.95, 0, 1)**2 + 0.045*np.clip((-s - 1.3)/1.0, 0, 1)**2
    bon = hood(s) - 0.055*(a/0.85)**3 + 0.012*np.exp(-((a - 0.50)/0.10)**2)*np.clip(s - 1.0, 0, 1)
    q = smax(a - side(z) - swell*np.clip((1.15 - z)/0.3, 0, 1) + waist + plan, (z - bon)*0.95, 0.075)
    f = smax(s - nose(z) + 0.27*(a/0.93)**2.7, tail(z) - s + 0.21*(a/0.93)**3.0, 0.02)
    return smax(smax(q, f, 0.09), 0.215 - z, 0.06)
glassw = pchip([(0.95, 0.875), (1.10, 0.838), (1.25, 0.775), (1.42, 0.692), (1.55, 0.615), (1.7, 0.54)])
roof = pchip([(-2.5, 1.02), (-2.2, 1.215), (-1.80, 1.475), (-1.64, 1.565), (-1.45, 1.605), (-1.1, 1.642), (-0.7, 1.662), (-0.3, 1.645), (0.0, 1.592), (0.25, 1.505), (0.55, 1.375), (1.02, 1.157), (1.35, 1.0)])
def cabin(s, y, z):
    a = np.abs(y); b = s + 0.20*(a/0.8)**2.5*np.clip((s + 0.4)/1.0, 0, 1) - 0.14*(a/0.8)**3*np.clip((-s - 1.2)/0.7, 0, 1)
    sl = 1/np.sqrt(1 + (0.47*np.clip((s - 0.0)/0.4, 0, 1) + 0.62*np.clip((-s - 1.6)/0.2, 0, 1))**2)
    c = smax((a - glassw(z) + 0.05*np.clip((-s - 1.0)/1.0, 0, 1)**2)*0.92, (z - roof(b) + 0.035*(a/0.6)**3)*sl, 0.07)
    top = np.interp(s, [-1.93, -1.55, -1.3], [1.545, 1.603, 1.622]) - 0.035*(a/0.6)**3          # the tailgate spoiler
    sp = smax(smax(np.maximum(z - top, top - 0.05 - z), a - 0.60 + 0.03*np.clip((-1.6 - s)/0.3, 0, 1), 0.03), np.maximum(-1.925 + 0.05*(a/0.6)**4 - s, s + 1.35), 0.02)
    return smax(join(c, sp, 0.025), np.maximum(0.9 - z, np.maximum(s - 1.3, -2.22 - s)), 0.02)   # ends inside the body
half = half
GR = [(0.0, 0.335), (0.56, 0.335), (0.66, 0.40), (0.60, 0.515), (0.0, 0.545)]          # lower grille
PV = [(0.0, 0.795), (0.05, 0.80), (0.17, 0.905), (0.50, 0.925), (0.50, 0.965), (0.12, 0.945), (0.0, 0.94)]   # the dark wing between the lamps
HL = [(0.50, 0.90), (0.565, 0.805), (0.66, 0.765), (0.80, 0.80), (0.885, 0.875), (0.80, 0.892)]             # main lamp
FG = [(0.70, 0.395), (0.90, 0.425), (0.90, 0.47), (0.70, 0.455)]
RL = [(0.0, 0.955), (0.10, 0.965), (0.20, 1.03), (0.60, 1.02), (0.93, 1.02), (0.93, 1.135), (0.60, 1.148), (0.0, 1.148)]
fr = lambda y, z: nose(z) - 0.27*(np.abs(y)/0.93)**2.7
bk = lambda y, z: tail(z) + 0.21*(np.abs(y)/0.93)**3.0
def f(s, y, z):
    a = np.abs(y); d = join(lower(s, y, z), cabin(s, y, z), 0.022)
    for pts, dep in ((GR, 0.05), (PV, 0.012), (HL, 0.016), (FG, 0.03)): d = np.maximum(d, -np.maximum(np.maximum(poly(a, z, pts, 0.008), 1.2 - s), fr(y, z) - dep - s))
    d = np.maximum(d, -np.maximum(np.maximum(poly(a, z, RL, 0.008), s + 1.2), s - bk(y, z) - 0.012))
    for x in (AX, -AX): d = smax(d, -np.maximum(np.sqrt((s - x)**2 + (z - CZ)**2) - 0.424, 0.60 - a), 0.014)
    return d
B = Body(f); V, F = B.mesh((-2.5, -1.05, 0.1), (2.45, 1.02, 1.74), 0.0165); L = np.zeros(len(F), int); print('raw', len(F))
PAINT, CLAD, BLACK, GLASS, WELL, LAMP, REAR = range(7)
g3 = lambda fn: (lambda P: fn(P[:, 0], P[:, 1], P[:, 2]))
def cut(fn, new, only):
    global V, F, L; V, F, L = slice_mesh(V, F, L, g3(fn), new, only)
RT = [(-0.63, 0.40), (0.63, 0.40), (0.43, 0.665), (-0.43, 0.665)]
cut(lambda s, y, z: np.minimum(z - 0.272, np.minimum(np.where(s < -1.9, z - 0.455, 1.), np.where(s < -1.9, poly(y, z, RT, 0.01), 1.))), CLAD, [PAINT])
cut(lambda s, y, z: np.maximum(np.minimum(np.hypot(s - AX, z - CZ), np.hypot(s + AX, z - CZ)) - 0.432, 0.55 - np.abs(y)), WELL, [CLAD, PAINT])
for pts, lab in ((GR, CLAD), (FG, CLAD), (PV, LAMP), (HL, LAMP)): cut(lambda s, y, z: np.maximum(poly(np.abs(y), z, pts, 0.022), 1.2 - s), lab, [PAINT, CLAD])
cut(lambda s, y, z: np.maximum(poly(np.abs(y), z, RL, 0.022), s - bk(y, z) - 0.16), REAR, [PAINT, CLAD])
SB = [(0.70, 1.108), (0.32, 1.375), (0.06, 1.475), (-0.28, 1.530), (-0.75, 1.535), (-1.10, 1.500), (-1.38, 1.415), (-1.575, 1.275), (-1.47, 1.215), (-1.15, 1.165), (-0.3, 1.128)]
W1 = [(0.615, 1.128), (0.31, 1.345), (0.055, 1.445), (-0.235, 1.495), (-0.185, 1.137)]; W2 = [(-0.345, 1.147), (-0.395, 1.505), (-0.75, 1.508), (-1.08, 1.474), (-1.12, 1.462), (-1.17, 1.183)]; W3 = [(-1.215, 1.19), (-1.17, 1.45), (-1.36, 1.39), (-1.525, 1.278), (-1.45, 1.232)]
WS = [(-0.76, 1.105), (-0.4, 1.165), (0, 1.182), (0.4, 1.165), (0.76, 1.105), (0.575, 1.415), (0, 1.455), (-0.575, 1.415)]; WR = [(-0.67, 1.262), (0.67, 1.262), (0.55, 1.475), (-0.55, 1.475)]
onws = lambda s, y: np.maximum(0.15 - s, s - (1.02 - 0.20*(np.abs(y)/0.8)**2.5))
cut(lambda s, y, z: np.minimum(np.where(np.abs(y) > 0.5, poly(s, z, SB, 0.0), 1.), np.minimum(np.maximum(poly(y, z, WS, 0.0), onws(s, y)), np.maximum(poly(y, z, WR, 0.02), s + 1.72))), BLACK, [PAINT])
cut(lambda s, y, z: np.minimum(np.where(np.abs(y) > 0.5, np.minimum(np.minimum(poly(s, z, W1, 0.), poly(s, z, W2, 0.)), poly(s, z, W3, 0.)), 1.), np.minimum(np.maximum(poly(y, z, WS, -0.022), onws(s, y)), np.maximum(poly(y, z, WR, -0.012), s + 1.72))), GLASS, [BLACK])
cut(lambda s, y, z: np.where(z > 1.5, poly(s, y, [(0.14, -0.44), (0.17, 0.0), (0.14, 0.44), (-1.22, 0.46), (-1.22, -0.46)], 0.03), 1.), BLACK, [PAINT])   # glass roof
M = Model(); BLK = 0x0d0f11
for lab, mat, col, n in ((PAINT, 'Paint', 0xffffff, 7600), (CLAD, 'Dark', 0x1d1f22, 1500), (BLACK, 'Roof', BLK, 1300), (GLASS, 'Glass', 0x2c343c, 1100), (WELL, 'Dark', 0x08090a, 400), (LAMP, 'Roof', 0x0c0d0f, 520), (REAR, 'Roof', 0x0c0d0f, 520)):
    v, t = thin(V, F[L == lab], n); v = B.snap(v, 2, 0.006); M.panel(mat, B, v, t, col)
def onside(sz): sz = np.array(sz); return B.ray(np.c_[sz[:, 0], np.full(len(sz), 1.3), sz[:, 1]], [0, -1, 0])[0]
def onfront(yz, sg=1): yz = np.array(yz); return B.ray(np.c_[np.full(len(yz), 2.7*sg), yz[:, 0], yz[:, 1]], [-sg, 0, 0], 2.7, 260)[0]
def ontop(sy): sy = np.array(sy); return B.ray(np.c_[sy[:, 0], sy[:, 1], np.full(len(sy), 1.9)], [0, 0, -1])[0]
GAP = 0x0a0b0c; CH = 0xdfe3e6
o = outline(half(GR), 0.016, 130); M.ribbon('Dark', B, onfront(o), 0.022, 0x141618, 0.004, closed=True, bow=0.004)
k = M.mark()
for pts, sg, w in ((FG, 1, 0.016), (HL, 1, 0.014)): M.ribbon('Dark', B, onfront(outline(pts, 0.016, 60), sg), w, 0x141618, 0.003, closed=True, bow=0.002)
M.ribbon('Roof', B, onfront(line([(0.0, 0.782), (0.055, 0.788), (0.175, 0.892), (0.50, 0.912)], 34)), 0.014, 0x141618, 0.003); M.ribbon('Roof', B, onfront(line([(0.0, 0.952), (0.12, 0.957), (0.50, 0.976)], 24)), 0.014, 0x141618, 0.003)
for q in ([(0.0, 0.942), (0.10, 0.952), (0.20, 1.017), (0.60, 1.007), (0.86, 1.007)], [(0.0, 1.160), (0.60, 1.160), (0.86, 1.148)]): M.ribbon('Roof', B, onfront(line(q, 34), -1), 0.016, 0x141618, 0.003)
face = lambda y, z, l=0.: np.c_[fr(np.array(y), np.array(z)) - 0.013 + l, y, z]; back = lambda y, z, l=0.: np.c_[bk(np.array(y), np.array(z)) + 0.012 - l, y, z]
# doors
M.ribbon('Dark', B, onside(line([(0.80, 1.09), (0.885, 0.95), (0.905, 0.70), (0.885, 0.285)], 34)), 0.007, GAP); M.ribbon('Dark', B, onside(line([(-0.262, 1.125), (-0.24, 0.80), (-0.185, 0.285)], 30)), 0.007, GAP)
M.ribbon('Dark', B, onside(line([(-1.19, 1.17), (-1.33, 1.08), (-1.345, 0.95), (-1.18, 0.74), (-1.04, 0.56), (-0.985, 0.285)], 38)), 0.007, GAP); M.ribbon('Dark', B, onside(line([(0.885, 0.285), (-0.985, 0.285)], 28)), 0.007, GAP)
# bright line over the windows down to its hook, seals, bright sill blade
M.ribbon('Chrome', B, onside(line([(0.735, 1.095), (0.33, 1.389), (0.065, 1.489), (-0.28, 1.544), (-0.75, 1.549), (-1.105, 1.514), (-1.39, 1.427), (-1.592, 1.277)], 60)), 0.016, CH, 0.003, bow=0.004)
M.ribbon('Dark', B, onside(line([(0.70, 1.104), (-0.3, 1.124), (-1.15, 1.161), (-1.47, 1.211), (-1.58, 1.272)], 44)), 0.013, 0x0f1012, 0.003)
M.ribbon('Chrome', B, onside(line([(0.74, 0.352), (-0.76, 0.392)], 26)), np.r_[0.012, np.linspace(0.03, 0.052, 24), 0.012], 0xc9ced2, 0.004, bow=0.006)
for a0 in (AX, -AX): q = np.linspace(-0.22, math.pi + 0.22, 44); P = B.ray(np.c_[a0 + 0.4335*np.cos(q), np.full(44, 1.3), CZ + 0.4335*np.sin(q)], [0, -1, 0])[0]; M.ribbon('Dark', B, P[P[:, 1] > 0.6], 0.016, 0x17191b, 0.002)
# bonnet and tailgate gaps
M.ribbon('Dark', B, ontop(line([(1.0, 0.655), (1.4, 0.715), (1.75, 0.715), (1.98, 0.655), (2.10, 0.52)], 34)), 0.006, GAP); M.ribbon('Dark', B, ontop(line([(1.06, 0.0), (1.04, 0.32), (0.93, 0.60), (0.86, 0.72)], 26)), 0.012, GAP)
M.ribbon('Dark', B, onfront(line([(0.70, 1.0), (0.70, 0.74), (0.66, 0.690), (0.0, 0.682)], 34), -1), 0.006, GAP)
# handles, flush blades
for s0, z0 in ((-0.03, 0.965), (-1.10, 1.01)):
    M.ribbon('Dark', B, onside(line([(s0 + 0.115, z0), (s0 - 0.115, z0)], 12)), 0.05*np.array([.4, .85, 1, 1, 1, 1, 1, 1, 1, 1, .85, .4]), 0x15171a, 0.0015); P = onside(line([(s0 + 0.105, z0 + 0.004), (s0 - 0.105, z0 + 0.004)], 9)); n = B.grad(P)
    M.tube('Chrome', P + n*np.array([.004, .014, .02, .022, .022, .022, .02, .014, .004])[:, None], 0.011, CH, 8, flat=0.8, up=n)
# mirror: tinted cap over a black foot
mc = np.array([0.70, 1.015, 1.185]); rbox(M, 'Paint', mc + [0.005, 0, 0.022], (0.13, 0.225, 0.095), 0xffffff, 0.043, 4); rbox(M, 'Dark', mc - [0, 0, 0.035], (0.125, 0.22, 0.07), 0x141619, 0.03, 3); M.box('Chrome', mc - [0.0635, 0, 0], (0.004, 0.18, 0.11), 0x9fb4c4)
M.tube('Dark', [(0.70, 0.86, 1.10), (0.71, 0.93, 1.115), (0.71, 1.0, 1.145)], 0.022, 0x141619, 8, flat=1.7)
# front lamps: daylight line that runs into the V, two projector blocks, fog slit
plate3(M, 'Head', bar([(0.53, 0.944), (0.68, 0.952), (0.80, 0.945), (0.875, 0.925)], 0.022), 0xffffff, 0.022, 0.02, face); M.ribbon('Roof', B, onfront(line([(0.50, 0.942), (0.68, 0.950), (0.80, 0.944), (0.89, 0.922)], 20)), 0.044, BLK, 0.003)
for y0, y1, z0, z1 in ((0.585, 0.675, 0.80, 0.86), (0.70, 0.79, 0.815, 0.868)):
    plate3(M, 'Chrome', [(y0 - .012, z0 - .01), (y1, z0 - .008), (y1 + .014, z1 + .006), (y0, z1 + .008)], 0x59626b, 0.008, 0.006, face); plate3(M, 'Head', [(y0 + .008, z0 + .004), (y1 - .012, z0 + .006), (y1 - .004, z1 - .008), (y0 + .014, z1 - .006)], 0xffffff, 0.014, 0.008, face)
plate3(M, 'Head', bar([(0.725, 0.426), (0.88, 0.448)], 0.016), 0xffffff, 0.004, 0.01, lambda y, z, l=0.: np.c_[fr(np.array(y), np.array(z)) - 0.024 + l, y, z])
plate3(M, 'Chrome', [(0.50, 0.950), (0.16, 0.930), (0.118, 0.922), (0.052, 0.822), (0.078, 0.822), (0.135, 0.905), (0.17, 0.912), (0.50, 0.932)], CH, 0.017, 0.014, face); plate3(M, 'Chrome', [(0.056, 0.930), (0.036, 0.930), (0.0, 0.852), (0.0, 0.815)], 0xe8ebee, 0.022, 0.014, face)
for i in range(4): M.ribbon('Dark', B, onfront(line([(0.0, 0.365 + i*0.045), (0.55 - 0.0*i, 0.365 + i*0.045)], 12)), 0.012, 0x33373b, 0.012, bow=0.006)
M.ribbon('Chrome', B, onfront(line([(0.0, 0.290), (0.5, 0.294), (0.75, 0.315), (0.86, 0.345)], 24)), 0.026, 0xc9ced2, 0.004, bow=0.006)
M.ribbon('Dark', B, onfront(line([(0.64, 0.56), (0.80, 0.60)], 8)), 0.006, GAP)
# tail lamps: the red line dips into the V, a stack of glowing blocks, bright strip and reflectors below
M.ribbon('Tail', B, onfront(line([(0.075, 1.0), (0.138, 1.098), (0.175, 1.113), (0.22, 1.117), (0.60, 1.121), (0.80, 1.117), (0.875, 1.108)], 56), -1), 0.022, 0xffffff, 0.006, bow=0.005); plate3(M, 'Chrome', [(0.056, 1.126), (0.036, 1.126), (0.0, 1.035), (0.0, 0.995)], 0xe8ebee, 0.020, 0.014, back)
for i in range(5): M.ribbon('Tail', B, onfront(line([(0.635 + i*0.05, 1.038), (0.635 + i*0.05, 1.092)], 4), -1), 0.03, 0xffffff, 0.004, bow=0.002)
M.ribbon('Chrome', B, onfront(line([(0.0, 0.428), (0.55, 0.428), (0.80, 0.430)], 26), -1), 0.044, 0xc9ced2, 0.004, bow=0.006); M.ribbon('Tail', B, onfront(line([(0.66, 0.585), (0.85, 0.590)], 8), -1), 0.036, 0xffffff, 0.003)
plate3(M, 'Tail', [(0.0, 1.523), (0.20, 1.521), (0.20, 1.537), (0.0, 1.539)], 0xffffff, 0.0, 0.01, lambda y, z, l=0.: np.c_[np.full(np.shape(y), -1.929) - l, y, z])
def wheel(x):
    y0 = 0.905; w = 0.235; T = 0x17181a
    prof = [(0.262, y0 - 0.006), (0.272, y0 + 0.003), (0.305, y0 + 0.010), (0.342, y0 + 0.004), (0.357, y0 - 0.010), (R, y0 - 0.030), (R, y0 - 0.075), (R - .008, y0 - .079), (R - .008, y0 - .089), (R, y0 - .093), (R, y0 - w + 0.03), (0.357, y0 - w + 0.01), (0.30, y0 - w - 0.006), (0.255, y0 - w)]
    M.spin('Dark', prof, 38, T, (x, 0, CZ)); M.spin('Chrome', [(0.264, y0 - 0.004), (0.257, y0 + 0.003), (0.248, y0 - 0.004), (0.243, y0 - 0.05), (0.235, y0 - 0.15)], 38, 0xaab0b6, (x, 0, CZ)); M.spin('Dark', [(0.24, y0 - 0.11), (0.0, y0 - 0.11)], 24, 0x0b0c0d, (x, 0, CZ)); M.spin('Chrome', [(0.165, y0 - 0.095), (0.165, y0 - 0.085), (0.07, y0 - 0.083)], 28, 0x7f868c, (x, 0, CZ))
    for i in range(5):
        for off, mir in ((-0.17, 1), (0.17, -1)):
            a = i*2*math.pi/5 + 0.31 + off; ca, sa = math.cos(a), math.sin(a)
            for pts, mat, col, hgt in (([(0.035, -0.028), (0.252, -0.024), (0.252, 0.024), (0.035, 0.020)], 'Dark', 0x181b1e, -0.012), ([(0.07, -0.013*mir), (0.25, -0.021*mir), (0.25, 0.006*mir), (0.08, 0.004*mir)], 'Chrome', 0xd3d7da, -0.004)):
                p = np.array(pts); q = np.c_[p[:, 0]*ca - p[:, 1]*sa, p[:, 0]*sa + p[:, 1]*ca]; n = len(q); c = q.mean(0); dish = lambda r: -0.03*np.clip(1 - r/0.25, 0, 1); r_ = np.hypot(q[:, 0], q[:, 1]); v = np.r_[np.c_[x + q[:, 0], y0 + hgt + dish(r_), CZ + q[:, 1]], np.c_[x + q[:, 0], np.full(n, y0 - 0.06), CZ + q[:, 1]], [[x + c[0], y0 + hgt + dish(np.hypot(*c)), CZ + c[1]]]]
                t = np.array([(j, (j+1) % n, 2*n) for j in range(n)] + [u for j in range(n) for u in ((j, n + j, n + (j+1) % n), (j, n + (j+1) % n, (j+1) % n))]); ar = v[t]; g = np.cross(ar[:, 1] - ar[:, 0], ar[:, 2] - ar[:, 0]); bad = (g*(ar.mean(1) - (v[2*n] - [0, 0.02, 0]))).sum(1) < 0; t[bad] = t[bad][:, ::-1]; M.smooth(mat, v, t, col, 25)
    M.spin('Dark', [(0.048, y0 - 0.05), (0.046, y0 - 0.032), (0.03, y0 - 0.027), (0.0, y0 - 0.026)], 16, 0x202326, (x, 0, CZ))
for x in (AX, -AX): wheel(x)
M.mirror(k)
def flat_text(s, size, c, sg, col, mat='Dark', wide=1.): M.text(mat, s, size, col, lambda P: (np.c_[np.full(len(P), c[0]), c[1] + P[:, 0]*sg, c[2] + P[:, 1]], np.tile([sg, 0., 0.], (len(P), 1))), wide=wide)
pf = onfront([(0, 0.625)])[0]; pr = onfront([(0, 0.56)], -1)[0]
for p, sg in ((pf, 1), (pr, -1)): M.box('Dark', p + [0.007*sg, 0, 0], (0.014, 0.46, 0.125), 0xf0f0ea); flat_text('VF 8', 0.115, (p[0] + 0.0155*sg, 0, p[2] + 0.002), sg, 0x17191c)
fin = ontop([(-1.42, 0)])[0]; v = fin + np.array([[0.09, 0, -0.006], [-0.085, 0.024, -0.006], [-0.085, -0.024, -0.006], [-0.06, 0, 0.062], [-0.085, 0, 0.055]]); M.smooth('Paint', v, np.array([(0, 1, 3), (0, 3, 2), (1, 4, 3), (2, 3, 4), (1, 2, 4)]), 0xffffff, 30)
for y0, l in ((0.06, 0.62), (-0.60, 0.52)):
    P = ontop(np.c_[1.015 - 0.20*(np.abs(y0 + np.linspace(0, l, 9))/0.8)**2.5, y0 + np.linspace(0, l, 9)]); M.tube('Dark', P + B.grad(P)*0.012, 0.008, 0x0c0d0e, 5)
P = ontop(np.c_[np.full(6, -2.06), np.linspace(0, 0.34, 6)]); M.tube('Dark', P + B.grad(P)*0.012, 0.007, 0x0c0d0e, 5)
M.box('Dark', (0, 0, 0.25), (4.1, 1.15, 0.06), 0x0b0c0d)
M.save(out)
