# Vespa-style scooter for the Play bike, modelled headless in Blender and exported as a .glb.
#   blender -b --python scripts/blender/vespa.py -- public/models/vespa.glb [preview_folder]
# Built in the GAME's axes (x east, y up, z forward, metres), then mapped to Blender's. The wheels are not in the file:
# the game draws and spins its own (motorbikeWheel, at z 0.65 and -0.6, y 0.305). Material names are what the game keys on:
#   Paint (white, the game tints it), Seat, Chrome, Trim, Lamp, Tail, Amber, Plate.
# Shapes come from Google Images photos of a modern Vespa (side, front close-up, rear and tail light, a Sprint in profile).
# Dimensions are estimates; no brand lettering.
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

PARTS = []   # (object, material name)

def finish(obj, mat, subdiv=0, bevel=0.0):
    obj.data.materials.clear()
    obj.data.materials.append(MATS[mat])
    if bevel:
        m = obj.modifiers.new('bevel', 'BEVEL'); m.width = bevel; m.segments = 3; m.limit_method = 'ANGLE'
    if subdiv:
        m = obj.modifiers.new('sub', 'SUBSURF'); m.levels = subdiv; m.render_levels = subdiv
    for p in obj.data.polygons:
        p.use_smooth = True
    PARTS.append((obj, mat))
    return obj

def loft(name, stations, mat, seg=20, e=2.4, subdiv=2):
    """stations: (z, y, halfwidth, halfthickness) along a path in the y-z plane; thickness is measured across the path."""
    bm = bmesh.new()
    rings = []
    n = len(stations)
    for i, (z, y, w, t) in enumerate(stations):
        a, b = stations[max(i - 1, 0)], stations[min(i + 1, n - 1)]
        tz, ty = b[0] - a[0], b[1] - a[1]
        L = math.hypot(tz, ty) or 1.0
        tz, ty = tz / L, ty / L
        nz, ny = -ty, tz
        ring = []
        for k in range(seg):
            th = 2 * math.pi * k / seg
            c, s = math.cos(th), math.sin(th)
            px = w * math.copysign(abs(c) ** (2 / e), c)
            pt = t * math.copysign(abs(s) ** (2 / e), s)
            ring.append(bm.verts.new(G(px, y + ny * pt, z + nz * pt)))
        rings.append(ring)
    for i in range(n - 1):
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

def active(obj):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)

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

def ring(name, c, major, minor, mat):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=28, minor_segments=8, location=G(*c))
    o = bpy.context.active_object
    o.name = name
    o.rotation_euler = (math.pi / 2, 0, 0)
    return finish(o, mat)

# ---------------------------------------------------------------- painted shell
# leg shield sweeping up into the round handlebar head
loft('shield', [(0.00, 0.30, 0.26, 0.04), (0.10, 0.36, 0.25, 0.055), (0.20, 0.52, 0.21, 0.06), (0.32, 0.76, 0.165, 0.06),
                (0.44, 0.97, 0.13, 0.06), (0.54, 1.09, 0.135, 0.08), (0.64, 1.15, 0.15, 0.10), (0.72, 1.15, 0.13, 0.09),
                (0.78, 1.13, 0.07, 0.05)], 'Paint', seg=16, e=3.0)
# the raised ridge down the middle of the shield, and the handlebar cover behind the lamp
loft('ridge', [(0.12, 0.40, 0.035, 0.035), (0.22, 0.56, 0.032, 0.052), (0.34, 0.80, 0.03, 0.068), (0.45, 1.0, 0.03, 0.07), (0.53, 1.10, 0.03, 0.06)],
     'Paint', seg=10, e=2.2, subdiv=1)
orb('bar_cover', (0, 1.17, 0.53), (0.17, 0.075, 0.13), 'Paint', 20)
for s in (-1, 1):
    tube('shield_trim%d' % s, (s * 0.2, 0.46, 0.17), (s * 0.15, 0.78, 0.31), 0.008, 'Chrome', 6)
