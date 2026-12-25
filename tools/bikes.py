# The two motorbikes that fill Saigon's streets today: a slim automatic scooter (after the Honda Vision) and a step-through (after the Honda
# Wave Alpha). Side outlines traced by eye from maker's side photos (xemayhungthinh.vn, en.engear.tv), fronts from motosaigon.vn and baomoi.com.
# Shapes only: no photo is used in the model and there are no brand names on them.
# Blender -b --factory-startup --python tools/bikes.py -- scooter|step out.glb
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carkit import *
kind, out = sys.argv[sys.argv.index('--') + 1:][:2]
M = Model(); BLK, DK, MID, GREY, ALU, CHR = 0x131416, 0x1e2023, 0x2c2f33, 0x55595f, 0xb8bdc2, 0xd6dadd; W = 0xffffff
K, OX, GY = (0.00292, 440, 565) if kind == 'scooter' else (0.002825, 440, 583)      # photo pixels -> metres, sized so our riders reach seat and bars
P = lambda pts: [((x - OX)*K, (GY - y)*K) for x, y in pts]
def ip(pts):
    p = sorted(pts); g = pchip(p); return lambda v: g(np.clip(v, p[0][0], p[-1][0]))
def soften(pts, turns=2):      # traced corners become curves (corner cutting), long straight runs stay straight
    q = np.array(pts, float)
    for _ in range(turns):
        o = []
        for i in range(len(q)):
            a, b, c = q[i-1], q[i], q[(i+1) % len(q)]; u, v = b - a, c - b; bend = abs(math.atan2(u[0]*v[1] - u[1]*v[0], u @ v))
            if bend < .10: o += [b]; continue
            la, lc = min(.27, .05/max(np.hypot(*u), 1e-6)), min(.27, .05/max(np.hypot(*v), 1e-6)); o += [b - u*la, b + v*lc]
        q = np.array(o)
    return q
px = lambda x: (x - OX)*K
pz = lambda y: (GY - y)*K
def slab(pts, w, k=0.02, r=0.006, crown=0.):     # a panel with the traced outline and half width w(s, z), edges rounded by k
    pts = soften(P(pts)); w = w if callable(w) else (lambda s, z, c=w: np.full(np.shape(s), c))
    return lambda s, y, z: smax(poly(s, z, pts, r) + crown*(np.abs(y)/0.1)**2, np.abs(y) - w(s, z), k)
def skin(f, n, regions, h=0.0075, lo=(-1.25, 0.0), hi=(1.15, 1.3), wide=0.3):     # regions: [(cut or None, material, colour, share)]
    B = Body(f); V, F = B.mesh((lo[0], -wide, lo[1]), (hi[0], wide, hi[1]), h); L = np.zeros(len(F), int)
    for i, (c, *_ ) in enumerate(regions):
        if c is not None: V, F, L = slice_mesh(V, F, L, lambda P, c=c: c(P[:, 0], P[:, 1], P[:, 2]), i, [0])
    for i, (_, mat, col, sh) in enumerate(regions):
        if (L == i).sum() < 4: print('empty region', i, mat); continue
        v, t = thin(V, F[L == i], int(n*sh)); v = B.snap(v, 2, 0.004); M.panel(mat, B, v, t, col)
    return B
def shift(k, d):
    for m, l in M.parts.items():
        for i in range(k.get(m, 0), len(l)): l[i] = (l[i][0] + np.array(d), *l[i][1:])
def tyre(x, z, r, w, rim, col, spokes):      # round tyre with a grooved crown, bright rim lip, cast spokes, hub
    a = r - rim; pr = [(rim, -w*.36), (rim + a*.3, -w*.5), (rim + a*.66, -w*.44), (r - a*.10, -w*.24), (r - .003, -w*.13), (r - .009, -w*.10), (r, -w*.06), (r, w*.06), (r - .009, w*.10), (r - .003, w*.13), (r - a*.10, w*.24), (rim + a*.66, w*.44), (rim + a*.3, w*.5), (rim, w*.36)]
    M.spin('Dark', pr, 28, 0x17181a, (x, 0, z)); M.spin('Roof', [(rim - .022, -w*.30), (rim - .006, -w*.36), (rim + .004, -w*.42), (rim + .006, -w*.36)], 34, col, (x, 0, z)); M.spin('Roof', [(rim + .006, w*.36), (rim + .004, w*.42), (rim - .006, w*.36), (rim - .022, w*.30)], 34, col, (x, 0, z)); M.spin('Roof', [(rim - .022, w*.30), (rim - .024, 0), (rim - .022, -w*.30)], 34, col, (x, 0, z))
    M.spin('Roof', [(0., -.045), (.034, -.043), (.044, -.03), (.044, .03), (.034, .043), (0., .045)], 18, col, (x, 0, z))
    for i in range(spokes):
        for off in ((-.17, .17) if spokes == 5 and kind == 'scooter' else (0.,)):
            t = np.linspace(0, 1, 6); a0 = i*2*math.pi/spokes + .3; ang = a0 + off*(1 - .1*t) + .22*t*(1 if kind == 'scooter' else .25); rr = .03 + (rim - .045)*t
            M.tube('Roof', np.c_[x + rr*np.cos(ang), np.zeros(6), z + rr*np.sin(ang)], np.interp(t, [0, .5, 1], [.013, .0085, .011]) if kind == 'scooter' else np.interp(t, [0, .5, 1], [.02, .0125, .016]), col, 6, flat=1.5, up=[0, 1, 0], ends=False)
