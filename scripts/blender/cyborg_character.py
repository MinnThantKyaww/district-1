# Turns the downloaded CC0 "Cyborg" (Grab3D, rigged GLB, 800k triangles) into a small skinned player character with three clips:
#   blender -b --python scripts/blender/cyborg_character.py -- <cyborg-rigged.glb> <out.glb> [target_tris] [preview_dir]
#   stand = the rest pose, walk = the clip that came with it, ride = seated on the Vespa (hands on the grips, feet on the floor mat),
#   posed with IK to targets measured from public/models/vespa.glb's coordinates (game axes: x east, y up, z forward).
# Source: https://grab3d.com/models/characters/cyborg/ (CC0 1.0, no attribution; base mesh AI-generated and reworked by the site).
# The source file is not kept in the repo.
import bpy, sys, os, math
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT = argv[0], argv[1]
TARGET = int(argv[2]) if len(argv) > 2 else 30000
PREVIEW = argv[3] if len(argv) > 3 else None
HERE = os.path.dirname(os.path.abspath(__file__))
BIKE = os.path.normpath(os.path.join(HERE, '..', '..', 'public', 'models', 'vespa.glb'))

def G(x, y, z):                       # game (x, y up, z forward) -> Blender (x, -z, y), the same mapping as vespa.py
    return Vector((x, -z, y))

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
body = next(o for o in bpy.data.objects if o.type == 'MESH' and len(o.data.polygons) > 1000)
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o is not body:
        bpy.data.objects.remove(o, do_unlink=True)

# ---- shrink: decimate the base mesh (the skin weights are carried along), 1K textures, flat roughness
bpy.context.view_layer.objects.active = body
body.select_set(True)
mods = body.modifiers
dec = mods.new('dec', 'DECIMATE'); dec.decimate_type = 'COLLAPSE'
dec.ratio = min(1.0, TARGET / len(body.data.polygons)); dec.use_collapse_triangulate = True
bpy.ops.object.modifier_move_to_index(modifier=dec.name, index=0)
bpy.ops.object.modifier_apply(modifier=dec.name)
for p in body.data.polygons:
    p.use_smooth = True
print('CYB decimated ->', len(body.data.polygons))
mat = body.data.materials[0]
bsdf = mat.node_tree.nodes['Principled BSDF']
for img in bpy.data.images:
    if img.size[0] > 1024:
        img.scale(1024, 1024)
for sock in ('Roughness', 'Metallic'):
    for l in list(bsdf.inputs[sock].links):
        mat.node_tree.links.remove(l)
bsdf.inputs['Roughness'].default_value = 0.7
bsdf.inputs['Metallic'].default_value = 0.0
mat.name = 'CyborgSkin'
bpy.data.actions.remove(bpy.data.actions['run'])

pbs = arm.pose.bones
bpy.context.view_layer.objects.active = arm
arm.animation_data_create()
M_inv = lambda: arm.matrix_world.inverted()

def bone_world(name):
    return arm.matrix_world @ pbs[name].matrix

def set_world(name, M):
    pbs[name].matrix = M_inv() @ M
    bpy.context.view_layer.update()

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
        pb.location = (0, 0, 0); pb.rotation_quaternion = (1, 0, 0, 0); pb.scale = (1, 1, 1)
    bpy.context.view_layer.update()

# ---- stand: the rest pose
bpy.ops.object.mode_set(mode='POSE')
walk = bpy.data.actions['walk']
arm.animation_data.action = walk
bpy.context.scene.frame_set(6)                       # the passing pose of the walk: feet together, arms down
bpy.context.view_layer.update()
new_action('stand'); key_all(1)                      # keep what the walk clip showed at frame 6 as a one-frame action

# ---- ride: seated on the Vespa
new_action('ride'); rest_pose()
HIPS = G(0.0, bone_world('Hips').translation.z - 0.037, -0.30)   # the cyborg's hips sit at 1.007 m standing and 0.97 m on the seat; other characters (Santa) are lowered by the same 3.7 cm
GRIP = (0.31, 1.17, 0.54)
ANKLE = (0.17, 0.445, 0.0)
M = bone_world('Hips'); M.translation = HIPS; set_world('Hips', M)
LEAN = 0.52
for name, part in (('Spine02', 0.34), ('Spine01', 0.34), ('Spine', 0.32)):
    M = bone_world(name); head = M.translation.copy()
    set_world(name, Matrix.Translation(head) @ Matrix.Rotation(LEAN * part, 4, 'X') @ Matrix.Translation(-head) @ M)
for name, ang in (('neck', -0.22), ('Head', -0.2)):    # look up the road again
    M = bone_world(name); head = M.translation.copy()
    set_world(name, Matrix.Translation(head) @ Matrix.Rotation(ang, 4, 'X') @ Matrix.Translation(-head) @ M)


def head_of(name):
    return bone_world(name).translation.copy()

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

for side, sx in (('Left', 1), ('Right', -1)):
    limb(side + 'Arm', side + 'ForeArm', side + 'Hand', G(sx * GRIP[0], GRIP[1], GRIP[2]), G(sx * 0.85, 0.95, 0.15))
    limb(side + 'UpLeg', side + 'Leg', side + 'Foot', G(sx * ANKLE[0], ANKLE[1], ANKLE[2]), G(sx * 0.35, 1.0, 1.2))
key_all(1)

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
    for act_name, frame in (('ride', 1), ('walk', 6), ('stand', 1)):
        arm.animation_data.action = bpy.data.actions[act_name]; sc.frame_set(frame); bpy.context.view_layer.update()
        for label, pos in (('side', (5, 0, 0.9)), ('front34', (3.2, -3.2, 1.8))):
            cam.location = pos
            cam.rotation_euler = (Vector((0, 0, 0.85)) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
            sc.render.filepath = os.path.join(PREVIEW, 'cyb_%s_%s.png' % (act_name, label))
            bpy.ops.render.render(write_still=True)
    for e in extra:
        bpy.data.objects.remove(e, do_unlink=True)

arm.animation_data.action = bpy.data.actions['stand']
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.select_all(action='DESELECT')
arm.select_set(True); body.select_set(True)
bpy.context.view_layer.objects.active = arm
os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_image_format='JPEG', export_jpeg_quality=85,
                          export_animations=True, export_animation_mode='ACTIONS', export_cameras=False, export_lights=False)
print('CYB written', OUT)
