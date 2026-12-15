// node tests/model-coverage.mjs
// Derive reachable states from simulation rules, independently of the
// Blender collector. In particular, a refit retains the original skin and
// style, and offices and factories can also be waiting for a new tenant.
import assert from 'node:assert/strict'
import {catalog,sectors} from '../src/sim/defs.mjs'
import {editions,fitted} from '../src/sim/editions.mjs'
import {upgrades} from '../src/sim/upgrades.mjs'
import {responsePlan} from '../src/sim/responsePlan.mjs'
import {geometryKey} from '../src/bake.mjs'
import {atlas} from '../src/baked/atlas.mjs'
import {appendLot} from '../src/models/parcels.mjs'
import {appendWorks} from '../src/models/worksites.mjs'
import {allParcels,parcelKey} from '../tools/assetSets.mjs'

const origin={id:1,x:0,y:0,z:0,turn:0}
const types=Object.keys(catalog).filter(t=>!catalog[t].linear&&t!=='zone')
const industries=Object.keys(sectors).filter(t=>t!=='services'&&t!=='retail')
const collected=new Set([...allParcels()].map(parcelKey))
const visited=new Set(),signatures=new Map()
const totals={standard:0,themed:0,construction:0}
const layers={},keys=new Set()
function verify(p,low,group){
  const entries=[]
  if(group==='construction')appendWorks(entries,p,low)
  else appendLot(entries,p,low)
  const state=group==='construction'?p.type+' floors='+p.floors+' progress='+p.progress:parcelKey(p)
  const label=state+(low?' far':' near')
  assert(entries.some(e=>e.layer==='buildings'),'Missing structure '+label)
  if(group!=='construction')assert(entries.some(e=>e.layer==='public'),'Missing plaza '+label)
  const parts=[]
  for(const {g,layer} of entries){
    const key=g.bake?.key
    if(!key||!Object.hasOwn(atlas,key)){
      assert.fail('Unbaked mesh '+label+' / '+layer+' / '+g.name+' / key '+(key||geometryKey(g)))
    }
    const [,vertices,triangles]=atlas[key]
    assert.equal(g.p.length,vertices*3,'Incorrect vertex count '+label+' '+g.name)
    assert.equal(g.i.length,triangles*3,'Incorrect face count '+label+' '+g.name)
    layers[layer]=(layers[layer]||0)+1
    keys.add(key)
    parts.push(layer+'='+key)
  }
  totals[group]++
  return parts.join('/')
}

// Scenic monuments open immediately. Functional venues go through all
// four construction stages even though they have no unthemed final model.
for(const type of types){
  if(type==='monument')continue
  const [min,max]=catalog[type].levels||[1,1]
  for(let floors=min;floors<=max;floors++)
  for(const progress of [.125,.375,.625,.875])
  for(const low of [false,true]){
    verify({...origin,type,name:catalog[type].name,floors,progress,status:'building'},low,'construction')
  }
}
console.log('✓ construction states',totals.construction)

function completed(type,floors,e){
  const c=catalog[type]
  const roles=Object.keys(responsePlan).filter(role=>responsePlan[role].type===type)
  for(const sector of type==='factory'?industries:[c.sector||''])
  for(const upgrade of upgrades[type]?[false,true]:[false])
  for(const response of ['',...roles])
  for(const vacant of ['office','factory','shop'].includes(type)?[false,true]:[false])
  for(let style=0;style<(c.levels?3:1);style++)
  for(let skin=0;skin<6;skin++){
    const p={...origin,type,name:e?.name||c.name,floors,edition:e?.id,sector,upgrade,response,vacant,style,skin,status:'open'}
    // Geometry shared with the collector must really match at both LODs.
    // Only a vacant shop changes its facade. A themed clinic retains its
    // chosen appearance after conversion to a hospital.
    const canonical=parcelKey({...p,sector:type==='factory'?sector:'',vacant:type==='shop'&&vacant,
      style:e?0:style,skin:e?0:skin,response:e?'':response})
    assert(collected.has(canonical),'Missing collector variant '+canonical)
    visited.add(canonical)
    for(const low of [false,true]){
      const signature=verify(p,low,e?'themed':'standard')
      const key=canonical+(low?' far':' near')
      if(!signatures.has(key))signatures.set(key,signature)
      else assert.equal(signature,signatures.get(key),'Unexpected geometry variant '+parcelKey(p)+' vs '+key)
    }
  }
}
for(const type of types){
  if(type==='monument'||type==='venue')continue
  const [min,max]=catalog[type].levels||[1,1]
  for(let floors=min;floors<=max;floors++)completed(type,floors)
}
console.log('✓ standard building states',totals.standard)
for(const e of editions){
  const [min,max]=catalog[e.type].levels||[1,1]
  for(let floors=min;floors<=max;floors++)if(fitted(e.id,floors))completed(e.type,floors,e)
  if(e.serial===60)console.log('✓ themed building states through '+e.code,totals.themed)
}
assert.deepEqual(visited,collected)
assert.equal(totals.construction,400)
assert.equal(totals.standard,2508)
assert.equal(totals.themed,17424)
console.log('✓ runtime model coverage',{completed:totals.standard+totals.themed,...totals,
  collectorVariants:visited.size,meshes:keys.size,referencesByLayer:layers})
