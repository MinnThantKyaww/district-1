# Pose the Rocketbox people (MIT licence) and save one small GLB per person.
# Each file holds every pose twice: full detail (_hi) and light (_lo).
# Run: Blender --background --factory-startup --python scripts/make-people.py -- [preview-folder] [only=a,b]
import bpy, bmesh, sys, os, math
import numpy as np
from mathutils import Vector, Quaternion, Matrix

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets-src', 'rocketbox')
OUT = os.path.join(ROOT, 'public', 'models', 'people')
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ONLY = next((a[5:].split(',') for a in ARGS if a.startswith('only=')), None)
OUT = next((a[4:] for a in ARGS if a.startswith('out=')), OUT)
PREVIEW = next((a for a in ARGS if not a.startswith(('only=', 'out='))), None)

# id: (folder, texture prefix)
PEOPLE = {
    'm09': ('Male_Adult_09', 'm017'), 'm10': ('Male_Adult_10', 'm024'), 'm02': ('Business_Male_02', 'm008'),
    'f11': ('Female_Adult_11', 'f011'), 'f02': ('Female_Adult_02', 'f002'), 'f05': ('Female_Adult_05', 'f005'),
    'f08': ('Female_Adult_08', 'f008'), 'f12': ('Female_Adult_12', 'f012'),
}

# Grab rider and passenger: the same bodies in new clothes, riding poses only.
# bones whose cloth is repainted, new colour, and whether only dark cloth counts
GRAB = {
    'grab1': dict(source=('Male_Adult_10', 'm024'), poses=('ride', 'call', 'nap'),
                  bones=('Spine', 'Clavicle', 'UpperArm', 'Forearm'), colour=(0.03, 0.66, 0.27), dark=False, waist=0.99),
    'grab2': dict(source=('Business_Male_02', 'm008'), poses=('pillion', 'ridecross'),
                  bones=('Spine', 'Clavicle', 'UpperArm', 'Forearm'), colour=(0.44, 0.50, 0.60), dark=False, waist=1.01),
    # the tour guide: white shirt, standing with one arm out
    'guide': dict(source=('Business_Male_02', 'm008'), poses=('wave',),
                  bones=('Spine', 'Clavicle', 'UpperArm', 'Forearm'), colour=(0.93, 0.94, 0.96), dark=False, waist=1.0),
}

# Women in "do bo", the printed matching home set many wear out on the motorbike.
# kind of print, cloth colour, print colour, flower middle; keep = leave skin alone
def pyjama(source, kind, colour, ink, heart, keep):
    return dict(source=source, poses=('ride',), bones=('Clavicle', 'UpperArm', 'Forearm'),
                colour=colour, ink=ink, heart=heart, kind=kind, keep=keep, dark=False, waist=0, legs=True)

GRAB.update({
    'pj1': pyjama(('Female_Adult_05', 'f005'), 'flower', (0.98, 0.56, 0.68), (1.0, 0.97, 0.95), (1.0, 0.8, 0.2), False),
    'pj2': pyjama(('Female_Adult_08', 'f008'), 'flower', (0.55, 0.42, 0.80), (1.0, 0.82, 0.90), (1.0, 0.95, 0.55), True),
    'pj3': pyjama(('Female_Adult_08', 'f008'), 'dots', (0.45, 0.84, 0.76), (1.0, 0.98, 0.9), (0.96, 0.45, 0.55), True),
})

# Morning aerobics: bright top, black leggings, white trainers
def sport(source, colour, ink, keep):
    return dict(source=source, poses=tuple(f'aero{k}' for k in range(24)), bones=('Clavicle', 'UpperArm', 'Forearm'),
                colour=colour, ink=ink, kind='sport', keep=keep, dark=False, waist=0, legs=True)

GRAB.update({
    'aero1': sport(('Female_Adult_08', 'f008'), (0.98, 0.25, 0.52), (0.09, 0.09, 0.12), True),
    'aero2': sport(('Female_Adult_05', 'f005'), (0.08, 0.74, 0.76), (0.09, 0.09, 0.12), False),
    'aero3': sport(('Female_Adult_08', 'f008'), (1.0, 0.82, 0.12), (0.45, 0.16, 0.62), True),  # the leader
})

# Everyday clothes for the street crowd: summer dresses (flowers, dots, plain) on the long-skirted woman,
# and new tops in new colours on the trousered women and on the men. Standing, sitting and walking poses only.
CASUAL = ('stand', 'phone', 'crossed', 'sit', 'ground') + tuple(f'walk{k}' for k in range(8))
def dress(kind, colour, ink=None, heart=None):
    d = dict(source=('Female_Adult_02', 'f002'), poses=CASUAL, bones=('Clavicle', 'UpperArm', 'Forearm'), colour=colour, keep=True, dark=False, waist=0)
    if kind:
        d.update(kind=kind, ink=ink, heart=heart)
    return d
def top(source, colour):
    return dict(source=source, poses=CASUAL, bones=('Spine', 'Clavicle', 'UpperArm', 'Forearm'), colour=colour, keep=True, dark=False, waist=1.0)
GRAB.update({
    'fd1': dress('flower', (1.0, 0.86, 0.42), (1.0, 0.98, 0.94), (0.96, 0.52, 0.2)),    # buttercup sundress
    'fd2': dress('dots', (0.5, 0.74, 0.96), (1.0, 1.0, 1.0), (0.98, 0.9, 0.5)),         # sky blue polka dots
    'fd3': dress(None, (0.96, 0.5, 0.44)),                                               # coral
    'fd4': dress('flower', (0.58, 0.86, 0.72), (1.0, 0.96, 0.92), (0.96, 0.5, 0.62)),   # mint blossom
    'fd5': dress(None, (0.97, 0.96, 0.93)),                                              # white linen
    'fd6': dress('dots', (0.74, 0.62, 0.93), (1.0, 1.0, 1.0), (1.0, 0.85, 0.5)),        # lilac dots
    'ft1': top(('Female_Adult_11', 'f011'), (0.96, 0.6, 0.72)),
    'ft2': top(('Female_Adult_05', 'f005'), (0.2, 0.74, 0.76)),
    'ft3': top(('Female_Adult_08', 'f008'), (0.98, 0.86, 0.35)),
    'ft4': top(('Female_Adult_12', 'f012'), (0.96, 0.95, 0.92)),
    'md1': top(('Male_Adult_09', 'm017'), (0.5, 0.72, 0.9)),
    'md2': top(('Male_Adult_10', 'm024'), (0.55, 0.74, 0.55)),
    'md3': top(('Business_Male_02', 'm008'), (0.96, 0.76, 0.8)),
    'md4': top(('Male_Adult_09', 'm017'), (0.92, 0.7, 0.25)),
    'md5': top(('Male_Adult_10', 'm024'), (0.96, 0.95, 0.92)),
})

