"""The daylight palette and PBR finishes for the native Blender editions."""
from math import radians
import bpy

def daylight(scene):
    scene.unit_settings.system='METRIC'
    scene.unit_settings.scale_length=1.0
    scene.render.engine='CYCLES'
    scene.cycles.samples=32
    scene.cycles.max_bounces=5
    scene.cycles.transparent_max_bounces=13
    scene.cycles.use_denoising=True
    scene.render.resolution_x=1920;scene.render.resolution_y=1180
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGB'
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.view_settings.exposure=-.15
    world=bpy.data.worlds.new('栖川 · 午前晴空')
    scene.world=world
    world.use_nodes=True
    sky=world.node_tree.nodes.new('ShaderNodeTexSky')
    sky.sky_type='NISHITA';sky.sun_elevation=radians(35);sky.sun_rotation=radians(230)
    sky.sun_disc=False;sky.air_density=1.07;sky.dust_density=1.49
    sky.location=(-520,300)
    bg=world.node_tree.nodes.get('Background')
    world.node_tree.links.new(sky.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=.222
    # Keep the sun/sky for diffuse and specular paths. Below the horizon
    # studio backgrounds blend to the same cool tone as the work surface.
    nt=world.node_tree
    mix=nt.nodes.new('ShaderNodeMixShader');mix.location=(270,240)
    camera=nt.nodes.new('ShaderNodeLightPath');camera.location=(-210,-109)
    tint=nt.nodes.new('ShaderNodeBackground');tint.location=(10,80)
    coord=nt.nodes.new('ShaderNodeTexCoord');coord.location=(-989,-213)
    height=nt.nodes.new('ShaderNodeSeparateXYZ');height.location=(-787,-219)
    haze=nt.nodes.new('ShaderNodeValToRGB');haze.location=(-579,-178)
    sky_ramp=haze.color_ramp
    sky_ramp.interpolation='EASE'
    sky_ramp.elements[0].color=(.537,1.04,1.732,1)
    sky_ramp.elements[1].color=(.034,.172,.749,1)
    sky_ramp.elements.new(.292).color=(.066,.41,1.37,1)
    nt.links.new(coord.outputs['Generated'],height.inputs[0])
    nt.links.new(height.outputs['Z'],haze.inputs[0])
    nt.links.new(haze.outputs[0],tint.inputs[0])
    nt.links.new(camera.outputs[0],mix.inputs[0])
    nt.links.new(bg.outputs[0],mix.inputs[1]);nt.links.new(tint.outputs[0],mix.inputs[2])
    out=nt.nodes.get('World Output');out.location=(495,240)
    nt.links.new(mix.outputs[0],out.inputs['Surface'])
    sun=bpy.data.lights.new('东南日光',type='SUN')
    sun.energy=3.46;sun.color=(1,.884,.734);sun.angle=radians(3.46)
    return sun

def finish(label,rough,distance=0,freq=8,metal=0,alpha=1,kind=None):
    mat=bpy.data.materials.new(label);mat.use_nodes=True
    graph=mat.node_tree
    link=graph.links.new
    def new(type,x,y):
        node=graph.nodes.new(type);node.location=(x,y);return node
    bs=graph.nodes.get('Principled BSDF');bs.location=(380,340)
    graph.nodes.get('Material Output').location=(730,320)
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Alpha'].default_value=alpha
    if kind=='pane':
        bs.inputs['Coat Weight'].default_value=.494
        bs.inputs['Coat Roughness'].default_value=.105
    if kind=='base':
        bs.inputs['Base Color'].default_value=(.53,.63,.586,1)
        mat.diffuse_color=(.53,.63,.586,1)
        return mat
    vert=new('ShaderNodeVertexColor',-640,390)
    vert.layer_name='Albedo'
    base=vert.outputs['Color']
    if distance:
        xyz=new('ShaderNodeTexCoord',-1030,40)
        noise=new('ShaderNodeTexNoise',-760,7)
        noise.inputs['Scale'].default_value=freq
        noise.inputs['Roughness'].default_value=.62
        noise.inputs['Detail'].default_value=4.0
        source=xyz.outputs['Object']
        if kind=='water':
            mult=new('ShaderNodeVectorMath',-991,-273)
            mult.operation='MULTIPLY';mult.inputs[1].default_value=(1.51,.622,1.03)
            link(source,mult.inputs[0]);source=mult.outputs[0]
        link(source,noise.inputs['Vector'])
        bump=new('ShaderNodeBump',104,-118)
        bump.inputs['Distance'].default_value=distance
        bump.inputs['Strength'].default_value=.35 if kind=='water' else .194
        link(noise.outputs['Fac'],bump.inputs['Height'])
        link(bump.outputs['Normal'],bs.inputs['Normal'])
        if kind in ('terrain','stone','water','road','plant'):
            ramp=new('ShaderNodeValToRGB',-526,27)
            ramp.color_ramp.elements[0].color=(.57,.53,.47,1)
            ramp.color_ramp.elements[1].color=(1.29,1.32,1.27,1)
            link(noise.outputs['Fac'],ramp.inputs[0])
            mod=new('ShaderNodeMixRGB',-164,396);mod.blend_type='MULTIPLY'
            mod.inputs[0].default_value=.9
            link(base,mod.inputs[1]);link(ramp.outputs[0],mod.inputs[2])
            base=mod.outputs[0]
        if kind in ('terrain','stone'):
            # A continuous, tilted field in metres, including instanced
            # rocks. Long ridges and fine chips have different wavelengths.
            position=new('ShaderNodeNewGeometry',-1510,-510)
            axes=new('ShaderNodeMapping',-1242,-562)
            axes.vector_type='POINT'
            axes.inputs['Scale'].default_value=(.72,1.61,4.93)
            axes.inputs['Rotation'].default_value=(.134,-.113,.391)
            link(position.outputs['Position'],axes.inputs['Vector'])
            strata=new('ShaderNodeTexNoise',-987,-614)
            strata.inputs['Scale'].default_value=.238
            strata.inputs['Detail'].default_value=6
            strata.inputs['Roughness'].default_value=.566
            strata.inputs['Distortion'].default_value=.46
            link(axes.outputs[0],strata.inputs['Vector'])
            tone=new('ShaderNodeValToRGB',-691,-464)
            ramps=tone.color_ramp
            ramps.elements[0].position=.296
            ramps.elements[0].color=(.476,.536,.512,1)
            ramps.elements[1].position=.718
            ramps.elements[1].color=(1.392,1.386,1.34,1)
            ramps.elements.new(.523).color=(1.,.979,.944,1)
            link(strata.outputs['Fac'],tone.inputs[0])
            stain=new('ShaderNodeMixRGB',128,416)
            stain.blend_type='MULTIPLY'
            stain.inputs[0].default_value=.817 if kind=='stone' else .508
            link(base,stain.inputs[1]);link(tone.outputs[0],stain.inputs[2])
            base=stain.outputs[0]
            flake=new('ShaderNodeBump',-221,-396)
            flake.inputs['Distance'].default_value=.328 if kind=='stone' else .188
            flake.inputs['Strength'].default_value=.44 if kind=='stone' else .34
            link(strata.outputs['Fac'],flake.inputs['Height'])
            link(flake.outputs['Normal'],bump.inputs['Normal'])
    link(base,bs.inputs['Base Color'])
    if kind=='water':
        bs.inputs['Coat Weight'].default_value=.46
        bs.inputs['Coat Roughness'].default_value=.122
        bs.inputs['IOR'].default_value=1.332
    if kind=='traffic':
        lamp=new('ShaderNodeVertexColor',-387,190)
        lamp.layer_name='Lamps'
        link(lamp.outputs['Color'],bs.inputs['Emission Color'])
        bs.inputs['Emission Strength'].default_value=1.1
    return mat

def library():
    return dict(
        terrain=finish('01 · 山地与河床',.928,.207,1.89,kind='terrain'),
        water=finish('02 · 河面与风浪',.169,.104,1.18,.192,kind='water'),
        rock=finish('03 · 页岩与砾石',.814,.112,5.14,kind='stone'),
        roads=finish('04 · 沥青与石铺面',.78,.023,14.8,kind='road'),
        public=finish('05 · 公共空间',.773,.015,9.4),
        buildings=finish('06 · 砖石墙面',.769,.017,10.05),
        pane=finish('07 · 天蓝窗玻璃',.165,metal=.42,kind='pane'),
        copper=finish('08 · 绿铜屋面',.518,.006,14.6,.271),
        gold=finish('09 · 黄铜',.388,metal=.58),
        glass=finish('10 · 农场温室玻璃',.112,metal=.119,alpha=.46,kind='pane'),
        plants=finish('11 · 树皮与林冠',.903,.034,14.8,kind='plant'),
        cars=finish('12 · 交通工具与照明',.347,metal=.141,kind='traffic'),
        stock=finish('13 · 货场周转箱',.61,.017,21.2),
        base=finish('14 · 展台底色',.94,kind='base'))
