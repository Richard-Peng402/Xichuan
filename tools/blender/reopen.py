"""Open copies without sibling images or blends, verify all packed dependencies."""
import bpy,sys,math,shutil,tempfile,json
from pathlib import Path
top=Path(__file__).resolve().parents[2]
source=top/'models/playable'
manifest={m['name']:m for m in json.loads((source/'library.json').read_text('utf8'))}
files=sorted(source.glob('*.blend'))
names={p.stem for p in files}
assert {'south','guanlan','qinglu','riverside','hall','architecture','infrastructure','components','nature','geology','port','chengpu','changqing','tingzhou','xipu','assembly','fjord','bay','delta'}<=names,names
assets=sum(m['group'] in ['industry','civic','market'] for m in manifest.values())
atlas=json.loads((top/'src/baked/atlas.mjs').read_text('utf8').split('export const atlas=',1)[1])
def check_assets(first,count):
    scene=bpy.context.scene
    roots=[o for o in scene.objects if '建筑编号' in o]
    assert len(roots)==count
    assert {o['建筑编号'] for o in roots}==set(range(first,first+count))
    assert len([c for c in bpy.data.collections if c.asset_data])==count
    assert len(scene.timeline_markers)==count+1 and all(m.camera for m in scene.timeline_markers)
    for obj in roots:
        assert obj['几何版本'] in atlas,(obj.name,obj['几何版本'])
        assert any(c.type=='MESH' and len(c.data.polygons)>0 for c in obj.children),obj.name
    assert not bpy.data.libraries
    assert all(me.color_attributes.get('建筑色') for me in bpy.data.meshes)

assert '应急设施' in names
with tempfile.TemporaryDirectory() as isolated:
    for path in files:
        name=path.stem
        tmp=Path(isolated)/(name+'.blend')
        shutil.copyfile(path,tmp)
        bpy.ops.wm.open_mainfile(filepath=str(tmp),load_ui=False)
        scene=bpy.context.scene
        assert not bpy.data.libraries
        photos=0;arms=0;plates=0
        for image in bpy.data.images:
            if image.source!='FILE':continue
            assert image.packed_file and len(image.packed_files)==1,(name,image.filepath)
            assert image.filepath.startswith('//textures/') and image.packed_files[0].filepath==image.filepath
            w,h=image.size
            assert w*h*4==len(image.pixels)
            if 'signs-' in image.filepath:
                assert 64<=w<=4096 and 64<=h<=4096 and not (w&(w-1) or h&(h-1))
                plates+=1
            else:
                assert list(image.size)==[256,256]
                photos+=1
        if name=='应急设施':
            # The two asset collections use packed vertex colours only.
            check_assets(301,2)
        elif name not in ('components','geology'):assert photos
        if name=='geology':
            stone=[o for o in bpy.data.objects if o.asset_data]
            assert len(stone)==8
            assert all(o.data.color_attributes.get('Albedo') for o in stone)
        if name!='components':
            assert scene.camera,name
            for marker in scene.timeline_markers:
                scene.frame_set(marker.frame)
                assert scene.camera==marker.camera,(name,marker.frame)
                if name=='architecture':
                    displays=[o for o in scene.objects if 'catalog_index' in o]
                    assert len(displays)==assets
                    for o in displays:
                        hidden=marker.frame>1 and marker.frame!=o['catalog_index']
                        assert hidden==o.hide_render==o.hide_viewport,(marker.frame,o.name,hidden)
                    assert sum(o.is_instance for o in bpy.context.evaluated_depsgraph_get().object_instances)>0

            scene.frame_set(1)
        if name in manifest:assert scene['placements']==manifest[name]['placements'],name
        if name=='architecture':assert len([c for c in bpy.data.collections if c.asset_data])==assets
        if name=='hall':
            hands=[o for o in scene.objects if o.animation_data and o.animation_data.drivers]
            assert len(hands)==8
            values=[]
            for minute in (0.,15.,75.):
                scene['clock_minutes']=minute
                scene.update_tag()
                bpy.context.view_layer.update()
                values.append([o.evaluated_get(bpy.context.evaluated_depsgraph_get()).rotation_axis_angle[0] for o in hands])
            for k,ob in enumerate(hands):
                rate=math.tau/(720 if ob.name.startswith('时针') else 60)
                assert abs(values[2][k]-values[1][k]-60*rate)<1.e-5,(ob.name,values)
                assert abs(values[1][k]-values[0][k]-15*rate)<1.e-5
                arms+=1
        points=sum(len(o.data.vertices) for o in scene.objects if o.type=='MESH' and 'count' in o)
        if points:
            count=sum(1 for inst in bpy.context.evaluated_depsgraph_get().object_instances if inst.is_instance)
            assert count==points,(name,count,points)
        count_signs=sum(me.get('signs',0) for me in bpy.data.meshes)
        if name in manifest:assert count_signs==manifest[name].get('signs',0),(name,count_signs)
        if count_signs:assert plates
        for me in bpy.data.meshes:
            if 'signs' in me:
                assert len(me.uv_layers)==1 and len(me.vertices)==me['signs']*4
            assert len(me.vertices)>0 and not me.validate(clean_customdata=False),(name,me.name)
            if 'game_layer' in me:
                assert me.has_custom_normals and me.color_attributes.get('Albedo') and len(me.materials)>0,(name,me.name)
        print('OK',name,'meshes',len(bpy.data.meshes),'foliage',photos,'instances',points,'tested hands',arms,'signs',count_signs,flush=True)
    for i,theme in enumerate(['中式','欧式','复古','哥特','日式']):
        name=f'{i+1:02}-{theme}.blend'
        tmp=Path(isolated)/name
        shutil.copyfile(top/'models/collections'/name,tmp)
        bpy.ops.wm.open_mainfile(filepath=str(tmp),load_ui=False)
        check_assets(60*i+1,60)
        for me in bpy.data.meshes:
            assert len(me.vertices)>0 and not me.validate(clean_customdata=False),(name,me.name)
        print('OK',name,'assets',60,'meshes',len(bpy.data.meshes),flush=True)