def disc(x, z, y, r):
    M.spin('Chrome', [(r*.58, y - .002), (r, y - .002), (r, y + .002), (r*.58, y + .002), (r*.58, y - .002)], 30, 0xa9aeb3, (x, 0, z), angle=20); M.spin('Dark', [(r*.60, y), (.03, y - .004)], 18, 0x2a2d31, (x, 0, z))
    for i in range(10): a = i*2*math.pi/10; M.box('Dark', (x + r*.8*math.cos(a), y, z + r*.8*math.sin(a)), (.009, .006, .009), 0x16181a)
def spring(a, b, r=.024, n=8):
    a, b = np.array(a, float), np.array(b, float); M.tube('Chrome', [a, b], .009, ALU, 8); t = np.linspace(.18, .86, n*5); ax = (b - a)/np.linalg.norm(b - a); u = np.cross(ax, [0, 1, 0]); u /= np.linalg.norm(u); w = np.cross(ax, u); q = t*n*2*math.pi/.68
    M.tube('Dark', a + (b - a)*t[:, None] + u*(r*np.cos(q))[:, None] + w*(r*np.sin(q))[:, None], .0045, 0x26282c, 3)
    for c in (.14, .90): p = a + (b - a)*c; M.tube('Dark', [p - ax*.012, p + ax*.012], .027, DK, 10)
def bars(bx, bz, stalk):      # grips, levers, switches, mirrors: one side, mirrored
    gx, gz = .372, 1.112; k = M.mark()
    M.tube('Dark', [(bx, .03, bz), (bx - .005, .12, bz + .01), (gx, .20, gz), (gx, .365, gz)], .0115, GREY, 8); M.tube('Dark', [(gx, .245, gz), (gx, .252, gz), (gx, .355, gz), (gx, .36, gz)], [.017, .0185, .0185, .017], 0x141516, 10); M.tube('Dark', [(gx, .362, gz), (gx, .378, gz)], [.022, .021], DK, 10)
    rbox(M, 'Dark', (gx + .004, .208, gz + .002), (.05, .055, .046), 0x16181a, .013, 2); M.tube('Chrome', [(gx + .035, .20, gz - .004), (gx + .062, .25, gz - .012), (gx + .066, .34, gz - .018), (gx + .056, .37, gz - .02)], [.007, .006, .005, .006], CHR, 6)
    m = np.array([gx - .012, .255, gz + .215]); M.tube('Dark', [(gx + .004, .205, gz + .02), (gx + .01, .212, gz + .10), (gx, .235, gz + .165), m + [0.008, 0, -.02]], [.0065, .006, .006, .009], BLK, 7)
    o = np.array([(-.072, .006), (-.055, .036), (0, .046), (.05, .040), (.080, .012), (.066, -.022), (.01, -.034), (-.05, -.026)]); q = line(np.r_[o, o[:1]], 21)[:-1]; n = len(q); rg = lambda s, dx: np.c_[np.full(n, m[0] + dx), m[1] + q[:, 0]*s, m[2] + q[:, 1]*s]
    v = np.r_[rg(1., 0), rg(1., .012), rg(.72, .028), [[m[0] + .034, m[1], m[2]]]]; t = [f for a in (0, n) for i in range(n) for f in ((a + i, a + (i+1) % n, a + n + (i+1) % n), (a + i, a + n + (i+1) % n, a + n + i))] + [(2*n + i, 2*n + (i+1) % n, 3*n) for i in range(n)]
    fix = lambda v, t, c: np.array([f if np.cross(v[f[1]] - v[f[0]], v[f[2]] - v[f[0]]) @ (v[list(f)].mean(0) - c) > 0 else (f[0], f[2], f[1]) for f in t])
    M.smooth('Roof', v, fix(v, t, m - [0.01, 0, 0]), BLK, 50); g = np.r_[rg(.93, -.002), [[m[0] - .002, m[1], m[2]]]]; M.smooth('Chrome', g, fix(g, [(i, (i+1) % n, n) for i in range(n)], m + [.1, 0, 0]), 0xaebfcc, 30)
    M.mirror(k)
