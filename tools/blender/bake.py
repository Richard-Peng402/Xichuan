"""Evaluate each distinct model in Blender and send conservative face masks
and local ambient occlusion back to the game. No GPU, add-ons or external data.
Usage: blender -b --factory-startup --python-exit-code 1 -P tools/blender/bake.py -- WORKDIR
"""
import bpy,bmesh,time,sys,os,math,json,argparse,re
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
import numpy as np

parser=argparse.ArgumentParser()
parser.add_argument('root',type=Path)
parser.add_argument('--worker',nargs=2,type=int,default=[0,1],metavar=('INDEX','TOTAL'))
parser.add_argument('--match',default='')
parser.add_argument('--force',action='store_true')
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
work=args.root
output=work/'baked'
output.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
stats=json.loads((work/'source.json').read_text())
items=stats['meshes']
source={d['name']:d for d in items}
def read(info):
    with (work/(info['key']+'.raw')).open('rb') as f:
        def take(typ,count,dim):return np.fromfile(f,dtype=typ,count=count*dim).reshape((-1,dim))
        v=take('<f4',info['v'],3);n=take('<f4',info['v'],3)
        col=take('u1',info['v'],4);ix=take('<i4',info['f'],3)
        solids=take('<f4',info['b'],16)
        assert not f.read(1)
        return v,n,col,ix,solids

def mesh_in_blender(info,vertices,ix):
    mesh=bpy.data.meshes.new(info['name'])
    mesh.vertices.add(len(vertices))
    mesh.vertices.foreach_set('co',vertices.ravel())
    mesh.loops.add(ix.size)
    mesh.loops.foreach_set('vertex_index',ix.ravel())
    mesh.polygons.add(len(ix))
    mesh.polygons.foreach_set('loop_start',np.arange(len(ix),dtype=np.int32)*3)
    mesh.update(calc_edges=True)
    return mesh

def bury(xyz,solids,drop):
    # A plane rectangle or pitched roof crossing the wall of a larger solid
    # is deliberately kept. Only a full triangle strictly inside one convex
    # core may be culled. Cut planes follow the actual Blender edge profile.
    if not len(solids):return
    mean=xyz.mean(axis=1)
    centers=solids[:,:3];sizes=solids[:,3:6]
    basis=solids[:,7:].reshape((-1,3,3))
    bound=(abs(basis)*sizes[:,:,None]).sum(axis=1)
    lo=centers-bound;hi=centers+bound
    order=np.argsort(mean,axis=0)
    # Arrange each axis contiguously. Choose the shortest candidate range.
    axes=[]
    for i in range(3):
        perm=np.ascontiguousarray(order[:,i])
        sortedaxis=mean[perm,i]
        axes.append((perm,sortedaxis.searchsorted(lo[:,i]),sortedaxis.searchsorted(hi[:,i])))
    starts=np.stack([a[1] for a in axes],axis=1)
    ends=np.stack([a[2] for a in axes],axis=1)
    axis=np.argmin(ends-starts,axis=1)
    for k in np.argsort(-np.prod(sizes,axis=1)):
        ax=axis[k]
        ids=axes[ax][0][starts[k,ax]:ends[k,ax]]
        ids=ids[~drop[ids]]
        if not len(ids):continue
        d=abs(mean[ids]-centers[k])
        ids=ids[(d<bound[k]).all(axis=1)]
        if not len(ids):continue
        local=np.einsum('ij,kj->ik',(xyz[ids]-centers[k]).reshape((-1,3)),basis[k])
        assert np.isfinite(local).all()
        gaps=sizes[k]-.00037-abs(local)
        inside=(gaps>0).all(axis=1)
        cut=solids[k,6]
        if cut:inside &= np.minimum(gaps,cut).sum(axis=1)>2*cut
        keep=inside.reshape((-1,3)).all(axis=1)
        drop[ids[keep]]=True

def relief(mesh,v):
    # Multi-scale horizon from the surveyed grid. Concave terrain and steep
    # banks receive a soft cavity value. Do not change heights or grid order.
    count=int(round(math.sqrt(len(v))))
    if count**2!=len(v):return np.zeros(len(v),dtype='u1')
    normals=np.zeros_like(v)
    mesh.vertices.foreach_get('normal',normals.ravel())
    base=normals[:,1].reshape((count,count))
    points=v.reshape((count,count,3))
    acc=np.zeros((count,count),dtype=np.float32)
    for axis in [0,1]:
        for step in [1,4,11]:
            p=np.roll(points,step,axis);q=np.roll(points,-step,axis)
            r=np.zeros_like(base)
            for w in (p,q):
                d=w-points
                r+=d[:,:,1]/(np.hypot(d[:,:,0],d[:,:,2])+.001)
            if axis==0:r[:step,:]=0;r[-step:,:]=0
            else:r[:,:step]=0;r[:,-step:]=0
            acc+=np.clip(r,0,1.5)
    return np.clip(np.rint(acc*1.84+(1-np.abs(base))*2.2),0,7).astype('u1').ravel()

