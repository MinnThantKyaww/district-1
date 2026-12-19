# Turns the downloaded CC0 "Golden Retriever" (Grab3D, rigged GLB, 800k triangles) into a small, seated dog for the bike:
#   blender -b --python scripts/blender/dog_realistic.py -- <golden-retriever-rigged.glb> <out.glb> [sit_frame] [target_tris] [preview_dir]
# 1. poses the skeleton at a frame of its "sit" clip and bakes that pose into the mesh, 2. drops the skeleton and a stray sphere,
# 3. decimates to about target_tris, 4. shrinks the textures to 1K and drops the metal/roughness map, 5. exports a static GLB
# that stands on y = 0 at the centre of its seat, facing +z (game axes: y up, z forward).
# Source: https://grab3d.com/models/animals/golden-retriever/  (CC0 1.0, no attribution needed; its base mesh is AI-generated
# and reworked by the site, see their licence note). The source file is not kept in the repo.
import bpy, sys, os, math
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT = argv[0], argv[1]
FRAME = int(argv[2]) if len(argv) > 2 else 160
TARGET = int(argv[3]) if len(argv) > 3 else 15000
PREVIEW = argv[4] if len(argv) > 4 else None

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)

arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
dog = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.polygons))
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o is not dog:
        bpy.data.objects.remove(o, do_unlink=True)

# pose
sit = bpy.data.actions['sit']
arm.animation_data_create()
arm.animation_data.action = sit
bpy.context.scene.frame_set(FRAME)
bpy.context.view_layer.update()
bpy.context.view_layer.objects.active = dog
dog.select_set(True)
for m in list(dog.modifiers):
    if m.type == 'ARMATURE':
        bpy.ops.object.modifier_apply(modifier=m.name)
dog.parent = None
bpy.data.objects.remove(arm, do_unlink=True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
print('DOG posed polys', len(dog.data.polygons))

# triangulate + decimate
bpy.ops.object.mode_set(mode='OBJECT')
tri = dog.modifiers.new('tri', 'TRIANGULATE'); bpy.ops.object.modifier_apply(modifier=tri.name)
n0 = len(dog.data.polygons)
dec = dog.modifiers.new('dec', 'DECIMATE'); dec.decimate_type = 'COLLAPSE'; dec.ratio = min(1.0, TARGET / n0); dec.use_collapse_triangulate = True
bpy.ops.object.modifier_apply(modifier=dec.name)
for p in dog.data.polygons:
    p.use_smooth = True
print('DOG decimated', n0, '->', len(dog.data.polygons))

# textures: 1K base colour and normal; flat roughness
mat = dog.data.materials[0]
bsdf = mat.node_tree.nodes['Principled BSDF']
for img in bpy.data.images:
    if img.size[0] > 1024:
        img.scale(1024, 1024)
rough_link = bsdf.inputs['Roughness'].links
for l in list(rough_link):
    mat.node_tree.links.remove(l)
for l in list(bsdf.inputs['Metallic'].links):
    mat.node_tree.links.remove(l)
bsdf.inputs['Roughness'].default_value = 0.85
bsdf.inputs['Metallic'].default_value = 0.0
bsdf.inputs['Specular IOR Level'].default_value = 0.25
mat.name = 'DogFur'

# stand it on y = 0, centred on its body (x, z), nose toward the game's +z
bb = [dog.matrix_world @ Vector(c) for c in dog.bound_box]
mn = Vector((min(v.x for v in bb), min(v.y for v in bb), min(v.z for v in bb)))
mx = Vector((max(v.x for v in bb), max(v.y for v in bb), max(v.z for v in bb)))
print('DOG bounds', tuple(round(v, 3) for v in mn), tuple(round(v, 3) for v in mx))
dog.location = Vector((-(mn.x + mx.x) / 2, -(mn.y + mx.y) / 2, -mn.z))
bpy.ops.object.transform_apply(location=True)

if PREVIEW:
    os.makedirs(PREVIEW, exist_ok=True)
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'
    sc.display.shading.light = 'STUDIO'
    sc.display.shading.color_type = 'TEXTURE'
    sc.render.resolution_x, sc.render.resolution_y = 700, 700
    sc.world = bpy.data.worlds.new('w'); sc.world.color = (0.8, 0.84, 0.88)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(cam)
    sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = 1.4
    for label, pos in (('side', (4, 0, 0.45)), ('front', (0, -4, 0.45)), ('top34', (2.4, -2.4, 1.6))):
        cam.location = pos
        cam.rotation_euler = (Vector((0, 0, 0.4)) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(PREVIEW, 'dog_%s.png' % label)
        bpy.ops.render.render(write_still=True)

bpy.ops.object.select_all(action='SELECT')
os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True, export_yup=True, export_image_format='JPEG',
                          export_jpeg_quality=85, export_cameras=False, export_lights=False, export_animations=False)
print('DOG written', OUT)
