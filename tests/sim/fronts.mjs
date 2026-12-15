import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {newCity} from '../../src/sim/world.mjs'
import {decode,encode} from '../../src/sim/archive.mjs'
import {streetSections,streetPlan,streetCapacity,frontageUses} from '../../src/sim/fronts.mjs'
import {skeleton,nodeKey,frontage,intersects} from '../../src/sim/land.mjs'
import {considerBlueprint} from '../../src/sim/projects.mjs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {go} from '../../tools/rail-diversion.mjs'
import {day} from '../../src/sim/common.mjs'
const sample=key=>decode(readFileSync(new URL('../../examples/'+key+'.qichuan.json',import.meta.url),'utf8')).s
let layouts=0,lots=0,empty=0
function verify(s){
  const before=encode(s),network=skeleton(s)
  for(const r of streetSections(s)){
    for(const use of Object.keys(frontageUses)){
      for(const finance of ['developer','private']){
        let options={section:r.key,use,finance,space:finance==='private'?4:2}
        const {road,draft}=streetPlan(s,options)
        assert.equal(road.key,r.key)
        const q=considerBlueprint(s,draft)
        assert.ok(q.ok,q.error)
        assert.equal(draft.length,q.items.length)
        const forecast=streetCapacity(s,r,q.items)
        assert.equal(forecast.delegated,q.items.filter(t=>t.site.type==='zone').length)
        assert.ok(Number.isFinite(forecast.addWater+forecast.priorPower))
        if(!draft.length)empty++
        for(const [i,{site:p}] of q.items.entries()){
          assert.ok(network.nodes.get(nodeKey(...p.access)).streets.includes(r.id))
          const d=frontage(p.turn)
          assert.equal(d[r.axis],0)
          assert.ok((p.access[0]-p.x)*d[0]+(p.access[1]-p.z)*d[1]>0)
          for(const other of q.items.slice(0,i))assert.ok(!intersects(other.site.rect,p.rect))
          if(p.type==='zone')assert.ok(p.cap&&p.landUse)
          lots++
        }
        layouts++
      }
    }
  }
  assert.ok(before===encode(s),'survey modified the city or used a random draw')
}
const emptyMap=newCity()
assert.throws(()=>streetPlan(emptyMap),/先规划/)
for(const map of ['delta','bay','fjord']){
  const s=newCity({map})
  apply(s,{kind:'blueprint'})
  verify(s)
}
const city=sample('city')
verify(city)
const bridge=sample('bridge')
for(const input of [{section:'garbage'},{use:'constructor'},{space:-1},{sector:'__proto__'},{id:5},{side:'left'},{finance:'loan'}]){
  assert.throws(()=>streetPlan(bridge,input),RangeError)
}
const t=streetPlan(bridge,{section:'2-0',use:'residence',density:'high',side:'second'})
assert.equal(t.draft.length,3)
assert.ok(t.draft.every(a=>a.spec.turn===3))
assert.deepEqual(t.draft,streetPlan(bridge,{...t.options,side:'both'}).draft.filter(a=>a.spec.turn===3))
const original=encode(bridge)
const changes=t.draft.slice(0,2)
changes[0].spec.floors=9
changes[1].mode='joint'
const invalid=structuredClone(changes)
invalid[1].spec.floors=25
assert.throws(()=>apply(bridge,{kind:'blueprint',selection:invalid}),/层数/)
assert.ok(encode(bridge)===original)
const survey=considerBlueprint(bridge,changes)
const stats=streetCapacity(bridge,t.road,survey.items)
assert.equal(stats.units,115)
const before=bridge.projects.length
assert.equal(apply(bridge,{kind:'blueprint',selection:changes}),2)
assert.equal(bridge.projects.length,before+2)
for(const [i,p] of bridge.projects.slice(before).entries()){
  assert.equal(p.fund,changes[i].mode)
  assert.deepEqual(p.rect,survey.items[i].site.rect)
}
go(bridge,bridge.now+200*day)
assert.ok(bridge.projects.slice(before).some(p=>p.status==='open'))
validate(bridge)
const bend=newCity()
apply(bend,{kind:'plan',spec:{type:'road',x:-300,z:-200,endX:-100,endZ:-340}})
const spans=streetSections(bend)
assert.equal(spans.length,2)
assert.notEqual(spans[0].axis,spans[1].axis)
verify(bend)
const p=streetPlan(bend,{section:spans[1].key})
assert.equal(streetCapacity(bend,spans[1],[]).ready,false)
assert.ok(p.draft.length)
apply(bend,{kind:'blueprint',selection:p.draft})
assert.throws(()=>apply(bend,{kind:'cancel',id:1}),/依赖/)
console.log('✓',layouts,'street layouts,',lots,'lots,',empty,'correctly left empty, bent streets, no mutation, capacity, rejection, construction')
