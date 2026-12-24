import bpy, bmesh, math, os, sys
from mathutils import Vector
OUT=os.environ.get('NGHE_OUT','/tmp/nghe')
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
    ell((s*0.38,-0.02,0.98),(0.13,0.21,0.22))        # shoulder muscle
    ell((s*0.46,-0.02,0.075),(0.13,0.26,0.075))      # hind foot
# head: smaller, set on a thick neck
ell((0,-0.06,1.28),(0.30,0.28,0.30))                 # neck
ell((0,-0.16,1.56),(0.37,0.33,0.31))                 # skull
ell((0,-0.44,1.45),(0.24,0.17,0.10))                 # muzzle
ell((0,-0.585,1.505),(0.10,0.07,0.065))              # broad flat nose
ell((0,-0.50,1.585),(0.055,0.07,0.10))               # bridge of the nose
ell((0,-0.38,1.205),(0.235,0.20,0.07))               # jaw
for s in (-1,1):
    ell((s*0.075,-0.585,1.485),(0.055,0.055,0.045))  # nostril wing
    ell((s*0.29,-0.28,1.42),(0.115,0.14,0.13))       # cheek
    ell((s*0.165,-0.455,1.675),(0.155,0.095,0.052),rot=(0.15,s*-0.38,s*0.25))  # frowning brow, high at the outside
    # leaf-shaped ear, folded out and back (photos of marble lions at Linh Ung pagoda and stone nghe: ears, not horns)
    ell((s*0.31,-0.12,1.79),(0.055,0.085,0.10),rot=(0.5,s*0.75,0)); ell((s*0.385,-0.06,1.83),(0.035,0.06,0.075),rot=(0.7,s*1.0,0))
    ell((s*0.115,-0.53,1.415),(0.125,0.10,0.062))    # lip pad
    for t_ in (-1,0,1): ell((s*0.25+t_*0.085,-0.575,0.06),(0.046,0.085,0.06))   # toes
    for t_ in (-1,0,1): ell((s*0.46+t_*0.08,-0.24,0.055),(0.044,0.08,0.055))     # hind toes
    ell((s*0.36,0.04,1.50),(0.14,0.2,0.30))          # mane at the side of the head
    ell((s*0.30,0.18,1.15),(0.14,0.2,0.26))          # mane behind the shoulder
# back mane: the crown (top three rows) is balls carrying spiral curls; below it a smooth
# fan-shaped pad that the carved locks are raised on (same envelope as the old ball rows)
ell((0,0.10,1.50),(0.44,0.27,0.32)); ell((0,0.20,1.20),(0.42,0.27,0.34))   # one full round mane behind the head
ell((0,0.44,0.945),(0.30,0.11,0.36),rot=(0.46,0,0))   # follows the line of the old lower ball rows
# flame tail on the back
for k,x in enumerate((-0.24,-0.12,0,0.12,0.24)):
    ell((x*1.25,0.80-abs(x)*0.25,0.70-abs(x)*0.55),(0.066,0.075,0.36-abs(x)*0.45),rot=(0.10,x*2.1,0))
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
def snail(c,n,R,h,side,layer):
    e1=n.cross(Vector((0,0,1)));
    if e1.length<0.1: e1=Vector((1,0,0))
    e1.normalize(); e2=n.cross(e1).normalized()
    samples.append((c.copy(),R,h,layer,0)); base=math.pi*0.5
    for i in range(54):
        fr=i/53; a_=base+side*fr*1.9*2*math.pi; rr=R*(0.86-0.76*fr)
        q,_=snap(c+(e1*math.cos(a_)+e2*math.sin(a_))*rr); samples.append((q,0.0135,h*0.62,layer,1))
RR=0.42
for r_ in range(7):
    z0=1.665-r_*0.135; lim=ang_lim(z0)-(0.0 if z0>1.3 else 0.12); sp=(0.158 if z0>1.3 else 0.165)/RR; k=0
    while (k+0.5*(r_%2))*sp<=lim:
        a=(k+0.5*(r_%2))*sp
        for side in ((-1,1) if a>0 else (1,)):
            p,n=root(side*a,z0)
            if p is not None and p.y>-0.22 and p.y<0.66: snail(p,n,0.084,0.056,side,-r_*0.0)
        k+=1
for (x,y) in [(-0.19,-0.07),(0,-0.07),(0.19,-0.07),(-0.10,0.09),(0.10,0.09)]:      # crown, seen from above
    h_=bvh.ray_cast(Vector((x,y,4)),Vector((0,0,-1)),6)
    if h_[0]: snail(h_[0],h_[1],0.080,0.050,1 if x>=0 else -1,0)
