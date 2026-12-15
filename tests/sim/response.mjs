import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decode,encode} from '../../src/sim/archive.mjs'
import {incident,stationStatus} from '../../src/sim/response.mjs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {day,project,person,household,firm} from '../../src/sim/common.mjs'
import {available} from '../../src/sim/finance.mjs'
import {installed} from '../../src/sim/upgrades.mjs'
import {quote} from '../../src/sim/land.mjs'
import {go} from '../../tools/rail-diversion.mjs'
import {agencyOf} from '../../src/sim/envelopes.mjs'
import {appendLot,building} from '../../src/models/parcels.mjs'
import {inscribed} from '../../src/models/plaques.mjs'

const {s}=decode(readFileSync(new URL('../../examples/city.qichuan.json',import.meta.url),'utf8'))
const act=(op,id,type)=>apply(s,{kind:'response',op,id,type})
const clone=s=>decode(encode(s)).s
assert.equal(s.services.response,undefined)
assert.throws(()=>act('drill',25,'fire'),/启用/)
const v=act('enable')
assert.equal(v.count,0)
const before=available(s).cash
const drill=act('drill',25,'police')
assert.equal(drill.station,31)
assert.ok(before>available(s).cash)
assert.throws(()=>act('drill',25,'police'),/仍在进行/)
const copy=clone(s)
go(s,s.now+65);go(copy,copy.now+65)
assert.deepEqual(copy.services.response,v)
assert.equal(drill.state,'done')
assert.ok(drill.legs[0].road.length>0)
assert.equal(v.calls,0)
assert.equal(v.drills,1)
const old=project(s,21),police=project(s,31)
const unfinished=act('drill',25,'medical')
assert.equal(unfinished.state,'missed')
assert.equal(unfinished.fee,0)
assert.match(unfinished.result,/没有综合医院/)
for(const [p,role] of [[old,'hospital'],[police,'fire']]){
  const proposed={type:p.type,x:p.x,z:p.z,turn:p.turn,response:role}
  const {site}=quote(s,proposed,{ignore:p.id})
  assert.equal(site.response,role)
  assert.ok(site.jobs>p.jobs&&site.kw>p.kw&&site.water>p.water&&site.days>p.days&&site.cost>p.cost)
  assert.equal(quote(s,{...proposed,response:'wrong'},{ignore:p.id}).ok,false)
}
const clinic=act('equip',21),fire=act('equip',31)
assert.throws(()=>act('equip',21),/不具备/)
assert.ok(!old.response&&!police.response)
const oldCapacity=installed(old)
go(s,s.now+50*day)
assert.equal(clinic.status,'passed')
assert.equal(fire.status,'passed')
assert.equal(old.response,'hospital')
assert.equal(police.response,'fire')
assert.equal(old.name,'北门综合医院')
assert.equal(police.name,'北门消防站')
for(const p of [old,police])for(const low of [false,true]){
  const out=[]
  appendLot(out,p,low)
  const mesh=out[0].g
  const [source]=building(p.type,p.skin,p.floors,low,p.response==='hospital')
  assert.ok(mesh.bake&&mesh.bake.removed>0)
  assert.notEqual(mesh.i.length,source.i.length)
  const [other]=building(p.type,p.skin,p.floors,!low,!!p.upgrade,p.sector,p.style,false,0,p.response)
  if(low)assert.ok(mesh.i.length<other.i.length*.45,'远景应保留独立的简化轮廓')
  else assert.ok(mesh.i.length>source.i.length,'专用近景需要比旧设施更丰富的细节')
  if(!low)assert.ok(inscribed(out).some(q=>q.title===p.name))
}
assert.equal(installed(old),oldCapacity+60)
assert.equal(installed(police),0)
assert.equal(agencyOf(police),'fire')
assert.equal(agencyOf(old),'health')
assert.ok(!s.families.some(h=>h.safety===31))
assert.equal(firm(s,old.firm).max,20)
assert.ok(stationStatus(s,old).beds>0)
assert.ok(v.calls>0)
assert.throws(()=>act('equip',31),/不具备/)
const alert=type=>incident(s,{type,ticket:1234})
const medical=alert('medical')
assert.equal(medical.station,21)
assert.equal(stationStatus(s,old).occupied,1)
go(s,s.now+35)
const patient=person(s,medical.patient)
assert.equal(medical.state,'care')
assert.equal(medical.legs.length,2)
assert.equal(patient.location,21)
assert.ok(medical.until>s.now)
assert.equal(stationStatus(s,old).busy,0)
const admitted=clone(s)
go(admitted,medical.until);go(s,medical.until)
assert.deepEqual(admitted.services.response,v)
assert.equal(medical.state,'done')
assert.ok(!patient.inCare&&patient.health>medical.acute)
assert.equal(stationStatus(s,old).occupied,0)
const fireCall=alert('fire')
const target=project(s,fireCall.site),condition=target.condition
assert.equal(fireCall.station,31)
go(s,s.now+140)
assert.equal(fireCall.state,'done')
assert.ok(target.condition<condition)
const theft=alert('police')
assert.equal(theft.state,'missed')
assert.match(theft.result,/失窃/)
assert.equal(household(s,theft.family).ledger.at(-1).reason,'失窃损失')
const unit=firm(s,old.firm),staff=unit.workforce
unit.workforce=0
assert.match(act('drill',25,'medical').result,/人员不足/)
unit.workforce=staff
apply(s,{kind:'close',id:31,minutes:120})
assert.equal(act('drill',25,'fire').state,'missed')
go(s,s.now+121)
assert.equal(act('drill',25,'fire').state,'out')
validate(s)
const invalid=clone(s)
invalid.projects[20].response='fire'
assert.throws(()=>validate(invalid),/应急设施用途/)
console.log('✓ drills and calls, local votes, conversion, staffing, dispatch fees, hospital admission, fire loss, theft and replay')
