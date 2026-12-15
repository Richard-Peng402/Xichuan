"""Native, editable editions. Run Blender with --python-exit-code 1 --python tools/blender/editions.py -- [edition ...]."""
import bpy,sys,json,math,re,gc,time
import numpy as np
from pathlib import Path
from mathutils import Quaternion,Vector
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
from finishes import library,daylight
from edition_mesh import Packed,xyz,rotate
TOP=HERE.parents[1];OUT=TOP/'models/playable'
CATALOG={e['name']:e for e in json.loads((OUT/'library.json').read_text('utf8'))}
LABELS=dict(terrain='01 · 山地与河岸',water='02 · 水域',roads='03 · 道路、站台与桥梁',public='04 · 庭院、广场和步道',buildings='05 · 建筑',plants='06 · 庭院树和行道树',wild='07 · 自然植被与山石',cars='08 · 交通工具',glass='09 · 温室玻璃',stock='10 · 成品装卸')
TITLES={'hall':'市政厅研究','architecture':'建筑与产业图集','infrastructure':'路桥与交通','qinglu':'青麓 · 双岸城区','riverside':'栖川 · 滨水街区'}
TITLES.update({k:CATALOG[k]['title'] for k in ['delta','fjord','bay','south','guanlan','port','chengpu','changqing','tingzhou','xipu','assembly']})
SPECIES=['榉树','香樟','乌桕','银杏','朴树','塔柏','山地云杉','冷杉','野生阔叶林','河岸桤木','砾石','露头']
SPECIES += [None]*7+['行道'+k for k in SPECIES[:6]]
MARGINS=dict(rush='香蒲',sedge='薹草',marram='滨草',shingle='河滩砾石',aster='盐生小花',driftwood='潮痕漂木',shells='贝壳与石英')

def group(label,parent):
    col=bpy.data.collections.new(label)
    parent.children.link(col)
    return col

def obj(label,data,collection,pos=(0,0,0)):
    ob=bpy.data.objects.new(label,data);collection.objects.link(ob)
    ob.location=pos
    return ob

def leaf_library():
    with bpy.data.libraries.load(str(OUT/'nature.blend'),link=False) as (source,dest):
        dest.meshes=[k for k in source.meshes if k.endswith(' · 叶片')]
    leaves={m.name.split(' · ')[0]:m for m in dest.meshes}
    assert len(leaves)==16
    for m in leaves.values():
        for node in m.materials[0].node_tree.nodes:
            if node.type=='TEX_IMAGE':
                assert node.image.packed_file,'Missing packed foliage'
                node.image.filepath_raw='//textures/'+Path(node.image.filepath_raw).name
    return leaves

def set_dial(hand,d,scene):
    hand.rotation_mode='AXIS_ANGLE'
    hand.rotation_axis_angle=(0,-d['s'],d['c'],0)
    key='clock_minutes'
    if key not in scene:
        scene[key]=608.0
        scene.id_properties_ui(key).update(min=0,max=1440,description='本地时刻，单位为当天零时起的分钟数')
    driver=hand.driver_add('rotation_axis_angle',0).driver
    var=driver.variables.new();var.name='minute';var.type='SINGLE_PROP'
    var.targets[0].id_type='SCENE';var.targets[0].id=scene;var.targets[0].data_path='["clock_minutes"]'
    driver.expression='minute * %.16f - (%.16f)'%(math.tau/d['period'],d['initial'])

def nature_type(name):
    match=re.search(r'^(?:Species |Vegetation \w+ )(\d+)$',name)
    if match:return SPECIES[int(match.group(1))]
    if name.startswith('Water margin'):return MARGINS[name.split()[-1]]
    return None

