import assert from 'node:assert/strict'
import {edition,editions,refits,fitted,scheme,themes} from '../src/sim/editions.mjs'
import {catalog} from '../src/sim/defs.mjs'
import {paintPlan,alternatives,compatible,canPaint} from '../src/sim/beauty.mjs'
import {apply} from '../src/sim/engine.mjs'
import {encode,decode} from '../src/sim/archive.mjs'
import {plate} from '../src/studio/plate.mjs'
import {roofHeight} from '../src/game/viewport.mjs'
import {specimen} from '../src/studio/models.mjs'
import {geometryKey} from '../src/bake.mjs'
import {atlas} from '../src/baked/atlas.mjs'
import {sample} from '../tools/assetSets.mjs'

const standard=new Set(editions.map(e=>plate(e.id,e.floors)))
assert.equal(standard.size,300)
const seen=new Set(),keys=new Set()
assert.equal(refits.length,89)
for(const type of ['residence','shop','villa','office']){
  const [min,max]=catalog[type].levels
  for(let floors=min;floors<=max;floors++){
    const p={type,floors},choices=alternatives(p)
    assert.equal(new Set(choices.map(e=>e.theme)).size,themes.length,type+' '+floors)
    for(const e of choices){
      assert(compatible(p,e));assert.equal(e.floors,floors)
      assert.equal(fitted(e.id,floors),e)
    }
  }
}
for(const e of refits){
  const p=scheme(e),original=scheme(edition(e.id))
  const card=plate(e.id,e.floors)
  assert(!standard.has(card)&&!seen.has(card)&&card.startsWith('data:image/webp;base64,'))
  seen.add(card)
  const data=specimen({...p,vacant:false,sector:''})[0].g
  const key=geometryKey(data)
  assert(!keys.has(key));keys.add(key)
  assert(roofHeight(p)>0)
  assert.equal(Math.sign(roofHeight(p)-roofHeight(original)),Math.sign(p.floors-original.floors))
  assert.equal(fitted(e.id,-1),null)
  assert.equal(fitted(e.id,32+e.floors),null)
}
assert(Object.keys(atlas).length>2600)
console.log('✓ 89 additional live model heights, individual previews and camera bounds')
for(const city of ['city','south','chengpu']){
  const s=sample(city),roads=s.projects.filter(p=>['road','avenue'].includes(p.type))
  const lots=s.projects.filter(p=>canPaint(p)&&['residence','shop','villa','office'].includes(p.type))
  assert(lots.length)
  const full=JSON.stringify(s.projects)
  for(let theme=0;theme<5;theme++){
    const rows=roads.flatMap(p=>paintPlan(s,{road:p.id,theme}))
    for(const row of rows)if(lots.includes(row.p)&&!row.ambiguous)assert(row.next)
    const changes=lots.map(p=>({id:p.id,next:alternatives(p).find(e=>e.theme===theme).id}))
    apply(s,{kind:'restyle',changes})
    if(theme===0||theme===3){
      const check=decode(encode(s)).s
      apply(check,{kind:'undoPaint'})
      assert.equal(JSON.stringify(check.projects)===full,true)
    }
    apply(s,{kind:'undoPaint'})
    assert.equal(JSON.stringify(s.projects)===full,true)
  }
  console.log('✓',city,lots.length,'residential, office and retail properties across five styles')
}
