# Turns the user's own portfolio avatar (Mixamo-rigged GLB from the White-theme-portfolio repo, public/assets/avatar.glb) into the
# Play tourist, with three clips like the cyborg: stand, walk, ride.
#   blender -b --python scripts/blender/avatar_character.py -- <avatar.glb> <out.glb> [preview_dir] [stand_frame]
#   walk  = the walk clip that came with it; stand = one frame of that walk with the feet together;
#   ride  = seated on the Vespa (hands on the grips, feet on the floor mat), posed with two-bone IK to targets measured from
#           public/models/vespa.glb (game axes: x east, y up, z forward), the same targets as scripts/blender/cyborg_character.py.
# The wave clip is dropped. The character is scaled to 1.75 m. The source file is the user's own work and is kept in their portfolio repo.
import bpy, sys, os, math
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT = argv[0], argv[1]
PREVIEW = argv[2] if len(argv) > 2 and argv[2] != '-' else None
STAND_FRAME = int(argv[3]) if len(argv) > 3 else 0
HEIGHT = 1.75
HERE = os.path.dirname(os.path.abspath(__file__))
BIKE = os.path.normpath(os.path.join(HERE, '..', '..', 'public', 'models', 'vespa.glb'))

def G(x, y, z):                       # game (x, y up, z forward) -> Blender (x, -z, y), the same mapping as vespa.py
    return Vector((x, -z, y))

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
print('AV meshes:', [(o.name, len(o.data.polygons)) for o in bpy.data.objects if o.type == 'MESH'])
body = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.polygons))
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o is not body:
        bpy.data.objects.remove(o, do_unlink=True)
print('AV bones:', [b.name for b in arm.data.bones][:70])
print('AV actions:', [(a.name, tuple(a.frame_range)) for a in bpy.data.actions])
print('AV tris:', sum(len(p.vertices) - 2 for p in body.data.polygons))
for img in bpy.data.images:
    print('AV image', img.name, tuple(img.size))
    if img.size[0] > 1024:
        img.scale(1024, 1024)

import bmesh
print('AV verts before weld', len(body.data.vertices))
bm = bmesh.new(); bm.from_mesh(body.data)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
bm.to_mesh(body.data); bm.free()
print('AV verts after weld', len(body.data.vertices))

# ---- the walk clip, and drop the rest
walk = next(a for a in bpy.data.actions if 'walk' in a.name.lower())
for a in list(bpy.data.actions):
    if a is not walk:
        bpy.data.actions.remove(a)
walk.name = 'walk'
arm.animation_data_create()
arm.animation_data.action = walk
bpy.context.scene.frame_set(int(walk.frame_range[0]))
bpy.context.view_layer.update()

# ---- scale to 1.75 m (the mesh is read in the rest pose of the first frame)
def mesh_box():
    pts = [body.matrix_world @ Vector(c) for c in body.bound_box]
    return min(p.z for p in pts), max(p.z for p in pts), pts
lo, hi, _ = mesh_box()
print('AV height before', hi - lo)
arm.scale = arm.scale * (HEIGHT / (hi - lo))
bpy.context.view_layer.update()
lo, hi, _ = mesh_box()
print('AV height after', hi - lo, 'feet', lo)

N = lambda s: 'mixamorig' + s
pbs = arm.pose.bones
bpy.context.view_layer.objects.active = arm
M_inv = lambda: arm.matrix_world.inverted()

def bone_world(name):
    return arm.matrix_world @ pbs[N(name)].matrix

def set_world(name, M):
    pbs[N(name)].matrix = M_inv() @ M
    bpy.context.view_layer.update()

def head_of(name):
    return bone_world(name).translation.copy()

def key_all(frame):
    for pb in pbs:
        pb.keyframe_insert('location', frame=frame)
        pb.keyframe_insert('rotation_quaternion', frame=frame)
        pb.keyframe_insert('scale', frame=frame)

def new_action(name):
    act = bpy.data.actions.new(name)
    arm.animation_data.action = act
    return act

def rest_pose():
    for pb in pbs:
        pb.location = (0, 0, 0); pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = (1, 0, 0, 0); pb.scale = (1, 1, 1)
    bpy.context.view_layer.update()

bpy.ops.object.mode_set(mode='POSE')

# ---- stand: one frame of the walk, feet together, arms down
arm.animation_data.action = walk
bpy.context.scene.frame_set(STAND_FRAME)
bpy.context.view_layer.update()
new_action('stand'); key_all(1)

# ---- ride: seated on the Vespa
new_action('ride')     # starts from the standing pose (a Mixamo rig reset to zero is not upright after the glTF import)
# the rest pose of a Mixamo rig is a T-pose: the legs are straight down and the arms out to the sides, which the solver below fixes
floor_y = lo                                       # where the soles are in the rest pose
HIPS = G(0.0, 0.97, -0.30)
GRIP = (0.31, 1.17, 0.54)
ANKLE = (0.17, 0.445, 0.0)
print('AV rest chain', [tuple(round(v,2) for v in head_of(n)) for n in ('Hips','Spine','Spine1','Spine2','Neck','Head','LeftFoot')], [pb.rotation_mode for pb in list(pbs)[:3]])
M = bone_world('Hips'); M.translation = HIPS; set_world('Hips', M)
LEAN = float(os.environ.get('LEAN', '0.52'))
for name, part in (('Spine', 0.34), ('Spine1', 0.34), ('Spine2', 0.32)):
    M = bone_world(name); head = M.translation.copy()
    set_world(name, Matrix.Translation(head) @ Matrix.Rotation(LEAN * part, 4, 'X') @ Matrix.Translation(-head) @ M)
