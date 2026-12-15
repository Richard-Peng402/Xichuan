"""Assemble the metre-scale city as editable linked meshes in Blender 4.5."""
import bpy, json, struct, math, numpy as np, sys
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene.render.engine='CYCLES'
scene.cycles.samples=22
scene.cycles.max_bounces=5
scene.cycles.use_denoising=True
scene.render.resolution_x=1640
scene.render.resolution_y=1040
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.view_settings.exposure=-.18
world=bpy.data.worlds.new('栖川 · 天光')
scene.world=world
world.use_nodes=True
sky=world.node_tree.nodes.new('ShaderNodeTexSky')
sky.sky_type='NISHITA';sky.sun_elevation=math.radians(29);sky.sun_rotation=math.radians(226)
sky.sun_disc=False;sky.air_density=1.06;sky.dust_density=1.25
sky.location=(-530,300)
bg=world.node_tree.nodes.get('Background')
world.node_tree.links.new(sky.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=.205
def group(name):
    ob=bpy.data.collections.new(name)
    scene.collection.children.link(ob)
    return ob
setup=group('00 · 灯光和镜头')
sun=bpy.data.lights.new('傍晚日光',type='SUN')
sun.energy=3.45;sun.color=(1,.833,.65);sun.angle=math.radians(3.8)
obj=bpy.data.objects.new('日光',sun)
obj.location=(-135,-176,167)
obj.rotation_euler=(-obj.location).to_track_quat('-Z','Y').to_euler()
setup.objects.link(obj)
def mat(name,rough,bump,frequency,metal=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    graph=m.node_tree
    br=graph.nodes.get('Principled BSDF')
    br.inputs['Roughness'].default_value=rough
    br.inputs['Metallic'].default_value=metal
    vert=graph.nodes.new('ShaderNodeVertexColor')
    vert.layer_name='Albedo';vert.location=(-460,370)
    graph.links.new(vert.outputs['Color'],br.inputs['Base Color'])
    if bump:
        pos=graph.nodes.new('ShaderNodeTexCoord');pos.location=(-900,20)
        noise=graph.nodes.new('ShaderNodeTexNoise');noise.location=(-660,20)
        noise.inputs['Scale'].default_value=frequency
        noise.inputs['Detail'].default_value=5
        noise.inputs['Roughness'].default_value=.63
        graph.links.new(pos.outputs['Object'],noise.inputs['Vector'])
        n=graph.nodes.new('ShaderNodeBump');n.location=(-245,20)
        n.inputs['Strength'].default_value=.45
        n.inputs['Distance'].default_value=bump
        graph.links.new(noise.outputs['Fac'],n.inputs['Height']);graph.links.new(n.outputs[0],br.inputs['Normal'])
    return m
stone=mat('天然石材与砂浆',.74,.009,19)
road=mat('道路与街具',.78,.005,27)
hill=mat('山石与河床',.95,.36,1.55)
leaves=mat('植被',.93,.045,13)
glass=mat('蓝灰幕墙',.21,0,0,.34)
water=mat('江面与微波',.15,.10,1.65,.32)
# The local GLB writer emits tightly packed arrays with no additional extensions.
raw=(root/'models/riverside.glb').read_bytes()
length=struct.unpack_from('<I',raw,12)[0]
doc=json.loads(raw[20:20+length]);bits=memoryview(raw)[28+length:]
def read(idx):
    a=doc['accessors'][idx]
    b=doc['bufferViews'][a['bufferView']]
    dim={'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']]
    dtype={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]
    return np.frombuffer(bits,dtype,count=a['count']*dim,offset=b['byteOffset']).reshape((-1,dim))
cache={}
labels=dict(terrain='01 · 山地与河岸',water='02 · 水体',roads='03 · 路桥和站台',public='04 · 滨江步道与广场',buildings='05 · 城市建筑',plants='06 · 行道树',wild='07 · 林木和岩石',cars='08 · 车辆')
def convert(midx,layer):
    if midx in cache:return cache[midx]
    info=doc['meshes'][midx];name=info['name'];q=info['primitives'][0]
    a=q['attributes']
    xyz=read(a['POSITION'])[:,[0,2,1]].copy();xyz[:,1]*=-1
    color=read(a['COLOR_0']).astype(np.float32)/255
    ix=read(q['indices']).astype(np.int32).reshape((-1,3))
    mesh=bpy.data.meshes.new(name)
    mesh.vertices.add(len(xyz));mesh.vertices.foreach_set('co',xyz.ravel())
    mesh.loops.add(ix.size);mesh.loops.foreach_set('vertex_index',ix.ravel())
    mesh.polygons.add(len(ix));mesh.polygons.foreach_set('loop_start',np.arange(len(ix),dtype=np.int32)*3)
    colors=mesh.color_attributes.new(name='Albedo',type='FLOAT_COLOR',domain='POINT')
    colors.data.foreach_set('color',color.ravel())
    mesh.materials.append({'wild':leaves,'plants':leaves,'water':water,'terrain':hill,'roads':road}.get(layer,stone))
    if layer=='buildings':
        mesh.materials.append(glass)
        col=color[ix[:,0]]
        glazing=(col[:,2]>1.22*col[:,0])&(col[:,1]>1.09*col[:,0])&(col[:,2]>.08)&(col[:,2]<.42)
        mesh.polygons.foreach_set('material_index',glazing.astype(np.int32))
    if name=='Hills':mesh.polygons.foreach_set('use_smooth',np.ones(len(ix),dtype=bool))
    mesh.update(calc_edges=True)
    cache[midx]=mesh
    return mesh
for index in doc['scenes'][0]['nodes']:
    node=doc['nodes'][index];layer=node['name'];collection=group(labels[layer])
    for sub in node['children']:
        child=doc['nodes'][sub]
        mesh=convert(child['mesh'],layer)
        ob=bpy.data.objects.new(child['name'],mesh);collection.objects.link(ob)
        x,y,z=child.get('translation',[0,0,0])
        ob.location=(x,-z,y)
        if 'rotation' in child:
            q=child['rotation'];ob.rotation_euler.z=2*math.atan2(q[1],q[3])
        if 'scale' in child:ob.scale=child['scale']
# Leaf sprays are shared by all the instances of each streetside species.
def leafy_canopy(tree,idx):
    r=np.random.default_rng(547+idx)
    count=2380
    def norm(a):return a/np.maximum(1e-6,np.linalg.norm(a,axis=-1,keepdims=True))
    ray=norm(r.normal(size=(count,3)))
    slim=idx==5
    center=(0,0,6.22 if slim else 5.58)
    radii=(1.3,1.26,3.62) if slim else (2.81,2.81,2.88)
    wobble=np.sin(7*ray[:,0:1]+11*ray[:,1:2])*np.cos(ray[:,2:3]*8)*.087
    p=ray*(r.uniform(.76,1.095,(count,1))+wobble)*radii+center
    axis=norm(r.normal(size=(count,3))+ray*.34)
    axis[:,2]*=.58
    w=norm(np.cross(axis,r.normal(size=(count,3))))*r.uniform(.033,.086,(count,1))
    d=axis*r.uniform(.08,.222,(count,1))
    new=np.stack([p-d,p+w,p+d,p-w],axis=1).reshape((-1,3))
    hue=np.array([[.19,.34,.078],[.245,.338,.08],[.125,.293,.086],[.275,.40,.09],[.291,.432,.065],[.096,.246,.103]])[idx]
    rgb=(r.uniform(.55,1.4,(count,1))+.26*ray[:,2:3])*hue
    rgba=np.repeat(np.column_stack((rgb,np.ones(count))),4,axis=0)
    nv,nt,nf=len(tree.vertices),len(tree.loops),len(tree.polygons)
    vs=np.empty((nv,3),dtype='f');tree.vertices.foreach_get('co',vs.ravel())
    colors=np.empty((nv,4),dtype='f');tree.color_attributes['Albedo'].data.foreach_get('color',colors.ravel())
    loops=np.empty(nt,dtype='i');tree.loops.foreach_get('vertex_index',loops)
    tree.clear_geometry()
    tree.vertices.add(nv+4*count);tree.vertices.foreach_set('co',np.vstack((vs,new)).astype('f').ravel())
    tree.loops.add(nt+4*count);tree.loops.foreach_set('vertex_index',np.concatenate([loops,np.arange(nv,nv+4*count,dtype='i')]))
    tree.polygons.add(nf+count);tree.polygons.foreach_set('loop_start',np.concatenate((np.arange(nf)*3,nt+np.arange(count)*4)).astype('i'))
    if not tree.color_attributes.get('Albedo'):tree.color_attributes.new(name='Albedo',type='FLOAT_COLOR',domain='POINT')
    tree.color_attributes['Albedo'].data.foreach_set('color',np.vstack((colors,rgba)).astype('f').ravel())
    tree.update(calc_edges=True)
for tree in cache.values():
    if tree.name in ['Species '+str(i) for i in range(6)]:leafy_canopy(tree,int(tree.name[-1]))

def camera(name,eye,aim,mm):
    c=bpy.data.cameras.new(name);c.lens=mm;c.clip_end=4600
    o=bpy.data.objects.new(name,c);setup.objects.link(o);o.location=eye
    o.rotation_euler=(Vector(aim)-Vector(eye)).to_track_quat('-Z','Y').to_euler()
    return o
overview=camera('镜头 1 · 栖川全景',(155,-304,146),(-24,-10,6),34)
hall=camera('镜头 2 · 市议事厅',(-12,-45,21),(-49.5,19,13.7),37)
shops=camera('镜头 3 · 沿街商铺',(115,-48,9),(143,-17,5),34)
bridge=camera('镜头 4 · 跨江桥',(110,-145,34),(0,-101,4),40)
pavilion=camera('镜头 5 · 汀弦',(40,-134,6.6),(55,-159.4,2.2),37)
factory=camera('镜头 6 · 河湾轻工',(105,122,41),(52,174,4),31)
station=camera('镜头 7 · 南岸住宅站',(-25,-157,12.1),(-46,-188,3.8),33)
scene.camera=overview
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active;v.clip_end=4000
            v.shading.color_type='VERTEX';v.shading.light='STUDIO';v.shading.show_cavity=True
            v.region_3d.view_distance=432;v.region_3d.view_perspective='CAMERA'
            v.overlay.show_overlays=False
bpy.context.view_layer.update()
print('BASE_SCENE',len(cache),'meshes',len(scene.objects),'objects')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'models/riverside.blend'),compress=True)
if '--render-study' in sys.argv or '--render-factory' in sys.argv:
    try:
        pref=bpy.context.preferences.addons['cycles'].preferences
        pref.compute_device_type='METAL';pref.get_devices()
        scene.cycles.device='GPU' if any(d.type=='METAL' and d.use for d in pref.devices) else 'CPU'
    except Exception: scene.cycles.device='CPU'
    for flag,lens,filename in [('--render-study',hall,'blender-hall'),('--render-factory',factory,'blender-factory')]:
        if flag in sys.argv:
            scene.camera=lens
            scene.render.filepath=str(root/'previews'/(filename+'.png'))
            bpy.ops.render.render(write_still=True)