def plate(s, z, tilt):
    c, n = math.cos(tilt), math.sin(tilt); R = [[c, 0, n], [0, 1, 0], [-n, 0, c]]; M.box('Dark', (s, 0, z), (.008, .19, .14), 0xf2f2ec, R)
    for dz, w in ((.028, .11), (-.024, .14)): p = np.array([s, 0, z]) + np.array(R) @ np.array([-.005, 0, dz]); M.box('Dark', p, (.004, w, .026), 0x26282c, R)
def lamps_on(B, pts, mat, col, w, lift=.003, sg=1, n=24, bow=.004):
    q = line(pts, n); H = B.ray(np.c_[np.full(n, 1.6*sg), q], [-sg, 0, 0], 1.6, 260)[0]; M.ribbon(mat, B, H, w, col, lift, bow=bow)

if kind == 'scooter':
    FA, RA, R = (px(703), pz(471)), (px(219), pz(471)), .275
    # tail blades with the floor edge, one flowing piece, a crease along the side
    TAIL = [(106, 264), (150, 258), (205, 264), (260, 285), (325, 308), (380, 332), (428, 348), (400, 362), (387, 384), (388, 412), (406, 440), (436, 460), (520, 471), (606, 474), (604, 512), (520, 515), (446, 512), (418, 492), (392, 466), (364, 436), (338, 402), (306, 370), (262, 344), (205, 322), (150, 306), (122, 288)]
    wt = ip([(px(106), .045), (px(150), .085), (px(230), .118), (px(330), .15), (px(400), .172), (px(470), .178), (px(606), .178)])
    crease = P([(170, 283), (300, 330), (372, 392), (402, 470)]); cl = lambda s: np.interp(s, [a for a, b in crease], [b for a, b in crease])
    f1 = slab(TAIL, lambda s, z: wt(s) - .055*np.clip(cl(s) - z, 0, .3)*(s < px(405)) - .10*np.clip(z - cl(s), 0, .3), .016)
    red = lambda s, y, z: poly(s, z, P([(100, 258), (128, 262), (168, 306), (138, 304)]), 0.)
    skin(f1, 3000, [(None, 'Paint', W, .9), (red, 'Tail', W, .1)], lo=(-1.05, .1), hi=(.55, .95))
    # front apron: curved nose in plan, wide at the knees, hollow behind
    zf = ip([(pz(512), px(604)), (pz(460), px(613)), (pz(420), px(622)), (pz(380), px(634)), (pz(350), px(650)), (pz(332), px(678)), (pz(315), px(692)), (pz(290), px(688)), (pz(262), px(668)), (pz(240), px(640)), (pz(222), px(606))])
    wa = ip([(pz(515), .150), (pz(460), .176), (pz(400), .192), (pz(340), .200), (pz(300), .188), (pz(265), .152), (pz(240), .115), (pz(215), .075)])
    zb = ip([(pz(515), px(596)), (pz(470), px(596)), (pz(420), px(590)), (pz(340), px(586)), (pz(302), px(602)), (pz(262), px(600)), (pz(232), px(572))])
    def apron(s, y, z):
        a = np.abs(y); w = wa(z); depth = .055 + .13*np.clip((z - .35)/.35, 0, 1)
        d = smax(smax(s - zf(z) + depth*(a/w)**2.6, a - w, .03), np.maximum(z - pz(224), pz(511) - z), .02)
        d = smax(d, zb(z) - s, .014); arch = np.hypot(s - FA[0], z - FA[1]) - .318
        return smax(d, -np.maximum(arch, a - .075), .012)
    lens = lambda s, y, z: np.maximum(poly(np.abs(y), z, [(.052, pz(306)), (.098, pz(270)), (.150, pz(262)), (.168, pz(285)), (.150, pz(322)), (.100, pz(328))], .004), px(618) - s)
    A = skin(apron, 2800, [(None, 'Paint', W, .86), (lens, 'Chrome', 0xb9c1c8, .14)], lo=(.35, .1), hi=(.85, 1.05))
    k = M.mark(); lamps_on(A, [(.082, pz(300)), (.112, pz(283)), (.145, pz(276))], 'Roof', 0xf08a1c, .030, .002, bow=.006); lamps_on(A, [(.056, pz(309)), (.100, pz(331)), (.150, pz(325)), (.171, pz(286))], 'Dark', 0x15171a, .006, .002, bow=0); M.mirror(k)
    lamps_on(A, [(0, pz(440)), (0, pz(352))], 'Dark', 0x15171a, .010, .001, bow=0, n=10)
    # black inner side: knee panel, floor, steering cover, box under the seat
    skin(slab([(548, 246), (566, 232), (596, 240), (606, 262), (610, 298), (596, 340), (598, 470), (606, 480), (436, 474), (430, 458), (470, 460), (530, 463), (546, 446), (562, 380), (575, 322), (568, 292), (556, 278)], lambda s, z: wa(z) - .024 - .05*np.clip((z - pz(300))/.12, 0, 1)*np.clip((s - px(570))/.06, 0, 1), .016), 1000, [(None, 'Dark', BLK, 1)], h=.009, lo=(-.1, .2), hi=(.6, 1.05))
    skin(slab([(396, 350), (468, 330), (470, 372), (463, 420), (464, 466), (436, 468), (404, 446), (384, 415), (380, 385)], lambda s, z: .142 - .05*np.clip((s - .03)/.06, 0, 1), .03), 620, [(None, 'Dark', 0x1a1c1f, 1)], h=.009, lo=(-.3, .2), hi=(.2, .75))
    skin(slab([(534, 196), (548, 176), (582, 170), (590, 205), (584, 236), (560, 246), (550, 232)], .080, .035), 420, [(None, 'Dark', BLK, 1)], h=.009, lo=(.15, .85), hi=(.6, 1.3))
    for y in (-.10, -.05, 0, .05, .10): M.box('Dark', (px(500), y, pz(459.0)), (.22, .010, .005), 0x33363a)
    # seat with a pillion step
    ws = ip([(px(178), .058), (px(215), .095), (px(300), .135), (px(380), .150), (px(430), .135), (px(462), .085), (px(474), .05)])
    skin(slab([(184, 252), (240, 253), (296, 266), (338, 277), (395, 272), (440, 277), (464, 296), (470, 322), (460, 346), (424, 352), (380, 336), (325, 311), (260, 288), (205, 268)], lambda s, z: ws(s), .036, crown=.007), 1500, [(None, 'Dark', 0x232222, 1)], lo=(-.85, .55), hi=(.2, 1.0))
    # headlamp cowl: a small helmet round one lamp
    zc = ip([(pz(216), px(604)), (pz(206), px(632)), (pz(188), px(633)), (pz(168), px(622)), (pz(152), px(600)), (pz(143), px(578))])
    def cowl(s, y, z):
        a = np.abs(y); w = .150 - .05*np.clip((pz(196) - z)/.05, 0, 1) - .055*np.clip((z - pz(178))/.08, 0, 1); return smax(smax(s - zc(z) + .125*(a/.15)**2.3, a - w, .045), np.maximum(px(560) - s, np.maximum(z - pz(143), pz(215) - z)), .05)
    lamp = lambda s, y, z: np.maximum(poly(np.abs(y), z, [(0, pz(207)), (.055, pz(204)), (.112, pz(188)), (.098, pz(170)), (.045, pz(166)), (0, pz(168))][::1] , .003), px(588) - s)
    C = skin(cowl, 1700, [(None, 'Paint', W, .76), (lamp, 'Head', 0xffffff, .24)], lo=(.3, .95), hi=(.62, 1.27))
    k = M.mark(); lamps_on(C, [(0, pz(209)), (.055, pz(206)), (.115, pz(188.5)), (.100, pz(168)), (.045, pz(163.5)), (0, pz(165.5))], 'Dark', 0x15171a, .007, .002, bow=0, n=34); M.mirror(k)
    M.box('Dark', (px(577), 0, pz(151)), (.05, .15, .012), 0x15171a, [[.94, 0, -.34], [0, 1, 0], [.34, 0, .94]])
    # front mudguard, cut round the tyre
    skin(lambda s, y, z, g=slab([(628, 392), (632, 366), (652, 343), (698, 336), (740, 349), (766, 372), (770, 391), (746, 386), (704, 381), (668, 390), (646, 420)], lambda s, z: .078 - .03*np.clip((s - .85)/.12, 0, 1), .034): smax(g(s, y, z), -np.maximum(np.hypot(s - FA[0], z - FA[1]) - .287, np.abs(y) - .056), .006), 1000, [(None, 'Paint', W, 1)], lo=(.45, .35), hi=(1.05, .8))
    # rear hugger and plate holder
    skin(slab([(96, 322), (150, 308), (222, 326), (246, 350), (222, 362), (176, 350), (134, 350), (84, 452), (74, 449), (104, 372), (122, 342)], lambda s, z: .062 + .03*np.clip((z - .6)/.1, 0, 1), .012), 620, [(None, 'Dark', BLK, 1)], h=.009, lo=(-1.15, .28), hi=(-.5, .8)); plate(px(86) - .010, pz(398), .37)
    k = M.mark(); M.tube('Paint', [(px(222), .100, pz(277)), (px(190), .112, pz(254)), (px(140), .100, pz(246)), (px(104), .055, pz(241)), (px(99), 0, pz(240))], [.012, .013, .012, .012, .012], W, 8, flat=1.4, up=[0, 0, 1]); M.tube('Dark', [(px(160), .085, pz(268)), (px(150), .10, pz(249))], .010, BLK, 6)
    M.tube('Dark', [(px(300), .13, pz(500)), (px(345), .185, pz(493)), (px(362), .19, pz(492))], .012, MID, 7); M.mirror(k)
    # engine: belt case on the left, fan and silencer on the right
    rbox(M, 'Dark', (px(330), 0, pz(474)), (.30, .17, .17), 0x383b40, .04, 2); k = M.mark()
    skin(slab([(205, 445), (300, 440), (390, 452), (408, 478), (392, 505), (300, 512), (210, 500), (192, 472)], .032, .014), 420, [(None, 'Dark', 0x35383d, 1)], h=.009, lo=(-.8, .1), hi=(0, .5)); shift(k, (0, .115, 0))
    for x, r in ((365, .052), (225, .06)): M.spin('Dark', [(r, .14), (r, .152), (r*.8, .156), (0., .156)], 20, 0x25272b, (px(x), 0, pz(474)))
    M.spin('Dark', [(.078, -.13), (.078, -.10), (.0, -.10)], 22, 0x1b1d20, (px(348), 0, pz(472)));
    for i in range(12): a = i*math.pi/6; M.box('Dark', (px(348) + .046*math.cos(a), -.131, pz(472) + .046*math.sin(a)), (.05, .006, .007), 0x3e4247, [[math.cos(a), 0, -math.sin(a)], [0, 1, 0], [math.sin(a), 0, math.cos(a)]])
    k = M.mark(); skin(slab([(164, 402), (196, 414), (284, 452), (302, 474), (304, 492), (288, 510), (262, 508), (190, 474), (152, 432), (154, 410)], .052, .03), 700, [(None, 'Dark', 0x202226, 1)], h=.009, lo=(-.9, .1), hi=(-.3, .55)); shift(k, (0, -.185, 0)); k = M.mark()
    skin(slab([(184, 420), (276, 459), (290, 478), (284, 494), (256, 492), (188, 456), (172, 434)], .012, .008), 260, [(None, 'Dark', 0x3b3f45, 1)], h=.006, lo=(-.8, .15), hi=(-.4, .5), wide=.06); shift(k, (0, -.236, 0)); M.tube('Chrome', [(px(163), -.185, pz(416)), (px(152), -.185, pz(412))], .016, 0x8e949a, 10)
    M.tube('Dark', [(px(295), -.17, pz(494)), (px(340), -.12, pz(508)), (px(385), -.05, pz(500))], .016, GREY, 8); spring((px(228), .098, pz(446)), (px(246), .098, pz(336)))
    skin(slab([(196, 396), (232, 384), (300, 392), (330, 424), (316, 432), (282, 408), (236, 398), (204, 410)], .058, .012), 260, [(None, 'Dark', BLK, 1)], h=.009, lo=(-.8, .35), hi=(-.2, .6))
    # fork, disc, wheels
    k = M.mark(); M.tube('Roof', [(px(648), .066, pz(392)), (px(700), .066, pz(474))], .021, ALU, 10); M.tube('Dark', [(px(600), .052, pz(290)), (px(650), .066, pz(395))], .015, MID, 8); M.mirror(k)
    disc(*FA, -.048, .102); rbox(M, 'Dark', (px(680), -.052, pz(454)), (.05, .03, .07), 0x2a2c30, .01, 2)
    tyre(*FA, R, .088, .197, 0xc6cace, 5); tyre(*RA, R, .098, .197, 0xc6cace, 5); M.tube('Dark', [(FA[0], -.085, FA[1]), (FA[0], .085, FA[1])], .012, GREY, 8); M.tube('Dark', [(RA[0], -.10, RA[1]), (RA[0], .12, RA[1])], .015, GREY, 8)
    bars(px(572), pz(186), 0)
