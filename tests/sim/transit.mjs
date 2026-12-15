import assert from 'node:assert/strict'
import {newCity,stats} from '../../src/sim/world.mjs'
import {layouts} from '../../src/sim/plans.mjs'
import {day,project,calendar,targetAfter,schedule} from '../../src/sim/common.mjs'
import {apply,advanceTo,validate} from '../../src/sim/engine.mjs'
import {encode,decode} from '../../src/sim/archive.mjs'
import {startTrip,trafficState,estimate} from '../../src/sim/traffic.mjs'
import {busMap,scheduled,splitTransit} from '../../src/sim/transit.mjs'
import {findRoute,distribute} from '../../src/sim/network.mjs'
import {linePanel,transitSummary} from '../../src/game/transitUI.mjs'

// Set up a normally approved and paid-for bridge, then isolate the afternoon
// movement events. Fixtures explicitly control headways and the final seat.
const town=newCity()
apply(town,{kind:'blueprint'})
advanceTo(town,138*day+980)
const bridge=apply(town,{kind:'place',mode:'city',spec:layouts.delta.bridge})
apply(town,{kind:'hearing',id:bridge.motions[0]})
advanceTo(town,365*day+615)
assert.equal(bridge.status,'open')
const home=town.projects.find(p=>p.type==='residence').id
const care=town.projects.find(p=>p.type==='care').id
const job=town.projects.find(p=>p.type==='factory').id
const shop=town.projects.find(p=>p.type==='shop').id
const station=town.projects.find(p=>p.type==='station').id
const service=(s,from,to)=>splitTransit(s,findRoute(s,project(s,from),project(s,to),'bus')).parts[0]
const clone=s=>decode(encode(s)).s
function fixture(s,d){
  s.now=d*day+1053
  const pendingBirths=s.queue.filter(e=>e.kind==='birth')
  s.queue=[];s.interrupt=null
  for(const e of pendingBirths)schedule(s,e.at,e.kind,e.data,e.rank)
  schedule(s,(d+1)*day,'day',{},0)
  s.traffic=trafficState()
  s.stats=stats(s.now)
  s.policy.headway=16
  s.policy.busSeats=1
  for(const a of s.people)a.trip=0
  s.families[0].care=care
  s.people[0].location=job
  distribute(s)
  return s
}
const trip=(s,from,to)=>startTrip(s,{kind:'probe',from,to,mode:'bus',purpose:'ride'})
const collect=s=>startTrip(s,{kind:'person',from:job,to:care,person:1,mode:'bus',deadline:Math.floor(s.now/day)*day+1080,
  purpose:'pickup',ref:{person:1,family:1}})
