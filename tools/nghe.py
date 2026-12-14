import bpy, bmesh, math, os, sys
from mathutils import Vector
OUT=os.environ.get('NGHE_OUT','/private/tmp/claude-501/s/863379221687/scratchpad/nghe')
bpy.ops.wm.read_factory_settings(use_empty=True)
body=[]; detail=[]
def ell(loc,sc,rot=(0,0,0),lst=None,seg=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=seg//2,location=loc,rotation=rot)
    o=bpy.context.object; o.scale=sc; bpy.ops.object.transform_apply(scale=True,rotation=True)
    (lst if lst is not None else body).append(o); return o
def cone(loc,r,h,rot=(0,0,0),lst=None):
    bpy.ops.mesh.primitive_cone_add(vertices=10,radius1=r,radius2=r*0.1,depth=h,location=loc,rotation=rot)
    o=bpy.context.object; (lst if lst is not None else detail).append(o); return o
def curl(loc,r,t,rotz=0,turns=1.6,lst=None):
    # a spiral scroll lying on the surface, facing -Y by default (axis along Y)
    pts=[]; n=40
    for i in range(n+1):
        a=i/n*turns*2*math.pi; rr=r*(1-0.62*i/n)
        pts.append((rr*math.cos(a),0,rr*math.sin(a)))
    cu=bpy.data.curves.new('c','CURVE'); cu.dimensions='3D'; sp=cu.splines.new('POLY'); sp.points.add(n)
    for p,(x,y,z) in zip(sp.points,pts): p.co=(x,y,z,1)
    cu.bevel_depth=t; cu.bevel_resolution=3; cu.resolution_u=1
    o=bpy.data.objects.new('curl',cu); bpy.context.collection.objects.link(o)
    o.location=loc; o.rotation_euler=(0,0,rotz); bpy.context.view_layer.objects.active=o; o.select_set(True)
    bpy.ops.object.convert(target='MESH'); o=bpy.context.object
    (lst if lst is not None else detail).append(o); return o
# --- body: facing -Y, z up, plinth at z=0. Upright guardian lion (reference sheet: front, 3/4, side, back)
ell((0,-0.04,0.80),(0.47,0.38,0.70))                 # tall chest
ell((0,0.40,0.34),(0.50,0.50,0.38))                  # haunch
for s in (-1,1):
    ell((s*0.44,0.34,0.32),(0.20,0.42,0.30))         # hind thigh
    ell((s*0.25,-0.30,0.46),(0.13,0.14,0.46))        # long straight front leg
    ell((s*0.25,-0.20,0.82),(0.16,0.2,0.26))         # shoulder / elbow
    ell((s*0.25,-0.42,0.07),(0.15,0.22,0.075))       # paw
    ell((s*0.46,-0.02,1.02),(0.12,0.2,0.2))          # shoulder muscle
# head: smaller, set on a thick neck
ell((0,-0.06,1.28),(0.30,0.28,0.30))                 # neck
ell((0,-0.18,1.55),(0.36,0.31,0.29))                 # skull
ell((0,-0.46,1.43),(0.23,0.18,0.12))                 # muzzle
ell((0,-0.60,1.47),(0.14,0.09,0.09))                 # nose
ell((0,-0.38,1.24),(0.21,0.17,0.08))                 # jaw
for s in (-1,1):
    ell((s*0.27,-0.36,1.43),(0.13,0.12,0.12))        # cheek
    ell((s*0.16,-0.44,1.68),(0.16,0.11,0.07),rot=(0.1,0,s*-0.3))  # brow
    # curved horn: three spheres sweeping up and out, tip curling inward
    ell((s*0.22,-0.10,1.80),(0.075,0.075,0.10)); ell((s*0.30,-0.09,1.93),(0.06,0.06,0.09)); ell((s*0.30,-0.09,2.04),(0.04,0.04,0.07)); ell((s*0.25,-0.09,2.10),(0.028,0.028,0.045))
    ell((s*0.36,0.04,1.50),(0.14,0.2,0.30))          # mane at the side of the head
    ell((s*0.30,0.18,1.15),(0.14,0.2,0.26))          # mane behind the shoulder
# back mane: the crown (top three rows) is balls carrying spiral curls; below it a smooth
# fan-shaped pad that the carved locks are raised on (same envelope as the old ball rows)
for r in range(3):
    for x in ((-0.2,0,0.2) if r%2==0 else (-0.1,0.1)):
        ell((x,0.10+r*0.075,1.62-r*0.15),(0.10,0.09,0.10),seg=14)
ell((0,0.44,0.945),(0.30,0.11,0.36),rot=(0.46,0,0))   # follows the line of the old lower ball rows
# flame tail on the back
for k,(x,ang) in enumerate([(-0.18,0.35),(-0.09,0.15),(0,0),(0.09,-0.15),(0.18,-0.35)]):
    ell((x,0.88+abs(x)*0.2,0.52+0.07*(2-abs(k-2))),(0.05,0.08,0.28),rot=(-0.6,0,ang))
# fuse into one smooth blob
bpy.ops.object.select_all(action='DESELECT')
for o in body: o.select_set(True)
bpy.context.view_layer.objects.active=body[0]; bpy.ops.object.join()
b=bpy.context.object; b.name='body'
b.data.remesh_voxel_size=0.016; bpy.ops.object.voxel_remesh()
sm=b.modifiers.new('s','SMOOTH'); sm.factor=1.0; sm.iterations=5
bpy.ops.object.modifier_apply(modifier='s')
# --- carved mane locks, raised INTO the fused surface (no separate parts).
# Each lock is a flame tongue walked directly over the fused body surface: it starts at a root
# in shingled rows, heads back toward the spine and down (tangent to the surface), sweeps in an
# S, carries one carved furrow, and ends in a rolled tip (a domed knob with a spiral cut).
# Every vertex is then pushed out along its normal by the lock relief, so the locks are part of
# the stone. Sizes stay well above the 1.6 cm voxel so they survive smoothing and decimation.
from mathutils import kdtree, Matrix
from mathutils.bvhtree import BVHTree
Y0=0.02
bm=bmesh.new(); bm.from_mesh(b.data); bvh=BVHTree.FromBMesh(bm)
def snap(p):
    loc,nor,_,_=bvh.find_nearest(p); return loc,nor
def ang_lim(z):  # how far round from the spine the mane reaches at height z (radians)
    if z>1.30: return math.radians(116)
    if z>1.05: return math.radians(116-(1.30-z)/0.25*20)
    return math.radians(96-(1.05-z)/0.25*45)
def root(a,z):
    o=Vector((math.sin(a)*3,Y0+math.cos(a)*3,z)); d=Vector((-math.sin(a),-math.cos(a),0))
    hit=bvh.ray_cast(o,d,6); return (hit[0],hit[1]) if hit[0] else (None,None)
samples=[]  # (co, halfwidth, height, layer, kind)  kind 0 = raised body, 1 = carved cut
def flow(p,side,lean):
    tgt=Vector((0,3.0,p.z)); hz=(tgt-p); hz.z=0; hz.normalize()
    return Vector((0,0,-1))+hz*(0.15+1.0*lean)
def stroke(p,n,side,lean,L,w0,h0,layer):
    step=0.008; N=int(L/step); dirv=None
    for i in range(N+1):
        t=i/N
        f=flow(p,side,lean); f=(f-n*f.dot(n)).normalized()
        turn=0.55*math.cos(1.6*math.pi*t)*side                       # S-sweep heading
        f=(Matrix.Rotation(turn,3,n)@f).normalized()
        dirv=f
        w=w0*(0.7+0.3*math.sin(math.pi*min(1,0.4+t)))*(1-0.5*t)
        samples.append((p.copy(),w,h0,layer,0))
        if 0.08<t<0.85: samples.append((p.copy(),0.020,h0*0.62,layer,1))   # furrow along the lock
        if i<N:
            p,n=snap(p+f*step)
            if abs(p.x)<0.29 and p.z>1.22 and p.y>-0.05: break   # stop at the crown of spiral curls
    # rolled tip, turned outward (away from the spine)
    e1=dirv; e2=n.cross(e1).normalized()*(-side); R=0.050
    c,cn=snap(p+e1*0.022+e2*0.030)
    samples.append((c.copy(),R,h0*1.15,layer+0.5,0))
    base=math.atan2(-e2.dot(e2),-e1.dot(e2))
    for i in range(36):
        fr=i/35; ang=fr*1.15*2*math.pi; rr=R*(0.85-0.6*fr)
        q=c+(e1*math.cos(ang)-e2*math.sin(ang))*rr*(-1)
        q,_=snap(q); samples.append((q,0.012,h0*0.45,layer+0.5,1))
rows=[1.78,1.61,1.44,1.27,1.10,0.95]
RR=0.42
for r,z0 in enumerate(rows):
    lim=ang_lim(z0-0.12)-(0.05 if z0>1.3 else 0.16)   # head rows start right behind the cheek
    if r==0: lim=min(lim,math.radians(84))              # keep the top row behind the horns
    if r>=4: lim=min(lim,math.radians(70))               # lowest rows stay near the spine: no lumpy side tufts
    amin=0.0 if z0<1.25 else 0.30/RR                     # crown keeps the spiral curls
    sp=0.165/RR; k=0
    while True:
        a=(k+0.5*(r%2))*sp+0.06/RR
        if a>lim: break
        if a>=amin:
            for side in (-1,1):
                p,n=root(side*a,z0)
                if p is None: continue
                lean=min(1.0,a*RR/0.8)
                stroke(p,n,side,lean,(0.24+0.04*(1-lean))*(0.7 if r>=4 else 1),0.066,0.058,-r)
        k+=1
kd=kdtree.KDTree(len(samples))
for i,sm_ in enumerate(samples): kd.insert(sm_[0],i)
kd.balance()
def field(co):
    add={}; cut={}
    for (_,idx,d) in kd.find_range(co,0.09):
        _,w,h,layer,kind=samples[idx]
        if d>=w: continue
        q=d/w
        if kind==0:
            p=h*(1-q**3)**0.5                                 # flat-topped, steep carved edge
            if p>add.get(layer,0): add[layer]=p
        else:
            p=h*(1-q*q)
            if p>cut.get(layer,0): cut[layer]=p
    best=0.0
    for layer in sorted(add):                           # upper rows lie over the rows below, like roof tiles
        best=max(add[layer]-min(cut.get(layer,0),add[layer]*0.8),best*0.35)
    return best
me=b.data
nrm=[v.normal.copy() for v in me.vertices]              # cache normals before moving anything
disp=[field(v.co) for v in me.vertices]
vg=b.vertex_groups.new(name='rough')                    # surface noise only off the locks
for vi,vert in enumerate(me.vertices):
    if disp[vi]: vert.co+=nrm[vi]*disp[vi]
    vg.add([vi],max(0.0,1.0-disp[vi]/0.02),'REPLACE')
keep=b.vertex_groups.new(name='keep')                   # decimation spends its budget on the carved locks
for vi in range(len(me.vertices)):
    if disp[vi]>0.002: keep.add([vi],1.0,'REPLACE')
sm=b.modifiers.new('s2','SMOOTH'); sm.factor=0.5; sm.iterations=1
bpy.ops.object.modifier_apply(modifier='s2')
tex=bpy.data.textures.new('n','CLOUDS'); tex.noise_scale=0.07
d=b.modifiers.new('d','DISPLACE'); d.texture=tex; d.strength=0.018; d.mid_level=0.5; d.vertex_group='rough'
bpy.ops.object.modifier_apply(modifier='d')
# --- details
for s_ in (-1,1):
    ell((s_*0.16,-0.50,1.55),(0.085,0.075,0.085),lst=detail)      # eye
    ell((s_*0.05,-0.69,1.50),(0.025,0.025,0.02),lst=detail)       # nostril
for k in range(-3,4):
    cone((k*0.055,-0.58,1.395),0.016,0.065,rot=(math.pi,0,0))
    cone((k*0.055,-0.52,1.30),0.015,0.045,rot=(0,0,0))
ell((0,-0.52,1.35),(0.16,0.09,0.03),lst=detail)                   # mouth
# curls on the sides of the head, shoulders and haunch, and in rows down the back
for s in (-1,1):
    rz=math.pi/2 if s>0 else -math.pi/2
    # (the side-of-head curls are now carved as the rolled tips of the mane locks)
    curl((s*0.58,-0.02,1.02),0.1,0.026,rotz=rz); curl((s*0.55,0.34,0.38),0.14,0.03,rotz=rz)
for r in range(3):
    for x in ((-0.2,0,0.2) if r%2==0 else (-0.1,0.1)):
        curl((x,0.185+r*0.075,1.62-r*0.15),0.075,0.02,rotz=math.pi)
# collar band with a teardrop pendant and medallions
bpy.ops.mesh.primitive_torus_add(major_radius=0.44,minor_radius=0.035,major_segments=40,minor_segments=8,location=(0,-0.04,1.12)); t=bpy.context.object; t.scale=(1.0,0.92,1.0); detail.append(t)
ell((0,-0.40,0.93),(0.06,0.05,0.12),lst=detail)
for k in range(-4,5):
    ang=k*0.27; ell((0.46*math.sin(ang),-0.04-0.40*math.cos(ang),1.12-abs(k)*0.012),(0.04,0.03,0.045),lst=detail,seg=10)
# brow and forehead folds: three raised arcs across the forehead, a crest between the horns
for s in (-1,1):
    for z in (1.50,1.58):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.07,minor_radius=0.012,major_segments=16,minor_segments=6,location=(s*0.30,-0.34,z),rotation=(0,math.pi/2*0.7,0)); detail.append(bpy.context.object)