# rear body: full across the engine, rising to a tall rounded tail
# the underside rises over the rear wheel (about 0.45 m at the hub, 0.6 m at the tail) so the tyre shows below it, as on the real bike
loft('rear', [(-1.17, 0.78, 0.05, 0.05), (-1.14, 0.78, 0.10, 0.08), (-1.02, 0.76, 0.19, 0.15), (-0.85, 0.72, 0.25, 0.21),
              (-0.6, 0.69, 0.27, 0.23), (-0.4, 0.66, 0.265, 0.24), (-0.22, 0.58, 0.24, 0.25), (-0.08, 0.48, 0.17, 0.17),
              (-0.02, 0.40, 0.10, 0.08)], 'Paint', seg=22, e=4.4)   # flatter side panels, softly rounded top and edges
# the engine cowl on the right: a flat-faced, rounded-edge pod over the hub with louvres, standing proud of the side panel
block('engine_cowl', (0.2, 0.49, -0.6), (0.17, 0.30, 0.42), 'Paint', 0.082)
for i in range(4):
    block('louvre%d' % i, (0.281, 0.43 + i * 0.045, -0.6), (0.014, 0.016, 0.2), 'Trim', 0.004)
block('floor', (0, 0.30, 0.0), (0.54, 0.05, 0.6), 'Paint', 0.02)
# front fender: a thin wide arc over the front tyre
import_arc = []
R = 0.355
for i in range(10):
    ph = 0.3 + (math.pi - 0.55) * i / 9
    taper = 1.0 if 1 <= i <= 8 else 0.55
    import_arc.append((0.65 + R * math.cos(ph), 0.305 + R * math.sin(ph), 0.085 * taper, 0.02))
loft('fender', import_arc, 'Paint', seg=14, e=3.0, subdiv=1)

# ---------------------------------------------------------------- seat, mat, trim
loft('seat', [(-1.03, 0.89, 0.09, 0.05), (-0.8, 0.92, 0.195, 0.075), (-0.45, 0.90, 0.20, 0.075), (-0.14, 0.865, 0.17, 0.07), (0.0, 0.84, 0.10, 0.045)],
     'Seat', seg=14, e=2.6)
block('mat', (0, 0.335, -0.04), (0.36, 0.015, 0.5), 'Trim', 0.006)
for i in range(7):   # the ribs across the rubber floor mat
    block('rib%d' % i, (0, 0.348, 0.17 - i * 0.07), (0.34, 0.008, 0.022), 'Trim', 0.003)
block('apron_edge', (0, 0.305, 0.285), (0.5, 0.03, 0.03), 'Chrome', 0.012)   # the bright front edge of the floor
for s in (-1, 1):
    tube('floor_edge%d' % s, (s * 0.255, 0.315, 0.22), (s * 0.255, 0.315, -0.3), 0.012, 'Chrome', 8)
    if s < 0:
        tube('body_line%d' % s, (s * 0.268, 0.60, -0.30), (s * 0.268, 0.62, -0.80), 0.009, 'Chrome', 6)
    else:   # on the cowl side the line stops short of the cowl
        tube('body_line%d' % s, (s * 0.255, 0.66, -0.12), (s * 0.262, 0.68, -0.32), 0.009, 'Chrome', 6)
for i in range(3):
    block('vent%d' % i, (-0.272, 0.62 + i * 0.05, -0.55), (0.014, 0.018, 0.2), 'Trim', 0.004)
# panel seams: where the side panel meets the seat, and the left access panel with its latch
for s in (-1, 1):
    tube('seam_seat%d' % s, (s * 0.252, 0.835, -0.30), (s * 0.238, 0.86, -0.85), 0.005, 'Trim', 6)
tube('seam_panel', (-0.252, 0.56, -0.31), (-0.252, 0.80, -0.31), 0.005, 'Trim', 6)
tube('seam_panel_low', (-0.252, 0.56, -0.31), (-0.254, 0.56, -0.62), 0.005, 'Trim', 6)
orb('latch', (-0.256, 0.68, -0.325), (0.012, 0.028, 0.012), 'Chrome', 8)