class Edition:
    def __init__(self,key):
        self.key=key
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.context.preferences.filepaths.save_version=0
        self.scene=scene=bpy.context.scene
        scene.name=TITLES[key]
        self.home=scene.collection
        self.setup=group('00 · 灯光与镜头',self.home)
        self.lib=None
        sun=daylight(scene)
        ob=obj('阳光',sun,self.setup,(-137,-178,238))
        ob.rotation_euler=(-ob.location).to_track_quat('-Z','Y').to_euler()
        self.mat=library()
        self.leaves=leaf_library()
        self.lenses=[]
        self.templates={}
        self.saved=0
        self.count=0
        self.stands={}
        self.is_gallery=key=='architecture'
        if self.is_gallery:
            self.masters=group('90 · 建筑原型（编辑时启用）',self.home)
            self.instances=group('01 · 图集展位',self.home)
    def camera(self,label,eye,target,mm=38):
        lens=bpy.data.cameras.new(label)
        lens.lens=mm;lens.clip_end=6500;lens.clip_start=.12
        node=obj(label,lens,self.setup,xyz(eye))
        axis=Vector(xyz(target))-node.location
        node.rotation_euler=axis.to_track_quat('-Z','Y').to_euler()
        self.lenses.append((node,axis.length,xyz(target)))
        self.scene.timeline_markers.new(label,frame=len(self.lenses)).camera=node
        return node
    def fit(self,lens,collections,margin=.88):
        # Match the full silhouette, including the pointed finial, solar
        # panel racks, neighbouring wings, tree canopies and plaza corners.
        bpy.context.view_layer.update()
        points=[]
        for col in collections:
            for o in col.all_objects:
                if o.type=='MESH':
                    points.extend(o.matrix_world@Vector(v) for v in o.bound_box)
        points=np.asarray(points,dtype=np.float64)
        lo=np.min(points,axis=0);hi=np.max(points,axis=0)
        centre=Vector((lo+hi)*.5)
        trans=lens.rotation_euler.to_matrix()
        frame=np.einsum('ij,jk->ik',points-(lo+hi)*.5,np.asarray(trans))
        assert np.isfinite(frame).all()
        x,y,z=frame.T
        factor=lens.data.lens/18.
        aspect=self.scene.render.resolution_x/self.scene.render.resolution_y
        distance=max(max(z+np.abs(x)*factor/margin),max(z+np.abs(y)*factor*aspect/margin))
        lens.location=centre+trans@Vector((0,0,distance))
        # Optical shift keeps front eaves and the rear roof equally clear.
        for i,c in enumerate([x,y]):
            extent=.5*factor*c/(distance-z)
            shift=(extent.max()+extent.min())*.5
            if i:lens.data.shift_y=shift
            else:lens.data.shift_x=shift
        lens['fit_margin']=margin
        if self.lenses[0][0]==lens:self.lenses[0]=(lens,distance,tuple(centre))
    def mount(self,col,position,frame):
        display=obj('展位 %02d · '%frame+col.name,None,self.instances,position)
        display.instance_type='COLLECTION';display.instance_collection=col
        display.empty_display_size=1.84
        display['catalog_index']=frame
        for prop in ['hide_viewport','hide_render']:
            drv=display.driver_add(prop).driver
            drv.expression='frame > 1 and frame != '+str(frame)
        self.stands[col.name]=display
    def template(self,title,me):
        if not self.lib:
            self.lib=group('90 · 散布原型（隐藏）',self.home)
            self.lib.hide_render=True;self.lib.hide_viewport=True
        if me not in self.templates:self.templates[me]=obj(title,me,self.lib)
        return self.templates[me]
    def scatter(self,label,me,poses,where,leaf):
        # All transforms remain editable as point attributes. Geometry Nodes
        # shares one mesh and material across thousands of roots. Render-only
        # leaf fans refine the forest without slowing the editing viewport.
        points=bpy.data.meshes.new('散布点 · '+label)
        points.vertices.add(len(poses))
        positions=np.asarray([xyz(p.get('translation',(0,0,0))) for p in poses],dtype='f4')
        angles=np.asarray([tuple(rotate(p).to_euler('XYZ')) for p in poses],dtype='f4')
        scales=np.asarray([p.get('scale',(1,1,1)) for p in poses],dtype='f4')
        points.vertices.foreach_set('co',positions.ravel())
        for key,arr in [('Orientation',angles),('Size',scales)]:
            a=points.attributes.new(key,'FLOAT_VECTOR','POINT')
            a.data.foreach_set('vector',arr.ravel())
        points.update()
        root=obj(label+' · '+str(len(poses))+' 处',points,where)
        root['count']=len(poses)
        tree=bpy.data.node_groups.new('栖川 · '+label,'GeometryNodeTree')
        root.modifiers.new('点位散布','NODES').node_group=tree
        tree.interface.new_socket(name='Geometry',in_out='INPUT',socket_type='NodeSocketGeometry')
        tree.interface.new_socket(name='Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
        link=tree.links.new
        def new(kind,x,y):
            q=tree.nodes.new(kind);q.location=(x,y);return q
        geometry=new('NodeGroupInput',-1060,330)
        result=new('NodeGroupOutput',432,330)
        merge=new('GeometryNodeJoinGeometry',214,330)
        link(merge.outputs[0],result.inputs[0])
        values=[]
        for j,k in enumerate(['Orientation','Size']):
            prop=new('GeometryNodeInputNamedAttribute',-938,-126-j*204)
            prop.data_type='FLOAT_VECTOR';prop.inputs['Name'].default_value=k
            values.append(prop.outputs['Attribute'])
        for j,mesh in enumerate([me,leaf] if leaf else [me]):
            source=new('GeometryNodeObjectInfo',-665,98-j*387)
            source.transform_space='ORIGINAL'
            source.inputs['Object'].default_value=self.template(label+(' · 叶片' if j else ''),mesh)
            place=new('GeometryNodeInstanceOnPoints',-256,330-j*352)
            link(geometry.outputs['Geometry'],place.inputs['Points'])
            link(source.outputs['Geometry'],place.inputs['Instance'])
            for name,val in zip(['Rotation','Scale'],values):link(val,place.inputs[name])
            if j:
                viewport=new('GeometryNodeIsViewport',-679,-623)
                render=new('FunctionNodeBooleanMath',-490,-523);render.operation='NOT'
                link(viewport.outputs[0],render.inputs[0]);link(render.outputs[0],place.inputs['Selection'])
            link(place.outputs[0],merge.inputs[0])
    def read(self,name,offset=(0,0,0),asset=False):
        src=Packed(OUT/(name+'.glb'),self.mat)
        title=CATALOG[name]['title'];pos=Vector(xyz(offset))
        col=group(title,self.masters if self.is_gallery else self.home)
        col['source']=name+'.glb';col.instance_offset=pos
        if asset:
            col.asset_mark()
            col.asset_data.author='栖川'
            col.asset_data.description=title+' · 米制建筑构件'
            for keyword in ['栖川',CATALOG[name]['group']]:col.asset_data.tags.new(keyword)
        for layer,models in src.groups():
            destination=col if asset else group(LABELS.get(layer,layer),col)
            for mid,poses in models.items():
                mesh,parts=src.convert(mid,layer)
                name_in_file=src.doc['meshes'][mid]['name']
                tree=nature_type(name_in_file)
                leaf=self.leaves.get(tree)
                self.count+=len(poses)
                if layer=='wild':
                    self.scatter(tree or name_in_file,mesh,poses,destination,leaf)
                    continue
                for p in poses:
                    at=pos+Vector(xyz(p.get('translation',(0,0,0))))
                    ob=obj(tree or p['name'],mesh,destination,at)
                    ob.rotation_mode='QUATERNION';ob.rotation_quaternion=rotate(p)
                    ob.scale=p.get('scale',(1,1,1))
                    if 'extras' in p and 'project' in p['extras']:ob['project']=p['extras']['project']
                    for plaque in src.signs(p):
                        sign=obj(plaque.name,plaque,destination)
                        sign.parent=ob
                        self.count+=1
                    if leaf:
                        canopy=obj(tree+' · 枝叶',leaf,destination)
                        canopy.parent=ob
                    for hand,d in parts:
                        piece=obj(hand.name,hand,destination,xyz(d['origin']))
                        piece.parent=ob
                        set_dial(piece,d,self.scene)
        self.saved+=src.saved
        return col
    def plinth(self,x,z,w,d,h1,h2):
        obdata=bpy.data.meshes.new('展台')
        corners=[(x+w*u,-z+d*v,h) for h in [h1,h2] for u,v in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]]
        faces=[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)]
        obdata.from_pydata(corners,[],faces);obdata.update();obdata.materials.append(self.mat['base'])
        platform=obj('中性底座',obdata,self.setup)
        rim=platform.modifiers.new('边沿','BEVEL')
        rim.width=.25;rim.segments=3
    def base(self,l,w,y=-.035):
        mesh=bpy.data.meshes.new('展板')
        mesh.from_pydata([(-l,-w,y),(l,-w,y),(l,w,y),(-l,w,y)],[],[(0,1,2,3)])
        mesh.materials.append(self.mat['base'])
        obj('展板 · 可隐藏',mesh,self.setup)
    def save(self):
        scene=self.scene;scene.frame_start=1;scene.frame_end=len(self.lenses)
        eye,dist,target=self.lenses[0]
        scene.camera=eye
        scene.frame_set(1)
        scene['placements']=self.count
        scene['compacted']=self.saved
        scene.render.filepath='//renders/'+self.key+'-'
        note=bpy.data.texts.new('栖川 · 使用说明.txt')
        note.write(TITLES[self.key]+'\n单位为米。按小键盘 0 进入相机。时间线每一帧均为独立机位。\n')
        for i,(cam,_,_) in enumerate(self.lenses):
            note.write('%d   %s\n'%(i+1,cam.name))
        if 'clock_minutes' in scene:note.write('\n场景属性的 clock_minutes 为当天零点起算的分钟数。时针与分针共用该值。\n')
        if any('signs' in me for me in bpy.data.meshes):
            note.write('标识随所属建筑或道路移动。切换材质预览或渲染可看到实际文字。电子屏为情景存档当时的状态。\\n')
        if self.lib:note.write('植被和岩石以几何节点散布。选择散布点并进入编辑模式可移动单株。林地近景叶片在渲染时显示。\n')
        if self.key=='architecture':
            note.write(f'第一帧显示图集。第 2 至 {len(self.lenses)} 帧各显示一个独立地块。各集合均为资产，原点在地块中心。\n')
            note.write('编辑原型时可启用 90 集合并单独显示对应子集合。01 集合的展位负责逐帧显示。\n')
            bpy.context.view_layer.layer_collection.children[self.masters.name].exclude=True
        for area in bpy.context.screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                r=space.region_3d;r.view_distance=dist*.88;r.view_location=target
                r.view_rotation=eye.rotation_euler.to_quaternion()
                space.clip_start=.12;space.clip_end=7000
                space.shading.type='SOLID';space.shading.color_type='VERTEX'
                space.shading.light='STUDIO'
                space.shading.show_cavity=True;space.shading.cavity_type='WORLD'
                space.overlay.show_overlays=False
                r.view_camera_zoom=11
                r.view_perspective='CAMERA'
        bpy.context.view_layer.update()
        scene.render.use_persistent_data=False
        print('Edition',self.key,'placements',self.count,'vertices merged or separated',self.saved,'objects',len(scene.objects),flush=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(self.key+'.blend')),compress=True)

