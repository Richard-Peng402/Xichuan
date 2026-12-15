"""Fractured rock shelves, spurs and loose talus for the western escarpments.
Run this file directly with Blender. Tangent is X, descent is Y. The up
axis is subsequently rotated onto the slope normal of each placement.
"""
import sys,bpy,bmesh,base64,math,random,json
import numpy as np
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(Path(__file__).resolve().parent))
from finishes import finish,daylight
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.name='栖川 · 岩层与坡积扇'
sun=daylight(scene)
def add(name,mesh,pos,collection=None):
    o=bpy.data.objects.new(name,mesh)
    (collection or scene.collection).objects.link(o);o.location=pos
    return o
lamp=add(sun.name,sun,(1,-10,20))
lamp.rotation_euler=(.62,.35,.24)
rock=finish('花岗岩与片麻岩',.855,.119,3.73,kind='stone')
R=random.Random(4571)
uniform=R.uniform
# Produce a convex block with a weathered, sloping face. Each new ring
# truncates the corners of the one below it. The 2 m buried skirt absorbs
# terrain curvature and remains joined to the visible rock in edit mode.
def block(bm,x,y,w,d,up,bury,rot,shear,dip,lean):
    cos=math.cos(rot);sin=math.sin(rot)
    vertices=[]
    dx,dy=uniform(-.57,.57),uniform(-.37,.48)
    for t,lift,radius,steps in [(0,-bury,1.14,6),(.61,up*.45,1.19,6),(1,up,.657,R.randint(3,5))]:
        offset=uniform(-1.,1.)
        for i in range(steps):
            a=offset+(i+uniform(-.245,.245))*math.tau/steps
            sx,sy=math.cos(a),math.sin(a)
            u=w*.58*(sx*radius*uniform(.69,1.312)+sy*shear+t*(lean+dx))
            v=d*.58*(sy*radius*uniform(.64,1.33)+t*dy)
            z=lift+(up*uniform(-.42,.22)+u*dip-v*uniform(-.12,.22))*t
            if t:z=max(-.39*up,z)
            vertices.append(bm.verts.new((x+u*cos-v*sin,y+u*sin+v*cos,z)))
    result=bmesh.ops.convex_hull(bm,input=vertices,use_existing_faces=False)
    for v in vertices:
        if v.is_valid and not v.link_faces:bm.verts.remove(v)

def joints(n):
    # A joint continues through several beds. Widths are independent but
    # the fault direction and bedding dip vary slowly inside each group.
    beds,columns,angle,depth=[(3,3,.13,1.),(2,4,-.29,.84),(4,2,-.16,.9),(1,4,.09,1.32),(2,3,.08,1.18),(1,3,-.08,1.26)][n]
    lean=uniform(-.19,.25)
    shear=uniform(-.23,.15)
    tilt=uniform(-.104,.102)
    for i in range(beds):
        dy=(i+.5)/beds-.5
        count=columns+int(i==1)-int(i==2)
        split=[-.5]+[(j+uniform(-.29,.29))/count-.5 for j in range(1,count)]+[.5]
        for a,b in zip(split,split[1:]):
            w=(b-a)*uniform(1.45,1.93)
            length=uniform(.88,1.28)*depth/beds
            x=(a+b)*.56+dy*shear+uniform(-.12,.12)
            y=dy*depth*.84+uniform(-.29,.27)*length
            h=uniform(.082,.18)*(.87 if n<3 else 1.075)
            if n==4 and i==1:h*=.58
            yield x,y,w,length,h,.287,angle+uniform(-.36,.23),shear,tilt,lean

def debris(n):
    for j in range(9 if n==6 else 12):
        d=.33/(1+j*.44)*uniform(.75,1.33)
        x=uniform(-.42,.42) if j else 0
        y=uniform(-.32,.32) if j else 0
        yield x,y,d*uniform(.82,1.57),d*uniform(.82,1.4),d*.52,.105,uniform(-3,3),.19,.17,.25
