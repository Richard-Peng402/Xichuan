"""Model canopy, needles, clustered leaves and rocks in Blender.
Each near branch is a folded surface with an alpha mask rendered from
actual leaf geometry. The billows and boulders use an indexed mesh even
when viewed above the horizon. The game has no camera-facing billboards.
"""
import bpy,bmesh,numpy as np,sys,math,random,json,base64
from mathutils import Vector
from math import tau,pi,sin,cos
from pathlib import Path

TOP=Path(__file__).resolve().parents[2]
OUT=TOP/'models/playable'
OUT.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene.render.engine='CYCLES'
scene.cycles.samples=3
scene.cycles.use_denoising=False
scene.render.film_transparent=True
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.file_format='PNG'
scene.render.resolution_percentage=100
scene.render.resolution_x=256
scene.render.resolution_y=256
scene.view_settings.view_transform='Standard'
def collection(name):
    c=bpy.data.collections.new(name)
    scene.collection.children.link(c)
    return c
master=collection('00 · 树枝细部 · 纹理母版')
street=collection('01 · 庭院乔木')
pruned=collection('06 · 行道树 · 抬冠与根颈')
woods=collection('02 · 山地乔木')
rocks=collection('03 · 河床与山坡岩石')
strand=collection('04 · 滨水生态')
photo=collection('05 · 镜头与阳光')
def newobj(name,m,coll,xyz):
    o=bpy.data.objects.new(name,m);coll.objects.link(o);o.location=xyz
    return o
def convert(rgb):
    return np.where(rgb<.04045,rgb/12.92,((rgb+.055)/1.055)**2.4)
def tint(code,gain=1.):
    col=np.array([code>>16,(code>>8)&255,code&255],dtype=float)
    return np.rint(np.clip(col*gain,0,255)).astype(int).tolist()
def newmesh(title,v,t,c,mat,smooth=True,uv=None):
    me=bpy.data.meshes.new(title);me.from_pydata(v,[],t)
    me.update();assert not me.validate(verbose=True),title
    col=me.color_attributes.new(name='Albedo',type='FLOAT_COLOR',domain='POINT')
    rgba=np.ones((len(c),4),dtype='f4');rgba[:,:3]=convert(np.asarray(c)/255)
    col.data.foreach_set('color',rgba.ravel())
    me.materials.append(mat)
    if smooth:me.polygons.foreach_set('use_smooth',np.ones(len(t),dtype=bool))
    if uv:
        layer=me.uv_layers.new(name='Twig')
        for l in me.loops:layer.data[l.index].uv=uv[l.vertex_index]
    return me

def shader(label,emission=False,tex=None):
    m=bpy.data.materials.new(label);m.use_nodes=True
    tree=m.node_tree;link=tree.links.new
    tree.nodes.clear();node=tree.nodes.new
    dest=node('ShaderNodeOutputMaterial')
    attr=node('ShaderNodeVertexColor');attr.layer_name='Albedo'
    if emission:
        bs=node('ShaderNodeEmission')
        link(attr.outputs[0],bs.inputs[0])
    else:
        bs=node('ShaderNodeBsdfPrincipled')
        bs.inputs['Roughness'].default_value=.82
        color=attr.outputs[0]
        if tex:
            sprite=node('ShaderNodeTexImage');sprite.image=tex
            mix=node('ShaderNodeMixRGB');mix.blend_type='MULTIPLY'
            mix.inputs[0].default_value=.81
            link(color,mix.inputs[1]);link(sprite.outputs['Color'],mix.inputs[2])
            link(sprite.outputs['Alpha'],bs.inputs['Alpha'])
            color=mix.outputs[0]
        link(color,bs.inputs['Base Color'])
    link(bs.outputs[0],dest.inputs['Surface'])
    return m
wood=shader('树干、冠心与岩石')
leaf=shader('枝叶透光图',emission=True)
cam=bpy.data.cameras.new('植被图谱')
eye=newobj('枝叶正投影',cam,photo,(0,0,3))
cam.type='ORTHO';cam.ortho_scale=2
scene.camera=eye

