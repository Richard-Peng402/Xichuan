// Reconstruct the game from each unbaked input. Check every surviving corner
// against the original positions, normals and motion ranges, independently of
// the vertex reindexing code. Includes shapes crossing the 16-bit boundary.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inspectMeshes} from '../src/mesh.mjs'
import {bakedMesh,geometryKey} from '../src/bake.mjs'
import {atlas} from '../src/baked/atlas.mjs'
import {inflatePiece} from '../src/unpack.mjs'
import {allParcels,buildParcel,workshopScenes} from '../tools/assetSets.mjs'
import {scenarios} from '../tools/scenarioList.mjs'
const info=JSON.parse(readFileSync(new URL('../models/playable/bake-stats.json',import.meta.url)))
const keys=new Set(),inputs=new WeakSet(),gallery=new Set(JSON.parse(readFileSync(new URL('../src/baked/gallery-keys.json',import.meta.url))))
let adjacent=0,arms=0,lenses=0,after=0,before=0,narrow=0,parcels=0
inspectMeshes(()=>{})
function verify(g,scope){
  if(inputs.has(g))return
  inputs.add(g)
  const key=geometryKey(g)
  if(['riverside','delta','bay','fjord'].includes(scope))assert(gallery.has(key),scope+' '+g.name)
  if(keys.has(key))return
  keys.add(key)
  const r=atlas[key],total=g.i.length/3
  assert.ok(r,'Unbaked '+scope+' '+g.name+' '+key)
  const mask=inflatePiece(r,Math.ceil(total/8))
  const out=bakedMesh({...g,c:g.c.slice(),dials:structuredClone(g.dials)})
  if(g.i instanceof Uint32Array&&out.i instanceof Uint16Array)narrow++
  assert.equal(out.i.length,r[2]*3,g.name)
  assert.equal(out.p.length,r[1]*3)
  const used=new Uint8Array(r[1])
  let dest=0
  for(let j=0,t=0;j<g.i.length;j+=3,t++){
    if(mask[t>>3]&(1<<(t&7)))continue
    if(out.i[dest]===out.i[dest+1]||out.i[dest+1]===out.i[dest+2]||out.i[dest]===out.i[dest+2])assert.fail(g.name+' duplicate corner at '+dest)
    for(let k=0;k<3;k++){
      const u=g.i[j+k]*3,v=out.i[dest++]*3
      used[v/3]=1
      for(let axis=0;axis<3;axis++){
        if(g.p[u+axis]!==out.p[v+axis]||g.n[u+axis]!==out.n[v+axis]||g.radiance&&g.radiance[u+axis]!==out.radiance[v+axis])assert.fail(key+' '+g.name+' changed corner '+(j+k))
      }
    }
  }
  assert.equal(dest,out.i.length)
  assert(!used.includes(0),g.name+' orphan vertex')
  if(g.signals){
    const retained=new Uint8Array(g.p.length/3)
    for(let t=0;t<total;t++)if(!(mask[t>>3]&(1<<(t&7)))){
      for(let j=0;j<3;j++)retained[g.i[t*3+j]]=1
    }
    for(const [i,arm] of g.signals.entries())for(const [j,[start,end]] of arm.ranges.entries()){
      const [first,last]=out.signals[i].ranges[j]
      assert(first>=0&&last<=out.c.length&&first<last)
      let at=first/4
      for(let v=start/4;v<end/4;v++)if(retained[v]){
        for(let k=0;k<3;k++)assert.equal(g.p[3*v+k],out.p[3*at+k])
        at++
      }
      assert.equal(at*4,last);lenses++
    }
  }
  for(const [i,d] of (g.dials||[]).entries()){
    const a=out.dials[i]
    assert.deepEqual(g.p.subarray(d.first,d.end),out.p.subarray(a.first,a.end))
    arms++
  }
  before+=total;after+=dest/3;adjacent+=dest
}
const visited=new Set()
for(const [label,entries] of workshopScenes()){
  visited.add(label)
  for(const {g} of entries)verify(g,label)
}
for(const lod of ['near','far']){
  for(const key of [...scenarios,'metro-scale']){
    const base=key==='metro-scale'?key:key+'-sample'
    for(const prefix of [base,key+'-works']){
      const label=prefix+'-'+lod
      assert.ok(visited.has(label),'Missing Blender scene '+label)
    }
  }
}
for(const p of allParcels()){
  for(const far of [true,false])for(const g of buildParcel(p,far))verify(g,p.type)
  parcels++
}
assert(narrow>0&&arms>0&&lenses>0)
assert.equal(info.meshes,keys.size);assert.equal(info.parcels,parcels)
assert.equal(info.input,before);assert.equal(info.input-info.hidden,after)
assert.deepEqual(keys,new Set(Object.keys(atlas)))
console.log('Matched raw corner positions, normals, lamps and clock hands',{meshes:keys.size,parcels,before,after,corners:adjacent,narrow,arms,lenses})
