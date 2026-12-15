"""Read the project's packed glTF buffers directly and keep custom split normals."""
import bpy,struct,json,tempfile,numpy as np
from pathlib import Path
from mathutils import Vector,Quaternion

def xyz(value):
    x,y,z=value
    return (x,-z,y)

def rotate(node):
    x,y,z,w=node.get('rotation',(0,0,0,1))
    return Quaternion((w,x,-z,y))

def up(a):
    b=a[:,[0,2,1]].copy()
    b[:,1]*=-1
    return b

class Packed:
    def __init__(self,path,mat):
        self.key=path.stem
        raw=path.read_bytes()
        magic,version,size,count=struct.unpack_from('<4I',raw)
        assert magic==0x46546c67 and version==2 and size==len(raw)
        self.doc=json.loads(raw[20:20+count])
        self.bits=memoryview(raw)[28+count:]
        self.cache={}
        self.mat=mat
        self.saved=0
    def read(self,index):
        a=self.doc['accessors'][index]
        b=self.doc['bufferViews'][a['bufferView']]
        dim={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
        dtype={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]
        return np.frombuffer(self.bits,dtype,count=a['count']*dim,offset=b['byteOffset']).reshape((-1,dim))
    def groups(self):
        for idx in self.doc['scenes'][0]['nodes']:
            n=self.doc['nodes'][idx]
            children={}
            for k in n['children']:
                q=self.doc['nodes'][k]
                children.setdefault(q['mesh'],[]).append(q)
            yield n['name'],children
    def sign_finish(self,primitive):
        if hasattr(self,'enamel'):return self.enamel
        surface=self.doc['materials'][primitive['material']]
        k=surface['pbrMetallicRoughness']['baseColorTexture']['index']
        image=self.doc['images'][self.doc['textures'][k]['source']]
        assert image['mimeType']=='image/png' and image['name']=='signs-'+self.key
        buf=self.doc['bufferViews'][image['bufferView']]
        start=buf['byteOffset']
        png=bytes(self.bits[start:start+buf['byteLength']])
        with tempfile.TemporaryDirectory() as d:
            path=Path(d)/('signs-'+self.key+'.png')
            path.write_bytes(png)
            atlas=bpy.data.images.load(str(path))
            assert min(atlas.size)>0
            atlas.filepath_raw='//textures/'+path.name
            atlas.pack(data=png,data_len=len(png))
        self.enamel=mat=bpy.data.materials.new('搪瓷与电子屏 · '+self.key)
        mat.use_nodes=True
        tree=mat.node_tree
        tex=tree.nodes.new('ShaderNodeTexImage')
        tex.image=atlas;tex.location=(-626,375)
        tex.extension='EXTEND'
        shader=tree.nodes.get('Principled BSDF')
        shader.inputs['Roughness'].default_value=.438
        shader.inputs['Emission Strength'].default_value=.286
        tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
        tree.links.new(tex.outputs['Color'],shader.inputs['Emission Color'])
        return mat
    def signs(self,node):
        for idx in node.get('children',[]):
            idx=self.doc['nodes'][idx]['mesh']
            part=self.doc['meshes'][idx]
            count=part['extras']['signs']
            prim=part['primitives'][0]
            a=prim['attributes']
            points=up(self.read(a['POSITION']))
            tris=self.read(prim['indices']).astype(np.int32).reshape((-1,3))
            normals=up(self.read(a['NORMAL']))
            uv=self.read(a['TEXCOORD_0']).copy()
            uv[:,1]=1-uv[:,1]
            assert len(points)==4*count and len(tris)==count*2 and np.all((uv>0)&(uv<1))
            me=bpy.data.meshes.new(part['name'])
            me.from_pydata(points.tolist(),[],tris.tolist())
            me.update();assert not me.validate(verbose=True)
            me.materials.append(self.sign_finish(prim))
            loops=me.uv_layers.new(name='标面')
            loops.data.foreach_set('uv',uv[tris.ravel()].astype('f4').ravel())
            me.normals_split_custom_set_from_vertices(normals.tolist())
            me['signs']=count;me['edition']=self.key
            yield me
    def convert(self,index,layer):
        if index in self.cache:return self.cache[index]
        info=self.doc['meshes'][index]
        primitive=info['primitives'][0]
        a=primitive['attributes']
        coords=up(self.read(a['POSITION']));normals=up(self.read(a['NORMAL']))
        colors=self.read(a['COLOR_0'])
        lamps=self.read(a['_RADIANCE']) if '_RADIANCE' in a else None
        faces=self.read(primitive['indices']).astype(np.int32).reshape((-1,3))
        name=info['name']
        parts=[]
        for k,d in enumerate(info.get('extras',{}).get('clock',[])):
            # A moving hand is an independent mesh with its pivot at the centre.
            start=d['first']//3;stop=d['end']//3
            mask=(faces[:,0]>=start)&(faces[:,0]<stop)
            assert mask.any() and (faces[mask]>=start).all() and (faces[mask]<stop).all()
            pivot=np.asarray(xyz(d['origin']),dtype='f4')
            title=('时针' if d['period']==720 else '分针')+' · '+str(k//2+1)
            piece=self.make(title,coords[start:stop]-pivot,normals[start:stop],
                            colors[start:stop],None,faces[mask]-start,'buildings')
            faces=faces[~mask]
            parts.append((piece,d))
        base=self.make(name,coords,normals,colors,lamps,faces,layer)
        if 'bake' in info['extras']:base['source_mesh']=info['extras']['bake']
        base['edition']=self.key
        base['game_layer']=layer
        self.cache[index]=(base,parts)
        return base,parts
    def make(self,title,xyz,normals,colors,lamps,ix,layer):
        # Merge only exact matches. Seams, roof edges, hard normals and
        # lamp/paint boundaries are never welded across different attributes.
        def bytes_of(array):
            return np.ascontiguousarray(array).view('u1')
        key=np.concatenate([bytes_of(a) for a in [xyz,normals,colors,lamps] if a is not None],axis=1)
        view=key.view(np.dtype((np.void,key.shape[1]))).ravel()
        _,idx,inv=np.unique(view,return_index=True,return_inverse=True)
        # A main clock mesh no longer contains its moving hands.
        live,new=np.unique(inv.ravel()[ix].ravel(),return_inverse=True)
        ix=new.astype(np.int32).reshape((-1,3))
        where=idx[live]
        self.saved+=len(xyz)-len(where)
        xyz=np.ascontiguousarray(xyz[where])
        normals=np.ascontiguousarray(normals[where])
        rgba=colors[where].astype(np.float32)/255
        if len(where)<300000 and len(ix)>1:
            sorted_ix=np.sort(ix,axis=1)
            assert (sorted_ix[:,0]<sorted_ix[:,1]).all() and (sorted_ix[:,1]<sorted_ix[:,2]).all(),title
            _,keep=np.unique(sorted_ix.view('V12').ravel(),return_index=True)
            if len(keep)!=len(ix):ix=ix[np.sort(keep)]
        me=bpy.data.meshes.new(title)
        me.vertices.add(len(xyz));me.vertices.foreach_set('co',xyz.ravel())
        me.loops.add(ix.size);me.loops.foreach_set('vertex_index',ix.ravel())
        me.polygons.add(len(ix));me.polygons.foreach_set('loop_start',np.arange(len(ix),dtype=np.int32)*3)
        me.polygons.foreach_set('use_smooth',np.ones(len(ix),dtype=bool))
        def attr(label,values):
            col=me.color_attributes.new(name=label,type='FLOAT_COLOR',domain='POINT')
            col.data.foreach_set('color',values.ravel())
        attr('Albedo',rgba)
        if lamps is not None:attr('Lamps',lamps[where].astype('f4')/255)
        me.color_attributes.active_color_index=0
        me.color_attributes.render_color_index=0
        kind=layer
        if kind=='wild':
            kind='rock' if title.startswith('Crag ') or title.endswith((' 10',' 11','shingle','shells')) else 'plants'
        if title=='Retaining walls':kind='public'
        if kind=='cars' and lamps is None:kind='stock'
        me.materials.append(self.mat.get(kind,self.mat['public']))
        if kind=='buildings':
            ids=np.zeros(len(ix),dtype=np.int32)
            front=ix[:,0]
            r,g,b=rgba[front,0],rgba[front,1],rgba[front,2]
            pane=(b>r*1.22)&(g>r*1.09)&(b>.08)&(b<.42)&(np.abs(normals[front,2])<.25)
            metal=(r<.14)&(g>r*1.52)&(b<g*1.09)&~pane
            gold=(r>.51)&(g>r*.39)&(g<r*.86)&(b<g*.46)
            for label,mask in [('pane',pane),('copper',metal),('gold',gold)]:
                if mask.any():
                    ids[mask]=len(me.materials)
                    me.materials.append(self.mat[label])
            me.polygons.foreach_set('material_index',ids)
        me.update(calc_edges=True)
        assert not me.validate(verbose=True,clean_customdata=False),title
        me.normals_split_custom_set_from_vertices(normals.tolist())
        me.update()
        return me