# Swimwear for the pool: the same bodies, every garment repainted as bare skin except a bikini or trunks.
# colour = the suit, woman picks bikini or trunks, rows are fractions of body height
def swim(source, colour, woman):
    return dict(source=source, poses=('stand', 'crossed', 'sit') + tuple(f'walk{k}' for k in range(8)), colour=colour, kind='swim', woman=woman, dark=False, waist=0)

GRAB.update({
    'sw1': swim(('Female_Adult_02', 'f002'), (0.09, 0.58, 0.62), True),   # bikini top and a teal sarong
    'sw2': swim(('Female_Adult_02', 'f002'), (0.95, 0.48, 0.42), True),
    'sw3': swim(('Female_Adult_12', 'f012'), (0.96, 0.8, 0.28), True),    # bikini top and board shorts
    'sw4': swim(('Female_Adult_12', 'f012'), (0.16, 0.3, 0.55), True),
    'sw5': swim(('Male_Adult_09', 'm017'), (0.12, 0.28, 0.5), False),     # bare chest and navy board shorts
    'sw6': swim(('Male_Adult_09', 'm017'), (0.9, 0.42, 0.3), False),
})

# The children. Standing poses are their own, because the adults' reach too high.
def hang(x, out=0.17):
    return ((x * out, 0, -1), (x * 0.06, -0.12, -1))

KID_POSES = {
    'stand': dict(arms=(hang(1), hang(-1)), curl=22),
    'cheer': dict(arms=(hang(1), ((-0.55, -0.1, 0.75), (-0.15, -0.15, 1))), curl=6, nod=-8),
}
GRAB.update({
    key: dict(source=source, poses=tuple(f'walk{k}' for k in range(8)) + ('stand', 'cheer', 'sit', 'pillion'), own=KID_POSES)
    for key, source in (('kid1', ('Female_Child_01', 'cf001')), ('kid2', ('Male_Child_01', 'cm001')),
                        ('kid3', ('Female_Child_02', 'cf011')), ('kid4', ('Male_Child_02', 'cm012')))
})

# the same two again in other shirts, and black hair for the fair-haired girl
for key, base, colour in (('kid5', 'kid2', (0.9, 0.2, 0.18)), ('kid6', 'kid1', (1.0, 0.78, 0.14))):
    GRAB[key] = dict(GRAB[base], bones=('Clavicle', 'UpperArm', 'Forearm'),
                     colour=colour, dark=False, waist=0.74)
for key in ('kid1', 'kid6'):
    GRAB[key]['black_hair'] = True

def black_hair(mat):
    """darken the hair on the head picture of Female_Child_01 (places measured on that picture)"""
    image = next(n for n in mat.node_tree.nodes if n.type == 'TEX_IMAGE').image
    px = np.empty(2048 * 2048 * 4, dtype=np.float32)
    image.pixels.foreach_get(px)
    px = px.reshape(2048, 2048, 4)
    area = px[:1024, 1024:, :3]
    y, x = np.mgrid[0:1024, 0:1024] / 2.0
    y = 512 - y  # rows run upward in Blender
    soft = lambda d: np.clip(d, 0, 1)
    top = soft((225 - y) / 16) * soft((np.hypot((x - 255) / 115, (y - 185) / 118) - 0.93) / 0.14)
    for ex in (124, 389):
        top *= soft((np.hypot((x - ex) / 20, (y - 190) / 33) - 0.9) / 0.3)  # the ears stay skin
    tails = ((x > 296) & (y > 338) & ~((y > 415) & (x < 440) & (area[..., 2] > area[..., 1] * 0.92))).astype(float)
    brow = (((np.hypot((x - 220) / 27, (y - 127) / 7) < 1) | (np.hypot((x - 292) / 27, (y - 127) / 7) < 1))).astype(float) * 0.55
    k = np.maximum(np.maximum(top, tails), brow)[..., None].astype(np.float32)
    lum = (area @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32))[..., None]
    area[:] = area * (1 - k) + lum * np.array([0.24, 0.19, 0.17], dtype=np.float32) * k
    image.pixels.foreach_set(px.ravel())
    image.pack()

# Pickleball: bright shirts with skirts or shorts, a paddle in the right hand.
# ink = shorts or skirt; bare = paint skin on the legs below this height
def player(source, colour, ink, keep, bare=0, waist=0):
    return dict(source=source, poses=('play0', 'play1'), bones=('Clavicle', 'UpperArm', 'Forearm'), colour=colour, ink=ink,
                kind='court', keep=keep, bare=bare, dark=False, waist=waist, legs=bare > 0)

GRAB.update({
    'pk1': player(('Female_Adult_02', 'f002'), (0.98, 0.22, 0.52), (0.96, 0.96, 0.98), True, waist=0.45),
    'pk2': player(('Female_Adult_02', 'f002'), (0.15, 0.78, 0.82), (0.12, 0.14, 0.34), True, waist=0.45),
    'pk3': player(('Female_Adult_12', 'f012'), (0.95, 0.95, 0.97), None, True, waist=1.0),
    'pk4': player(('Male_Adult_09', 'm017'), (1.0, 0.8, 0.1), (0.1, 0.12, 0.24), True, bare=0.57),
    'pk5': player(('Male_Adult_10', 'm024'), (0.9, 0.18, 0.16), (0.14, 0.14, 0.16), True, bare=0.57),
})