def make(key):
    ed=Edition(key)
    cam=ed.camera
    if key=='hall':
        block=ed.read(key,asset=True);ed.base(3300,3300,-.046)
        ed.fit(cam('01 · 市政厅与前庭',(51,43,77),(0,9.6,-1),47),[block],.924)
        cam('02 · 柱廊与台阶',(-4.3,6,30),(0,6.53,7.9),28)
        cam('03 · 钟面和铜檐',(8,24,12),(0,20,-4.3),46)
        cam('04 · 中轴线',(0,10,64),(0,12,1),42)
    elif key=='qinglu':
        ed.read(key)
        cam('01 · 双岸城区',(160,205,178),(-182,3,-158),36)
        cam('02 · 栖川市政厅',(-321,29,6),(-360,12,-52),34)
        cam('03 · 双岸跨河通道',(-136,48,83),(-225,7,-32),44)
        cam('04 · 桐荫中心',(-60,35,-212),(-186,20,-251),38)
        cam('05 · 老厂区',(-282,29,-80),(-344,9,-140),32)
        cam('06 · 北区的露台',(-221,22,-296),(-260,17,-355),40)
        cam('07 · 东埠钢铁',(27,42,-194),(-40,8,-284),43)
        cam('08 · 洲上小学',(7,26,13),(-40,4,-50),43)
    elif key=='south':
        ed.read(key)
        cam('01 · 南城与洲岛',(268,116,-85),(105,13,201),34)
        cam('02 · 临江天际线',(325,68,88),(169,20,243),36)
        cam('03 · 华亭大桥与钟楼线',(137,37,21),(30,6,131),36)
        cam('04 · 南洲市政厅',(167,22,275),(180,12,205),42)
        cam('05 · 南洲学园',(260,28,319),(220,8,370),34)
        cam('06 · 东岬工业区',(367,31,-19),(409,6,85),35)
        cam('07 · 田园机械',(-15,42,310),(-73,6,377),36)
        cam('08 · 西陂农贸市场',(-154,8,344),(-140,3,322),29)
    elif key=='guanlan':
        ed.read(key)
        cam('01 · 观澜',(243,200,442),(86,0,107),37)
        cam('02 · 北谷城际货站',(163,15,-54),(130.3,5,-87),33)
        cam('03 · 杉林路的早班车',(141,6,-53),(136,4,-80),42)
        cam('04 · 云岭渡',(141,26,267),(125,1,155),35)
        cam('05 · 松岚公寓',(-9,33,219),(41,14,240),27)
        cam('06 · 东谷换乘站',(183,17,77),(226,6,100),32)
        cam('07 · 月台时钟',(137.56,4.6,-58),(137.55,5.12,-82),33)
    elif key=='port':
        ed.read(key)
        cam('01 · 岛上货运线',(39,143,148),(-195,1,-42),34)
        cam('02 · 洲上货站',(-132,17,-23),(-102,4.4,-52),25)
        cam('03 · 装车中的 2 号货台',(-109.4,2.8,-25),(-109.51,3.15,-46),44)
        cam('04 · 河湾轻工',(-286,29,-193),(-344,8,-141),35)
        cam('05 · 货客同线',(-195,36,35),(-296,8,-30),42)
    elif key=='assembly':
        ed.read(key)
        cam('01 · 市政厅与议事廊',(-306,38,12),(-359,10,-49),31)
        cam('02 · 进场',(-340.71,2.815,-24.32),(-340.71,4.85,-37.75),29)
        cam('03 · 中央过道',(-340.71,2.925,-32.86),(-340.71,2.80,-40.85),23)
        cam('04 · 第 21 席',(-341.56,2.68,-33.92),(-342.43,2.155,-35.75),24)
        cam('05 · 讲台与点票牌',(-340.71,2.885,-37.85),(-340.71,2.615,-41.55),22)
        cam('06 · 主席台',(-340.71,3.103,-41.40),(-340.71,2.245,-36.11),22)
        cam('07 · 庭院与山墙',(-312,19,-14),(-343,6.07,-39),34)
    elif key in ('tingzhou','xipu'):
        # Matched viewpoints let the player compare occupied homes, an
        # active work site and the actual handover with identical framing.
        ed.read(key)
        after=key=='xipu'
        cam('01 · 汀州两岸',(-300,135,-294),(-212,8,-66),31)
        cam('02 · 杏林与旧址' if after else '02 · 汀兰与杏林',(-146,41,-86),(-95,13,-14),30)
        cam('03 · 交地后' if after else '03 · 汀兰公寓',(-39,36,-59),(-101,16,1),31)
        cam('04 · 洲上渡口',(-222,39,-120),(-258,5,-60),33)
        cam('05 · 西浦交房' if after else '05 · 西浦在建',(-425,28,-13),(-380,9,-40),30)
        cam('06 · 住宅入口' if after else '06 · 在建楼层',(-348,11,-8),(-379,7,-41),29)
        cam('07 · 住宅前院' if after else '07 · 工地围挡',(-410,18,-5),(-380,8,-41),28)
    elif key=='chengpu':
        ed.read(key)
        cam('01 · 澄浦早高峰',(168,142,160),(-172,14,-136),35)
        cam('02 · 市政广场',(-203,29,-118),(-272,11,-160),31)
        cam('03 · 第三客运站',(-418,18,-204),(-370,12,-240),31)
        cam('04 · 检票口',(-395,10,-219),(-366,12,-222),32)
        cam('05 · 穿城而过',(7,38,91),(-75,8,-62),35)
        cam('06 · 洲上住宅',(-107,42,-79),(-17,10,-245),33)
        cam('07 · 江边高楼',(170,63,-186),(319,8,-411),42)
        cam('08 · 三岸相连',(-280,237,363),(116,12,-146),34)
    elif key=='changqing':
        ed.read(key)
        cam('01 · 常青海岸',(-412,194,14),(-20,18,-186),37)
        cam('02 · 颐养院与公寓',(-195,32,-204),(-236,11,-113),35)
        cam('03 · 前院',(-192,22,-161),(-241,9,-138),33)
        cam('04 · 门前商铺',(-123,16,-235),(-152,9,-179),37)
        cam('05 · 农场与海湾',(53,48,-274),(99,14,-156),36)
        cam('06 · 货站交割区',(36,15,-183),(18,10,-225),34)
        cam('07 · 岬湾全景',(-31,186,279),(-35,8,-184),40)
    elif key=='riverside':
        ed.read(key)
        cam('01 · 滨水街区',(155,146,304),(-24,6,10),34)
        cam('02 · 市议事厅',(-12,21,45),(-49.5,13.7,-19),37)
        cam('03 · 栖川大桥',(110,34,145),(0,4,101),40)
        cam('04 · 南岸观景亭',(40,6.6,134),(55,2.2,159.4),37)
        cam('05 · 河湾轻工',(105,41,-122),(52,4,-174),31)
    elif key in ('delta','bay','fjord'):
        ed.read(key)
        region=CATALOG[key]
        cam('01 · '+region['title'],region['eye'],region['target'],40)
        if key=='delta':
            cam('02 · 河口湿地',(33,29,82),(-25,-4,6),42)
            cam('03 · 河滩',(-5,.9,59),(5,-4,39),35)
        elif key=='bay':
            cam('02 · 海岬',(72,66,132),(-23,0,-125),38)
            cam('03 · 潮线',(-4,2,-70),(6,-5,-98),38)
        else:
            cam('02 · 峡湾',(74,66,44),(-35,15,-79),41)
            cam('03 · 崖岸',(19,6,32),(-23,1,60),33)
    elif key=='architecture':
        rows=[['hall','park','care','school','clinic','safety'],
              ['station','depot','basin','power','water','recycle'],
              ['station-plus','park-plus','basin-plus','power-plus','water-plus','recycle-plus'],
              ['school-plus','care-plus','clinic-plus','villa-0','villa-1','villa-2'],
              ['shop-0','shop-1','shop-2','shop-empty','residence-2','residence-0'],
              ['factory-steel','factory-auto','factory-farm','factory-food','factory-electronics','factory-machinery'],
              ['residence-1','office-0','office-1','office-2','depot-plus','hall-plus']]
        missing=set(e['name'] for e in CATALOG.values() if e['group'] in ['industry','civic','market'])
        locations=[]
        for j,row in enumerate(rows):
            for i,name in enumerate(row):
                missing.remove(name)
                x=(i+.5-len(row)*.5)*86;z=(3-j)*73
                block=ed.read(name,(x,0,z),True)
                ed.mount(block,xyz((x,0,z)),len(locations)+2)
                locations.append((name,x,z,block))
        assert not missing,missing
        ed.base(3800,3800)
        ed.fit(cam('01 · 建筑图集',(222,548,505),(0,5,0),42),[ed.masters],.95)
        for n,(name,x,z,block) in enumerate(locations):
            rec=CATALOG[name]
            height=rec.get('floors',0)*3.37
            dist=max(53 if name not in ('hall','hall-plus','school','school-plus','depot','depot-plus') else 76,height*1.71,102 if rec['group']=='industry' else 0)
            lens=cam('%02d · %s'%(n+2,rec['title']),(x+dist*.43,.485*dist+height*.21,z+dist*.83),(x,max(4,height*.45),z),61)
            ed.fit(lens,[block],.94)
    elif key=='infrastructure':
        network=ed.read('network',(220,0,165))
        sites=ed.read('sites',(-120,0,281),True)
        fleet=ed.read('fleet',(107,0,278),True)
        route=ed.read('works',(344,0,445))
        street=ed.read('road',(252,0,257),True)
        boulevard=ed.read('avenue',(252,0,375),True)
        works=ed.read('civil-works',(-158,0,502),True)
        for z in [257,375]:ed.plinth(252,z,138,106,-6.34,-.019)
        ed.plinth(-158,502,205,85,-6.34,-.018)
        ed.base(5600,5600,-6.32)
        ed.plinth(-120,281,276,204,-6.34,-.012)
        ed.plinth(103,262,56,62,-6.34,-.012)
        ed.fit(cam('01 · 路网与工地',(475,738,581),(0,6,54),47),[network,sites,fleet,route,street,boulevard,works],.91)
        cam('02 · 水陆换乘',(71,60,238),(-6,1,124),38)
        ed.fit(cam('03 · 公交车、货车与船舶',(149,46,308),(107,3,266),51),[fleet],.925)
        cam('04 · 车站与铁道',(-65,32,175),(-42,9,125),33)
        ed.fit(cam('05 · 塔吊与工地',(-27,186,414),(-120,12,281),73),[sites],.943)
        cam('06 · 桥墩与支架',(172,49,522),(115,2,421),34)
        ed.fit(cam('07 · 花园与调蓄池',(-141,132,678),(-158,0,502),76),[works],.935)
        ed.fit(cam('08 · 街道',(281,85,333),(252,0,257),61),[street],.90)
        ed.fit(cam('09 · 主干道',(281,81,449),(252,0,375),61),[boulevard],.90)
        cam('10 · 候车亭与斑马线',(279,15,391),(257,.4,375),33)
    else:raise ValueError(key)
    ed.save()

keys=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else list(TITLES)
for key in keys or TITLES:
    now=time.monotonic()
    make(key)
    print('Completed',key,round(time.monotonic()-now,2),'seconds',flush=True)
    gc.collect()
