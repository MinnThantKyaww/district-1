# Make the scanned Poly Haven plants and rocks (CC0) light enough for the browser.
# Run: Blender --background --factory-startup --python scripts/make-nature.py
import bpy, bmesh, os, random, math
import numpy as np
from mathutils import Vector, Matrix

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets-src', 'polyhaven')
OUT = os.path.join(ROOT, 'public', 'models', 'nature')
random.seed(7)

def tris(o):
    return sum(len(p.vertices) - 2 for p in o.data.polygons)

def pixels(path, size):
    img = bpy.data.images.load(path)
    img.scale(size, size)
    px = np.empty(size * size * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    bpy.data.images.remove(img)
    return px.reshape(size, size, 4)

def material(name, color, alpha=None, normal=None, size=1024):
    """one plain material: colour (with cut-out in its alpha) and bumps"""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = 0.85
    px = pixels(color, size)
    px[..., 3] = pixels(alpha, size)[..., 0] if alpha else 1
    img = bpy.data.images.new(name, size, size, alpha=True)
    img.pixels.foreach_set(px.ravel())
    img.pack()
    node = nodes.new('ShaderNodeTexImage')
    node.image = img
    links.new(node.outputs['Color'], bsdf.inputs['Base Color'])
    if alpha:
        links.new(node.outputs['Alpha'], bsdf.inputs['Alpha'])
    if normal:
        n = nodes.new('ShaderNodeTexImage')
        n.image = bpy.data.images.load(normal)
        n.image.colorspace_settings.name = 'Non-Color'
        nm = nodes.new('ShaderNodeNormalMap')
        links.new(n.outputs['Color'], nm.inputs['Color'])
        links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
    return mat

def decimate(o, target):
    if tris(o) <= target:
        return
    mod = o.modifiers.new('d', 'DECIMATE')
    mod.ratio = target / tris(o)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=mod.name)

def thin(o, keep, grow, only=None):
    """keep a share of the separate leaves and make those a bit bigger"""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.verts.ensure_lookup_table()
    seen, drop = set(), []
    for start in bm.verts:
        if start.index in seen:
            continue
        seen.add(start.index)
        island, stack = [start], [start]
        while stack:
            v = stack.pop()
            for e in v.link_edges:
                w = e.other_vert(v)
                if w.index not in seen:
                    seen.add(w.index)
                    island.append(w)
                    stack.append(w)
        faces = island[0].link_faces
        if only is not None and (not faces or faces[0].material_index != only):
            continue
        if random.random() > keep:
            drop.extend(island)
        else:
            centre = sum((v.co for v in island), Vector()) / len(island)
            for v in island:
                v.co = centre + (v.co - centre) * grow
    bmesh.ops.delete(bm, geom=drop, context='VERTS')
    bm.to_mesh(o.data)
    bm.free()

def load(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, name, name + '.gltf'))
    return {o.name: o for o in bpy.data.objects if o.type == 'MESH'}

def save(name, objects):
    for o in objects:
        # stand it on the ground at the middle
        o.data.transform(o.matrix_world)
        o.parent = None
        o.matrix_world = Matrix.Identity(4)
        xs, ys, zs = zip(*(v.co for v in o.data.vertices))
        o.data.transform(Matrix.Translation((-(min(xs) + max(xs)) / 2, -(min(ys) + max(ys)) / 2, -min(zs))))
    for o in list(bpy.data.objects):
        if o not in objects:
            bpy.data.objects.remove(o)
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_image_format='WEBP', export_image_quality=85,
                              export_animations=False, export_yup=True)
    print('SAVED', name, round(os.path.getsize(path) / 1e6, 2), 'MB', [tris(o) for o in objects])

def tex(name, file):
    return os.path.join(SRC, name, 'textures', file)

def simple(name, picks, target=None, alpha=True, normal=False):
    objs = load(name)
    chosen = [objs[p] for p in picks]
    mat = material(name, tex(name, f'{name}_diff_1k.jpg'), tex(name, 'alpha.png') if alpha else None,
                   tex(name, f'{name}_nor_gl_1k.jpg') if normal else None)
    for o in chosen:
        o.data.materials.clear()
        o.data.materials.append(mat)
        if target:
            decimate(o, target)
    save(name, chosen)

rock = 'rock_moss_set_01'
simple(rock, [f'{rock}_rock0{i}' for i in range(1, 7)], target=2600, alpha=False, normal=True)
simple('fern_02', ['fern_02_a', 'fern_02_b', 'fern_02_c', 'fern_02_d'])
simple('grass_medium_01', [f'grass_medium_01_{n}_LOD0' for n in ('mid_b', 'small_a', 'small_b', 'tall_a', 'tall_c')])
simple('flower_gazania', [f'flower_gazania_{n}_LOD0' for n in ('c', 'd', 'e')], alpha=False)

objs = load('shrub_01')
bush = objs['shrub_01_a']
mat = material('shrub', tex('shrub_01', 'shrub_01_diff_1k.jpg'), tex('shrub_01', 'alpha.png'))
bush.data.materials.clear()
bush.data.materials.append(mat)
thin(bush, 0.12, 1.9)
decimate(bush, 12000)
save('shrub_01', [bush])

name = 'island_tree_02'
objs = load(name)
tree = objs[name + '_LOD0']
slots = [m.name for m in tree.data.materials]
leaf = slots.index(name + '_leaves')
thin(tree, 0.11, 2.4, only=leaf)
# trunk and twigs: separate, simplify, and put back
bpy.context.view_layer.objects.active = tree
tree.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.separate(type='MATERIAL')
bpy.ops.object.mode_set(mode='OBJECT')
parts = [o for o in bpy.data.objects if o.type == 'MESH']
for o in parts:
    used = o.data.materials[o.data.polygons[0].material_index].name
    part = used[len(name):].lstrip('_')
    prefix = name + ('_' + part if part else '')
    o.data.materials.clear()
    o.data.materials.append(material(prefix, tex(name, f'{prefix}_diff_1k.jpg'),
                                     tex(name, 'alpha.png') if part == 'leaves' else None))
    print('part', part or 'trunk', tris(o))
    decimate(o, {'leaves': 60000, 'branches': 16000}.get(part, 14000))
bpy.ops.object.select_all(action='DESELECT')
for o in parts:
    o.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
save(name, [bpy.context.view_layer.objects.active])