def printed(at, spec):
    """colour of the cloth at each point of the body (metres), so the print is even and has no seams"""
    if spec['kind'] == 'sport':
        out = np.tile(np.array(spec['colour'], dtype=np.float32), (len(at), 1))
        out[at[:, 2] < 1.02] = spec['ink']
        out[(at[:, 2] > 1.0) & (at[:, 2] < 1.035)] = (0.96, 0.96, 0.96)  # waistband
        out[at[:, 2] < 0.11] = (0.95, 0.95, 0.97)  # trainers
        return out
    if spec['kind'] == 'court':
        out = np.tile(np.array(spec['colour'], dtype=np.float32), (len(at), 1))
        if spec['ink']:
            out[at[:, 2] < 1.0] = spec['ink']
        if spec['bare']:
            out[at[:, 2] < spec['bare']] = (0.72, 0.52, 0.4)  # bare shins
        out[at[:, 2] < 0.12] = (0.94, 0.95, 0.96)  # trainers
        return out
    size = 0.075 if spec['kind'] == 'flower' else 0.058
    out = np.tile(np.array(spec['colour'], dtype=np.float32), (len(at), 1))
    base = np.floor(at / size)
    best = np.full(len(at), 9.0)
    off = np.zeros((len(at), 3))
    pick = np.zeros(len(at))
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dz in (-1, 0, 1):
                cell = base + (dx, dy, dz)
                h = np.sin(cell @ np.array([[127.1, 269.5, 113.5], [311.7, 183.3, 271.9], [74.7, 246.1, 124.6]])) * 43758.5453
                h -= np.floor(h)
                d = at - (cell + 0.5 + (h - 0.5) * 0.35) * size
                dist = np.linalg.norm(d, axis=1)
                near = dist < best
                best[near], off[near], pick[near] = dist[near], d[near], h[near, 0]
    if spec['kind'] == 'flower':
        angle = np.arctan2(off[:, 2], off[:, 0] + off[:, 1])
        edge = size * 0.47 * (0.7 + 0.28 * np.cos(5 * angle + pick * 6))
        out[best < edge] = spec['ink']
        out[best < size * 0.14] = spec['heart']
    else:
        dot = best < size * 0.3
        out[dot & (pick < 0.68)] = spec['ink']
        out[dot & (pick >= 0.68)] = spec['heart']
    return out

# World here: the person faces -Y, their left is +X, up is Z. Metres.
# Angles (radians): negative swings a limb forward, lean positive bends forward.
def walk(k):
    p = k / 8 * math.tau
    s, c = math.sin(p), math.cos(p)
    return dict(thigh=(-s * 0.48, s * 0.48), knee=(max(0, c) * 0.95 + 0.06, max(0, -c) * 0.95 + 0.06),
                arm=(s * 0.42, -s * 0.42), elbow=(-0.3 - max(0, -s) * 0.3, -0.3 - max(0, s) * 0.3), lean=0.06)

# One round of the routine: arms sweeping overhead as the feet step apart, then knee lifts.
def aerobic(k):
    mix = lambda a, b, t: tuple(i + (j - i) * t for i, j in zip(a, b))
    if k < 12:
        up = (1 - math.cos(k / 12 * math.tau)) / 2
        a = 0.14 + up * 2.75
        arms = [((x * math.sin(a), -0.08, -math.cos(a)), (x * math.sin(a + 0.22 * up), -0.14, -math.cos(a + 0.22 * up))) for x in (1, -1)]
        return dict(thigh=(0, 0), knee=(0.05, 0.05), spread=0.04 + up * 0.24, arms=arms, curl=8)
    j = k - 12
    h = math.sin((j % 6) / 6 * math.pi)
    side = j // 6  # which knee
    arms = [(mix((x * 0.2, -1, -0.05), (x * 0.55, 0.25, -1), h), mix((0, -1, 0.1), (-x * 0.2, -0.7, 0.8), h)) for x in (1, -1)]
    return dict(thigh=tuple(-1.45 * h if i == side else 0 for i in (0, 1)), knee=tuple(1.6 * h if i == side else 0.08 for i in (0, 1)),
                arms=arms, curl=60, lean=0.05 * h)

POSES = {f'walk{k}': walk(k) for k in range(8)}
POSES.update({f'aero{k}': aerobic(k) for k in range(24)})
# knees bent and waiting, then reaching out with the paddle
POSES['play0'] = dict(thigh=(-0.5, -0.5), knee=(0.85, 0.85), spread=0.2, lean=0.24, nod=-12, curl=55, paddle=True,
                      arms=(((0.25, -0.35, -1), (-0.25, -1, 0.2)), ((-0.25, -0.35, -1), (0.2, -1, 0.25))))
POSES['play1'] = dict(thigh=(-0.75, -0.2), knee=(0.95, 0.4), spread=0.24, lean=0.16, nod=-8, curl=55, paddle=True,
                      arms=(((0.6, 0.1, -0.8), (0.5, -0.4, -0.5)), ((-0.8, -0.55, -0.05), (-0.35, -0.9, 0.3))))
POSES.update({
    'stand': dict(curl=22, ik=(((0.27, -0.02, 0.92), (0.5, 1, 0), 0, None), ((-0.27, -0.02, 0.92), (-0.5, 1, 0), 0, None))),
    'phone': dict(curl=28, nod=24, phone=True, ik=(((0.1, -0.29, 1.19), (1, 0.5, -0.6), -80, (-0.32, -0.9, 0.2)),
                                                   ((-0.1, -0.29, 1.18), (-1, 0.5, -0.6), 80, (0.32, -0.9, 0.2)))),
    'crossed': dict(curl=18, nod=-2, ik=(((-0.12, -0.18, 1.18), (1, 0.1, -0.5), 0, (-0.45, 0.9, 0.12)),
                                         ((0.12, -0.23, 1.22), (-1, 0.1, -0.5), 0, (0.5, 0.85, -0.15)))),
    'sit': dict(thigh=(-1.52, -1.52), knee=(1.5, 1.45), arm=(-0.55, -0.5), elbow=(-0.95, -1.1), lean=0.08, spread=0.12, hips=(0, 0.53)),
    'ride': dict(thigh=(-1.34, -1.34), knee=(1.24, 1.24), arm=(-1.0, -1.0), elbow=(-0.48, -0.48), lean=0.22, nod=-10, spread=0.09, curl=45, hips=(0.24, 0.9)),
    'pillion': dict(thigh=(-1.42, -1.42), knee=(1.4, 1.4), arm=(-0.5, -0.5), elbow=(-0.9, -0.9), lean=0.1, spread=0.2, hips=(0.58, 0.91)),
    # on the phone at the ear, the other hand on the grip (the phone arm is set again afterwards by scripts/call-pose.mjs)
    'call': dict(thigh=(-1.34, -1.34), knee=(1.24, 1.24), lean=0.14, spread=0.09, curl=40, ear=True,
                 ik=(((0.15, -0.11, 1.48), (1, -0.4, -1), -50, (-0.25, 0.1, 1)),
                     ((-0.3, -0.64, 1.14), (-0.7, 0.3, -1), 0, None)), hips=(0.24, 0.9)),
    # pointing out the sights
    'wave': dict(curl=6, nod=-6, ik=(((0.24, -0.04, 0.95), (0.5, 1, 0), 0, None),
                                     ((-0.58, -0.28, 1.62), (-0.4, 0.2, -1), -60, (-0.7, -0.3, 0.45)))),
    # passenger with folded arms
    'ridecross': dict(thigh=(-1.42, -1.42), knee=(1.4, 1.4), lean=0.04, spread=0.2, curl=18,
                      ik=(((-0.12, -0.2, 1.17), (1, 0.1, -0.5), 0, (-0.45, 0.9, 0.12)),
                          ((0.12, -0.25, 1.21), (-1, 0.1, -0.5), 0, (0.5, 0.85, -0.15))), hips=(0.58, 0.91)),
    'ground': dict(thigh=(-1.55, -1.4), knee=(0.15, 0.9), arm=(0.75, 0.7), elbow=(-0.1, -0.1), lean=-0.18, spread=0.16, hips=(0, 0.13)),
    # a rider asleep on the seat: seated, then the whole body tipped back about the hips
    'nap': dict(thigh=(-0.35, -1.0), knee=(0.3, 1.7), arm=(0.15, 0.3), elbow=(-0.35, -0.5), lean=0.0, spread=0.1, hips=(0.24, 0.9), tilt=70, nod=-6),
    'cook': dict(thigh=(0, 0), knee=(0.03, 0.03), arm=(-0.55, -0.5), elbow=(-0.95, -0.9), lean=0.12, nod=17),
})

