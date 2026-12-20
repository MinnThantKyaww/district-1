# Vespa-style scooter for the Play bike, modelled headless in Blender and exported as a .glb.
#   blender -b --python scripts/blender/vespa.py -- public/models/vespa.glb [preview_folder]
# Built in the GAME's axes (x east, y up, z forward, metres), then mapped to Blender's. The wheels are not in the file:
# the game draws and spins its own (motorbikeWheel, at z 0.65 and -0.6, y 0.305, tyre 0.305 m out, 0.055 m half-wide). Material
# names are what the game keys on:
#   Paint (white, the game tints it), Seat, Chrome, Trim, Lamp, Tail, Amber, Plate.
# Shapes come from photos of a modern Vespa Primavera (Wikimedia Commons: a front three-quarter, two rear three-quarters and a
# studio side profile; real size 1.86 m long, 1.34 m wheelbase). What they show, and what this builds from it:
#   - a broad flat-faced leg shield with a chrome strip down each side edge, flaring at the knees and narrowing into the neck
#   - a big wrap-over front mudguard, a round lamp on a smooth cowl, wide oval mirrors on tall stalks
#   - a flat floor with a ribbed rubber mat, chrome edges and a dark belly sill
#   - a deep rear body with a wheel arch, a beltline crease, a rounded flat-backed tail with a high rounded-rectangle lamp
#   - a seat that dips for the rider and rises for the passenger, and a chrome grab rail looping round its back
#   - the engine and a slotted silver heat shield showing under the body, a black mudguard carrying the plate
# The game's wheels are 40% bigger than a real Primavera's (0.305 m against 0.217 m) and the rider, dog and handlebar places are
# fixed (bar at z 0.52, seat top about 0.98), so proportions are fitted to those, not copied 1:1. No brand lettering.
import bpy, bmesh, math, sys, os
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else 'vespa.glb'
PREVIEW = argv[1] if len(argv) > 1 else None

def G(x, y, z):
    return Vector((x, -z, y))          # game (x, y up, z forward) -> Blender (x, y, z up); the glTF exporter maps it back

bpy.ops.wm.read_factory_settings(use_empty=True)
MATS = {}