def enc(points):
    return base64.b64encode(points.tobytes()).decode('ascii')
def build(n,title):
    bm=bmesh.new()
    parts=list(joints(n) if n<6 else debris(n))
    for dims in parts:block(bm,*dims)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    assert all(e.is_manifold for e in bm.edges)
    me=bpy.data.meshes.new(title);bm.to_mesh(me)
    bm.free()
    me.update()
    assert not me.validate(verbose=True)
    rgba=me.color_attributes.new(name='Albedo',type='FLOAT_COLOR',domain='POINT')
    base=np.array([(150,147,143),(127,130,127),(156,146,130),(139,144,141),(134,128,119),(146,143,130),(139,134,117),(158,153,140)][n])
    colors=[]
    for v in me.vertices:
        x,y,z=v.co
        gain=.69+min(1,max(-.5,z*5+.31))*.268+uniform(-.085,.155)
        tone=np.clip(base*gain,0,255).astype('u1')
        colors.append(tone)
        c=tone/255.
        rgba.data[v.index].color=(*np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4),1)
    me.materials.append(rock)
    # Use corner normals for eroded blocks. Keep the original shared
    # topology in the .blend so each joint can be selected independently.
    p=[];normal=[];c=[]
    for f in me.polygons:
        for k in f.vertices:
            v=me.vertices[k]
            a,b,h=v.co
            p.append((a,h,-b))
            nx,ny,nz=(.54*f.normal+.46*v.normal).normalized()
            normal.append((nx,nz,-ny))
            c.append(colors[k])
    packed=np.rint(np.array(p)*2048).astype('<i2')
    v=packed.reshape((-1,3,3)).astype('i4')
    assert np.min(np.linalg.norm(np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0]),axis=1))>0
    streams=[packed,np.rint(np.array(normal)*32760).astype('<i2'),np.array(c,dtype='u1'),np.arange(len(p),dtype='<u2')]
    obj=add(title,me,((n%4-1.5)*14,(.5-n//4)*12,0),asset)
    obj.scale=(8,8,8)
    obj.asset_mark()
    obj.asset_data.description='斜坡岩层' if n<6 else '坡脚碎石'
    print(title,len(me.vertices),len(me.polygons),'triangles')
    return [enc(data) for data in streams]
asset=bpy.data.collections.new('01 · 岩层原型')
scene.collection.children.link(asset)
names=['层理 · 横切','层理 · 斜切','层理 · 薄层','节理 · 岩脊','节理 · 双层','节理 · 陡壁','碎石扇 · 粗','碎石扇 · 细']
data=[build(i,'岩体 %02d · '%(i+1)+name) for i,name in enumerate(names)]
path=ROOT/'src/baked/ledges.mjs'
path.write_text('// Generated with Blender by tools/blender/outcrops.py\nexport const ledges='+json.dumps(data,separators=(',',':'))+'\n')
camera=add('01 · 崖面岩层与碎石扇',bpy.data.cameras.new('视野'),(2,-45,49))
camera.rotation_euler=(Vector((0,0,0))-camera.location).to_track_quat('-Z','Y').to_euler()
camera.data.type='ORTHO';camera.data.ortho_scale=59
scene.camera=camera
timeline=scene.timeline_markers.new('原型',frame=1);timeline.camera=camera
scene.frame_end=1
bpy.ops.mesh.primitive_plane_add(size=350,location=(0,0,-.06))
pad=bpy.context.object;pad.name='观察基面（可隐藏）'
pad.data.materials.append(finish('中性底色',.94,kind='base'))
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        space.shading.type='SOLID';space.shading.color_type='VERTEX'
        space.region_3d.view_distance=56
        space.region_3d.view_perspective='CAMERA'
        space.overlay.show_overlays=False
scene.render.filepath='//renders/geology-'
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'models/playable/geology.blend'),compress=True)