# Four friends singing karaoke on a mat (karaoke.js): cross-legged, one pose each. legs = thigh, shin and foot directions, left then right.
CROSSED_LEGS = (((0.74, -0.66, 0.10), (-0.95, -0.02, -0.20), (-0.75, -0.62, -0.1)), ((-0.74, -0.66, 0.10), (0.90, -0.40, -0.20), (0.75, -0.62, -0.1)))
def on_mat(ik, **more):
    return dict(dict(legs=CROSSED_LEGS, hips=(0, 0.14), curl=34, ik=ik, fist=True), **more)
# wrists are given from the middle of the hips of the standing body
POSES['sing'] = on_mat((((0.33, -0.36, 1.03), (1, 0.5, -0.2), 0, (-0.3, -0.9, -0.25)), ((-0.12, -0.27, 1.40), (-1, 0.1, -0.75), 40, (0.5, 0.1, 0.8))), nod=-9, lean=-0.03, curl=-95)
POSES['eat'] = on_mat((((0.16, -0.40, 1.12), (1, 0.3, -0.4), -70, (-0.5, -0.8, 0.1)), ((-0.17, -0.36, 1.22), (-1, 0.2, -0.6), 30, (0.5, -0.65, 0.15))), nod=20, lean=0.16, curl=-70)
POSES['toast'] = on_mat((((0.34, -0.33, 1.02), (1, 0.5, -0.2), 0, (-0.25, -0.9, -0.3)), ((-0.30, -0.52, 1.34), (-0.8, 0.3, -0.8), 0, (0.2, -0.8, 0.55))), nod=-4, lean=0.05, curl=-80)
POSES['lounge'] = on_mat((((0.34, -0.34, 1.02), (1, 0.4, -0.2), 0, (-0.3, -0.9, -0.2)), ((-0.36, -0.30, 1.02), (-1, 0.4, -0.2), 0, (0.35, -0.9, -0.2))), nod=4, lean=0.1, curl=-34)
def friend(source, colour, name, **more):
    return dict(dict(source=source, poses=(name,), bones=('Spine', 'Clavicle', 'UpperArm', 'Forearm'), colour=colour, keep=True, dark=False, waist=1.0), **more)
GRAB.update({
    'kr1': friend(('Male_Adult_09', 'm017'), (0.47, 0.49, 0.52), 'sing', plain=True, crop=True),   # the singer: a plain grey top, short hair
    'kr2': friend(('Male_Adult_09', 'm017'), (0.10, 0.12, 0.16), 'eat', plain=True),               # dark T-shirt
    'kr3': friend(('Male_Adult_10', 'm024'), (0.20, 0.42, 0.62), 'toast', keep=False, all_red=True),
    'kr4': friend(('Male_Adult_10', 'm024'), (0.80, 0.75, 0.62), 'lounge', keep=False, all_red=True),
})

def update():
    bpy.context.view_layer.update()

def head(arm, name):
    return arm.matrix_world @ arm.pose.bones[name].head

def turn(arm, name, q):
    """rotate a bone by q (given in world space) around its own start"""
    bone = arm.pose.bones[name]
    world = arm.matrix_world @ bone.matrix
    pivot = world.translation.copy()
    new = Matrix.Translation(pivot) @ q.to_matrix().to_4x4() @ Matrix.Translation(-pivot) @ world
    bone.matrix = arm.matrix_world.inverted() @ new
    update()

def aim(arm, name, child, direction):
    now = head(arm, child) - head(arm, name)
    turn(arm, name, now.rotation_difference(Vector(direction)))

def reach(arm, side, wrist, pole):
    up, fore, hand = (f'Bip01 {side} {n}' for n in ('UpperArm', 'Forearm', 'Hand'))
    s = head(arm, up)
    a = (head(arm, fore) - s).length
    b = (head(arm, hand) - head(arm, fore)).length
    to = Vector(wrist) - s
    d = min(to.length, (a + b) * 0.995)
    n = to.normalized()
    x = (a * a - b * b + d * d) / (2 * d)
    h = math.sqrt(max(a * a - x * x, 0))
    p = Vector(pole)
    p = (p - n * p.dot(n)).normalized()
    elbow = s + n * x + p * h
    aim(arm, up, fore, elbow - s)
    aim(arm, fore, hand, s + n * d - elbow)


def rx(angle, v):
    return Matrix.Rotation(angle, 3, 'X') @ Vector(v)

