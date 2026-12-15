import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {day,project,person,firm,money,tonnes,sum} from '../../src/sim/common.mjs'
import {catchments,beginStorm,surveyDrainage,floodSite} from '../../src/sim/drainage.mjs'
import {treatmentCost,recordFumes,wind,predictSite} from '../../src/sim/environment.mjs'
import {demandRatio} from '../../src/sim/upgrades.mjs'
import {quote} from '../../src/sim/land.mjs'
import {encode,decode} from '../../src/sim/archive.mjs'
import {go} from '../../tools/rail-diversion.mjs'
import {petitionPanel} from '../../src/game/petitions.mjs'

const example=name=>decode(readFileSync(new URL('../../examples/'+name+'.qichuan.json',import.meta.url),'utf8')).s
const copy=w=>decode(encode(w)).s
function balance(report){
  assert.equal(report.gross,report.held+report.net)
  assert.equal(report.net,sum(report.rows,r=>r.net))
  assert.equal(report.held,sum(report.rows,r=>r.storage))
  assert.equal(report.held,sum(report.devices,d=>d.used))
  const roofs=report.rows.flatMap(r=>r.plots)
  assert.equal(new Set(roofs).size,roofs.length,'one drain per property')
  for(const r of report.rows){
    assert.ok(r.net>=0&&r.net<=r.gross)
    assert.equal(r.storage,sum(r.devices,d=>d.amount))
  }
  for(const d of report.devices){
    assert.equal(d.used,sum(d.allocations,q=>q.amount))
    assert.equal(d.used+d.remaining,d.capacity)
    assert.ok(d.remaining>=0&&d.capacity<=d.rated)
    const owner=report.rows.find(t=>t.plots.includes(d.id))
    assert.ok(report.rows.filter(t=>d.links.includes(t.id)).every(t=>t.group===owner.group),'a culvert cannot cross open water')
  }
}
const wet=example('rain'),before=encode(wet),at=wet.casefile.rainAt
for(let mm=10;mm<=140;mm+=5)balance(catchments(wet,mm))
assert.equal(encode(wet),before)
const proposed=floodSite(wet,105,'basin'),site=quote(wet,proposed)
assert.ok(site.ok)
balance(catchments(wet,105,site.site))
assert.equal(encode(wet),before,'a site survey is read only')
assert.throws(()=>beginStorm(wet,141),/降雨量异常/)
const dry=copy(wet),off=copy(wet)
const normal=surveyDrainage(copy(wet))
assert.equal(demandRatio(wet,project(wet,17)),normal.held/540)
go(dry,at)
const safe=dry.services.storms.at(-1)
assert.deepEqual([safe.road,safe.mm,safe.gross,safe.held,safe.protected],[0,70,1119,400,[3]])
assert.ok(project(dry,3).on)
apply(off,{kind:'close',id:9,minutes:480})
assert.ok(!project(off,17).on)
assert.equal(catchments(off,70).devices[0].capacity,0)
const serial=copy(off)
go(off,at)
const t=off.services.storms.at(-1)
assert.deepEqual([t.road,t.gross,t.held,t.mm,t.minutes,t.households,t.depth],[3,1119,0,70,643,31,15])
assert.equal(project(off,12).lastFlood,at)
assert.equal(project(off,12).connected,false)
assert.equal(project(off,3).on,false)
assert.equal(project(off,3).pondDepth,t.depth)
const closed=copy(off)
go(off,at+642)
assert.ok(!project(off,3).on)
go(off,at+643)
assert.ok(project(off,3).on&&project(off,17).on)
assert.equal(project(off,3).pondDepth,undefined)
assert.equal(project(off,3).waterline,undefined)
for(const s of [serial,closed]){
  go(s,at+643)
  assert.equal(encode(s)===encode(off),true,'restoration at a different time changed a storm outcome')
}
const city=example('city'),sources=city.community.cases.filter(r=>r.topic==='fumes')
assert.ok(sources.some(r=>r.voices&&!r.motion))
assert.deepEqual(sources.filter(r=>r.motion).map(r=>r.action.value),[20,40,60,80])
for(const r of sources){
  assert.equal(sum(r.samples,t=>t.people),r.members)
  assert.equal(sum(r.samples,t=>t.voices),r.voices)
  for(const t of r.samples){
    assert.equal(project(city,t.source).type,'factory')
    assert.ok(project(city,t.home).units>0&&t.air<72)
  }
  if(!r.motion)continue
  const m=city.motions[r.motion-1]
  assert.equal(m.data.case,r.id)
  assert.equal(m.data.key,'scrubber')
  assert.equal(m.status,'passed')
  assert.equal(r.control+20,m.data.value)
  assert.ok(m.yes>=m.needed)
  const body=petitionPanel(city,{id:r.id,page:0})[2]
  assert.match(body,/已通过/)
  assert.ok(body.includes('go:motion:'+m.id))
}
const old=JSON.stringify(sources)
assert.equal(city.policy.scrubber,80)
assert.ok(city.people.some(a=>a.exposureLoss>0&&a.exposedDays))
go(city,Math.floor(city.now/day)*day+2*day+1420)
const f=city.firms.find(f=>f.sector==='steel'&&f.stack)
assert.equal(f.stack.retained,tonnes(f.stack.raw*.8))
assert.ok(f.month.treatment>=f.stack.fees&&f.stack.fees>0)
assert.ok(Math.abs(f.stack.fees-treatmentCost('steel',f.outputToday,80))<.02)
assert.equal(JSON.stringify(sources),old,'petition evidence changed retrospectively')
for(const p of city.projects.filter(p=>p.units&&p.status==='open')){
  const q=p.environment
  assert.ok(q.air>=5&&q.air<=100&&q.noise>=0&&q.noise<=100)
  assert.equal(q.at,city.now)
}
assert.ok(city.services.sampled===city.now&&wind(city).from===city.services.wind)
validate(city)
const branch=copy(city),mill=firm(branch,f.id),cash=mill.cash,cost=mill.month.cost
const {fees,raw,retained}=mill.stack
branch.policy.scrubber=0
recordFumes(branch,mill,1)
assert.equal(mill.stack.retained,retained)
assert.equal(mill.cash,cash)
assert.equal(mill.stack.raw,tonnes(raw+4.65))
branch.policy.scrubber=40
recordFumes(branch,mill,2)
const amount=treatmentCost('steel',2,40)
assert.equal(mill.stack.retained,tonnes(retained+3.72))
assert.equal(mill.cash,money(cash-amount))
assert.equal(mill.month.cost,money(cost+amount))
assert.equal(mill.stack.fees,money(fees+amount))
const noControl=copy(city)
firm(noControl,f.id).stack.retained=0
assert.ok(city.projects.filter(p=>p.units).some(p=>predictSite(noControl,p).air<predictSite(city,p).air))
const legacy=JSON.parse(encode(wet)).payload.city
delete legacy.policy.scrubber
for(const p of legacy.projects)delete p.environment
delete legacy.services.storms
delete legacy.services.readings
const restored=decode(encode(legacy)).s
go(restored,at+day+1420)
assert.ok(restored.services.storms.length&&restored.services.readings.length)
assert.equal(restored.policy.scrubber,0)
console.log('✓ 27 rainfall projections, 2 weather branches, blackout and restore, 7 petitions, evidence at filing, 4 laws, shift charges, old saves')