# Intersecting silhouettes would otherwise z-fight. The petiole and the left
# and right halves of the leaf have deterministic, separate offsets.
def branch(variant):
    pine=variant==2
    oak=variant==0
    r=random.Random(2107+149*variant).uniform
    v=[];faces=[];cols=[]
    def point(p,col):
        v.append(p);cols.append([int(col)]*3);return len(v)-1
    def edge(x,y,length,a,w0,w1,col):
        z=.000001*len(v)
        dx=sin(a)*length;dy=cos(a)*length
        poly=[]
        for sign,k,w in [(1,0,w0),(1,1,w1),(-1,1,w1),(-1,0,w0)]:
            poly.append(point((x+dx*k+cos(a)*sign*w,y+dy*k-sin(a)*sign*w,z),col))
        faces.append(poly)
    def blade(x,y,l,a,w):
        z=.000001*len(v)+.001
        brightness=r(182,250)
        def p(u,t,yaw,col):
            return point((x+sin(a)*l*t+cos(a)*u*w,y+cos(a)*l*t-sin(a)*u*w,z+yaw),col)
        origin=p(0,0,0,brightness*.66);tip=p(0,1,0,brightness)
        center=p(0,.47,.001,brightness*.88)
        for sign,light in [(1,.79),(-1,1)]:
            last=origin
            for fraction,width in ((.22,.62),(.56,1),(.79,.71)):
                side=p(sign*width,fraction,0,brightness*light*(.81+.19*fraction))
                faces.append((last,side,center));last=side
            faces.append((last,tip,center))
    def shoot(x,y,l,a,depth):
        edge(x,y,l,a,.0036+depth*.004,.0016+depth*.0005,162+depth*11)
        n=(13 if pine else 4) if depth else (19 if pine else 8)
        for i in range(n):
            u=.053+.915*(i+r(0,.47))/n
            px=x+sin(a)*l*u;py=y+cos(a)*l*u
            angle=a+(-1 if i%2 else 1)*r(.41,1.12)*(1-.17*u)
            if depth:
                shoot(px,py,l*(.52-.23*u)*r(.82,1.26),angle,depth-1)
            else:
                length=r(.085,.142) if pine else r(.075,.147) if oak else r(.105,.186)
                blade(px,py,length,angle,r(.009,.017) if pine else r(.024,.047) if oak else r(.016,.029))
    for i in range(-2,3):
        shoot(0,-.59 if not pine else -.78,((1.22 if not pine else 1.42)-.18*abs(i))*r(.93,1.03),i*(.32 if pine else .385),1 if pine else 2)
    obj=newobj(['悬铃木枝梢','狭长叶枝梢','云杉枝梢'][variant],newmesh('叶簇母版',v,faces,cols,leaf,False),master,(0,0,0))
    return obj

def encode(arr):return base64.b64encode(arr.tobytes()).decode('ascii')
masks=[];mats=[]
texture_dir=OUT/'textures'
texture_dir.mkdir(exist_ok=True)
for j in range(3):
    ob=branch(j)
    path=texture_dir/('leaves-%d.png'%j)
    scene.render.filepath=str(path)
    bpy.ops.render.render(write_still=True)
    tex=bpy.data.images.load(str(path))
    tex.name='枝梢 · %d'%(j+1)
    a=np.empty(256*256*4,dtype=np.float32)
    tex.pixels.foreach_get(a)
    payload=path.read_bytes()
    tex.filepath_raw='//textures/'+path.name
    tex.pack(data=payload,data_len=len(payload))
    plane=a.reshape(-1,4)
    # Store 4 bits of coverage and 4 of brightness. Tinted separately per tree.
    lum=np.rint(np.sqrt(plane[:,0].clip(0,1))*15).astype(np.uint8)
    alpha=np.rint(plane[:,3].clip(0,1)*15).astype(np.uint8)
    masks.append(encode(alpha*16+lum))
    mats.append(shader('叶簇 · %d'%(j+1),tex=tex))
    ob.hide_render=True;ob.location=(j*2.3-2.3,15,1)
    print('Mask',j,'density',round(float((alpha>7).mean()),3))