def pose(arm, spec, rest_foot):
    for bone in arm.pose.bones:
        bone.matrix_basis = Matrix.Identity(4)
    update()
    lean = spec.get('lean', 0)
    if lean:
        turn(arm, 'Bip01 Spine1', Quaternion((1, 0, 0), lean))
    spread = spec.get('spread', 0.04)
    for i, side in enumerate('LR'):
        x = 1 if side == 'L' else -1
        b = lambda n: f'Bip01 {side} {n}'
        if 'thigh' in spec:
            a, knee = spec['thigh'][i], spec['knee'][i]
            aim(arm, b('Thigh'), b('Calf'), rx(a, (x * spread, 0, -1)))
            aim(arm, b('Calf'), b('Foot'), rx(a + knee, (x * spread * 0.3, 0, -1)))
            aim(arm, b('Foot'), b('Toe0'), rest_foot[side])
        if 'legs' in spec:
            for n, child, way in zip(('Thigh', 'Calf', 'Foot'), ('Calf', 'Foot', 'Toe0'), spec['legs'][i]):
                aim(arm, b(n), b(child), way)
        if 'arms' in spec:
            upper, fore = spec['arms'][i]
            aim(arm, b('UpperArm'), b('Forearm'), upper)
            aim(arm, b('Forearm'), b('Hand'), fore)
        elif 'ik' in spec:
            wrist, pole, twist, point = spec['ik'][i]
            reach(arm, side, wrist, pole)
            if twist:
                axis = (head(arm, b('Hand')) - head(arm, b('Forearm'))).normalized()
                for n in ('Forearm', 'Hand'):
                    turn(arm, b(n), Quaternion(axis, math.radians(twist * 0.5)))
            if point:
                aim(arm, b('Hand'), b('Finger2'), point)
        else:
            a, elbow = spec['arm'][i] + lean, spec['elbow'][i]
            aim(arm, b('UpperArm'), b('Forearm'), rx(a, (x * 0.12, 0, -1)))
            aim(arm, b('Forearm'), b('Hand'), rx(a + elbow, (-x * 0.04, 0, -1)))
        # relax the fingers: bend each one toward the palm
        across = (head(arm, b('Finger4')) - head(arm, b('Finger1'))).normalized()
        for finger in '1234':
            for n in (f'Finger{finger}', f'Finger{finger}1', f'Finger{finger}2'):
                if b(n) in arm.pose.bones:
                    turn(arm, b(n), Quaternion(across, math.radians(-x * spec.get('curl', 22) * 0.7)))
    if spec.get('nod'):
        for n in ('Bip01 Neck', 'Bip01 Head'):
            turn(arm, n, Quaternion((1, 0, 0), math.radians(spec['nod'] * 0.5)))

def atlas(folder, tex):
    """body, head and hair textures side by side in one picture"""
    big = np.zeros((2048, 2048, 4), dtype=np.float32)
    big[..., 3] = 1
    for part, (col, row) in (('body', (0, 0)), ('head', (1, 0)), ('opacity', (0, 1))):
        if not os.path.exists(os.path.join(folder, f'{tex}_{part}_color.tga')):
            continue  # the children have no see-through hair
        img = bpy.data.images.load(os.path.join(folder, f'{tex}_{part}_color.tga'))
        img.scale(1024, 1024)
        px = np.empty(1024 * 1024 * 4, dtype=np.float32)
        img.pixels.foreach_get(px)
        px = px.reshape(1024, 1024, 4)
        if part != 'opacity':
            px[..., 3] = 1
        big[row * 1024:(row + 1) * 1024, col * 1024:(col + 1) * 1024] = px
        bpy.data.images.remove(img)
    big[1024:, 1024:1536, :3] = (0.09, 0.1, 0.12)   # phone body
    big[1024:, 1536:, :3] = (0.55, 0.8, 0.98)       # phone screen
    out = bpy.data.images.new('atlas', 2048, 2048, alpha=True)
    out.pixels.foreach_set(big.ravel())
    out.pack()
    mat = bpy.data.materials.new('person')
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = 0.8
    node = nodes.new('ShaderNodeTexImage')
    node.image = out
    links.new(node.outputs['Color'], bsdf.inputs['Base Color'])
    links.new(node.outputs['Alpha'], bsdf.inputs['Alpha'])
    return mat

def remap_uvs(obj, mat):
    mesh = obj.data
    corner = {'body': (0, 0), 'head': (0.5, 0), 'opacity': (0, 0.5)}
    names = [m.name.split('.')[0].split('_')[-1] for m in mesh.materials]
    uv = mesh.uv_layers.active.data
    for poly in mesh.polygons:
        ox, oy = corner[names[poly.material_index]]
        loops = list(poly.loop_indices)
        shift = [math.floor(sum(uv[i].uv[a] for i in loops) / len(loops)) for a in (0, 1)]
        for i in loops:
            u, v = (min(max(uv[i].uv[a] - shift[a], 0.002), 0.998) for a in (0, 1))
            uv[i].uv = (ox + u * 0.5, oy + v * 0.5)
        poly.material_index = 0
    mesh.materials.clear()
    mesh.materials.append(mat)

def add_phone(mesh, at):
    bm = bmesh.new()
    bm.from_mesh(mesh)
    layer = bm.loops.layers.uv.active
    tilt = Matrix.Rotation(math.radians(40), 4, 'X')
    for size, lift, where in (((0.075, 0.15, 0.011), 0.0, (0.62, 0.75)), ((0.064, 0.132, 0.002), 0.0066, (0.88, 0.75))):
        m = Matrix.Translation(at) @ tilt @ Matrix.Translation((0, 0, lift)) @ Matrix.Diagonal((*size, 1))
        made = bmesh.ops.create_cube(bm, size=1, matrix=m)
        for face in {f for v in made['verts'] for f in v.link_faces}:
            face.material_index = 0
            for loop in face.loops:
                loop[layer].uv = where
    bm.to_mesh(mesh)
    bm.free()

def add_paddle(mesh, hand, tip):
    """a pickleball paddle held out from the fist"""
    along = (tip - hand).normalized()
    side = along.cross(Vector((0, 0, 1))).normalized()
    face = side.cross(along).normalized()
    turn = Matrix((face, along, side)).transposed().to_4x4()  # the face stands upright
    bm = bmesh.new()
    bm.from_mesh(mesh)
    layer = bm.loops.layers.uv.active
    for size, forward, where in (((0.03, 0.13, 0.03), 0.05, (0.62, 0.75)), ((0.2, 0.25, 0.018), 0.22, (0.62, 0.75)), ((0.17, 0.215, 0.022), 0.22, (0.88, 0.75))):
        m = Matrix.Translation(hand + along * forward) @ turn @ Matrix.Diagonal((*size, 1))
        made = bmesh.ops.create_cube(bm, size=1, matrix=m)
        for face_ in {f for v in made['verts'] for f in v.link_faces}:
            face_.material_index = 0
            for loop in face_.loops:
                loop[layer].uv = where
    bm.to_mesh(mesh)
    bm.free()