def hit(o,d):
    h=bvh.ray_cast(Vector(o),Vector(d),6); return h[0]
def carve(pts,w,h,layer,kind=0,taper=0.0):
    n=len(pts)
    for i,q in enumerate(pts):
        if q is not None: samples.append((q,w*(1-taper*i/n),h*(1-0.5*taper*i/n),layer,kind))
def sidept(s,y,z): return hit((s*3,y,z),(-s,0,0))
def frontpt(x,z): return hit((x,-3,z),(0,1,0))
def scroll(s,y,z,r,turns,w,h,lay):
    N=130; carve([sidept(s,y+r*(1-0.8*i/N)*math.cos(turns*2*math.pi*i/N),z+r*(1-0.8*i/N)*math.sin(turns*2*math.pi*i/N)) for i in range(N)],w,h,lay)
def flame(s,y,z,ang,L,w,h,lay,bend=0.9):
    y0,z0,a=y,z,ang; P=[]
    for i in range(50):
        P.append(sidept(s,y0,z0)); y0+=math.cos(a)*L/50; z0+=math.sin(a)*L/50; a+=bend/50
    carve(P,w,h,lay,0,0.7); carve(P[4:40],w*0.3,h*0.7,lay,1)
for s in (-1,1):
    scroll(s,0.36,0.36,0.17,1.9,0.030,0.034,-10); scroll(s,0.0,0.96,0.115,1.6,0.022,0.028,-10)
    for k,(y,z,a) in enumerate([(0.30,0.57,1.9),(0.44,0.55,1.2)]): flame(s,y,z,a,0.17,0.045,0.036,-11-k)
    for k,(y,z) in enumerate([(-0.12,0.80),(-0.10,0.67),(-0.12,0.54)]): flame(s,y,z,-0.5,0.20,0.036,0.030,-15-k,1.3)
    for k in range(4):                                                              # whisker grooves on the cheek and lip
        carve([frontpt(s*(0.10+0.16*i/20),1.455-0.022*k+0.03*(i/20)**2) for i in range(21)],0.011,0.020,-20,0)
for k,z0 in enumerate([0.80,0.70,0.60,0.50]):                                         # belly folds between the front legs
    carve([frontpt(0.125*(i/12-1),z0-0.035*math.cos((i/12-1)*1.5)) for i in range(25)],0.020,0.020,-22,0)
for k,(z0,wd) in enumerate([(1.005,0.27),(1.045,0.32)]):                               # two beaded edges under the collar
    carve([frontpt(wd*(i/30-1),z0-0.06*math.cos((i/30-1)*1.5)) for i in range(61)],0.016,0.022,-23,0)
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
    ell((s_*0.150,-0.455,1.580),(0.064,0.060,0.056),lst=detail)      # eye
    ell((s_*0.158,-0.470,1.622),(0.085,0.052,0.016),rot=(0.45,s_*-0.22,s_*0.25),lst=detail,seg=16)   # upper lid
    ell((s_*0.150,-0.503,1.580),(0.024,0.014,0.024),lst=detail,seg=12)   # pupil
    cone((s_*0.185,-0.545,1.335),0.026,0.115,rot=(math.pi,0,0)); cone((s_*0.150,-0.52,1.30),0.022,0.085)
    for k_,(x_,z_) in enumerate([(0.07,1.205),(0.175,1.225),(0.265,1.27)]): curl((s_*x_,-0.545+0.32*x_+k_*0.03,z_),0.052,0.017)
    ell((s_*0.075,-0.632,1.478),(0.020,0.014,0.014),lst=detail)       # nostril
for k in range(-3,4):
    cone((k*0.052,-0.55+abs(k)*0.018,1.360),0.016,0.065,rot=(math.pi,0,0))
    cone((k*0.052,-0.52+abs(k)*0.018,1.280),0.015,0.045,rot=(0,0,0))
ell((0,-0.46,1.275),(0.10,0.13,0.024),rot=(-0.12,0,0),lst=detail)                   # mouth
# curls on the sides of the head, shoulders and haunch, and in rows down the back
for s in (-1,1):
    rz=math.pi/2 if s>0 else -math.pi/2
    # (the side-of-head curls are now carved as the rolled tips of the mane locks)
    pass   # shoulder and haunch scrolls are carved into the body now