function reach(s,t,observe=false){
  while(s.now<t||s.queue[0]?.at<=t){
    const target=observe?Math.min(t,Math.max(s.now+1,Math.floor(targetAfter(s.now,.016)))):t
    const r=advanceTo(s,target,{maxEvents:observe?1:Infinity})
    if(observe){
      const uid=busMap(s).lines[0]?.directions[0].uid
      if(uid)linePanel(s,{id:uid})
      transitSummary(s,{page:0})
    }
    assert.ok(r.processed||r.reached)
  }
  validate(s)
}
function afternoon(s,d,spare,observe=false){
  fixture(s,d)
  const earlier=spare?0:trip(s,job,home)
  const reuse=trip(s,home,shop)
  const id=collect(s)
  const r=s.traffic.trips[id],start=r.run
  if(!spare)assert.equal(s.traffic.trips[earlier].run,start)
  assert.equal(s.traffic.trips[reuse].run,start,'different stops share the same run')
  const at=s.traffic.runs[start].at
  reach(s,at,observe)
  // Save after the first boarding but before a downstream passenger gets on.
  const copy=clone(s),goal=s.now+70
  reach(s,goal,observe);reach(copy,goal,!observe)
  assert.ok(encode(s)===encode(copy),'observing, chunk size and in-flight reload do not change outcomes')
  const report=s.people[0].journeys.findLast(p=>p.id===id&&p.purpose==='pickup')
  const run=s.traffic.services.find(v=>v.key===start)
  assert.equal(run.peak,1)
  assert.ok(report.ok)
  if(spare){
    assert.equal(report.denied,0)
    assert.equal(report.late,0)
    assert.equal(report.steps[0].run,start)
    // The second rider overlaps this longer journey and must wait.
    assert.equal(run.rejected,1)
  }else{
    assert.equal(report.denied,1)
    assert.equal(run.passengers,2,'a vacated seat is reusable on non-overlapping stretches')
    assert.equal(report.steps[0].reason,'满载')
    assert.ok(report.late>0)
    assert.ok(s.families[0].ledger.some(v=>v.reason.includes('延时托管')&&v.value<0))
  }
  return report
}
const w=clone(town)
const cost=w.families[0].lateFees
const a=afternoon(w,367,true,true),b=afternoon(w,368,false),fee=w.families[0].lateFees
assert.ok(fee>cost)
const c=afternoon(w,369,true,true)
assert.equal(w.families[0].lateFees,fee)
assert.ok(calendar(a.start).focus&&!calendar(b.start).focus)
assert.deepEqual([a.denied,b.denied,c.denied],[0,1,0])
const same=afternoon(clone(town),367,false)
assert.deepEqual([same.minutes,same.late,same.cost],[b.minutes,b.late,b.cost])
console.log('✓ three pickups, disjoint seat reuse, FIFO, missed seat, recovery, carried fees',fee-cost,'late',b.late,'min')

const closed=fixture(clone(town),367)
const id=collect(closed)
const oldRun=closed.traffic.trips[id].run
const end=closed.now+80
apply(closed,{kind:'close',id:station,minutes:60})
assert.ok(!closed.traffic.runs[oldRun])
assert.equal(busMap(closed).lines.length,0)
reach(closed,end)
const tripDone=closed.people[0].journeys.findLast(r=>r.purpose==='pickup')
assert.ok(tripDone.steps.some(r=>r.mode==='walk'))
assert.ok(busMap(closed).lines.length>0)
const queue=fixture(clone(town),367)
apply(queue,{kind:'trunk',from:home,to:job})
assert.ok(service(queue,home,job).service)
assert.throws(()=>apply(queue,{kind:'trunk',from:home,to:home}))
apply(queue,{kind:'close',id:bridge.id,minutes:120})
assert.throws(()=>apply(queue,{kind:'trunk',from:home,to:job}))
assert.ok(splitTransit(queue,findRoute(queue,project(queue,home),project(queue,job),'bus')).parts.some(p=>p.mode==='ferry'))
console.log('✓ station closure cancels waiting, walk fallback, restored routes, isolation by ferry')


const water=fixture(clone(town),367)
apply(water,{kind:'close',id:bridge.id,minutes:240})
water.policy.ferrySeats=1
// Two distinct seat queues, the truck deck and the foot lounge. In each,
// the final customer has to board a newly created later departure.
for(let j=0;j<5;j++)startTrip(water,{kind:'probe',from:job,to:home,mode:'truck',purpose:'delivery'})
for(let j=0;j<2;j++)startTrip(water,{kind:'probe',from:job,to:home,mode:'walk',purpose:'walk'})
reach(water,water.now+136)
const boats=water.traffic.services.filter(r=>r.mode==='ferry')
assert.equal(boats.length,2)
assert.deepEqual(boats.map(r=>r.pcu),[8,2])
assert.deepEqual(boats.map(r=>r.deck),[Array(4).fill("truck"),["truck"]])
assert.deepEqual(boats.map(r=>r.peak),[1,1])
assert.equal(boats[0].rejected,2)
assert.ok(boats.every(r=>Number.isInteger(r.until)))
assert.equal(Object.keys(water.traffic.trips).length,0)
console.log('✓ ferry rebooking after both car deck and seats fill, no invalid event timestamp')

