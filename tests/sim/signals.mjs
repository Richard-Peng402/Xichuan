import assert from 'node:assert/strict'
import {BufferAttribute} from '../../vendor/three.mjs'
import {newCity,stats} from '../../src/sim/world.mjs'
import {day,project,person,household,schedule,money} from '../../src/sim/common.mjs'
import {graph,invalidate,edgeMinutes} from '../../src/sim/network.mjs'
import {chooseTrip,startTrip,trafficState} from '../../src/sim/traffic.mjs'
import {apply,advanceTo,validate} from '../../src/sim/engine.mjs'
import {encode,decode} from '../../src/sim/archive.mjs'
import {spaces,usedSpaces} from '../../src/sim/streetControl.mjs'
import {greenTimes,phaseAt,phasePlan} from '../../src/sim/phase.mjs'
import {streetChunks} from '../../src/models/streets.mjs'
import {tickSignals} from '../../src/game/signalDisplay.mjs'
import {locateVehicle} from '../../src/game/mobility.mjs'
import {streetCommand,streetsPanel} from '../../src/game/streetsUI.mjs'
const clone=s=>decode(encode(s)).s
const enable=s=>apply(s,{kind:'streets',op:'enable'})
const change=(s,id,spaces)=>apply(s,{kind:'streets',op:'spaces',id,spaces})
const at='-300,-20'
const timing=(s,offset,east=50)=>apply(s,{kind:'streets',op:'signal',at,cycle:120,east,offset})
const s=newCity()
assert.match(streetsPanel(s,{})[2],/启用管理/)
enable(s)
apply(s,{kind:'blueprint'})
advanceTo(s,180*day+620)
assert.ok(s.history.some(r=>r.signalDelay&&r.parked))
const bill=apply(s,{kind:'policy',key:'parkingFare',value:3})
assert.equal(s.policy.parkingFare,0)
apply(s,{kind:'hearing',id:bill.id})
advanceTo(s,bill.due+1)
assert.equal(bill.status,'passed')
assert.equal(s.policy.parkingFare,3)
assert.ok(encode(s)===encode(clone(s)))
const g=graph(s),e=g.links.get('-320,-20>'+at)
const before=edgeMinutes(s,e,'car')
timing(s,0,75)
assert.ok(edgeMinutes(s,e,'car')<before)
assert.throws(()=>timing(s,0,76))
assert.throws(()=>timing(s,120))
assert.throws(()=>change(s,1,99))
assert.deepEqual(streetCommand('signal',at,k=>({lightPeriod:120,eastShare:75,lightOffset:10})[k]),
  {kind:'streets',op:'signal',at,cycle:120,east:75,offset:10})
const plan=phasePlan(s,at)
const times=[0,0,0]
for(let i=0;i<120;i++){
  const a=phaseAt(plan,true,i),b=phaseAt(plan,false,i)
  assert.ok(a.wait||b.wait)
  times[a.aspect]++
}
assert.deepEqual(times,[32,2,86])
assert.deepEqual(greenTimes(plan),[86,28])
const items=[]
for(const _ of streetChunks(items,s.projects)){}
const {g:road}=items.find(t=>t.g.signals?.some(r=>r.key===at))
const color=new BufferAttribute(road.c.slice(),4,true)
const view={layers:{roads:{children:[{userData:{signals:road.signals,zone:'city'},geometry:{attributes:{color}}}]}}}
const arm=road.signals.find(v=>v.east&&v.key===at)
tickSignals(view,s,0)
assert.equal(arm.last,2)
tickSignals(view,s,86/60)
assert.equal(arm.last,1)
tickSignals(view,s,90/60)
assert.equal(arm.last,0)
assert.equal(color.array[arm.ranges[0][0]],255)
assert.match(streetsPanel(s,{id:at})[2],/应用配时/)
assert.match(streetsPanel(s,{tab:'spaces',id:'1'})[2],/应用泊位数/)
assert.match(streetsPanel(s,{tab:'pricing'})[2],/停车费/)
console.log('✓ budget vote, live fares, phase split, signal ranking and Blender lens updates')

function fixture(){
  // Isolate movement events while retaining a voted city, its households,
  // public stalls, pending births and the ordinary archive validation.
  const x=clone(s),births=x.queue.filter(e=>e.kind==='birth')
  x.queue=[]
  schedule(x,Math.floor(x.now/day+1)*day,'day',{},0)
  for(const b of births)schedule(x,b.at,b.kind,b.data,b.rank)
  x.traffic=trafficState()
  x.stats=stats(x.now)
  for(const a of x.people)a.trip=0
  invalidate(x);enable(x)
  return x
}
function trip(x,id,from,to){
  const a=person(x,id)
  a.location=from;a.car=true
  const ref={person:id,family:a.family,purpose:'probe',from,to}
  return startTrip(x,{...ref,kind:'person',mode:'car',ref})
}
const x=fixture()
for(const p of x.projects)if(spaces(x,p))change(x,p.id,0)
const a=person(x,1),home=household(x,a.family),cash=home.cash
const origin=project(x,6),dest=project(x,8),drive=worker=>chooseTrip(x,origin,dest,worker,x.now,{mode:'car'})
assert.equal(drive(a),null)
change(x,11,1)
assert.equal(drive(a).r.parking.distance,60)
const chosen=trip(x,1,6,8)
assert.equal(usedSpaces(x,11),1)
assert.throws(()=>change(x,11,0))
assert.equal(drive(person(x,2)),null)
const copy=clone(x)
for(const c of [copy,x])advanceTo(c,c.now+15)
assert.ok(encode(copy)===encode(x))
const report=a.journeys.find(r=>r.id===chosen)
assert.equal(report.parking,11)
assert.equal(report.parkingFee,3)
assert.deepEqual(report.steps.map(st=>st.mode),['car','walk'])
assert.equal(x.stats.parkingFees,3)
assert.equal(x.funds.ledger.at(-1).delta,3)
assert.equal(money(cash-home.cash),report.cost)
trip(x,1,8,12)
assert.equal(usedSpaces(x,11),0)
validate(x)
console.log('✓ last public stall, in-flight save, real walk, city and household settlement, release')

const red=fixture(),green=clone(red)
for(const [w,offset] of [[red,60],[green,0]]){
  const phase=(offset+120-(w.now+2)*60%120)%120
  timing(w,phase)
  trip(w,1,6,14)
  advanceTo(w,w.now+2)
}
const v=red.traffic.vehicles[0],hold=Object.values(v.holds)[0]
assert.ok(hold[1]-hold[0]>.5)
assert.deepEqual(locateVehicle(red,v,hold[0]+.1),locateVehicle(red,v,hold[1]-.1))
assert.ok(red.traffic.streets.totals[at].delay>green.traffic.streets.totals[at].delay)
const bad=clone(red)
bad.traffic.streets.counts[1]=999
assert.throws(()=>validate(bad),/泊位/)
console.log('✓ red light holds a real car at the stop line, rejects corrupted reservations')
