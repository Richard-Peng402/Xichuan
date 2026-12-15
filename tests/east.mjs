// Check authoring geometry before the optional Blender culling pass.
// Run with node tests/east.mjs
import assert from 'node:assert/strict'
import {kit,inspectMeshes} from '../src/mesh.mjs'
import {catalog} from '../src/sim/defs.mjs'
import {editions} from '../src/sim/editions.mjs'
import {geometryKey} from '../src/bake.mjs'
import {transform} from '../src/models/craft.mjs'
import {eastBuilding} from '../src/models/east.mjs'
import {building,parcelModel} from '../src/models/parcels.mjs'

const list=editions.filter(e=>[0,4].includes(e.theme)&&e.serial<=50)
const unique=new Set(),distant=new Set(),retrofits=new Set()
const alternateFloors={4:[3],37:[3,5],41:[6],43:[9,11,13],47:[9,11],50:[13,14,16,17,19,20,21,22,23,24]}
let count=0,near=0,far=0,maxNear=0,maxFar=0
function check(e,low,upgrade,vacant){
  const k=kit('Parcel '+e.code+(low?' distance':''))
  eastBuilding(transform(k,0,.195,0),e,low,upgrade,vacant)
  const g=k.finish(),p=g.p
  assert.equal(g.n.length,p.length)
  assert.equal(g.c.length,p.length/3*4)
  assert.equal(g.i.length%3,0)
  const {w,d}=catalog[e.type]
  let top=0
  for(let i=0;i<p.length;i+=3){
    assert.ok(Math.abs(p[i])<=w/2+.001&&Math.abs(p[i+2])<=d/2+.001&&p[i+1]>=-.001,g.name+' outside site')
    top=Math.max(top,p[i+1])
  }
  assert.ok(g.i.every(i=>i<p.length/3))
  assert.ok(top>3*e.floors,g.name+' missing occupied floor')
  const triangles=g.i.length/3
  if(low)maxFar=Math.max(triangles,maxFar)
  else maxNear=Math.max(triangles,maxNear)
  if(!low&&e.type==='depot'){
    const boards=(g.plates||[]).filter(p=>p.role==='loading')
    assert.deepEqual(boards.map(p=>p.text),['1','2','3','4'])
    assert.equal(g.plates.some(p=>p.role==='departures'),upgrade)
  }
  if(!low&&e.type==='shop')assert.equal(!!g.plates?.some(p=>p.role==='shop'),!vacant)
  count++
  return {top,triangles,key:geometryKey(g)}
}
inspectMeshes(()=>{})
try{
  for(const e of list){
    for(const low of [false,true]){
      const {key,triangles,top}=check(e,low,false,false)
      if(low){
        distant.add(key)
        far+=triangles
      }else{
        assert.ok(!unique.has(key),e.name+' reuses a complete building mesh')
        unique.add(key)
        near+=triangles
      }
      if(catalog[e.type].public||e.type==='shop'){
        const {key:changed}=check(e,low,e.type!=='shop',e.type==='shop')
        assert.notEqual(changed,key,e.name+' missing upgrade or vacancy')
      }
      // Only street makeovers can use the additional heights. A roof and its
      // plant room must rise with each storey by the full inter-floor height.
      for(const floors of alternateFloors[e.serial]||[]){
        const copy={...e,floors}
        const model=check(copy,low,false,false)
        const pitch=e.type==='office'?3.871:e.type==='residence'?3.257:3.18
        assert.ok(Math.abs(model.top-top-(floors-e.floors)*pitch)<.001,e.code+' height '+floors)
        assert.notEqual(model.key,key)
        retrofits.add(model.key)
        if(e.type==='shop')assert.notEqual(check(copy,low,false,true).key,model.key)
      }
    }
  }
}finally{inspectMeshes(null)}
assert.equal(unique.size,100)
assert.equal(distant.size,100)
assert.equal(retrofits.size,76)
for(const key of retrofits)assert.ok(!unique.has(key)&&!distant.has(key))
// The workshop and the live parcel cache must both select the same design.
for(const e of list){
  const entries=parcelModel(e.type,0,e.floors,false,'',0,false,e.id)
  for(const low of [false,true]){
    const [mesh]=building(e.type,0,e.floors,low,false,'',0,false,e.id)
    const key=mesh.bake?.key||geometryKey(mesh)
    assert.ok((low?distant:unique).has(key),e.code+' unexpected appearance')
    if(!low)assert.ok(entries.some(item=>item.layer==='buildings'&&item.g===mesh))
  }
}
assert.ok(maxFar<=5000)
assert.ok(far*5<near)
console.log('中日建筑通过', {buildings:list.length,alternateHeights:retrofits.size/2,meshes:count,meanNear:near/list.length,meanFar:far/list.length,maxNear,maxFar})