# collar band with a teardrop pendant and medallions
bpy.ops.mesh.primitive_torus_add(major_radius=0.44,minor_radius=0.045,major_segments=40,minor_segments=8,location=(0,-0.04,1.12)); t=bpy.context.object; t.scale=(1.0,0.92,1.0); detail.append(t)
ell((0,-0.44,0.985),(0.075,0.065,0.075),lst=detail); ell((0,-0.45,0.945),(0.088,0.075,0.018),lst=detail)
for s in (-1,1): ell((s*0.085,-0.435,1.085),(0.075,0.03,0.04),rot=(0,s*0.35,0),lst=detail); ell((s*0.07,-0.43,1.0),(0.022,0.02,0.10),rot=(0,s*-0.35,0),lst=detail)
for k in range(-4,5):
    ang=k*0.27; ell((0.46*math.sin(ang),-0.04-0.40*math.cos(ang),1.12-abs(k)*0.012),(0.04,0.03,0.045),lst=detail,seg=10)
# brow and forehead folds: three raised arcs across the forehead, a crest between the horns
# forehead curls and brow folds, placed on the skull surface so they sit on the head
def skull_y(x,z):
    t=1-(x/0.36)**2-((z-1.55)/0.29)**2
    return -0.18-0.31*math.sqrt(max(t,0.05))
for (x,z,r) in [(-0.2,1.765,0.05),(0.2,1.765,0.05),(-0.075,1.775,0.052),(0.075,1.775,0.052)]:
    curl((x,skull_y(x,z)+0.008,z),r,0.013,rotz=0)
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
R=float(os.environ.get('RATIO','0.25'))
bpy.ops.object.select_all(action='DESELECT')
for o in detail: o.select_set(True)
bpy.context.view_layer.objects.active=detail[0]; bpy.ops.object.join(); dt=bpy.context.object
print('PRE body',tris(b),'detail',tris(dt))
paint(b); paint(dt)
decimate(b,R); decimate(dt,float(os.environ.get('RD','0.2')))
print('POST body',tris(b),'detail',tris(dt))
bpy.ops.object.select_all(action='DESELECT'); dt.select_set(True); b.select_set(True)
bpy.context.view_layer.objects.active=b; bpy.ops.object.join(); b=bpy.context.object
bpy.ops.object.shade_smooth()
b.data.validate()
bt=bmesh.new(); bt.from_mesh(b.data); tree=BVHTree.FromBMesh(bt); ca=b.data.color_attributes['Col']
gold=math.pi*(3-math.sqrt(5)); dirs=[Vector((math.sqrt(1-((i+0.5)/32)**2)*math.cos(gold*i),math.sqrt(1-((i+0.5)/32)**2)*math.sin(gold*i),(i+0.5)/32)) for i in range(32)]
for i,v in enumerate(b.data.vertices):
    nn=v.normal; q=nn.to_track_quat('Z','Y'); o=v.co+nn*0.012; occ=0.0
    for d_ in dirs:
        h=tree.ray_cast(o,q@d_,0.42)
        if h[0]: occ+=d_.z*(1-h[3]/0.42)**0.6
    a=max(0.0,1-occ/16.0*1.25); c=ca.data[i].color
    ca.data[i].color=(c[0]*(0.30+0.78*a),c[1]*(0.27+0.80*a),c[2]*(0.23+0.82*a),1)                                        # drop degenerate faces left by decimation
print('TRIS',sum(len(p.vertices)-2 for p in b.data.polygons))
# preview
if os.environ.get('PREVIEW'):
    sc=bpy.context.scene; sc.render.engine='BLENDER_WORKBENCH'
    sc.display.shading.light='STUDIO'; sc.display.shading.color_type='VERTEX'
    sc.render.resolution_x=520; sc.render.resolution_y=700
    cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(cam); sc.camera=cam
    views=[('front',(0,-4.6,1.1),(0,0,1.0),60),('three',(2.8,-3.2,1.7),(0,0,1.0),60),('back',(1.5,4.5,1.8),(0,0,1.0),60)]
    if os.environ.get('CLOSE'): views+=[('side',(3.2,0.3,1.5),(0,0.1,1.3),90),('backc',(0.9,3.0,1.9),(0,0.2,1.2),90)]
    for name,loc,tgt,lens in views:
        cam.location=loc; d=Vector(tgt)-Vector(loc); cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
        cam.data.lens=lens; sc.render.filepath=f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)
if os.environ.get('EXPORT'):
    bpy.ops.export_scene.gltf(filepath=os.environ['EXPORT'],export_format='GLB',use_selection=True,export_materials='NONE',export_attributes=True)
