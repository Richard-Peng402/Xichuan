// Export raw data without applying previous bakes. Arrays are little endian,
// Y up. Only the offline collector retains a list of actual convex solids.
import {writeFileSync,openSync,closeSync,writeSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {endianness} from 'node:os'
import {strict as assert} from 'node:assert'
import {inspectMeshes} from '../../src/mesh.mjs'
import {geometryKey} from '../../src/bake.mjs'
import {allParcels,buildParcel,parcelKey,workshopScenes} from '../assetSets.mjs'

const root=process.argv[2]
assert.ok(root,'node tools/blender/collect.mjs /path/to/private-staging-directory')
assert.equal(endianness(),'LE')
mkdirSync(root,{recursive:true})
const volumes=new WeakMap(),meshes=new Map(),keys={},shapePaths=new WeakMap()
const stats={parcels:0,sets:0,unique:0,names:0,vertices:0,triangles:0,volumes:0,bytes:0}
inspectMeshes((g,v)=>volumes.set(g,v))
function write(key,g,box){
  const fd=openSync(join(root,key+'.raw'),'w')
  for(const b of [g.p,g.n,g.c,new Uint32Array(g.i),new Float32Array(box.flat())]){
    let offset=0
    while(offset<b.byteLength)offset+=writeSync(fd,b,offset)
    stats.bytes+=offset
  }
  closeSync(fd)
}
function add(g,scope,layer){
  let key=shapePaths.get(g)
  if(!key){
    key=geometryKey(g)
    shapePaths.set(g,key)
  }
  if(!meshes.has(key)){
    const v=volumes.get(g)||[]
    const mesh={key,name:g.name,layer,source:scope,v:g.p.length/3,f:g.i.length/3,b:v.length,
      motion:(g.dials||[]).map(a=>[a.first/3,a.end/3])}
    assert.ok(g.p.every(Number.isFinite)&&g.n.every(Number.isFinite))
    meshes.set(key,mesh)
    stats.vertices+=mesh.v;stats.triangles+=mesh.f;stats.volumes+=v.length;stats.unique++
    write(key,g,v)
  }
  stats.names++
  return key
}
function sample(name,entries){
  stats.sets++
  const ids=keys[name]??=[]
  for(const {g,layer} of entries)ids.push(add(g,name,layer))
}
for(const [name,entries] of workshopScenes())sample(name,entries)
console.log('Surveyed:',stats)
for(const p of allParcels()){
  for(const far of [false,true]){
    const name=parcelKey(p)+(far?'-far':'')
    sample(name,buildParcel(p,far).map((g,i)=>({g,layer:['buildings','public','glass'][i]})))
  }
  stats.parcels++
  if(stats.parcels%180===0)console.log('Parcel',stats.parcels,'unique',stats.unique,'tris',stats.triangles)
}
const report={stats,meshes:[...meshes.values()],keys}
writeFileSync(join(root,'source.json'),JSON.stringify(report,null,2))
console.log('Ready:',stats)