# forehead curls and brow folds, placed on the skull surface so they sit on the head
def skull_y(x,z):
    t=1-(x/0.36)**2-((z-1.55)/0.29)**2
    return -0.18-0.31*math.sqrt(max(t,0.05))
for (x,z,r) in [(-0.2,1.70,0.05),(0.2,1.70,0.05),(-0.09,1.76,0.05),(0.09,1.76,0.05),(-0.28,1.60,0.045),(0.28,1.60,0.045),(0.0,1.66,0.045)]:
    curl((x,skull_y(x,z)+0.008,z),r,0.013,rotz=0)
# fold ridges over each eye
for s_ in (-1,1):
    for k,(dx,dz) in enumerate([(0.02,0.0),(0.1,0.03),(0.18,0.05)]):
        ell((s_*(0.10+dx),skull_y(0.10+dx,1.62+dz)+0.004,1.62+dz),(0.05,0.02,0.018),lst=detail,seg=10)
# collar relief: a run of tiny spirals along the band
for k in range(-4,5):
    ang=k*0.27; curl((0.46*math.sin(ang)*0.99,-0.04-0.40*math.cos(ang)-0.035,1.18+abs(k)*-0.012+0.0),0.026,0.008,rotz=ang*0.0)
# the ball: a pierced lattice ball (inner core and three crossing rings)
ell((0.30,-0.56,0.17),(0.12,0.12,0.12),lst=detail)
for rot in ((0,0,0),(math.pi/2,0,0),(0,math.pi/2,0),(math.pi/4,math.pi/4,0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=0.16,minor_radius=0.022,major_segments=20,minor_segments=6,location=(0.30,-0.56,0.17),rotation=rot); detail.append(bpy.context.object)
# claws
for s in (-1,1):
    for t_ in (-1,0,1): cone((s*0.25+t_*0.06,-0.62,0.05),0.022,0.07,rot=(math.pi/2,0,0))
# marble: pale base, soft clouds and dark thin veins stored as vertex colours (painted at full
# resolution, then each part is decimated on its own: the body keeps its budget on the carved locks)
from mathutils import noise as mn
def tris(o): return sum(len(p.vertices)-2 for p in o.data.polygons)
def paint(o):
    me=o.data; ca=me.color_attributes.new('Col','FLOAT_COLOR','POINT')
    for i,v in enumerate(me.vertices):
        p=v.co*3.0; n1=mn.noise(p); n2=mn.noise(p*2.7+Vector((5,3,1))); vein=1-min(1,abs(mn.noise(p*1.4+Vector((9,2,7))))*14)
        g=0.80+0.10*n1+0.04*n2-0.22*max(0,vein)*0.85
        ca.data[i].color=(g,g*0.985,g*0.96,1)
def decimate(o,ratio,group=None):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    dec=o.modifiers.new('dec','DECIMATE'); dec.ratio=ratio
    if group: dec.vertex_group=group; dec.invert_vertex_group=True; dec.vertex_group_factor=float(os.environ.get('KEEP','6'))
    bpy.ops.object.modifier_apply(modifier='dec')
R=float(os.environ.get('RATIO','0.12'))
bpy.ops.object.select_all(action='DESELECT')
for o in detail: o.select_set(True)
bpy.context.view_layer.objects.active=detail[0]; bpy.ops.object.join(); dt=bpy.context.object
print('PRE body',tris(b),'detail',tris(dt))
paint(b); paint(dt)
decimate(b,R,'keep'); decimate(dt,float(os.environ.get('RD','0.2')))
print('POST body',tris(b),'detail',tris(dt))
bpy.ops.object.select_all(action='DESELECT'); dt.select_set(True); b.select_set(True)
bpy.context.view_layer.objects.active=b; bpy.ops.object.join(); b=bpy.context.object
bpy.ops.object.shade_smooth()
b.data.validate()                                        # drop degenerate faces left by decimation
print('TRIS',sum(len(p.vertices)-2 for p in b.data.polygons))
# preview
if os.environ.get('PREVIEW'):
    sc=bpy.context.scene; sc.render.engine='BLENDER_WORKBENCH'
    sc.display.shading.light='STUDIO'; sc.display.shading.color_type='SINGLE'; sc.display.shading.single_color=(0.85,0.85,0.82)
    sc.render.resolution_x=520; sc.render.resolution_y=700
    cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(cam); sc.camera=cam
    views=[('front',(0,-4.6,1.1),(0,0,1.0),60),('three',(2.8,-3.2,1.7),(0,0,1.0),60),('back',(1.5,4.5,1.8),(0,0,1.0),60)]
    if os.environ.get('CLOSE'): views+=[('side',(3.2,0.3,1.5),(0,0.1,1.3),90),('backc',(0.9,3.0,1.9),(0,0.2,1.2),90)]
    for name,loc,tgt,lens in views:
        cam.location=loc; d=Vector(tgt)-Vector(loc); cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
        cam.data.lens=lens; sc.render.filepath=f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)
if os.environ.get('EXPORT'):
    bpy.ops.export_scene.gltf(filepath=os.environ['EXPORT'],export_format='GLB',use_selection=True,export_materials='NONE',export_attributes=True)