master.hide_viewport=True;master.hide_render=True
eye.hide_viewport=True
def pack(mesh,c,uv=None,normals=None):
    coords=np.array([v.co[:] for v in mesh.vertices],dtype='f4')
    normals=np.array(normals if normals is not None else [v.normal[:] for v in mesh.vertices],dtype='f4')
    assert np.min(np.linalg.norm(normals,axis=1))>.97
    def yup(a):
        b=a[:,[0,2,1]]
        b[:,2]*=-1
        return b
    v=np.rint(yup(coords)*2048).astype('<i2')
    n=np.rint(yup(normals)*32760).astype('<i2')
    t=np.array([tri.vertices[:] for tri in mesh.loop_triangles],dtype='<u2')
    result=[encode(v),encode(n),encode(np.array(c,dtype='u1')),encode(t)]
    if uv:result.append(encode(np.rint(np.array(uv)*254).astype('u1')))
    return result

Z=Vector((0,0,1))
def xy(a):return Vector((cos(a),sin(a),0))
def geometry(j,at,avenue=False):
    randomizer=random.Random(2197+779*j);r=randomizer.uniform
    v=[];t=[];c=[]
    def p(a,color):
        v.append(tuple(a));c.append(color);return len(v)-1
    def tube(start,end,r0,r1,m):
        axis=(end-start).normalized()
        side=axis.cross(Vector((0,1,0))).normalized()
        f=axis.cross(side)
        a=[];b=[]
        for i in range(m):
            x=tau*i/m
            u=side*cos(x)+f*sin(x)
            tone=r(.82,1.13)
            a.append(p(start+u*r0,tint(0x6f5036,tone*.81)))
            b.append(p(end+u*r1,tint(0x885c3c,tone)))
        for i in range(m):t.append((a[i-1],a[i],b[i],b[i-1]))
        t.append(tuple(reversed(a)));t.append(b)
    def mass(o,extent,col):
        b=bmesh.new();bmesh.ops.create_icosphere(b,subdivisions=1,radius=1)
        phi=r(0,tau)
        verts={}
        for q in b.verts:
            w=q.co
            u=Vector((w.x*cos(phi)-w.y*sin(phi),w.x*sin(phi)+w.y*cos(phi),w.z))
            ext=[x*y*r(.84,1.13) for x,y in zip(extent,u)]
            verts[q]=p(o+Vector(ext),tint(col,(.99+.22*w.z)*r(.91,1.06)))
        for face in b.faces:t.append([verts[k] for k in face.verts])
        b.free()
    if j>=12:
        # Strand plants have a ridged blade, a darker sheath and a separate
        # seed head. No mirrored coplanar surface is required.
        label=['香蒲','薹草','滨草','河滩砾石','盐生小花','潮痕漂木','贝壳与石英'][j-12]
        if j in (12,13,14,16):
            height={12:1.36,13:.78,14:.53,16:.38}[j]
            col={12:0x93a044,13:0x829338,14:0xb7ac57,16:0x749151}[j]
            for line in range(15 if j!=16 else 9):
                a=2.39996*line+r(-.14,.16);u=xy(a);w=xy(a+pi/2)
                d=r(.078,.38);o=u*d;h=height*r(.65,1.11)
                width=r(.017,.05);lean=(.17+1.46*d)*h
                def blade(x,y,gain):
                    tip=max(0,y)**2
                    point=o+u*(lean*tip+(.421 if not x else 0)*width)+w*x*width*(1-.513*y)+Z*y*h
                    return p(point,tint(col,gain*(1.134 if x==0 else 1)))
                root=[blade(x,-.31,.53) for x in [-1,0,1]]
                middle=[blade(x,.591,.94) for x in [-1,0,1]]
                tip=blade(0,r(.92,1.1),1.13)
                for i in [0,1]:
                    t.append((root[i],root[i+1],middle[i+1],middle[i]))
                    t.append((middle[i],middle[i+1],tip))
                if j==12 and line%7==0:
                    stem=o-Z*.18;neck=o+u*lean*.55+Z*(h+.14);end=neck+(neck-stem)*.186
                    tube(stem,neck,.015,.011,4)
                    tube(neck,end,.037,.029,5)
                    tube(end,end+Z*.083,.009,.004,3)
                if j==16 and line%2==0:
                    end=o+u*lean*.63+Z*(h+.086)
                    tube(o-Z*.12,end,.01,.007,3)
                    center=p(end,tint(0xe4a54a,1))
                    for k in range(5):
                        q=xy(k*tau/5);side=xy(k*tau/5+pi/2)
                        b=end+q*.029+Z*.008;light=tint(0xe0d3ff,r(.97,1.15))
                        t.append((center,p(b-side*.017,light),p(b+q*.017,light),p(b+side*.017,light)))
        elif j==17:
            start=Vector((-.971,.13,.116));crook=Vector((.36,-.11,.061));end=Vector((1.17,.047,.053))
            tube(start,crook,.147,.096,8);tube(crook,end,.099,.041,7)
            for origin,u,size in [(.75*start+.25*crook,Vector((.31,.61,.19)),.067),
                                  (crook,Vector((.51,-.34,.13)),.057),
                                  (.91*start+.09*crook,Vector((-.29,-.153,.271)),.076)]:
                tube(origin,origin+u,size,size*.34,6)
                fork=origin+u*.66
                tube(fork,fork+Vector((.12,.062,.11)),.032,.013,5)
            c=[[min(255,int(64+.729*v)) for v in rgb] for rgb in c]
        else:
            for i in range(6 if j==15 else 12):
                extent=.387 if i==0 else r(.051,.254)
                if j==18:extent*=.31
                pos=xy(i*2.399)*(.48*r(.35,1.3) if i else 0)
                col=([0x988876,0xb0aa94,0x897965,0xa09278] if j==15 else [0xcbb492,0xdeccaf,0x986e44,0xeee1c7])[i%4]
                mass(pos,(extent,extent*r(.47,.89),extent*r(.39,.64)),col)
        me=newmesh(label,v,t,c,wood)
        part=newobj(label,me,strand,at)
        part['strand']=j-12
        return pack(me,c),None
    label=['榉树','香樟','乌桕','银杏','朴树','塔柏','山地云杉','冷杉','野生阔叶林','河岸桤木','砾石','露头'][j]
    group=street if j<6 else woods if j<10 else rocks
    if avenue:
        label='行道'+label
        group=pruned
    pine=j in (6,7);tall=j==5
    code=[0x537a30,0x608339,0x437440,0x849733,0x809c43,0x467342,0x598053,0x396148,0x507b43,0x71904b,0x918d7a,0xa39883][j]
    if j>=10:
        # Three fractured shelves. Independently inclined planes intersect
        # the terrain, with a cool damp toe and a warm, weathered upper ledge.
        for x,y,s,h,n in [(0,0,.97,1,7),(.66,.18,.72,.61,6),(-.62,-.47,.61,.48,6)]:
            a=r(0,6)
            outline=[(cos(i*tau/n+a)*r(.84,1.28),sin(i*tau/n+a)*r(.74,1.15)) for i in range(n)]
            last=None
            for k,(z,width) in enumerate([(-.71,.71),(.12,1.0),(.72,.89),(1,.61)]):
                ring=[]
                for u,w in outline:
                    point=(x+s*width*(u-.21*z),y+s*width*w,h*(z+w*.11+u*.18+r(-.094,.094)))
                    ring.append(p(point,tint(code,r(.905,1.08)*[.57,.78,.97,1.094][k])))
                if last:
                    for l in range(n):t.append((last[l-1],last[l],ring[l],ring[l-1]))
                else:t.append(tuple(reversed(ring)))
                last=ring
            t.append(last)
    elif pine:
        tube(Vector((0,0,-1.05)),Z*9.8,.36,.085,6)
        for i in range(5):
            z=1.62+i*1.49;radius=2.46-i*.39
            ring=[]
            for k in range(16):
                a=tau*k/16+i*.997
                d=radius*(r(.94,1.11) if k%2 else r(.53,.74))
                pp=xy(a)*d+Z*(z+r(-.38,.42)+(.59 if not k%2 else 0))
                ring.append(p(pp,tint(code,r(.73,.97))))
            end=p(Z*(z+3.117)+Vector((.08,.14,0)),tint(code,1.22))
            for k in range(16):t.append((ring[k-1],ring[k],end))
    else:
        urban=j<6
        radius=1.05 if tall else 2.44 if urban else 3.17
        head=6.76 if tall else 5.9 if urban else 5.1
        top=9.61 if tall else 8.4 if urban else 7.98
        low=2.94 if urban else 1.63
        trunkheight=2.21 if urban else 1.97
        if avenue:
            # The smallest street instance scales to .713. Keep the first fork
            # above a pedestrian and open up the crown below the lower twigs.
            low=4.18;trunkheight=3.48
            head+=.79;top+=.77
        axis=Vector((r(-.088,.088),r(-.076,.076),trunkheight))
        if avenue:
            # Four irregular growth rings, with a flared root collar. Vary
            # each bark strip continuously from root to fork.
            rings=[]
            bark=[(.84+.19*cos(2.71*k+j),r(.84,1.09)) for k in range(14)]
            for level,width,light,flute in [(-.16,.42,.58,1),(.13,.334,.76,.8),(.71,.24,.92,.37),(trunkheight,.154,1.08,.16)]:
                ring=[]
                for k,(groove,hue) in enumerate(bark):
                    radial=xy(tau*k/14+.086*level)
                    point=axis*(level/trunkheight)+radial*width*(1+(groove-.82)*flute)
                    ring.append(p(point,tint([0x805e43,0x725441,0x847361,0x6b5a46,0x7b6a4a,0x7d6146][j],light*hue)))
                if rings:
                    for k in range(14):t.append((rings[-1][k-1],rings[-1][k],ring[k],ring[k-1]))
                rings.append(ring)
            t.extend([tuple(reversed(rings[0])),tuple(rings[-1])])
        else:tube(Vector((0,0,-.38 if urban else -.99)),axis,.249 if urban else .286,.156,8 if urban else 5)
        count=6 if urban else 3
        for i in range(count):
            direction=xy(i*2.399+r(-.31,.31))
            base=axis-Z*r(.01,.35)
            point=direction*radius*r(.37,.71)+Z*(low+(head-low)*r(.36,.91))
            if urban:
                crook=.54*base+.46*point-.12*direction
                tube(base,crook,.119,.083,5)
                tube(crook,point,.087,.037,4)
                tube(crook,crook+xy(i*2.399+.83)*radius*.376+Z*.99,.061,.023,4)
            else:tube(base,point,.121,.056,4)
            h=point.z-low
            scale=radius*(r(.36,.66) if urban else .636)
            mass(point,(scale,scale*.96,h+.21),code)
        u=.887*radius
        mass(Z*head,(u,u*.95,top-head),code)
    core=newmesh(label+' · 远景轮廓',v,t,c,wood,False if j>=10 else True)
    base=newobj(label,core,group,at)
    if j>=10:
        # Preserve fault ridges by splitting normals at the face corners.
        b=bmesh.new();b.from_mesh(core)
        bmesh.ops.triangulate(b,faces=list(b.faces))
        bmesh.ops.split_edges(b,edges=list(b.edges))
        b.to_mesh(core);b.free();core.update()
        cc=np.empty((len(core.vertices),4),dtype=np.float32)
        core.color_attributes.get('Albedo').data.foreach_get('color',cc.ravel())
        c=np.rint(255*np.where(cc[:,:3]<.0031308,cc[:,:3]*12.92,1.055*cc[:,:3]**(1/2.4)-.055)).clip(0,255)
    solid=pack(core,c)
    base['species']=j+19 if avenue else j
    if j>=10:return solid,None
    # Fold each radial branch plate around the midrib. UVs and normal cones
    # are authored in Blender and quantised, not re-randomised in Three.
    cuts=[];polys=[];tints=[];uv=[];normals=[]
    sprig=[0x79a445,0x90a74a,0x65985b,0xadb944,0xa8bf51,0x598f54,0x70975b,0x508061,0x6d9c49,0x97a94c][j]
    count=136 if pine else 148 if j<6 else 162
    for i in range(count):
        a=i*2.399963+r(-.26,.32)
        u=(i+.5)/count
        radial=xy(a);side=xy(a+pi/2)
        if pine:
            tier=i%5;v=(i//5+.5)/(count/5)
            h=2.051+1.486*tier+1.34*v
            d=(2.06-tier*.355)*(1-.43*v)*r(.88,1.16)
            span=(1.32-.13*tier)*r(.84,1.29)
            growth=Z*(.51+.93*u)+radial*(.96-.72*v)
            normal=(radial*.72+Z*.84).normalized()
            tone=.83+tier*.059+r(-.18,.15)
        else:
            h=low+.16+u*(top-low-.24)+r(-.41,.38)
            d=radius*(sin(pi*u)**.473)*r(.71,1.21)*(1+.091*cos(a*3+j)+.056*sin(a*5+.21*h))
            span=(.693 if tall else 1.144 if j<6 else 1.48)*r(.68,1.33)
            growth=Z*(u*1.597-.46+r(-.39,.5))+radial*r(.62,1.15)+side*r(-.3,.24)
            normal=(radial+Z*(1.97*u-.72+r(-.31,.31))).normalized()
            tone=.752+.404*u+r(-.14,.15)
        growth.normalize()
        side=(side+Z*r(-.56,.57)).normalized()
        origin=Z*h+radial*d
        start=len(cuts)
        for y in [-1,1]:
            for x in [-1,0,1]:
                point=origin+growth*y*span+side*x*span*.86+radial*span*(.156 if not x else -.046)
                if avenue and point.z<3.65:point.z=3.31+.34*math.exp((point.z-3.65)/.34)
                cuts.append(point)
                uv.append((.5+x*.5,.5+y*.5))
                normals.append((normal+side*x*.21).normalized())
                tints.append(tint(sprig,tone*(.83 if y<0 else 1.076)))
        for z in [start,start+1]:polys.append((z,z+1,z+4,z+3))
    kind=2 if pine else 1 if j in [2,4,5,9] else 0
    cover=newmesh(label+' · 叶片',cuts,polys,tints,mats[kind],True,uv)
    cover.normals_split_custom_set_from_vertices(normals)
    twig=newobj('枝叶 · '+str(j+19 if avenue else j),cover,group,(0,0,0))
    twig.parent=base
    return solid,[kind]+pack(cover,tints,uv,normals)

core=[];sprays=[]
for j in range(12):
    x=(j%6-2.5)*9
    tree,canopy=geometry(j,(x+(4 if j>=6 else 0),10 if 6<=j<10 else 0 if j<6 else -4,0))
    core.append(tree)
    if canopy:sprays.append(canopy)

for k in range(7):
    shore,_=geometry(k+12,((k-3)*3.5,-4,-.08))
    core.append(shore)
sprays.extend([None]*(len(core)-len(sprays)))
for j in range(6):
    tree,canopy=geometry(j,((j-2.5)*9,-11,0),True)
    core.append(tree);sprays.append(canopy)
with (TOP/'src/baked/plants.mjs').open('w',encoding='utf8') as f:
    f.write('// Geometry + leaf masks made with tools/blender/botany.py and saved in nature.blend.\n')
    for name,obj in [('crowns',core),('sprays',sprays),('leafMasks',masks)]:
        f.write('export const '+name+'='+json.dumps(obj,separators=(',',':'))+'\n')

scene.world=bpy.data.worlds.new('晴空')
scene.world.color=(.49,.65,.88)
scene.render.film_transparent=False
cam=bpy.data.cameras.new('苗圃总览')
cam.lens=55;cam.clip_end=1500
eye=newobj('苗圃相机',cam,photo,(19,-86,37))
eye.rotation_euler=(Vector((0,-.2,4.2))-eye.location).to_track_quat('-Z','Y').to_euler()
scene.camera=eye
sun=bpy.data.lights.new('日照','SUN');sun.energy=3.4;sun.angle=.095
light=newobj('日照',sun,photo,(-4,-4,12))
light.rotation_euler=(.533,-.41,.22)
scene.render.resolution_x=1800;scene.render.resolution_y=910
scene.cycles.samples=18;scene.cycles.use_denoising=True
scene.cycles.transparent_max_bounces=12
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
for a in bpy.context.screen.areas:
    if a.type=='VIEW_3D':
        a.spaces.active.region_3d.view_distance=48
        a.spaces.active.region_3d.view_location=(0,5,4)
        a.spaces.active.shading.color_type='VERTEX'
scene.render.filepath='//renders/nature-'
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'nature.blend'),compress=True)
print('Botanical models',len(core),'folded crowns',sum(v is not None for v in sprays))