else:
    FA, RA, R = (px(727), pz(474)), (px(235), pz(474)), .300
    G2 = 0x3a3e43
    # tail fairing in two tones with a red flash
    TAIL = [(140, 262), (190, 266), (250, 284), (330, 302), (392, 330), (446, 372), (486, 400), (470, 418), (430, 432), (392, 430), (350, 396), (296, 356), (240, 334), (190, 326), (156, 306)]
    wt = ip([(px(140), .040), (px(190), .085), (px(280), .118), (px(380), .128), (px(486), .085)])
    edge = P([(150, 300), (250, 328), (335, 352), (400, 366), (470, 402)]); el = lambda s: np.interp(s, [a for a, b in edge], [b for a, b in edge])
    red = lambda s, y, z: poly(s, z, P([(128, 256), (150, 262), (154, 296), (136, 290)]), 0.)
    T = skin(slab(TAIL, lambda s, z: wt(s) - .20*np.clip(el(s) - z, 0, .3) - .10*np.clip(z - el(s) - .03, 0, .3), .018), 2500, [(None, 'Paint', W, .5), (red, 'Tail', W, .1), (lambda s, y, z: z - el(s), 'Roof', 0x17191c, .4)], lo=(-1.0, .3), hi=(.25, 1.0))
    k = M.mark(); q = line(P([(262, 296), (330, 316), (378, 338), (424, 368)]), 26); H = T.ray(np.c_[q[:, 0], np.full(26, .4), q[:, 1]], [0, -1, 0])[0]; M.ribbon('Roof', T, H, np.r_[np.linspace(.004, .022, 13), np.linspace(.022, .003, 13)], 0xc4262a, .002); M.mirror(k)
    # leg shields: swept from under the lamp to a point by the front wheel, dark lower half
    SH = [(576, 256), (606, 252), (650, 292), (654, 322), (634, 352), (612, 392), (600, 436), (597, 507), (578, 510), (556, 498), (520, 482), (506, 440), (480, 404), (452, 386), (478, 376), (522, 360), (560, 326), (584, 292)]
    wsH = lambda s, z: np.interp(s, [px(452), px(500), px(560), px(610), px(650)], [.066, .118, .160, .172, .150])*np.interp(z, [pz(505), pz(420), pz(330), pz(256)], [.80, .98, .92, .56])
    split = P([(452, 392), (520, 380), (600, 346), (660, 322)]); sl = lambda s: np.interp(s, [a for a, b in split], [b for a, b in split])
    def shield(s, y, z, g=slab(SH, wsH, .016)):
        a = np.abs(y); d = g(s, y, z); d = smax(d, -np.maximum(a - .078, np.maximum(z - pz(392), px(486) - s)), .012); return smax(d, -np.maximum(np.hypot(s - FA[0], z - FA[1]) - .335, a - .085), .01)
    S = skin(shield, 2800, [(None, 'Paint', W, .5), (lambda s, y, z: z - sl(s), 'Roof', 0x17191c, .5)], lo=(-.05, .15), hi=(.7, 1.0))
    k = M.mark(); q = line(P([(500, 397), (560, 376), (612, 352)]), 20); H = S.ray(np.c_[q[:, 0], np.full(20, .4), q[:, 1]], [0, -1, 0])[0]; M.ribbon('Roof', S, H, np.r_[np.linspace(.003, .014, 10), np.linspace(.014, .003, 10)], 0xc4262a, .002)
    for i in range(3): q = line(P([(548 + i*14, 354 - i*9), (580 + i*12, 340 - i*9)]), 6); H = S.ray(np.c_[q[:, 0], np.full(6, .4), q[:, 1]], [0, -1, 0])[0]; M.ribbon('Dark', S, H, .010, 0x0c0d0f, .001)
    M.mirror(k)
    # beak under the bars with the two indicator lenses
    zn = ip([(pz(318), px(676)), (pz(308), px(704)), (pz(296), px(698)), (pz(270), px(668)), (pz(246), px(638)), (pz(230), px(606))])
    def beak(s, y, z):
        a = np.abs(y); w = np.interp(z, [pz(318), pz(300), pz(262), pz(232)], [.120, .156, .118, .066]); return smax(smax(s - zn(z) + .17*(a/w)**1.7, a - w, .02), np.maximum(px(584) - s, np.maximum(z - pz(233), pz(316) - z)), .012)
    N = skin(beak, 1700, [(None, 'Paint', W, .6), (lambda s, y, z: np.maximum(poly(np.abs(y), z, [(.040, pz(300)), (.060, pz(276)), (.104, pz(266)), (.140, pz(290)), (.128, pz(303))], .003), px(612) - s), 'Chrome', 0xb9c1c8, .16), (lambda s, y, z: z - pz(305), 'Roof', 0x17191c, .24)], lo=(.35, .7), hi=(.8, 1.05))
    k = M.mark(); lamps_on(N, [(.066, pz(292)), (.094, pz(284)), (.122, pz(291))], 'Roof', 0xf08a1c, .024, .002, bow=.005); M.mirror(k)
    skin(slab([(556, 232), (578, 214), (604, 224), (612, 262), (590, 300), (566, 330), (530, 352), (540, 330), (572, 292), (570, 262)], .058, .02), 420, [(None, 'Dark', BLK, 1)], h=.009, lo=(.2, .6), hi=(.55, 1.1))
    ws = ip([(px(168), .05), (px(200), .085), (px(300), .125), (px(390), .136), (px(440), .105), (px(462), .06)])
    skin(slab([(172, 252), (240, 256), (300, 268), (345, 275), (410, 275), (446, 284), (462, 308), (452, 330), (430, 336), (380, 324), (310, 302), (240, 284), (186, 268)], lambda s, z: ws(s), .034, crown=.007), 1400, [(None, 'Dark', 0x1f2022, 1)], lo=(-.85, .6), hi=(.15, 1.0))
    # headlamp cowl
    zc = ip([(pz(228), px(604)), (pz(219), px(634)), (pz(198), px(637)), (pz(176), px(626)), (pz(160), px(600)), (pz(150), px(580))])
    def cowl(s, y, z):
        a = np.abs(y); w = .140 - .05*np.clip((pz(206) - z)/.05, 0, 1) - .075*np.clip((z - pz(186))/.10, 0, 1); return smax(smax(s - zc(z) + .13*(a/.14)**2., a - w, .035), np.maximum(px(554) - s, np.maximum(z - pz(150), pz(227) - z)), .045)
    C = skin(cowl, 1700, [(None, 'Roof', 0x1b1d20, .5), (lambda s, y, z: np.maximum(poly(np.abs(y), z, [(0, pz(220)), (.05, pz(217)), (.108, pz(194)), (.086, pz(184)), (0, pz(178))], .003), px(586) - s), 'Head', 0xffffff, .25), (lambda s, y, z: pz(173) - z, 'Paint', W, .25)], lo=(.28, .92), hi=(.62, 1.27))
    k = M.mark(); lamps_on(C, [(0, pz(222)), (.05, pz(219)), (.110, pz(194)), (.087, pz(182)), (0, pz(175.5))], 'Dark', 0x15171a, .007, .002, bow=0, n=34); M.mirror(k)
    skin(slab([(540, 200), (552, 182), (576, 182), (584, 216), (566, 226), (552, 214)], .08, .03), 300, [(None, 'Dark', BLK, 1)], h=.009, lo=(.2, .95), hi=(.5, 1.25))
    # front mudguard with its long side blades
    skin(lambda s, y, z, g=slab([(646, 392), (652, 348), (672, 328), (712, 322), (756, 340), (794, 364), (760, 366), (712, 362), (688, 368), (682, 392)], lambda s, z: .076 - .045*np.clip((s - .75)/.25, 0, 1), .03): smax(g(s, y, z), -np.maximum(np.hypot(s - FA[0], z - FA[1]) - .312, np.abs(y) - .056), .006), 1000, [(None, 'Paint', W, 1)], lo=(.45, .45), hi=(1.1, .85))
    skin(slab([(118, 330), (152, 306), (200, 326), (238, 350), (200, 352), (160, 344), (92, 434), (76, 430), (108, 374)], lambda s, z: .058 + .03*np.clip((z - .62)/.1, 0, 1), .012), 560, [(None, 'Dark', BLK, 1)], h=.009, lo=(-1.1, .35), hi=(-.45, .85)); plate(px(92) - .010, pz(380), .45)
    k = M.mark(); M.tube('Dark', [(px(250), .105, pz(286)), (px(206), .112, pz(262)), (px(170), .095, pz(252)), (px(146), .05, pz(243)), (px(142), 0, pz(242))], [.011, .013, .012, .012, .012], BLK, 8, flat=1.4, up=[0, 0, 1])
    b = np.array([px(160), .125, pz(357)]); M.tube('Dark', [(px(150), .06, pz(352)), b - [0, .02, 0]], .007, BLK, 6); M.spin('Roof', [(.031, .105), (.034, .118), (.026, .134), (0., .139)], 16, 0xf08a1c, (b[0], 0, b[2])); M.spin('Roof', [(0., .103), (.031, .105)], 16, BLK, (b[0], 0, b[2]))
    M.tube('Dark', [(px(400), 0, pz(505)), (px(425), .10, pz(498)), (px(430), .17, pz(492)), (px(430), .25, pz(490))], [.010, .010, .012, .012], GREY, 7); M.tube('Dark', [(px(430), .175, pz(489)), (px(430), .255, pz(487))], .019, 0x141516, 8)
    M.tube('Roof', [(px(338), .09, pz(400)), (px(312), .12, pz(432)), (px(300), .125, pz(438))], [.012, .012, .010], ALU, 7); M.tube('Dark', [(px(300), .125, pz(436)), (px(300), .20, pz(434))], .015, 0x141516, 7)
    spring((px(258), .098, pz(446)), (px(282), .098, pz(352))); M.tube('Dark', [(px(400), .055, pz(462)), RA[:1] + (.066,) + RA[1:]], [.018, .014], MID, 7, flat=1.4); M.mirror(k)
    # engine lying forward, fins, crankcase covers, chain case, long chromed silencer
    rbox(M, 'Dark', (px(462), 0, pz(470)), (.23, .20, .18), 0x34373b, .045, 3); M.spin('Dark', [(.078, -.10), (.078, -.122), (.066, -.130), (0., -.132)], 24, 0x43474c, (px(458), 0, pz(472))); M.spin('Dark', [(0., .132), (.05, .130), (.07, .122), (.07, .10)], 24, 0x43474c, (px(440), 0, pz(476))); rbox(M, 'Dark', (px(500), .0, pz(455)), (.10, .12, .12), 0x2b2e32, .02, 2)
    for i in range(6): rbox(M, 'Dark', (px(505) + i*.016, 0, pz(448) + i*.004), (.007, .155, .145), 0x4a4e54, .003, 1)
    M.tube('Dark', [(px(410), .0, pz(505)), (px(440), .0, pz(522)), (px(500), .0, pz(522)), (px(545), .0, pz(504))], .012, MID, 7); M.tube('Chrome', [(px(540), -.02, pz(480)), (px(530), -.06, pz(512)), (px(470), -.095, pz(521)), (px(400), -.115, pz(512)), (px(375), -.125, pz(500))], .015, 0xa8adb2, 9)
    M.tube('Dark', [(px(385), -.125, pz(503)), (px(368), -.13, pz(494)), (px(330), -.145, pz(478)), (px(180), -.165, pz(428)), (px(172), -.165, pz(425))], [.020, .036, .046, .046, .038], 0x24262a, 14)
    k = M.mark(); skin(slab([(180, 414), (212, 418), (330, 458), (392, 488), (384, 500), (300, 476), (196, 444), (176, 428)], .016, .012), 420, [(None, 'Chrome', 0xd2d6d9, 1)], h=.0065, lo=(-.8, .2), hi=(-.1, .5), wide=.06); shift(k, (0, -.205, 0)); M.tube('Dark', [(px(174), -.165, pz(425)), (px(160), -.165, pz(421))], .018, 0x101113, 8)
    skin(slab([(212, 440), (300, 440), (400, 450), (404, 488), (300, 494), (210, 500), (196, 470)], .016, .01), 260, [(None, 'Dark', 0x1c1e21, 1)], h=.0075, lo=(-.75, .18), hi=(-.05, .45), wide=.06); l = M.parts['Dark']; l[-1] = (l[-1][0] + [0, .085, 0], *l[-1][1:])
    skin(slab([(178, 372), (220, 350), (276, 356), (318, 396), (306, 404), (268, 372), (224, 366), (188, 384)], .056, .012), 260, [(None, 'Dark', BLK, 1)], h=.009, lo=(-.8, .45), hi=(-.3, .72))
    k = M.mark(); M.tube('Dark', [(px(668), .064, pz(380)), (px(724), .064, pz(478))], .022, 0x1b1d20, 10); M.tube('Dark', [(px(600), .05, pz(262)), (px(670), .064, pz(384))], .015, MID, 8); M.mirror(k)
    disc(*FA, -.048, .112); rbox(M, 'Dark', (px(692), -.052, pz(462)), (.05, .03, .08), 0x2a2c30, .01, 2)
    tyre(*FA, R, .080, .222, 0x1f2124, 5); tyre(*RA, R, .090, .222, 0x1f2124, 5); M.tube('Dark', [(FA[0], -.085, FA[1]), (FA[0], .085, FA[1])], .012, GREY, 8); M.tube('Dark', [(RA[0], -.11, RA[1]), (RA[0], .11, RA[1])], .014, GREY, 8)
    bars(px(568), pz(196), 0)
M.save(out)
