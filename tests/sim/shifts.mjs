import assert from 'node:assert/strict'
import {day,project,person,firm,clock,dayStart,money} from '../../src/sim/common.mjs'
import {newCity} from '../../src/sim/world.mjs'
import {apply,advanceTo,validate} from '../../src/sim/engine.mjs'
import {encode,decode} from '../../src/sim/archive.mjs'
import {workHours,shiftTimes,charterLimit,prepareShifts} from '../../src/sim/shifts.mjs'
import {nightCharge} from '../../src/sim/finance.mjs'
import {scheduled} from '../../src/sim/transit.mjs'
import {followPosition} from '../../src/game/follow.mjs'
import {go} from '../../tools/rail-diversion.mjs'

const duplicate=s=>decode(encode(s)).s
const s=newCity()
apply(s,{kind:'blueprint'})
const base=160*day
go(s,base+1381)
const company=s.firms.find(f=>f.transport?.charter),id=company.id,x=company.transport
assert.equal(x.ordinary,68)
assert.equal(x.n,11)
assert.equal(x.early,8)
const [a,b]=workHours(company,'night')
assert.equal(b-a,shiftTimes.night[1]-shiftTimes.night[0])
assert.equal(company.day.night.effective,company.day.night.arrived)
const prior=x.declined
go(s,base+b)
const left=company.workers.map(i=>person(s,i)).find(p=>p.lastCharterMiss===s.now)
assert.equal(x.booking.ids.length,charterLimit)
assert.equal(x.declined,prior+1)
assert.ok(left?.trip&&s.traffic.trips[left.trip].steps[0].denied)
const before=company.cash,old=company.month.cost
const rider=x.booking.ids[0]
const ready=duplicate(s),closed=duplicate(s)
go(s,s.now+2)
const act=person(s,rider),t=s.traffic.trips[act.trip],vehicle=s.traffic.trips[t.convoy],r=x.history.at(-1)
assert.equal(vehicle.ref.tickets.length,10)
assert.equal(new Set(vehicle.ref.tickets).size,10)
assert.equal(company.cash,money(before-r.charge))
assert.equal(company.month.cost,money(old+r.charge))
go(s,s.now+3)
const ferry=s.traffic.runs[vehicle.run]
assert.ok(ferry.part.mode==='ferry'&&ferry.ids.includes(vehicle.id))
const waiting=duplicate(s),reroute=duplicate(s)
for(const id of r.ids)assert.ok(followPosition(s,id)?.waiting)
go(s,ferry.at)
const actual=s.traffic.vehicles.find(v=>v.mode==='ferry'&&v.run===ferry.key)
assert.ok(actual.pcu>=1&&actual.deck.includes('coach'))
const afloat=duplicate(s)
const stop=base+1404
go(s,stop)
assert.equal(x.spent,money(x.history.reduce((n,b)=>n+b.charge+b.toll,0)))
assert.equal(r.toll,3,'one crossing charge per charter')
assert.equal(r.charge,31.12)
assert.equal(company.cash,money(before-34.12))
assert.equal(company.month.cost,money(old+34.12))
for(const i of r.ids){
  const ticket=person(s,i).journeys.at(-1)
  assert.deepEqual([ticket.mode,ticket.cost,ticket.minutes,ticket.ferry,ticket.employer],['shuttle',0,13,true,id])
  assert.equal(ticket.steps[1].run,ferry.key)
  assert.equal(person(s,i).location,x.to)
}
const other=left.journeys.at(-1)
assert.deepEqual([other.mode,other.cost,other.minutes,other.denied],['walk',3,16,1])
assert.match(other.steps[0].reason,/班车满员/)
const snapshots=[ready,waiting,afloat]
for(const world of snapshots){
  for(let k=0;world.now<stop||world.queue[0].at<=stop;k++){
    for(const i of r.ids)followPosition(world,i)
    advanceTo(world,stop,{maxEvents:k%3+1})
    validate(world)
  }
  assert.ok(encode(world)===encode(s),'queued, sailing, and tracked saves must be identical')
}
console.log('✓',clock(base+a),clock(base+b),'11 workers, 10 distinct sponsored journeys, 1 vehicle, 1 toll and a fare-paying independent traveller, identical saves from three stops')
go(s,base+day+1404)
assert.ok(x.history.at(-1).ids.includes(left.id),'an equally early worker passed over yesterday has priority')
const link=ferry.project
apply(closed,{kind:'close',id:link,minutes:90})
const y=firm(closed,id).transport
const expense=y.spent
go(closed,stop)
assert.equal(y.spent,expense)
assert.ok(!y.booking)
assert.ok(y.failed>0)
apply(reroute,{kind:'close',id:link,minutes:90})
go(reroute,stop)
const cancelled=firm(reroute,id).transport.history.at(-1)
assert.equal(cancelled.ok,false)
assert.equal(cancelled.toll,0)
assert.ok(cancelled.ids.every(i=>!person(reroute,i).trip&&!person(reroute,i).journeys.at(-1).ok))
console.log('✓ fair tie resolution and separate outcomes for cancellation before dispatch or interruption after dispatch')
for(let n=15;n<=60;n++){
  const p=newCity()
  p.policy.nightFerry=n
  const watch=new Set()
  let prev=0
  for(let t=0;t<=day*2;t++){
    const v=scheduled(p,'ferry',t)
    assert.ok(v>=t&&v>=prev&&v-t<=Math.max(60,n))
    prev=v
    if(v>1410&&v<day+310)watch.add(v)
  }
  assert.equal(nightCharge(n),145*(watch.size-5))
}
assert.equal(scheduled(s,'ferry',base+1391),base+1450)
// The real branch has light commuter traffic, including external workers returning home. The alternate
// branch has documented overnight crowding and room in the budget.
const quiet=duplicate(s)
const denied=apply(quiet,{kind:'policy',key:'nightFerry',value:30})
go(quiet,denied.due+4*day)
assert.equal(denied.status,'denied')
assert.equal(quiet.policy.nightFerry,60)
assert.ok(denied.night.passengers>0&&denied.night.passengers<2*denied.night.count)
assert.ok(denied.night.runs>0&&denied.night.cost===870&&denied.night.margin<0)
for(const r of s.history.slice(-28))Object.assign(r,{nightPeople:18,nightWait:18*43,nightMiss:4})
for(const m of s.funds.months.slice(-4))m.income=m.expense+65000
const proposal=apply(s,{kind:'policy',key:'nightFerry',value:30})
assert.equal(s.policy.nightFerry,60)
go(s,proposal.due+4*day)
assert.equal(proposal.status,'passed')
assert.ok(proposal.night.wait>35)
assert.ok(proposal.night.rejected>0)
assert.equal(scheduled(s,'ferry',base+1391),base+1420)
console.log('✓ overnight public schedules remain chronological across midnight. Extra sailings start only after a vote.')