def add_handset(mesh, at):
    """a phone standing upright against the ear"""
    bm = bmesh.new()
    bm.from_mesh(mesh)
    layer = bm.loops.layers.uv.active
    m = Matrix.Translation(at) @ Matrix.Rotation(math.radians(-25), 4, 'X') @ Matrix.Diagonal((0.014, 0.075, 0.15, 1))
    made = bmesh.ops.create_cube(bm, size=1, matrix=m)
    for face in {f for v in made['verts'] for f in v.link_faces}:
        face.material_index = 0
        for loop in face.loops:
            loop[layer].uv = (0.62, 0.75)
    bm.to_mesh(mesh)
    bm.free()

def repaint(body, mat, spec):
    """recolour the shirt: find its triangles by bone, then paint their part of the picture"""
    mesh = body.data
    groups = [g.name for g in body.vertex_groups]
    def bone(i):
        best = max(mesh.vertices[i].groups, key=lambda g: g.weight, default=None)
        return groups[best.group] if best else ''
    mask = np.zeros((1024, 1024), dtype=bool)
    where = np.zeros((1024, 1024, 3), dtype=np.float32)
    sleeve = np.zeros((1024, 1024), dtype=bool)
    uv = mesh.uv_layers.active.data
    mesh.calc_loop_triangles()
    for tri in mesh.loop_triangles:
        pts = np.array([uv[i].uv for i in tri.loops]) * 2048
        if pts[:, 0].max() > 1024 or pts[:, 1].max() > 1024:
            continue  # not the body picture
        names = [bone(v) for v in tri.vertices]
        arm_part = sum(any(k in n for k in ('Clavicle', 'UpperArm', 'Forearm')) for n in names) >= 2
        legs = ('Spine', 'Pelvis', 'Thigh', 'Calf') if spec.get('legs') else ('Spine', 'Pelvis', 'Thigh')
        trunk = sum(any(k in n for k in legs) for n in names) >= 2
        if spec.get('legs'):
            trunk = trunk or any('Calf' in n for n in names)  # right down to the cuff
        if spec.get('kind') in ('sport', 'court'):
            trunk = trunk or any('Foot' in n or 'Toe' in n for n in names)
        if not (trunk or arm_part and any(k in n for n in names for k in spec['bones'])):
            continue
        corners = np.array([body.matrix_world @ mesh.vertices[v].co for v in tri.vertices])
        heights = corners[:, 2]
        lo = np.maximum(np.floor(pts.min(0)).astype(int) - 2, 0)
        hi = np.minimum(np.ceil(pts.max(0)).astype(int) + 2, 1023)
        x, y = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1))
        a, b, c = pts
        det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(det) < 1e-6:
            continue
        u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / det
        v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / det
        inside = (u > -0.08) & (v > -0.08) & (1 - u - v > -0.08)
        feet = spec.get('kind') == 'court' and heights.max() < 0.14
        if trunk and not arm_part and not feet:
            # a level waistline, so the top ends in a clean edge
            z = u * heights[0] + v * heights[1] + (1 - u - v) * heights[2]
            inside &= z > spec['waist']
        mask[y[inside], x[inside]] = True
        where[y[inside], x[inside]] = np.stack([u[inside], v[inside], 1 - u[inside] - v[inside]], 1) @ corners
        sleeve[y[inside], x[inside]] = arm_part
    image = next(n for n in mat.node_tree.nodes if n.type == 'TEX_IMAGE').image
    px = np.empty(2048 * 2048 * 4, dtype=np.float32)
    image.pixels.foreach_get(px)
    px = px.reshape(2048, 2048, 4)
    area = px[:1024, :1024, :3]
    lum = area @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    if spec['dark']:
        mask &= lum < 0.3
    if spec.get('all_red'):   # the tracksuit's cuffs, hem and collar too, so none of its old red is left
        old = (area[..., 0] > 1.8 * area[..., 1]) & (area[..., 0] > 1.8 * area[..., 2]) & (area[..., 0] > 0.08)
        where[old & ~mask] = (0, 0, 1.3); mask |= old
    if spec.get('keep'):
        # short sleeves and an open neck: warm pale pixels up there are skin
        skin = (area[..., 0] - area[..., 2] > 0.12) & (area[..., 0] > area[..., 1]) & (lum > 0.22)
        low = where[..., 2] < 0.75 if spec.get('kind') == 'court' and not spec['bare'] else False
        mask &= ~(skin & (sleeve | (where[..., 2] > (1.44 if spec.get('plain') else 1.2)) | low))
    # shade top and trousers each against their own middle tone
    for part in (mask & (where[..., 2] > 1.0), mask & (where[..., 2] <= 1.0)):
        if not part.any():
            continue
        mean = max(float(np.median(lum[part])), 0.02)
        shade = np.clip(lum[part] / mean, 0.45, 1.7) ** (0.04 if spec.get('plain') else 0.25 if 'kind' in spec else 0.35)
        cloth = printed(where[part], spec) if 'kind' in spec else np.array(spec['colour'], dtype=np.float32)
        area[part] = np.clip(cloth * shade[:, None], 0, 1)
    image.pixels.foreach_set(px.ravel())
    image.pack()
    print('REPAINTED', int(mask.sum()), 'pixels')

