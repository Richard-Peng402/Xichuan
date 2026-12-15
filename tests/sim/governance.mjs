import assert from 'node:assert/strict'
import {newCity} from '../../src/sim/world.mjs'
import {day,project,person,household,money,sum} from '../../src/sim/common.mjs'
import {available,operatingPayment} from '../../src/sim/finance.mjs'
import {respondDepartment,forecast} from '../../src/sim/council.mjs'
import {reviewDesk} from '../../src/sim/mandates.mjs'
import {installed,upgrades} from '../../src/sim/upgrades.mjs'
import {lineSeats} from '../../src/sim/transit.mjs'
import {address} from '../../src/sim/network.mjs'
import {apply,advanceTo,validate} from '../../src/sim/engine.mjs'
import {encode,decode} from '../../src/sim/archive.mjs'

const start=newCity()
apply(start,{kind:'blueprint'})
function run(s,at,decision=()=>1){
  while(s.now<at||s.queue[0]?.at<=at){
    advanceTo(s,at)
    for(const d of s.pending.slice())apply(s,{kind:'decision',id:d.id,index:decision(d)})
  }
  validate(s)
}
run(start,day*367+650)
const clone=(s=start)=>decode(encode(s)).s
assert.ok(start.council.handover)
assert.ok(start.council.seats.every(v=>v.resident&&person(start,v.resident).local))
assert.throws(()=>apply(start,{kind:'appoint',key:'mayor',choice:2}))
assert.throws(()=>apply(start,{kind:'delegate',key:'council',rank:2}))
{
  const a=clone(),b=clone()
  const w=()=>({policy:'headway',value:15,text:'客流需要加开班次。'})
  apply(a,{kind:'delegate',key:'transport',rank:0})
  respondDepartment(a,'transport',w())
  assert.equal(a.pending[0]?.kind,'department')
  assert.equal(a.policy.headway,start.policy.headway)
  assert.equal(advanceTo(a,a.now+day).processed,0)
  apply(a,{kind:'decision',id:a.pending[0].id,index:1})
  assert.equal(a.policy.headway,start.policy.headway)
  respondDepartment(b,'transport',w())
  assert.equal(b.policy.headway,15)
  assert.equal(b.pending.length,0)
  assert.ok(b.networkVersion>start.networkVersion)
  assert.equal(b.council.departments.transport.actions.at(-1).rank,1)
  console.log('✓ review, routine authorisation and rejection preserve powers')
}
{
  const s=clone()
  const relief=apply(s,{kind:'relief',id:s.firms.find(f=>f.sector==='machinery').id,method:'grant',amount:65000})
  const caucus=s.council.seats[0].party
  const talks=apply(s,{kind:'confer',id:relief.id,party:caucus,position:1})
  assert.ok(talks.by)
  assert.throws(()=>apply(s,{kind:'confer',id:relief.id,party:caucus,position:1}))
  const record=forecast(s,relief)
  const absent=record.votes.filter(r=>r.abstain)
  assert.ok(absent.length)
  for(const r of absent){
    const a=person(s,r.resident)
    assert.ok(household(s,a.family).memberIds.some(id=>person(s,id).job?.firm===relief.data.firm))
    assert.ok(!r.yes)
  }
  apply(s,{kind:'hearing',id:relief.id})
  assert.equal(relief.hearing.participants,s.people.filter(p=>p.hearings?.some(r=>r.motion===relief.id)).length)
  assert.equal(relief.hearing.yes,s.people.filter(p=>p.hearings?.find(r=>r.motion===relief.id)?.yes).length)
  run(s,relief.due)
  if(relief.status==='denied')assert.ok(!s.funds.ledger.some(x=>x.motion===relief.id))
  console.log('✓ employees recuse from relief despite outreach, individual participation tallies',absent.length,relief.hearing.participants)
}
{
  const s=clone()
  for(const key of ['transport','welfare','housing'])apply(s,{kind:'delegate',key,rank:2})
  const result=advanceTo(s,s.now+45*day)
  assert.ok(result.stopped)
  const d=s.pending[0],m=s.motions[d.motion-1]
  assert.ok(m.autonomous&&m.type==='capital'&&d.kind==='capital')
  assert.equal(m.status,'passed')
  const old=available(s)
  assert.equal(s.projects.length,15)
  const denied=clone(s),retained=clone(s)
  apply(denied,{kind:'decision',id:d.id,index:1})
  assert.equal(denied.projects.length,15)
  apply(retained,{kind:'decision',id:d.id,index:2})
  assert.equal(retained.projects.at(-1).status,'plan')
  assert.equal(retained.projects.at(-1).finance,null)
  apply(s,{kind:'decision',id:d.id,index:0})
  assert.deepEqual(available(s),old)
  assert.equal(s.projects.at(-1).status,'review')
  assert.equal(s.motions.at(-1).type,'appropriation')
  run(s,day*580,()=>0)
  const plans=s.motions.filter(v=>v.autonomous)
  assert.ok(plans.some(x=>x.department==='welfare'))
  assert.ok(plans.some(x=>x.department==='housing'))
  assert.ok(plans.some(x=>x.department==='transport'))
  for(const p of s.projects.slice(15)){
    const a=p.motions.map(id=>s.motions[id-1])
    assert.ok(a.some(m=>m.type==='capital'&&m.execution==='effective'))
    const budget=a.find(m=>m.type==='appropriation')
    if(budget.status==='denied')assert.equal(p.finance,null)
  }
  console.log('✓ autonomous motions, stopped before site approval, rejection, plan-only and separate budget',plans.map(m=>m.title))
}
{
  const s=clone()
  for(const id of [7,8,11,13]){
    apply(s,{kind:'upgrade',id})
    assert.throws(()=>apply(s,{kind:'upgrade',id}))
    assert.ok(!project(s,id).upgrade)
  }
  run(s,s.now+60*day)
  for(const id of [7,8,11,13]){
    const p=project(s,id),u=upgrades[p.type]
    assert.equal(installed(p),u.base+u.extra)
    assert.equal(p.upgrade.paid,u.amount)
    assert.equal(p.book.by['设施扩容'],-u.amount)
    assert.ok(p.book.records.some(r=>r.kind==='设施扩容'&&r.project===id&&r.delta===-u.amount))
    assert.equal(s.services.work[p.upgrade.order-1].state,'done')
    assert.throws(()=>apply(s,{kind:'upgrade',id}))
  }
  assert.equal(s.service.power,5640)
  assert.equal(s.service.water,1520)
  assert.equal(lineSeats(s,address(project(s,11))),38)
  console.log('✓ installed capacity, added jobs and treasury ledger agree with completed jobs')
}
{
  const s=clone()
  const proposal=apply(s,{kind:'upgrade',id:8})
  const a=available(s)
  operatingPayment(s,a.cash,'测试','一般预算压力')
  run(s,proposal.due)
  assert.equal(proposal.status,'denied')
  assert.ok(!project(s,8).upgrade)
  assert.equal(available(s).capital,a.capital)
  console.log('✓ new equipment appropriation blocked by lack of operating cash')
}
{
  const s=clone()
  for(const key of ['transport','housing','welfare','treasury'])apply(s,{kind:'delegate',key,rank:2})
  apply(s,{kind:'appoint',key:'transport',choice:-1})
  assert.equal(reviewDesk(s,'transport').proposal,undefined)
  const motion=apply(s,{kind:'reform',system:'manager'})
  apply(s,{kind:'hearing',id:motion.id})
  run(s,s.now+60*day,d=>{
    assert.ok(d.motion!==motion.id)
    return 1
  })
  assert.ok(motion.votes.length)
  if(motion.status==='passed'){
    assert.equal(s.council.system,'manager')
    assert.ok(motion.referendum.yes*2>motion.referendum.count)
  }
  assert.equal(s.council.departments.housing.rank,2)
  assert.equal(s.council.departments.transport.current,-1)
  apply(s,{kind:'appoint',key:'transport',choice:2})
  console.log('✓ no planner veto on reforms, preserved appointments, no agenda by a vacant office',motion.status)
}
