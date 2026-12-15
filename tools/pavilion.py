"""Rebuild the original river pavilion from Blender, in metres. Run with Blender -b."""
from pathlib import Path
from math import pi, sqrt, sin, cos
from mathutils import Vector
import bpy, bmesh, json

ROOT = Path(__file__).resolve().parents[1]
MODELS = ROOT / 'models'
MODELS.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene=bpy.context.scene
scene.name='汀弦 · 水岸休憩亭'
scene.unit_settings.system='METRIC'
scene.unit_settings.length_unit='METERS'
mats={}
def material(name, color, roughness=.59, metallic=0.0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    def linear(v): return v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4
    rgba=tuple(linear(((color>>b)&255)/255) for b in (16,8,0))+(1.,)
    m.diffuse_color=rgba
    m['sRGB']=color
    bsdf=m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value=rgba
    bsdf.inputs['Roughness'].default_value=roughness
    bsdf.inputs['Metallic'].default_value=metallic
    mats[name]=m
    return name
steel=material('深墨 · 氟碳钢柱',0x344c50,.37,.52)
seam=material('立边 · 退光锌板',0x719698,.38,.55)
roof=material('黛青 · 钛锌板',0x416c74,.45,.43)
brass=material('檐口 · 拉丝铜',0xd9a358,.32,.62)
cedar=material('雪松 · 蜜色',0xc88748)
light=material('雪松 · 浅色',0xdaa163)
oak=material('雪松 · 深色',0xa36439)
stone=material('细凿花岗岩',0xa3a29a,.79)
base=material('深灰勒脚',0x626761,.76)
limestone=material('暖灰铺石',0xd6cbb6,.71)
highlight=material('浅灰铺石',0xe6dcc6,.72)
opal=material('米色透光灯罩',0xffdda0,.38)
bpy.data.materials[opal].node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(1,.66,.26,1)
bpy.data.materials[opal].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=.23

def layer(name):
    global collection
    collection=bpy.data.collections.new(name)
    scene.collection.children.link(collection)

# Swept rectangular cross sections, cylinder profiles and split timbers are closed solids.
verts,faces,indices=[],[],[]
def extrusion(rows,mat):
    start=len(verts)
    size=len(rows[0])
    def f(poly):
        faces.append(poly)
        indices.append(mat)
    for row in rows: verts.extend(row)
    f(tuple(start+i for i in reversed(range(size))))
    for j in range(1,len(rows)):
        i=start+(j-1)*size
        for n in range(size):
            nxt=(n+1)%size
            f((i+n,i+nxt,i+nxt+size,i+n+size))
    f(tuple(start+(len(rows)-1)*size+i for i in range(size)))
def finish(name):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    keys=list(dict.fromkeys(indices))
    for key in keys: mesh.materials.append(mats[key])
    for poly,key in zip(mesh.polygons,indices): poly.material_index=keys.index(key)
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    assert all(e.is_manifold for e in bm.edges), name
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    collection.objects.link(obj)
    verts.clear();faces.clear();indices.clear()
    return obj
def box(x,y,z,w,d,h,m):
    extrusion([[(x+u*w/2,y+v*d/2,z+h*t/2) for u,v in ((1,1),(-1,1),(-1,-1),(1,-1))] for t in (-1,1)],m)
def beam(a,b,r,m,n=10,end=None):
    axis=(Vector(b)-Vector(a)).normalized()
    i=axis.orthogonal().normalized()
    j=axis.cross(i)
    extrusion([[tuple(Vector(origin)+rad*(i*cos(t*2*pi/n)+j*sin(t*2*pi/n))) for t in range(n)] for origin,rad in [(a,r),(b,end or r)]],m)
def cylinder(x,y,low,high,r,m,n=10):
    beam((x,y,low),(x,y,high),r,m,n)
def samples(a,b,n): return [a+(b-a)*i/n for i in range(n+1)]

layer('01 叠石台基')
box(0,-.10,.080,13.86,5.15,.16,base)
box(0,-.10,.192,14.03,5.27,.114,stone)
box(0,-.10,.257,13.95,5.23,.025,base)
for side in (-1,1):
    for i in range(12):
        box((i-5.5)*1.16,-.1+side*2.86,.068,1.15,.499,.136,stone)
        box((i-5.5)*1.16,-.1+side*2.99,.148,1.15,.229,.03,limestone)
    box(side*7.147,-.1,.073,.337,5.18,.146,stone)
finish('叠石台阶与阴缝')
for i in range(16):
    for j in range(6):
        box((i-7.5)*.885,(j-2.5)*.895-.1,.289,.877,.886,.062,highlight if (i+2*j)%7==2 else limestone)
finish('铺地 · 独立板块')

# A warped eave spline rises at the outer corners. The canopy is asymmetric to the river.
def yedge(x,t):
    r=x/7.37
    return -.12*r*r+.09*sin(r*pi)+(3.036+.268*r*r)*t
def height(x,y):
    u,v=x/7.37,y/3.32
    return 3.904+1.42*u*u+.289*u+.37*v+.497*v*v+.214*u*v+.115*sin(u*4.3+.1)
def cross_sweep(t0,t1,drop,thickness,m,n=36):
    sections=[]
    for x in samples(-7.37,7.37,n):
        a,b=yedge(x,t0),yedge(x,t1)
        sections.append([(x,y,height(x,y)+drop+h) for y,h in ((a,0),(b,0),(b,thickness),(a,thickness))])
    extrusion(sections,m)
def rib(x,width,drop,thick,m,n=10):
    extrusion([[(u,yedge(u,t),height(u,yedge(u,t))+drop+h)
      for u,h in ((x-width/2,0),(x+width/2,0),(x+width/2,thick),(x-width/2,thick))] for t in samples(-1,1,n)],m)
layer('02 曲面屋顶与檐口')
for i in range(10):
    cross_sweep(-1+i*.2,-1+(i+1)*.2,0,.175,roof)
finish('双曲金属屋面')
for i in range(25):
    rib(-7.322+i*14.644/24,.047,.169,.049,seam)
finish('立边咬合 · 纵向分缝')
for side in (-1,1):
    cross_sweep(side*.995,side*1.009,-.061,.248,steel)
    cross_sweep(side*1.009,side*1.014,.108,.052,brass)
    cross_sweep(side*1.009,side*1.012,-.047,.044,cedar)
    rib(side*7.369,.115,-.183,.358,steel)
    rib(side*7.422,.033,.089,.053,brass)
finish('深挑檐 · 水切与铜包边')
layer('03 雪松格栅与层压木梁')
for j in range(49):
    x=-7.184+.2993*j
    rib(x,.165,-.154,.176,(light,cedar,cedar,oak,cedar)[j%5],10)
finish('雪松肋条 · 49 根')
for side in (-1,1):
    t=.463*side
    cross_sweep(t-.041,t+.041,-.341,.214,oak)
    cross_sweep(t-.032,t+.032,-.358,.023,brass)
    finish('临水主梁' if side>0 else '背水主梁')

layer('04 分叉钢柱')
for x in [-4.62,4.62]:
    for sign in (-1,1):
        # The centre of the back is left open for the moon window.
        y=yedge(x,.46*sign)
        box(x,y,.427,.68,.68,.217,stone)
        box(x,y,.561,.51,.51,.064,steel)
        cylinder(x,y,.585,.71,.211,brass,12)
        for dx in [-.188,.188]:
            for dy in [-.188,.188]: cylinder(x+dx,y+dy,.581,.627,.038,brass,6)
        beam((x,y,.622),(x,y,2.591),.169,steel,12,.126)
        cylinder(x,y,2.489,2.616,.16,brass)
        for dx in [-1.41,1.41]:
            u=x+dx
            v=yedge(u,.463*sign)
            h=height(u,v)-.361
            beam((x,y,2.498),(u,v,h),.132,steel,10,.085)
            box(u,v,h-.028,.34,.287,.114,steel)
            box(u,v,h-.09,.205,.216,.043,brass)
        finish('双枝侧柱 · '+('前' if sign==1 else '后')+('东' if x>0 else '西'))

layer('05 月洞木屏')
window_z,r=1.993,1.351
for j in range(-29,30):
    x=j*.196
    y=-2.249+.0157*x*x
    h=height(x,y)-.136
    m=(oak,cedar,light,cedar)[j%4]
    segments=[(.37,h)]
    if abs(x)<r+.06:
        half=sqrt(max(.0001,r*r-max(0,abs(x)-.04)**2))
        segments=[(.37,window_z-half),(window_z+half,h)]
    for a,b in segments:
        if b-a>.025: box(x,y,(a+b)/2,.095,.138,b-a,m)
finish('渐弧背屏 · 月洞留空')
for a,b,m,hw in ((1.266,1.378,oak,.153),(1.366,1.411,brass,.166)):
    extrusion([[(rad*cos(t),-2.232+d,window_z+rad*sin(t)) for rad,d in ((a,-hw),(b,-hw),(b,hw),(a,hw))] for t in samples(0,2*pi,64)],m)
for i in range(2):
    extrusion([[(x,-2.249+.0157*x*x+d,.371+h) for d,h in [(-.101,0),(.101,0),(.101,.093),(-.101,.093)]] for x in samples(0,(-1 if i else 1)*5.79,16)],steel)
finish('月洞铜框与踢脚')

layer('06 临水背凳与灯具')
for s in [-1,1]:
    x=2.891*s
    for u in [-1.08,0,1.08]:
        box(x+u,-.629,.519,.084,.51,.398,steel)
        box(x+u,-.629,.699,.117,.585,.078,steel)
        beam((x+u,-.859,.631),(x+u,-.961,1.334),.045,steel,6)
    for j in range(5): box(x,-.838+j*.111,.765,2.861,.096,.068,cedar if j%2 else light)
    for j in range(4): box(x,-.84-j*.018,.899+j*.116,2.861,.066,.102,light if j==3 else cedar)
    for u in [-1.29,1.29]:
        box(x+u,-.558,.882,.053,.065,.21,steel)
        box(x+u,-.661,.993,.074,.438,.049,oak)
    finish('临水背凳 · '+('东' if s>0 else '西'))
for x in [-2.63,0,2.63]:
    y=.319
    z=2.781+.14*cos(x*1.8)
    cylinder(x,y,z+.32,height(x,y)-.04,.017,steel,6)
    cylinder(x,y,z-.218,z+.22,.159,opal,16)
    for d in [-.234,.234]:
        cylinder(x,y,z+d-.021,z+d+.021,.172,brass,16)
    cylinder(x,y,z+.254,z+.322,.061,steel)
finish('垂灯 · 三盏')

# Keep the architectural file editable, metric and free of unrelated scene objects.
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        view=area.spaces.active
        view.region_3d.view_distance=20
        view.region_3d.view_location=(0,0,2.32)
        view.region_3d.view_rotation=Vector((-6,-14,-5)).to_track_quat('-Z','Y')
        view.shading.color_type='MATERIAL'
        view.overlay.show_floor=False
        view.overlay.show_axis_x=False
        view.overlay.show_axis_y=False
        view.shading.show_cavity=True
bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=str(MODELS/'pavilion.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(MODELS/'pavilion.glb'),export_format='GLB',export_yup=True,export_animations=False)

# Reuse Blender's actual triangulation and evaluated materials in the browser asset.
P=[]; T=[]
depsgraph=bpy.context.evaluated_depsgraph_get()
for obj in scene.objects:
    if obj.type!='MESH' or obj.hide_render:continue
    ob=obj.evaluated_get(depsgraph)
    me=ob.to_mesh()
    me.calc_loop_triangles()
    start=len(P)
    for vertex in me.vertices:
        x,y,z=ob.matrix_world @ vertex.co
        P.append([round(t,4) for t in (x,z,-y)])
    for tri in me.loop_triangles:
        ids=[start+i for i in tri.vertices]
        a,b,c=[Vector(P[i]) for i in ids]
        assert (b-a).cross(c-a).length>1e-8
        T.extend([*ids,me.materials[tri.material_index]['sRGB']])
    ob.to_mesh_clear()
lo=list(map(min,zip(*P)));hi=list(map(max,zip(*P)))
print('Bounds:',lo,hi,'Triangles:',len(T)//4)
assert lo[0]>=-7.5 and hi[0]<=7.5 and lo[1]>=0 and 4<hi[1]<=7 and lo[2]>=-3.5 and hi[2]<=3.5
assert len(T)//4<20000
js='// Generated by tools/pavilion.py from saved Blender mesh geometry, metres.\nexport function pavilion(k){\n'
js+='const p='+json.dumps(P,separators=(',',':'))+'\n'
js+='const t='+json.dumps(T,separators=(',',':'))+'\n'
js+='for(let j=0;j<t.length;j+=4) k.tri(p[t[j]],p[t[j+1]],p[t[j+2]],t[j+3])\n}\n'
assert len(js)<2500000
(ROOT/'src'/'pavilion.mjs').write_text(js)