def slim(arm, body, spec):
    """squeeze skirts, trouser legs, boots and sleeves in to the size of the limb under them"""
    mesh = body.data
    groups = [g.name for g in body.vertex_groups]
    k = 1.0 if spec['woman'] else 1.14
    limits = {'UpperArm': (0.052, 0.044), 'Forearm': (0.044, 0.034)}
    if not spec['woman']:
        limits['Calf'] = (0.062, 0.042)  # straight jeans legs come in to the calf
    seg = {}
    for bone in arm.data.bones:
        for key in limits:
            if key in bone.name and (' L ' in bone.name or ' R ' in bone.name):
                seg[bone.name] = (key, arm.matrix_world @ bone.head_local, arm.matrix_world @ bone.tail_local)
    moved = 0
    for v in mesh.vertices:
        best = max(v.groups, key=lambda g: g.weight, default=None)
        if not best or groups[best.group] not in seg:
            continue
        key, a, b = seg[groups[best.group]]
        p = body.matrix_world @ v.co
        axis = b - a
        t = max(0.0, min(1.0, (p - a).dot(axis) / max(axis.length_squared, 1e-9)))
        r = p - (a + axis * t)
        top, low = limits[key]
        cap = (top + (low - top) * t) * k
        if key == 'Calf':  # ease in from the knee, so the leg stays joined
            ease = max(0.0, min(1.0, t / 0.6)); ease = ease * ease * (3 - 2 * ease)
            cap = r.length + (min(r.length, cap) - r.length) * ease
        if r.length > cap + 1e-6:
            p = a + axis * t + r.normalized() * cap
            v.co = body.matrix_world.inverted() @ p
            moved += 1
    print('SLIMMED', moved)

def repaint_swim(body, mat, spec):
    """clothes become bare skin, except a bikini (or trunks) in the suit colour"""
    mesh = body.data
    groups = [g.name for g in body.vertex_groups]
    def bone(i):
        best = max(mesh.vertices[i].groups, key=lambda g: g.weight, default=None)
        return groups[best.group] if best else ''
    top = max((body.matrix_world @ v.co).z for v in mesh.vertices)
    mask = np.zeros((1024, 1024), dtype=bool)
    where = np.zeros((1024, 1024, 3), dtype=np.float32)
    lower = np.zeros((1024, 1024), dtype=bool)
    uv = mesh.uv_layers.active.data
    mesh.calc_loop_triangles()
    for tri in mesh.loop_triangles:
        pts = np.array([uv[i].uv for i in tri.loops]) * 2048
        if pts[:, 0].max() > 1024 or pts[:, 1].max() > 1024:
            continue
        names = [bone(v) for v in tri.vertices]
        if not sum(any(k in n for k in ('Clavicle', 'UpperArm', 'Forearm', 'Spine', 'Pelvis', 'Thigh', 'Hand') + (() if spec['woman'] else ('Calf', 'Foot', 'Toe'))) for n in names) >= 2:
            continue
        lower_tri = sum(any(k in n for k in ('Pelvis', 'Thigh', 'Hand')) for n in names) >= 2 and not sum(any(k in n for k in ('Forearm',)) for n in names)
        corners = np.array([body.matrix_world @ mesh.vertices[v].co for v in tri.vertices])
        lo = np.maximum(np.floor(pts.min(0)).astype(int) - 2, 0)
        hi = np.minimum(np.ceil(pts.max(0)).astype(int) + 2, 1023)
        x, y = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1))
        a, b, c = pts
        det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(det) < 1e-6:
            continue
        u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / det
        v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / det
        inside = (u > -0.08) & (v > -0.08) & (1 - u - v > -0.08)
        mask[y[inside], x[inside]] = True
        lower[y[inside], x[inside]] = lower_tri
        where[y[inside], x[inside]] = np.stack([u[inside], v[inside], 1 - u[inside] - v[inside]], 1) @ corners
    image = next(n for n in mat.node_tree.nodes if n.type == 'TEX_IMAGE').image
    px = np.empty(2048 * 2048 * 4, dtype=np.float32)
    image.pixels.foreach_get(px)
    px = px.reshape(2048, 2048, 4)
    area = px[:1024, :1024, :3]
    face = px[:1024, 1024:2048, :3]
    flum = face @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    warm = (face[..., 0] - face[..., 2] > 0.1) & (face[..., 0] > face[..., 1]) & (flum > 0.3) & (flum < 0.9)
    skin = np.median(face[warm], axis=0) if warm.any() else np.array([0.85, 0.65, 0.52], dtype=np.float32)
    print('SKIN', skin)
    lum = area @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    z = where[..., 2] / top
    was_skin = (area[..., 0] - area[..., 2] > 0.12) & (area[..., 0] > area[..., 1]) & (lum > 0.22)
    cloth = mask & ~(lower & was_skin)           # bare thighs stay as they are
    shin = cloth & (z <= 0.30) & bool(not spec['woman'])
    hips = cloth & ~shin & ((lower) | (z < 0.585))        # skirt, shorts or trousers, and the waistband
    top = cloth & ~hips & (z > 0.725) & (z < 0.8) & (np.abs(where[..., 0]) < 0.2) & bool(spec['woman'])
    bare = cloth & ~hips & ~top | shin
    for part, colour in ((bare, skin), (hips | top, np.array(spec['colour'], dtype=np.float32))):
        if not part.any():
            continue
        mean = max(float(np.median(lum[part])), 0.02)
        shade = np.clip(lum[part] / mean, 0.6, 1.4) ** (0.25 if colour is skin else 0.45)
        area[part] = np.clip(colour * shade[:, None], 0, 1)
    image.pixels.foreach_set(px.ravel())
    image.pack()
    print('SWIM REPAINTED', int(mask.sum()), 'pixels')

def three(m):
    """a Blender matrix as 16 numbers for three.js (y up)"""
    c = Matrix.Rotation(-math.pi / 2, 4, 'X')
    n = c @ m @ c.inverted()
    return [n[r][col] for col in range(4) for r in range(4)]

