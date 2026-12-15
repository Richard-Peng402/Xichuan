import assert from 'node:assert/strict'
import {newCity} from '../../src/sim/world.mjs'
import {day,tonnes,money,project,firm,sum} from '../../src/sim/common.mjs'
import {layouts} from '../../src/sim/plans.mjs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {graph,findRoute} from '../../src/sim/network.mjs'
import {quote} from '../../src/sim/land.mjs'
import {railSeats,railWagons,nextTrain,railMinutes} from '../../src/sim/rail.mjs'
import {decode,encode} from '../../src/sim/archive.mjs'
import {jumpGoal,runClock} from '../../src/game/runner.mjs'
import {go,logisticsCity,dispatchSteel} from '../../tools/rail-diversion.mjs'
import {startTrip} from '../../src/sim/traffic.mjs'

const clone=s=>decode(encode(s)).s
const close=(s,id,minutes=1440)=>apply(s,{kind:'close',id,minutes})
function jump(s,watch,id){
  apply(s,{kind:'alert'})
  const u={jump:jumpGoal(s,watch,id)}
  let done
  while(u.jump)done=runClock(s,u,0,10)
  validate(s)
  return done
}
for(const [map,plan] of Object.entries(layouts)){
  const s=newCity({map})
  assert.equal(quote(s,plan.rail).ok,false)
  apply(s,{kind:'blueprint'})
  for(const spec of [plan.bridge,...plan.future])apply(s,{kind:'plan',spec})
  const site=apply(s,{kind:'plan',spec:plan.rail})
  assert.ok(site.length>=120)
  assert.ok(site.piers.length>=4&&site.piers.every(([d,y])=>site.deck>=y+6.79))
  assert.ok(!quote(s,{type:'road',x:site.x+20,z:site.z,endX:site.x+20,endZ:site.z+20}).ok)
  validate(s)
}
for(let i=8;i<=30;i++){
  const s=newCity()
  s.policy.railHeadway=i
  const departures=[]
  for(const kind of ['rail','railCargo'])for(let ready=0;ready<day*2;){
    const at=nextTrain(s,kind,ready)
    assert.ok(at>=ready)
    if(kind==='rail')assert.ok(at%day>=300&&at%day<=1380)
    if(at<day*2)departures.push(at)
    ready=at+1
  }
  departures.sort((a,b)=>a-b)
  for(let j=1;j<departures.length;j++)assert.ok(departures[j]-departures[j-1]>=railMinutes(980),'train paths must not overlap')
}
console.log('✓ two road terminals, all 3 maps, 23 operating intervals, protected rights of way')
{
  const s=newCity()
  apply(s,{kind:'blueprint'})
  go(s,138*day+980)
  const p=apply(s,{kind:'place',spec:layouts.delta.rail,mode:'city'})
  apply(s,{kind:'hearing',id:p.motions.at(-1)})
  go(s,367*day+650)
  assert.ok(p.on&&p.powered&&p.connected)
  assert.ok(p.passengers>100&&p.loads>0)
  const g=graph(s)
  assert.ok(g.rails===1&&g.nodes.get('-300,-40').pipes!==g.nodes.get('-160,-40').pipes)
  const sumKW=s.service.powerUsed
  const factory=project(s,14),home=project(s,12)
  assert.ok(!findRoute(s,home,factory,'car').rail)
  assert.ok(findRoute(s,home,factory,'rail').rail)
  assert.ok(findRoute(s,home,factory,'haul').rail)
  const next=jump(s,'train',p.id)
  assert.match(next.finish,/发车/)
  const vehicle=s.traffic.vehicles.at(-1)
  assert.ok(vehicle.mode==='rail'||vehicle.mode==='railCargo')
  assert.ok(vehicle.load<=railSeats)
  const copy=clone(s)
  go(copy,s.now+day);go(s,s.now+day)
  assert.ok(encode(s)===encode(copy))
  close(s,9,60)
  assert.equal(p.on,false)
  assert.equal(graph(s).rails,0)
  assert.ok(s.service.powerUsed<=sumKW-196)
  go(s,s.now+60)
  assert.ok(p.on)
  close(s,5,90)
  assert.equal(findRoute(s,home,factory,'truck'),null)
  assert.ok(findRoute(s,home,factory,'haul').rail)
  assert.equal(home.connected,true)
  close(s,p.id,30)
  assert.equal(home.connected,false)
  go(s,s.now+30)
  assert.equal(home.connected,true)
  console.log('✓ real rail passengers & imports, live services, replay, independent power grids, island supply')
}
const base=logisticsCity(),t=base.now
const plant=base.projects.find(p=>p.type==='factory')
const f=firm(base,plant.firm),stock=f.stock.steel,cash=f.cash
const first=dispatchSteel(base)
assert.equal(f.cash,money(cash-600*base.market.prices.steel))
assert.equal(f.pending.steel,600)
go(base,t+222)
const train=base.traffic.trips[base.logistics.cargo[first].trip].run
assert.ok(train.startsWith('railCargo/'))
assert.equal(project(base,16).on,true)
{
  const s=clone(base)
  close(s,17)
  assert.equal(s.traffic.runs[train],undefined)
  assert.match(jump(s,'batch',first+9).finish,/完成卸货/)
  const delivered=s.logistics.closed.filter(b=>b.order===first)
  assert.equal(delivered.length,10)
  const chain=delivered[0].route
  assert.equal(chain[0].end,chain[2].start)
  assert.equal(chain[1].mode,'railCargo');assert.ok(chain[1].denied)
  assert.equal(firm(s,f.id).pending.steel,400)
  assert.equal(firm(s,f.id).stock.steel,tonnes(stock+200))
  assert.equal(sum(Object.values(s.logistics.cargo).filter(b=>b.order===first),b=>b.amount),400)
  go(s,t+1440)
  const loads=s.logistics.closed.filter(b=>b.order===first)
  assert.equal(loads.length,30)
  assert.ok(loads.every(b=>b.route.some(r=>r.mode==='truck'&&r.via.includes(16))&&b.amount===20))
  assert.equal(firm(s,f.id).pending.steel,0)
  assert.equal(project(s,17).loads,0)
  console.log('✓ 600 t rerouted onto 30 trucks. After 10 unloads 200 t added, 400 pending. All 30 crossed the bridge.')
}
{
  const s=clone(base),rail=project(s,17),at=s.traffic.runs[train].at
  const before=rail.contract.settled
  go(s,at)
  assert.equal(rail.loads,1)
  assert.equal(rail.contract.settled,money(before+16))
  assert.equal(rail.publicFees,0)
  assert.equal(s.traffic.services.at(-1).tonnes,20)
  close(s,17)
  go(s,at+26)
  const load=s.logistics.closed.find(b=>b.id===first)
  assert.equal(load.route[1].mode,'railCargo')
  assert.ok(!load.route[1].denied)
  assert.equal(load.transitCost,16)
  assert.equal(load.route[2].start,load.route[1].end)
  console.log('✓ licensed rail fee paid once. A train already on the span unloads at the receiving station after closure.')
}
{
  const s=clone(base),at=s.now
  close(s,16,300)
  // Close both alternatives and the railway. Already-departed loads are
  // staged at the terminal until the line reopens, never sent back upstream.
  close(s,5,300);close(s,17,44)
  go(s,at+2)
  const b=s.logistics.cargo[first]
  assert.equal(b.status,'waiting')
  assert.equal(b.resume,'-160,-40')
  go(s,at+232)
  assert.equal(b.status,'delivered')
  assert.equal(b.route.filter(x=>x.mode==='truck').length,2)
  assert.equal(b.route.find(x=>x.mode==='railCargo'&&!x.denied).start,'-160,-40')
  assert.equal(b.retries,1)
}
{
  const s=clone(base),at=s.now
  close(s,16,300)
  // Add four empty test wagons to an actual order. The existing load
  // keeps its place and only the first two extra wagons can depart.
  const depot=s.projects.at(-1)
  for(let i=0;i<4;i++){
    startTrip(s,{kind:'freight',from:depot.id,to:plant.id,mode:'truck',ref:{id:0}})
  }
  go(s,at+32)
  const runs=s.traffic.services.filter(x=>x.project===17&&x.mode==='railCargo'&&x.at>=at)
  assert.ok(runs[0].peak===railWagons&&runs[0].rejected>=1)
  assert.ok(runs.every(r=>r.peak<=railWagons))
}
{
  const s=clone(base)
  const departure=461*day+376
  go(s,departure)
  close(s,16,105)
  const ride=()=>startTrip(s,{kind:'probe',from:12,to:14,mode:'rail'})
  for(let i=0;i<railSeats;i++)ride()
  const last=ride()
  go(s,departure+20)
  const runs=s.traffic.services.filter(x=>x.project===17&&x.mode==='rail'&&x.at>=departure)
  const r=runs[0]
  assert.ok(r.peak===railSeats&&r.rejected===1)
  assert.equal(s.traffic.trips[last]?.denied??runs[1]?.passengers,1)
  go(s,departure+50)
  assert.ok(!s.traffic.trips[last])
}
console.log('✓ relay station resume, active connection closed during wait, 3 freight wagons, 84 seats, next train rebooking')