# ---------------------------------------------------------------- front end
tube('fork', (-0.10, 0.31, 0.65), (-0.07, 1.00, 0.5), 0.034, 'Chrome', 10, 0.03)
tube('spring', (-0.15, 0.40, 0.62), (-0.14, 0.82, 0.54), 0.026, 'Chrome', 8)
bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.1, depth=0.06, location=G(-0.05, 0.305, 0.65))
o = bpy.context.active_object; o.name = 'hub'; o.rotation_euler = (0, math.pi / 2, 0); finish(o, 'Trim')
tube('bar', (-0.36, 1.17, 0.52), (0.36, 1.17, 0.52), 0.016, 'Trim', 8)
for s in (-1, 1):
    tube('grip%d' % s, (s * 0.27, 1.17, 0.52), (s * 0.38, 1.17, 0.52), 0.026, 'Trim', 10)
    tube('lever%d' % s, (s * 0.30, 1.19, 0.545), (s * 0.40, 1.185, 0.64), 0.007, 'Chrome', 6)
    tube('stalk%d' % s, (s * 0.33, 1.19, 0.5), (s * 0.41, 1.42, 0.46), 0.011, 'Chrome', 8, 0.008)
    orb('mirror%d' % s, (s * 0.41, 1.465, 0.455), (0.082, 0.075, 0.02), 'Chrome', 16, (0.2, 0, 0))
    orb('mirror_back%d' % s, (s * 0.41, 1.465, 0.443), (0.076, 0.07, 0.014), 'Trim', 16, (0.2, 0, 0))
    orb('indicator_f%d' % s, (s * 0.19, 1.02, 0.60), (0.03, 0.022, 0.03), 'Amber', 8)
ring('lamp_ring', (0, 1.12, 0.79), 0.112, 0.014, 'Chrome')
orb('lamp', (0, 1.12, 0.795), (0.1, 0.1, 0.04), 'Lamp', 18)

# ---------------------------------------------------------------- rear end
block('tail_lens', (0, 0.76, -1.15), (0.2, 0.11, 0.05), 'Tail', 0.04)
for s in (-1, 1):
    orb('indicator_r%d' % s, (s * 0.17, 0.77, -1.06), (0.03, 0.04, 0.025), 'Amber', 8)
    tube('rack_leg%d' % s, (s * 0.16, 0.97, -0.95), (s * 0.16, 1.04, -1.12), 0.014, 'Chrome', 8)
tube('rack_bar', (-0.16, 1.04, -1.12), (0.16, 1.04, -1.12), 0.014, 'Chrome', 8)
block('plate_lamp', (0, 0.68, -1.1), (0.09, 0.03, 0.05), 'Chrome', 0.01)
block('plate', (0, 0.56, -1.12), (0.19, 0.11, 0.012), 'Plate', 0.004, (-0.35, 0, 0))
tube('muffler', (0.205, 0.27, -0.12), (0.2, 0.30, -0.80), 0.062, 'Chrome', 14, 0.05)
tube('exhaust_tip', (0.2, 0.30, -0.80), (0.2, 0.31, -0.86), 0.034, 'Trim', 10)
tube('guard', (0.18, 0.32, -0.26), (0.2, 0.42, -0.5), 0.016, 'Chrome', 8)
tube('stand', (0.09, 0.28, -0.12), (0.2, 0.03, -0.22), 0.013, 'Trim', 6, 0.012)

# ---------------------------------------------------------------- bake the modifiers, join by material, export
bpy.ops.object.select_all(action='DESELECT')
for o, _ in PARTS:
    o.select_set(True)
bpy.context.view_layer.objects.active = PARTS[0][0]
bpy.ops.object.convert(target='MESH')
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
joined = []
for name in MATS:
    bpy.ops.object.select_all(action='DESELECT')
    group = [o for o, m in PARTS if m == name]
    for o in group:
        o.select_set(True)
    bpy.context.view_layer.objects.active = group[0]
    bpy.ops.object.join()
    j = bpy.context.active_object
    j.name = name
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
    for label, pos in (('side', (5, 0, 0.62)), ('front', (0, -5, 0.7)), ('rear34', (-3.0, 3.6, 1.6)), ('front34', (3.0, -3.6, 1.5))):
        cam.location = pos
        target = Vector((0, 0.0 if label == 'side' else 0, 0.62))
        cam.rotation_euler = (target - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
        if label in ('rear34', 'front34'):
            cam.data.ortho_scale = 2.3
        sc.render.filepath = os.path.join(PREVIEW, 'vespa_%s.png' % label)
        bpy.ops.render.render(write_still=True)
    for wo in temp:
        bpy.data.objects.remove(wo, do_unlink=True)

bpy.ops.object.select_all(action='SELECT')
os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True, export_yup=True, export_materials='EXPORT',
                          export_cameras=False, export_lights=False)
print('VESPA written', OUT)