def make(key, folder_name, tex, outfit=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    folder = os.path.join(SRC, folder_name)
    bpy.ops.import_scene.fbx(filepath=os.path.join(folder, folder_name + '.fbx'))
    arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    body = next(o for o in bpy.data.objects if o.type == 'MESH')
    arm.animation_data_clear()
    update()
    for bone in arm.data.bones:  # the children's skeleton is numbered differently
        bone.name = bone.name.replace('Bip02', 'Bip01')
    update()
    mat = atlas(folder, tex)
    remap_uvs(body, mat)
    if outfit and outfit.get('kind') == 'swim':
        slim(arm, body, outfit)
        repaint_swim(body, mat, outfit)
    elif outfit and 'colour' in outfit:
        repaint(body, mat, outfit)
    if outfit and outfit.get('black_hair'):
        black_hair(mat)

    if outfit and outfit.get('crop'):   # short hair: the ponytail is drawn in to the back of the head
        names = [g.name for g in body.vertex_groups]
        for v in body.data.vertices:
            p = body.matrix_world @ v.co
            best = max(v.groups, key=lambda g: g.weight, default=None)
            on_head = best and not any(k in names[best.group] for k in ('Spine', 'Clavicle', 'Neck', 'Arm'))
            if on_head and p.y > 0.105 and 1.35 < p.z < 1.66:
                v.co = body.matrix_world.inverted() @ Vector((p.x * 0.6, 0.085, max(p.z, 1.56)))

    light = body.copy()
    light.data = body.data.copy()
    bpy.context.collection.objects.link(light)
    cut = light.modifiers.new('cut', 'DECIMATE')
    cut.ratio = 0.22
    bpy.context.view_layer.objects.active = light
    bpy.ops.object.modifier_move_to_index(modifier='cut', index=0)
    bpy.ops.object.modifier_apply(modifier='cut')

    rest_foot = {s: head(arm, f'Bip01 {s} Toe0') - head(arm, f'Bip01 {s} Foot') for s in 'LR'}
    rest = {n: (arm.matrix_world @ arm.pose.bones[b].matrix).copy() for n, b in (('head', 'Bip01 Head'), ('torso', 'Bip01 Spine2'))}
    print('HEIGHT', key, 'top', round(max((body.matrix_world @ v.co).z for v in body.data.vertices), 3), 'headbone', tuple(round(c, 3) for c in head(arm, 'Bip01 Head')))
    made = []
    wanted = outfit['poses'] if outfit else [n for n in POSES if n not in ('call', 'ridecross', 'wave') and not n.startswith(('aero', 'play'))]
    for name in wanted:
        spec = (outfit or {}).get('own', {}).get(name) or POSES[name]
        pose(arm, spec, rest_foot)
        if spec.get('tilt'):
            hips0 = (head(arm, 'Bip01 L Thigh') + head(arm, 'Bip01 R Thigh')) / 2
            tip = Matrix.Translation(hips0) @ Matrix.Rotation(-math.radians(spec['tilt']), 4, 'X') @ Matrix.Translation(-hips0)
            arm.matrix_world = tip @ arm.matrix_world
            update()
        dg = bpy.context.evaluated_depsgraph_get()
        shift = None
        for tag, source in (('hi', body), ('lo', light)):
            mesh = bpy.data.meshes.new_from_object(source.evaluated_get(dg), depsgraph=dg)
            mesh.transform(source.matrix_world)
            if shift is None:
                if 'hips' in spec:
                    back, up = spec['hips']
                    hips = (head(arm, 'Bip01 L Thigh') + head(arm, 'Bip01 R Thigh')) / 2
                    shift = Vector((0, back - hips.y, up - hips.z))
                else:
                    shift = Vector((0, 0, -min(v.co.z for v in mesh.vertices)))
            if spec.get('fist') and tag == 'hi':
                for s in 'LR':
                    f = lambda n: tuple(round(c, 3) for c in head(arm, f'Bip01 {s} {n}') + shift)
                    print('HAND', key, name, s, 'wrist', f('Hand'), 'index', f('Finger1'), 'middle2', f('Finger22'), 'little', f('Finger4'), 'thumb', f('Finger0'))
                print('MOUTH', key, tuple(round(c, 3) for c in head(arm, 'Bip01 Head') + shift), 'low', round(min(v.co.z for v in mesh.vertices) + shift.z, 3))
            if spec.get('phone'):
                mid = (head(arm, 'Bip01 L Finger2') + head(arm, 'Bip01 R Finger2')) / 2
                add_phone(mesh, mid + Vector((0, -0.01, 0.03)))
            if spec.get('paddle'):
                add_paddle(mesh, head(arm, 'Bip01 R Hand'), head(arm, 'Bip01 R Finger2'))
            if spec.get('ear'):
                add_handset(mesh, head(arm, 'Bip01 L Finger1') + Vector((-0.012, 0, 0.012)))
            mesh.transform(Matrix.Translation(shift))
            obj = bpy.data.objects.new(f'{name}_{tag}', mesh)
            bpy.context.collection.objects.link(obj)
            for n, b in (('head', 'Bip01 Head'), ('torso', 'Bip01 Spine2')):
                posed = arm.matrix_world @ arm.pose.bones[b].matrix
                obj[n] = three(Matrix.Translation(shift) @ posed @ rest[n].inverted())
            made.append(obj)
    for o in list(bpy.data.objects):
        if o not in made:
            bpy.data.objects.remove(o)

    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, key + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_image_format='WEBP', export_image_quality=85,
                              export_animations=False, export_skins=False, export_morph=False, export_extras=True, export_yup=True)
    print('SAVED', key, round(os.path.getsize(path) / 1e6, 2), 'MB')
    if PREVIEW:
        preview(key, made)

def preview(key, made):
    """all poses side by side, to check them by eye"""
    names = ['walk0', 'walk2', 'walk4', 'stand', 'phone', 'crossed', 'sit', 'ride', 'pillion', 'ground', 'cook', 'call', 'ridecross']
    names += [f'aero{k}' for k in (0, 3, 6, 9, 12, 15, 18, 21)]
    names += ['cheer', 'play0', 'play1', 'sing', 'eat', 'toast', 'lounge']
    names = [n for n in names if any(o.name == n + '_hi' for o in made)]
    for o in made:
        name, tag = o.name.rsplit('_', 1)
        o.hide_render = not (tag == 'hi' and name in names)
        if not o.hide_render:
            i = names.index(name)
            o.location = ((i % 6) * 1.5, 0, -(i // 6) * 2.1)
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_WORKBENCH'
    scene.display.shading.light = 'FLAT'
    scene.display.shading.color_type = 'TEXTURE'
    scene.render.resolution_x, scene.render.resolution_y = 1500, 700
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = 9.2
    a = math.radians(50)
    middle = Vector((3.75, 0, -0.2))
    cam.location = middle + Vector((math.sin(a) * 12, -math.cos(a) * 12, 1.5))
    cam.rotation_euler = (middle - cam.location).to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = os.path.join(PREVIEW, f'{key}.png')
    bpy.ops.render.render(write_still=True)

for key, (folder_name, tex) in PEOPLE.items():
    if not ONLY or key in ONLY:
        make(key, folder_name, tex)
for key, outfit in GRAB.items():
    if not ONLY or key in ONLY:
        make(key, *outfit['source'], outfit)