def buried_water(info,ix):
    # A single map may be graded after opening. Keep every tidal cell with a
    # wide safety fringe plus a full cell around it. The water datum is -5 m.
    region=info['name'][6:]
    if region not in ('bay','fjord','delta'):return np.zeros(len(ix),dtype=bool)
    terrain=source['Terrain '+region]
    vertices=read(terrain)[0];n=round(math.sqrt(len(vertices)))
    grid=vertices[:,1].reshape((n,n))
    # Each water cell spans four terrain cells. Compare all nine vertices
    # and keep a ring of neighbouring cells at uncertain shorelines.
    cells=np.minimum.reduce([grid[j:n-2+j:2,i:n-2+i:2] for i in range(3) for j in range(3)])
    mask=cells>3
    inner=mask.copy()
    for i in [-1,0,1]:
        for j in [-1,0,1]:inner &= np.roll(mask,(i,j),axis=(0,1))
    inner[[0,-1],:]=False;inner[:,[0,-1]]=False
    drop=np.repeat(inner.ravel(),2)
    assert len(drop)==len(ix)
    return drop

def cavity(mesh,verts,ix,normal,drop,fixed,layer):
    # Cast a deterministic cone in each smooth corner's tangent basis against
    # the real Blender BVH. Only nonanimated faces can block the light.
    idx=np.nonzero(~drop&fixed)[0]
    if not len(idx):return np.zeros(len(verts),dtype='u1')
    tris=ix[idx]
    bvh=BVHTree.FromPolygons(verts.tolist(),tris.tolist(),all_triangles=True,epsilon=.000015)
    # Probe near the centre of each render triangle and transfer the local
    # signal to its shared vertices. A source's opposite face never occludes
    # it, and a moving clock hand never casts a permanent baked shadow.
    xyz=verts[tris]
    n=np.empty((len(ix),3),dtype='f4')
    mesh.polygons.foreach_get('normal',n.ravel())
    n=n[idx]
    coords=xyz.mean(axis=1)+n*.0023
    up=np.zeros_like(n);up[:,1]=1
    up[np.abs(n[:,1])>.9]=[1,0,0]
    u=np.cross(n,up);u/=np.maximum(.00001,np.linalg.norm(u,axis=1,keepdims=True))
    w=np.cross(n,u)
    weight=np.zeros(len(idx),dtype='f4')
    radius=1.24 if layer=='buildings' else .76
    cast=bvh.ray_cast
    origins=coords.tolist()
    for a,b,c,f in [(.0,.0,1,1),(.854,0,.52,1),(-.854,0,.52,1),(0,.854,.52,1),(0,-.854,.52,1)]:
        ray=(a*u+b*w+c*n).tolist()
        hits=np.fromiter((cast(o,d,radius)[3] or radius for o,d in zip(origins,ray)),count=len(idx),dtype='f4')
        weight+=f*(1-np.minimum(1,hits/radius))**.7
    amount=np.bincount(tris.ravel(),np.repeat(weight,3),minlength=len(verts))
    degree=np.bincount(tris.ravel(),minlength=len(verts))
    return np.clip(np.rint(amount/np.maximum(1,degree)*1.45),0,7).astype('u1')

def process(info):
    t0=time.perf_counter()
    layer=info['layer'];key=info['key']
    v,n,col,ix,solids=read(info)
    assert (np.isfinite(v).all() and np.isfinite(n).all() and ix.max()<len(v) and ix.min()>=0)
    # Keep local Y-up metre coordinates here so masks map one-to-one to GLB.
    assert np.isfinite(solids).all()
    mesh=mesh_in_blender(info,v,ix)
    try:
        scale=np.linalg.norm(n,axis=1)
        assert np.abs(scale-1).max()<1e-4,(info['name'],scale.min())
        fixed=np.ones(len(ix),dtype=bool)
        for a,b in info['motion']:fixed &= ~((ix>=a)&(ix<b)).any(axis=1)
        shade=np.zeros(len(v),dtype='u1')
        xyz=v[ix]
        cross=np.cross(xyz[:,1]-xyz[:,0],xyz[:,2]-xyz[:,0])
        bad=np.linalg.norm(cross,axis=1)<.00000003
        drop=bad.copy()
        if layer=='water':
            drop |= buried_water(info,ix)
        elif layer=='terrain':
            shade=relief(mesh,v)
        elif layer not in ('pond','glass'):
            bury(xyz,solids,drop)
            drop &= fixed
            shade=cavity(mesh,v,ix,n,drop,fixed,layer)
        assert not drop.all(),info
        assert not drop[~fixed].any()
        live=np.zeros(len(v),dtype=bool);live[ix[~drop]]=True
        if layer=='terrain':assert live.all()
        for a,b in info['motion']:assert live[a:b].all()
        md={'key':key,'input':len(ix),'hidden':int(drop.sum()),'degenerate':int(bad.sum()),
            'vertices':len(v),'used':int(live.sum()),'shaded':int(np.count_nonzero(shade)),
            'seconds':round(time.perf_counter()-t0,4)}
        with (output/(key+'.bin')).open('wb') as f:
            np.packbits(drop,bitorder='little').tofile(f)
            shade[live].tofile(f)
        (output/(key+'.json')).write_text(json.dumps(md,separators=(',',':')))
        return md
    finally:
        bpy.data.meshes.remove(mesh)
idx,count=args.worker
started=time.perf_counter()
jobs=[m for j,m in enumerate(items) if j%count==idx and (not args.match or re.search(args.match,m['name']))]
done=0
for j,info in enumerate(jobs):
    target=output/(info['key']+'.json')
    if target.exists() and not args.force:continue
    rec=process(info);done+=1
    if args.match or j%20==0 or rec['seconds']>1.4:
        print('%d/%d'%(j+1,len(jobs)),info['name'],rec,flush=True)
print('Baked',done,'models in %.1f s'%(time.perf_counter()-started),flush=True)
