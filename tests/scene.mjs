import assert from 'node:assert/strict'
import fs from 'node:fs'
import {city} from '../src/city.mjs'
import {regions} from '../src/mapPicker.mjs'
import {preset,presetHeight} from '../src/presets.mjs'
import {height} from '../src/landscape.mjs'
import {kit} from '../src/mesh.mjs'
import {architecture} from '../src/architecture.mjs'
import {checkAccess} from './access.mjs'

// Confirm that the approach roads, promenades and buildings sit on level ground.
for (const [x0,x1,z0,z1] of [[-197,197,-149,49],[-110,110,152,214],[-190,190,49,59],[11,86,-207,-149]]){
  for(let x=x0;x<=x1;x++) for(let z=z0;z<=z1;z++)assert(Math.abs(height(x,z))<1e-5,'ground '+x+','+z)
}
for(let z=67;z<=137;z++)assert(height(0,z)< -5,'bridge clearance at '+z)
const scene=city()
assert.equal(scene.filter(e=>e.layer==='buildings').reduce((n,e)=>n+e.poses.length,0),48)
assert.equal(new Set(scene.map(r=>r.layer)).size,8)
checkAccess(scene)
for(const [type,w,d] of [['hall',46,32],['villa',15,13],['office',25,22],['shop',20,14],['residence',25,18]]){
  for(let i=0;i<25;i++){
    const k=kit(type+i)
    architecture(k,type,i)
    const {p}=k.finish()
    for (let j=0;j<p.length;j+=3) {
      assert(Math.abs(p[j])<=w*.5 && Math.abs(p[j+2])<=d*.5 && p[j+1]>=-.001,type+' seed '+i)
    }
  }
}
// Stats use a 2 m grid, with local gradients from points 1 m on either side.
for(const [id,info] of Object.entries(regions)){
  let sea=0,build=0,peak=0
  const h=(x,z)=>presetHeight(id,x,z)
  for(let x=-499;x<=499;x+=2)for(let z=-499;z<=499;z+=2){
    const y=h(x,z)+5
    if(y<=0)sea++
    peak=Math.max(y,peak)
    if(y>2&&Math.hypot(h(x+1,z)-h(x-1,z),h(x,z+1)-h(x,z-1))<=.16)build++
  }
  assert.equal((sea/2500).toFixed(1)+'%',info.water)
  assert.equal((build/2500).toFixed(1)+'%',info.flat)
  assert.equal(Math.round(peak),info.high)
  const objects=preset(id)
  assert.deepEqual([...new Set(objects.map(o=>o.layer))].sort(),['terrain','water','wild'])
  assert(objects.find(o=>o.layer==='water').g.p.every((v,j)=>j%3!==1||v===-5))
  assert(objects.every(o=>o.poses.every(p=>Object.values(p).every(Number.isFinite))))
}
for (const name of ['delta','fjord','bay','pavilion','riverside','roads','shop','villa','hall','office','residence','factory','playable/riverside','playable/gallery-factory']){
  const data=fs.readFileSync(new URL('../models/'+name+'.glb',import.meta.url))
  assert.equal(data.toString('ascii',0,4),'glTF')
  assert.equal(data.readUInt32LE(8),data.length)
  const json=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)))
  if(name==='riverside'){
    // Locked v03 reference files. Compare the live constructors only to
    // the current Blender edition, never overwrite the original samples.
    assert.equal(json.meshes.length,46)
    assert.equal(json.nodes.length,9540)
    assert.equal(json.meshes.reduce((n,q)=>n+json.accessors[q.primitives[0].indices].count,0),2883705)
  }else if(name==='playable/riverside'){
    assert.equal(json.meshes.length,scene.length)
    for(let j=0;j<scene.length;j++){
      assert.equal(json.meshes[j].name,scene[j].g.name)
      assert.equal(json.accessors[json.meshes[j].primitives[0].indices].count,scene[j].g.i.length)
    }
  }else if(name==='factory'||name==='playable/gallery-factory'){
    const primitive=json.meshes[0].primitives[0]
    const box=json.accessors[primitive.attributes.POSITION]
    assert.deepEqual(box.min,[-37.5,0,-29])
    assert.equal(box.max[0],37.5)
    assert.equal(box.max[2],29)
    assert.equal(json.accessors[primitive.indices].count,name==='factory'?69630:scene.find(e=>e.g.name==='factory-0').g.i.length)
  }else if(Object.hasOwn(regions,name))assert.equal(json.meshes.length,8)
  else if(name==='pavilion')assert(json.meshes.length>1)
  else assert.equal(json.meshes.length,1)
}
console.log('Passed: terrain, 48 buildings, 8 groups, 125 building variants, 3 terrain presets, 12 reference exports and 2 current editions.')