def material(name, color, rough=0.5, metal=0.0, emit=None, strength=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = strength
    m.diffuse_color = (*color, 1)      # what the Workbench preview shows
    MATS[name] = m
    return m

material('Paint', (0.85, 0.2, 0.17), 0.28)
material('Seat', (0.07, 0.06, 0.055), 0.7)
material('Chrome', (0.8, 0.82, 0.85), 0.2, 1.0)
material('Trim', (0.11, 0.115, 0.13), 0.6)
material('Lamp', (1.0, 0.96, 0.82), 0.1, 0.0, (1.0, 0.95, 0.75), 1.4)    # glows at night
material('Tail', (0.75, 0.05, 0.05), 0.2, 0.0, (1.0, 0.04, 0.03), 1.6)
material('Amber', (1.0, 0.55, 0.1), 0.3, 0.0, (1.0, 0.5, 0.05), 0.6)
material('Plate', (0.95, 0.95, 0.92), 0.6)

PARTS = []   # (object, material name, steers): steers = turns with the front wheel
CUT = []     # boolean cutters (wheel arches), removed before the export
STEERING = False   # set while building the fork, fender and front hub: they go into the 'Steer' node, which the game turns
                   # about the front axle's upright (z 0.65) by the same angle as the wheel; the bars stay, so the hands stay on the grips

def finish(obj, mat, subdiv=0, bevel=0.0):
    obj.data.materials.clear()
    obj.data.materials.append(MATS[mat])
    if bevel:
        m = obj.modifiers.new('bevel', 'BEVEL'); m.width = bevel; m.segments = 3; m.limit_method = 'ANGLE'
    if subdiv:
        m = obj.modifiers.new('sub', 'SUBSURF'); m.levels = subdiv; m.render_levels = subdiv
    for p in obj.data.polygons:
        p.use_smooth = True
    PARTS.append((obj, mat, STEERING))
    return obj

def tangent_normal(stations, i):
    n = len(stations)
    a, b = stations[max(i - 1, 0)], stations[min(i + 1, n - 1)]
    tz, ty = b[0] - a[0], b[1] - a[1]
    L = math.hypot(tz, ty) or 1.0
    tz, ty = tz / L, ty / L
    return tz, ty, -ty, tz            # tangent (z, y), normal (z, y)

def loft(name, stations, mat, seg=20, e=2.4, subdiv=2):
    """stations: (z, y, halfwidth, halfthickness) along a path in the y-z plane; thickness is measured across the path.
    e is the superellipse exponent of the section: 2 = round, 3 to 4 = flat sides with rounded corners."""
    bm = bmesh.new()
    rings = []
    for i, (z, y, w, t) in enumerate(stations):
        _, _, nz, ny = tangent_normal(stations, i)
        ring = []
        for k in range(seg):
            th = 2 * math.pi * k / seg
            c, s = math.cos(th), math.sin(th)
            px = w * math.copysign(abs(c) ** (2 / e), c)
            pt = t * math.copysign(abs(s) ** (2 / e), s)
            ring.append(bm.verts.new(G(px, y + ny * pt, z + nz * pt)))
        rings.append(ring)
    for i in range(len(stations) - 1):
        for k in range(seg):
            bm.faces.new((rings[i][k], rings[i][(k + 1) % seg], rings[i + 1][(k + 1) % seg], rings[i + 1][k]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    obj = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(obj)
    return finish(obj, mat, subdiv)

def surf(stations, i, e, s, side, inset=0.97):
    """A point on a loft's skin at station i: s (-1..1) runs round the thickness, side is +1 or -1 across."""
    z, y, w, t = stations[i]
    _, _, nz, ny = tangent_normal(stations, i)
    c = math.sqrt(max(0.0, 1 - s * s))
    px = w * (c ** (2 / e)) * side * inset
    pt = t * math.copysign(abs(s) ** (2 / e), s)
    return (px, y + ny * pt, z + nz * pt)

def catmull(pts, n=6):
    P = [pts[0]] + list(pts) + [pts[-1]]
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = (Vector(p) for p in P[i - 1:i + 3])
        for k in range(n):
            u = k / n
            out.append(0.5 * ((2 * p1) + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3))
    out.append(Vector(pts[-1]))
    return out

def sweep(name, pts, r, mat, n=6, seg=6, r_end=None):
    """A smooth tube through game-space points."""
    path = [G(*p) for p in catmull([tuple(p) for p in pts], n)]
    m = len(path)
    bm = bmesh.new()
    rings = []
    for i, p in enumerate(path):
        T = (path[min(i + 1, m - 1)] - path[max(i - 1, 0)]).normalized()
        ref = Vector((0, 0, 1)) if abs(T.z) < 0.9 else Vector((1, 0, 0))
        U = T.cross(ref).normalized()
        V = T.cross(U).normalized()
        rad = r if r_end is None else r + (r_end - r) * i / (m - 1)
        rings.append([bm.verts.new(p + (U * math.cos(2 * math.pi * k / seg) + V * math.sin(2 * math.pi * k / seg)) * rad) for k in range(seg)])
    for i in range(m - 1):
        for k in range(seg):
            bm.faces.new((rings[i][k], rings[i][(k + 1) % seg], rings[i + 1][(k + 1) % seg], rings[i + 1][k]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    obj = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(obj)
    return finish(obj, mat)

def tube(name, a, b, r, mat, seg=10, r2=None):
    a, b = G(*a), G(*b)
    d = b - a
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=(r if r2 is None else r2), depth=d.length, location=(a + b) / 2)
    o = bpy.context.active_object
    o.name = name
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    return finish(o, mat)

def orb(name, c, r, mat, seg=16, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=max(6, seg // 2), radius=1, location=G(*c))
    o = bpy.context.active_object
    o.name = name
    o.scale = (r[0], r[2], r[1])
    o.rotation_euler = rot
    return finish(o, mat)

def block(name, c, size, mat, bevel=0.012, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=G(*c))
    o = bpy.context.active_object
    o.name = name
    o.scale = (size[0], size[2], size[1])
    o.rotation_euler = rot
    return finish(o, mat, 0, bevel)

def ring(name, c, major, minor, mat, axis='z', seg=32):
    """A torus; axis 'z' faces forward in the game, 'x' faces sideways."""
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=seg, minor_segments=8, location=G(*c))
    o = bpy.context.active_object
    o.name = name
    o.rotation_euler = {'z': (math.pi / 2, 0, 0), 'x': (0, math.pi / 2, 0), 'y': (0, 0, 0)}[axis]
    return finish(o, mat)

def disc(name, c, r, depth, mat, axis='x', seg=28, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=r, depth=depth, location=G(*c))
    o = bpy.context.active_object
    o.name = name
    o.rotation_euler = (math.pi / 2, 0, 0) if axis == 'z' else (0, math.pi / 2, 0)
    return finish(o, mat, 0, bevel)

def arch(obj, z, r=0.345, half=0.105):
    """Cut a wheel arch out of a body panel, so the body can sit deep and the big game wheel tucks up into it."""
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=r, depth=half * 2, location=G(0, 0.305, z))
    c = bpy.context.active_object
    c.name = 'cutter'
    c.rotation_euler = (0, math.pi / 2, 0)
    c.hide_render = True
    CUT.append(c)
    m = obj.modifiers.new('arch', 'BOOLEAN')
    m.object = c; m.operation = 'DIFFERENCE'; m.solver = 'EXACT'

# ================================================================ leg shield and handlebar head
# the shield stands almost upright behind the front tyre, then leans forward into the neck (the handlebar place is fixed at z 0.52)
SHIELD = [(0.15, 0.30, 0.285, 0.15), (0.21, 0.45, 0.295, 0.15), (0.27, 0.60, 0.285, 0.14), (0.33, 0.76, 0.255, 0.13),
          (0.40, 0.91, 0.22, 0.12), (0.47, 1.03, 0.19, 0.115), (0.55, 1.11, 0.17, 0.105)]
loft('shield', SHIELD, 'Paint', seg=26, e=3.3)
# the round cowl round the handlebar, with the lamp let into its front: fuller than a neck, so the shield, cowl and lamp read as one body
HEAD = [(0.36, 0.97, 0.13, 0.095), (0.46, 1.07, 0.17, 0.105), (0.55, 1.13, 0.20, 0.11), (0.63, 1.14, 0.20, 0.105),
        (0.69, 1.13, 0.16, 0.09), (0.73, 1.11, 0.08, 0.055)]
loft('head', HEAD, 'Paint', seg=24, e=2.3)
disc('lamp_housing', (0, 1.115, 0.705), 0.135, 0.05, 'Paint', 'z', 32, 0.01)
ring('lamp_ring', (0, 1.115, 0.733), 0.122, 0.013, 'Chrome')
orb('lamp', (0, 1.115, 0.735), (0.108, 0.108, 0.03), 'Lamp', 22)
orb('dash', (0, 1.205, 0.455), (0.085, 0.028, 0.065), 'Trim', 16)
ring('dash_ring', (0, 1.222, 0.455), 0.052, 0.006, 'Chrome', 'y', 20)
# chrome strip down each side edge of the shield, running on from the floor edge
for s in (-1, 1):
    sweep('shield_strip%d' % s, [surf(SHIELD, i, 3.3, 0.35, s) for i in range(0, 6)], 0.0075, 'Chrome', 5, 6)
    for i in range(4):   # slanted vent slots low on the shield's sides, sunk into the flat part of the skin
        block('shield_vent%d_%d' % (s, i), (s * 0.282, 0.37 + i * 0.04, 0.2 + i * 0.012), (0.012, 0.012, 0.07), 'Trim', 0.003, (0.55, 0, 0))
    orb('indicator_f%d' % s, (s * 0.135, 1.0, 0.45), (0.034, 0.024, 0.034), 'Amber', 10)
# a chrome drop inset on the front face
orb('shield_badge', (0, 0.74, 0.385), (0.045, 0.02, 0.012), 'Chrome', 10, (-0.45, 0, 0))

# ================================================================ front mudguard: a chunky wrap-over arc round the tyre (steers)
STEERING = True
R = 0.358
arc = []
for i in range(12):
    ph = 0.22 + (math.pi - 0.5) * i / 11
    taper = 1.0 if 1 <= i <= 10 else 0.6
    arc.append((0.65 + R * math.cos(ph), 0.305 + R * math.sin(ph), 0.108 * taper, 0.03 * taper))
loft('fender', arc, 'Paint', seg=18, e=2.7, subdiv=1)
orb('fender_badge', (0, 0.642, 0.915), (0.034, 0.012, 0.075), 'Chrome', 10, (-0.95, 0, 0))
STEERING = False

# ================================================================ floor
block('floor', (0, 0.285, 0.0), (0.54, 0.085, 0.62), 'Paint', 0.022)
block('belly_sill', (0, 0.232, -0.02), (0.38, 0.05, 0.60), 'Trim', 0.016)       # the dark lower sill under the floor
block('mat', (0, 0.336, -0.04), (0.38, 0.016, 0.5), 'Trim', 0.006)
for i in range(7):   # ribs across the rubber mat
    block('rib%d' % i, (0, 0.35, 0.17 - i * 0.07), (0.36, 0.008, 0.022), 'Trim', 0.003)
block('apron_edge', (0, 0.325, 0.315), (0.5, 0.034, 0.028), 'Chrome', 0.012)      # the bright front edge of the floor
for s in (-1, 1):
    sweep('floor_edge%d' % s, [(s * 0.268, 0.315, 0.22), (s * 0.268, 0.315, -0.1), (s * 0.262, 0.32, -0.3)], 0.012, 'Chrome', 4, 8)
    block('floor_pad%d' % s, (s * 0.2, 0.335, 0.26), (0.1, 0.012, 0.06), 'Trim', 0.004)   # black rubber at the front corners

# ================================================================ rear body: deep and full, with a wheel arch and a flat-backed tail
# deepest at the seat nose and tapering to the tail, with the belly rising over the wheel (a teardrop, as in the profile photo)
REAR = [(-0.02, 0.59, 0.08, 0.23), (-0.12, 0.61, 0.15, 0.215), (-0.3, 0.635, 0.235, 0.2), (-0.6, 0.65, 0.265, 0.18),
        (-0.9, 0.67, 0.25, 0.15), (-1.05, 0.685, 0.215, 0.115), (-1.13, 0.69, 0.18, 0.09), (-1.18, 0.69, 0.13, 0.065)]
body = loft('rear', REAR, 'Paint', seg=28, e=3.1)
arch(body, -0.6)
# the beltline crease and the seam where the seat meets the body, both sides
for s in (-1, 1):
    sweep('beltline%d' % s, [surf(REAR, i, 3.1, -0.12, s, 0.985) for i in (2, 3, 4, 5)], 0.0065, 'Chrome', 5, 6)
    sweep('seat_seam%d' % s, [surf(REAR, i, 3.1, -0.62, s, 0.99) for i in (1, 2, 3, 4, 5)], 0.0045, 'Trim', 5, 5)
for i in range(3):   # air intake slots on the left
    block('vent%d' % i, (-0.254, 0.58 + i * 0.045, -0.5), (0.014, 0.018, 0.2), 'Trim', 0.004)
orb('latch', (-0.262, 0.7, -0.3), (0.012, 0.03, 0.012), 'Chrome', 8)
# tail: a high rounded-rectangle lamp in a chrome bezel, amber indicators at the corners
block('tail_bezel', (0, 0.72, -1.168), (0.25, 0.115, 0.04), 'Chrome', 0.04)
block('tail_lens', (0, 0.72, -1.186), (0.225, 0.092, 0.036), 'Tail', 0.034)
for s in (-1, 1):
    orb('indicator_r%d' % s, (s * 0.2, 0.7, -1.09), (0.024, 0.026, 0.05), 'Amber', 10, (0, 0, s * 0.35))
# black mudguard hugging the rear of the tyre, carrying the plate
mg = []
for i in range(7):
    th = 0.3 + i * 0.16
    mg.append((-0.6 - 0.355 * math.sin(th), 0.305 + 0.355 * math.cos(th), 0.09, 0.014))
loft('rear_mudguard', mg, 'Trim', seg=14, e=2.6, subdiv=1)
block('plate_bracket', (0, 0.47, -0.985), (0.14, 0.12, 0.016), 'Trim', 0.006, (-0.45, 0, 0))
block('plate', (0, 0.50, -1.015), (0.19, 0.105, 0.012), 'Plate', 0.004, (-0.45, 0, 0))
block('plate_lamp', (0, 0.585, -1.02), (0.07, 0.022, 0.032), 'Chrome', 0.008)

# ================================================================ seat and grab rail
SEAT = [(0.0, 0.84, 0.09, 0.04), (-0.12, 0.85, 0.165, 0.07), (-0.38, 0.87, 0.20, 0.078), (-0.6, 0.88, 0.205, 0.082),
        (-0.78, 0.895, 0.215, 0.085), (-0.95, 0.9, 0.19, 0.062), (-1.04, 0.89, 0.125, 0.042), (-1.08, 0.87, 0.055, 0.025)]
loft('seat', SEAT, 'Seat', seg=18, e=2.7)
for s in (-1, 1):
    sweep('seat_stitch%d' % s, [surf(SEAT, i, 2.7, -0.55, s, 0.99) for i in range(1, 6)], 0.004, 'Trim', 4, 5)
    # a chrome piping where the seat's skin meets its base, widest part, nose to tail
    sweep('seat_piping%d' % s, [surf(SEAT, i, 2.7, 0.2, s, 0.995) for i in range(1, 7)], 0.0055, 'Chrome', 5, 5)
# the chrome grab rail: out of the body behind the rider's hips, round the back of the passenger seat
rail = [(0.222, 0.905, -0.74), (0.232, 0.945, -0.86), (0.222, 0.958, -0.97), (0.165, 0.955, -1.06), (0.0, 0.95, -1.1), (-0.165, 0.955, -1.06), (-0.222, 0.958, -0.97), (-0.232, 0.945, -0.86), (-0.222, 0.905, -0.74)]
sweep('grab_rail', rail, 0.0125, 'Chrome', 6, 8)
for s in (-1, 1):
    tube('rail_post%d' % s, (s * 0.228, 0.95, -0.9), (s * 0.228, 0.8, -0.9), 0.012, 'Chrome', 8)
orb('rail_boss', (0, 0.935, -1.1), (0.045, 0.028, 0.03), 'Chrome', 10)

# ================================================================ engine, exhaust, rear suspension (under the body)
disc('cvt_cover', (0.185, 0.385, -0.3), 0.118, 0.17, 'Trim', 'x', 32, 0.02)         # round belt cover, right side
ring('cvt_rim', (0.272, 0.385, -0.3), 0.108, 0.008, 'Chrome', 'x', 28)
for i in range(4):
    block('cvt_slot%d' % i, (0.274, 0.34 + i * 0.03, -0.3), (0.006, 0.008, 0.11), 'Chrome', 0.002)
# the left side is a closed body panel in the paint (as on the real one), with a shallow recessed oval and a small chrome tab
orb('side_cover', (-0.19, 0.47, -0.3), (0.06, 0.15, 0.27), 'Paint', 24)
ring('side_ring', (-0.243, 0.47, -0.3), 0.075, 0.007, 'Chrome', 'x', 28)
block('engine_core', (0, 0.3, -0.18), (0.3, 0.16, 0.1), 'Trim', 0.04)
tube('muffler', (0.2, 0.215, -0.14), (0.195, 0.235, -0.86), 0.06, 'Chrome', 16, 0.048)
tube('exhaust_tip', (0.195, 0.235, -0.86), (0.195, 0.24, -0.92), 0.034, 'Trim', 10)
block('heat_shield', (0.252, 0.262, -0.5), (0.034, 0.075, 0.36), 'Chrome', 0.014)    # the slotted silver cover on the silencer
for i in range(4):
    block('shield_slot%d' % i, (0.267, 0.262 + 0.0, -0.36 - i * 0.08), (0.008, 0.026, 0.05), 'Trim', 0.002, (0.35, 0, 0))
tube('swingarm', (-0.085, 0.27, -0.28), (-0.085, 0.305, -0.6), 0.03, 'Trim', 10)
tube('shock', (-0.15, 0.27, -0.44), (-0.15, 0.5, -0.74), 0.014, 'Chrome', 8)
tube('shock_spring', (-0.15, 0.31, -0.5), (-0.15, 0.46, -0.69), 0.032, 'Trim', 10)
tube('stand', (0.09, 0.28, -0.12), (0.2, 0.03, -0.22), 0.013, 'Trim', 6, 0.012)

# ================================================================ front end (the fork, spring, hub, disc and caliper steer; the bars do not)
STEERING = True
tube('fork', (-0.10, 0.31, 0.65), (-0.07, 1.00, 0.5), 0.034, 'Chrome', 12, 0.03)
tube('spring', (-0.15, 0.40, 0.62), (-0.14, 0.82, 0.54), 0.028, 'Chrome', 10)
disc('hub', (-0.05, 0.305, 0.65), 0.1, 0.06, 'Trim', 'x', 20)
disc('brake_disc', (-0.07, 0.305, 0.65), 0.15, 0.008, 'Chrome', 'x', 36)
block('caliper', (-0.075, 0.42, 0.56), (0.03, 0.07, 0.05), 'Trim', 0.01)
STEERING = False
tube('bar', (-0.36, 1.17, 0.52), (0.36, 1.17, 0.52), 0.016, 'Trim', 8)
for s in (-1, 1):
    tube('grip%d' % s, (s * 0.27, 1.17, 0.52), (s * 0.38, 1.17, 0.52), 0.026, 'Trim', 10)
    tube('lever%d' % s, (s * 0.30, 1.19, 0.545), (s * 0.40, 1.185, 0.64), 0.007, 'Chrome', 6)
    tube('stalk%d' % s, (s * 0.33, 1.19, 0.5), (s * 0.41, 1.42, 0.46), 0.011, 'Chrome', 8, 0.008)
    orb('mirror%d' % s, (s * 0.41, 1.465, 0.455), (0.082, 0.075, 0.02), 'Chrome', 18, (0.2, 0, 0))
    orb('mirror_back%d' % s, (s * 0.41, 1.465, 0.443), (0.076, 0.07, 0.014), 'Trim', 18, (0.2, 0, 0))

# ---------------------------------------------------------------- bake the modifiers, join by material, export
bpy.ops.object.select_all(action='DESELECT')
for o, _, _ in PARTS:
    o.select_set(True)
bpy.context.view_layer.objects.active = PARTS[0][0]
bpy.ops.object.convert(target='MESH')
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for c in CUT:
    bpy.data.objects.remove(c, do_unlink=True)
# the steering node: an empty on the front axle's upright; its meshes keep their places, so turning it about its own
# vertical turns them about the axle (the game sets its rotation.y to the front wheel's)
steer = bpy.data.objects.new('Steer', None)
bpy.context.collection.objects.link(steer)
steer.location = G(0, 0, 0.65)
bpy.context.view_layer.update()
joined = []
for steers in (False, True):
    for name in MATS:
        group = [o for o, m, s in PARTS if m == name and s == steers]
        if not group:
            continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in group:
            o.select_set(True)
        bpy.context.view_layer.objects.active = group[0]
        bpy.ops.object.join()
        j = bpy.context.active_object
        j.name = ('Steer' + name) if steers else name
        if steers:
            j.parent = steer
            j.matrix_parent_inverse = steer.matrix_world.inverted()
        joined.append(j)
tris = sum(len(j.data.polygons) for j in joined)
print('VESPA parts', len(joined), 'polygons', tris)

if PREVIEW:
    os.makedirs(PREVIEW, exist_ok=True)
    temp = []   # stand-in wheels, only so the preview shows how the body sits over them; deleted before the export
    for wz in (0.65, -0.6):
        bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.305, depth=0.12, location=G(0, 0.305, wz))
        wo = bpy.context.active_object; wo.rotation_euler = (0, math.pi / 2, 0); wo.data.materials.append(MATS['Trim']); temp.append(wo)
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'
    sc.display.shading.light = 'STUDIO'
    sc.display.shading.color_type = 'MATERIAL'
    sc.display.shading.show_cavity = True
    sc.render.resolution_x, sc.render.resolution_y = 900, 600
    sc.world = bpy.data.worlds.new('w'); sc.world.color = (0.82, 0.86, 0.9)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(cam)
    sc.camera = cam
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2.0
    for label, pos in (('side', (5, 0, 0.62)), ('front', (0, -5, 0.7)), ('rear34', (-3.0, 3.6, 1.6)), ('front34', (3.0, -3.6, 1.5)), ('rear', (0, 5, 0.7)), ('top', (0.01, 0, 6))):
        cam.location = pos
        target = Vector((0, 0.0 if label == 'side' else 0, 0.62 if label != 'top' else 0))
        cam.rotation_euler = (target - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
        cam.data.ortho_scale = 2.3 if label in ('rear34', 'front34') else (2.6 if label == 'top' else 2.0)
        sc.render.filepath = os.path.join(PREVIEW, 'vespa_%s.png' % label)
        bpy.ops.render.render(write_still=True)
    for wo in temp:
        bpy.data.objects.remove(wo, do_unlink=True)

bpy.ops.object.select_all(action='SELECT')
os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True, export_yup=True, export_materials='EXPORT',
                          export_cameras=False, export_lights=False)
print('VESPA written', OUT)
