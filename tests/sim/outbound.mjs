import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {go} from '../../tools/rail-diversion.mjs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {decode,encode} from '../../src/sim/archive.mjs'
import {day,dayStart,household,money,person,project,sum} from '../../src/sim/common.mjs'
import {endOutsideJob,planOutbound,commuterSeats,quoteOutside,regionalFare,returnMinutes,verifyOutbound} from '../../src/sim/outbound.mjs'
import {followPosition} from '../../src/game/follow.mjs'

const snapshot=readFileSync(new URL('../../examples/commute.qichuan.json',import.meta.url),'utf8')
const original=()=>decode(snapshot).s
const duplicate=s=>decode(encode(s)).s
const s=original(),c=s.casefile,dep=c.depart,due=dep+returnMinutes,rider=c.rider
const a=person(s,rider),j=a.regional,h=household(s,a.family),hub=project(s,c.hub)
const today=x=>x.outbound.days.at(-1)
const fee=x=>money(sum(household(x,person(x,rider).family).ledger.filter(q=>q.at>=c.start&&q.person===rider),q=>q.value))
const d=today(s),dispatch=s.outbound.hubs[0]
assert.equal(commuterSeats(s,hub),1440)
assert.deepEqual([d.eligible,d.scheduled,d.booked,d.capacity,dispatch.runs.length],[33,48,33,1440,1])
assert.equal(j.depart,dayStart(s.now)+470)
assert.ok(!a.job&&a.location===h.home)
go(s,j.leave+1)
assert.ok(a.trip)
assert.equal(followPosition(s,rider).trip,a.trip)
const feeder=duplicate(s)
go(s,dep-1)
assert.equal(a.location,c.hub)
assert.equal(j.stage,'gate')
assert.ok(j.arrival<=dep-2)
const gate=duplicate(s)
go(s,dep)
assert.equal(j.stage,'outside')
assert.equal(a.location,0)
assert.equal(a.outsideUntil,due)
assert.match(followPosition(s,rider).caption,/市外工作/)
assert.deepEqual([d.booked,d.boarded,d.missed,d.fees,d.wages],[33,33,0,33*regionalFare,0])
assert.equal(fee(s),-14-regionalFare)
const outside=duplicate(s),closedGate=duplicate(s),removedGate=duplicate(s)
go(s,due-1)
assert.equal(d.paid,0)
go(s,due)
assert.equal(d.paid,33)
assert.equal(a.location,c.hub)
assert.equal(a.outsideUntil,undefined)
assert.equal(j.stage,'homeward')
assert.equal(fee(s),a.coachPay.net-a.coachPay.outCost)
const returning=duplicate(s)
go(s,due+80)
const w=a.coachPay
assert.ok(w.homeOK&&w.feeder&&w.homeTrip)
assert.equal(a.location,h.home)
assert.equal(fee(s),money(w.net-w.outCost-w.homeCost))
assert.equal(fee(s),310.98)
assert.deepEqual([d.wages,d.tax],[10950.05,657.02])
for(const q of [feeder,gate,outside,returning]){
  go(q,due+80)
  assert.equal(encode(q),encode(s),'reload must not change who was paid, the itinerary or minutes')
}

// A closure has different consequences depending on the leg. Boarding
// closes two minutes before departure. A coach already away still returns.
for(const id of [c.ferry,c.hub]){
  const q=original()
  apply(q,{kind:'close',id,minutes:480})
  go(q,due+80)
  const r=today(q),x=person(q,rider)
  assert.deepEqual([r.missed,r.boarded,r.fees,r.wages,r.tax,r.paid],[33,0,0,0,0,0])
  assert.equal(x.regional.stage,'missed')
  assert.ok(x.coachPay.at<c.start)
  assert.ok(!household(q,x.family).ledger.some(v=>v.at>=c.start&&['跨城往返票','区域市场工资'].includes(v.reason)))
  assert.match(x.regional.problem,id===c.ferry?/路线/:/月台/)
}
apply(closedGate,{kind:'close',id:c.hub,minutes:720})
go(closedGate,due+2)
assert.equal(today(closedGate).paid,33)
assert(!person(closedGate,rider).outsideUntil)

// Exercise loss of the only drop-off site during a paid shift. No new
// contracts or wages during the wait, even across the next morning.
const p=project(removedGate,c.hub)
go(removedGate,due-1)
p.status='removed'
go(removedGate,due+15)
assert.equal(person(removedGate,rider).regional.stage,'due')
const wait=duplicate(removedGate)
go(wait,due+14*60)
const x=person(wait,rider)
assert.equal(x.regional.stage,'due')
assert.equal(x.outsideUntil,due+15*60)
assert.equal(today(wait).paid,0)
assert.equal(wait.outbound.days.at(-2).wages,d.wages)
project(wait,c.hub).status='open'
go(wait,due+15*60)
assert.equal(x.outsideUntil,undefined)
assert.equal(x.regional.worked,a.regional.worked)
assert.equal(x.coachPay.at,due)
assert.equal(x.location,c.hub)

// A fully cleared timetable must not prevent the first offer tomorrow.
const empty=original()
empty.outbound.days.at(-1).booked=0
Object.assign(empty.outbound.hubs[0],{seats:0,runs:[],booked:0})
const estimate=()=>({cost:0,minutes:10,mode:'walk'})
assert.equal(quoteOutside(empty,{group:[a]},project(empty,h.home),estimate).regional,c.hub)
const pool=original()
for(const a of pool.people)endOutsideJob(pool,a,'测试招聘')
pool.queue=pool.queue.filter(e=>e.kind!=='coachOut'&&e.data.purpose!=='connector')
pool.outbound.days.pop()
const ill=person(pool,rider)
ill.health=25
planOutbound(pool,estimate)
assert.ok(!ill.regional&&today(pool).sick>=1&&ill.health===30)
verifyOutbound(pool)
for(const corrupt of [
  q=>q.outbound.days.at(-1).paid++,
  q=>q.queue.find(e=>e.kind==='coachOut').data.riders.fill(rider),
  q=>q.queue=q.queue.filter(e=>e.kind!=='coachOut'),
  q=>delete q.outbound,
  q=>person(q,rider).regional.stage='outside',
  q=>person(q,rider).coachPay.net++
]){
  const q=original()
  corrupt(q)
  assert.throws(()=>validate(q))
}
go(s,dayStart(dep)+44*day+1000)
assert.equal(s.outbound.days.length,31)
assert(s.outbound.days.filter(v=>!v.work).every(v=>!v.boarded&&!v.missed&&!v.fees&&!v.paid))
duplicate(s)
console.log('✓ Cross-boundary hiring, 33 wage slips, ferry outage, four reloads, delayed return and monthly roll-over')