for name, ang in (('Neck', -LEAN * 0.42), ('Head', -LEAN * 0.38)):    # look up the road again
    M = bone_world(name); head = M.translation.copy()
    set_world(name, Matrix.Translation(head) @ Matrix.Rotation(ang, 4, 'X') @ Matrix.Translation(-head) @ M)

def aim(name, child, want):
    """turn bone `name` about its head so that it points along `want` (world direction) towards its child"""
    M = bone_world(name); head = M.translation.copy()
    cur = (head_of(child) - head).normalized()
    R = cur.rotation_difference(want.normalized()).to_matrix().to_4x4()
    set_world(name, Matrix.Translation(head) @ R @ Matrix.Translation(-head) @ M)

def limb(upper, mid, end, target, pole):
    """two-bone solve: `end` (wrist or ankle) lands on `target`, the middle joint bends towards `pole`"""
    S, E, W = head_of(upper), head_of(mid), head_of(end)
    l1, l2 = (E - S).length, (W - E).length
    v = target - S
    d = min(max(v.length, 0.05), l1 + l2 - 1e-3)
    dr = v.normalized()
    a = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
    h = math.sqrt(max(l1 * l1 - a * a, 0))
    pv = pole - S
    perp = (pv - dr * pv.dot(dr)).normalized()
    elbow = S + dr * a + perp * h
    aim(upper, mid, elbow - S)
    aim(mid, end, (S + dr * d) - head_of(mid))

print('AV torso', [tuple(round(v,2) for v in head_of(n)) for n in ('Hips','Spine','Spine1','Spine2','Neck','Head')])
for side, sx in (('Left', 1), ('Right', -1)):
    limb(side + 'Arm', side + 'ForeArm', side + 'Hand', G(sx * GRIP[0], GRIP[1], GRIP[2]), G(sx * 0.85, 0.95, 0.15))
    limb(side + 'UpLeg', side + 'Leg', side + 'Foot', G(sx * ANKLE[0], ANKLE[1], ANKLE[2]), G(sx * 0.35, 1.0, 1.2))
key_all(1)
print('AV ride: hips', head_of('Hips'), 'left hand', head_of('LeftHand'), 'left foot', head_of('LeftFoot'))

# ---- previews with the bike beside him
if PREVIEW:
    os.makedirs(PREVIEW, exist_ok=True)
    keep = set(bpy.data.objects)
    if os.path.exists(BIKE):
        bpy.ops.import_scene.gltf(filepath=BIKE)
    for wz in (0.65, -0.6):
        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.305, depth=0.12, location=G(0, 0.305, wz))
        wo = bpy.context.active_object; wo.rotation_euler = (0, math.pi / 2, 0)
    extra = [o for o in bpy.data.objects if o not in keep]
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'
    sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'TEXTURE'
    sc.render.resolution_x, sc.render.resolution_y = 800, 800
    sc.world = bpy.data.worlds.new('w'); sc.world.color = (0.82, 0.86, 0.9)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(cam)
    sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2.6
    for e in extra:
        if e.type == 'MESH' and not e.data.materials:
            e.data.materials.append(bpy.data.materials.new('w'))
    shots = [('ride', 1, 'ride'), ('stand', 1, 'stand')]
    f0, f1 = walk.frame_range
    for k in range(4):
        shots.append(('walk', int(f0 + (f1 - f0) * k / 4), 'walk%d' % k))
    for act_name, frame, tag in shots:
        arm.animation_data.action = bpy.data.actions[act_name]; sc.frame_set(frame); bpy.context.view_layer.update()
        for label, pos in (('side', (5, 0, 0.9)), ('front34', (3.2, -3.2, 1.8))):
            if act_name == 'walk' and label == 'front34':
                continue
            cam.location = pos
            cam.rotation_euler = (Vector((0, 0, 0.85)) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
            sc.render.filepath = os.path.join(PREVIEW, 'av_%s_%s.png' % (tag, label))
            bpy.ops.render.render(write_still=True)
    for e in extra:
        bpy.data.objects.remove(e, do_unlink=True)

bpy.context.view_layer.objects.active = arm
arm.animation_data.action = bpy.data.actions['stand']
bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.select_all(action='DESELECT')
arm.select_set(True); body.select_set(True)
bpy.context.view_layer.objects.active = arm
os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_image_format='JPEG', export_jpeg_quality=85,
                          export_animations=True, export_animation_mode='ACTIONS', export_cameras=False, export_lights=False)
print('AV written', OUT)
