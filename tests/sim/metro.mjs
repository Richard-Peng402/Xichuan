import assert from 'node:assert/strict'
import {newCity} from '../../src/sim/world.mjs'
import {day,project,person} from '../../src/sim/common.mjs'
import {layouts} from '../../src/sim/plans.mjs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {quote} from '../../src/sim/land.mjs'
import {graph,findRoute,distribute,invalidate} from '../../src/sim/network.mjs'
import {startTrip} from '../../src/sim/traffic.mjs'
import {metroSeats,railPassenger} from '../../src/sim/rail.mjs'
import {decode,encode} from '../../src/sim/archive.mjs'
import {go} from '../../tools/rail-diversion.mjs'
import {appendRail} from '../../src/models/railway.mjs'
import {projectPanel} from '../../src/game/construction.mjs'
import {trafficPanel} from '../../src/game/networkUI.mjs'

const metro=(map='delta')=>({...layouts[map].rail,underground:true,label:''})
for(const map of Object.keys(layouts)){
  const s=newCity({map}),spec=metro(map)
  assert.equal(quote(s,spec).ok,false)
  apply(s,{kind:'blueprint'})
  const p=apply(s,{kind:'plan',spec})
  assert.ok(p.depth>=12&&p.kw>300&&p.portals.length===2)
  assert.equal(quote(s,spec).ok,false)
  assert.equal(quote(s,{...spec,x:p.endX,z:p.endZ,endX:p.x,endZ:p.z}).ok,false)
  for(const low of [true,false])for(const work of [true,false]){
    const out=[]
    appendRail(out,p,low,'city',work)
    assert.equal(out.length,2)
    for(const {g,ids} of out){
      assert.ok(g.p.every(Number.isFinite)&&g.i.length>0)
      assert.equal(ids[0],p.id)
    }
  }
  validate(s)
}
{
  const s=newCity()
  apply(s,{kind:'blueprint'})
  const p=apply(s,{kind:'plan',spec:{...metro(),z:-140,endX:-100,endZ:-20}})
  assert.ok(p.depth>=12&&p.length===233)
  assert.ok(quote(s,layouts.delta.rail).ok)
  assert.ok(quote(s,layouts.delta.bridge).ok)
  assert.ok(quote(s,layouts.delta.future[1]).ok)
  validate(s)
}
console.log('✓ 三张地图均可选站，允许斜向下穿地块，拒绝重复隧道，施工与竣工各两座站口')

const s=newCity()
apply(s,{kind:'blueprint'})
go(s,138*day+980)
const p=apply(s,{kind:'place',mode:'city',spec:metro()})
apply(s,{kind:'hearing',id:p.motions.at(-1)})
go(s,410*day+485)
{
  const queue=Object.values(s.traffic.runs).find(r=>r.project===p.id&&r.part.underground&&r.ids.length)
  const riders=queue.ids.map(id=>[s.traffic.trips[id].person,id])
  assert.equal(p.passengers,p.lifetimeUsers)
  assert.equal(queue.capacity,metroSeats)
  assert.ok(riders.length>0&&riders.every(([id])=>person(s,id)?.alive))
  for(const id of [p.id,9,4,5]){
    const city=decode(encode(s)).s
    apply(city,{kind:'close',id,minutes:120})
    const replay=decode(encode(city)).s
    for(const w of [city,replay])go(w,s.now+118)
    assert.equal(encode(city),encode(replay))
    for(const [who,trip] of riders){
      const j=person(city,who).journeys.find(q=>q.id===trip)
      assert.equal(j.ok,id!==4)
      assert.equal(j.rail,id===5)
      assert.equal(j.ferry,id===p.id||id===9)
      if(id===4)assert.equal(j.cost,0)
    }
  }
  queue.capacity++
  assert.throws(()=>validate(s),/地铁/)
  queue.capacity--
}
console.log('✓ 真实候车人群按封路、停电、停运状态改乘或中断，读档后票款与结果一致')
go(s,410*day+610)
const home=project(s,12),factory=project(s,14)
assert.ok(p.on&&p.passengers>0&&p.publicFees>0&&p.loads===0&&p.railGoods===0)
assert.ok(s.people.some(a=>a.journeys.some(j=>j.steps.some(q=>q.line?.includes('地铁')&&!q.denied))))
assert.ok(findRoute(s,home,factory,'rail').parts.some(q=>q.underground))
assert.equal(findRoute(s,home,factory,'haul').rail,false)
assert.equal(graph(s).cargoRails,0)
assert.match(projectPanel(s,{},p)[2],/地铁运营/)
assert.doesNotMatch(projectPanel(s,{},p)[2],/货列/)
assert.match(trafficPanel(s,{tab:'lines',page:0})[2],/新建地铁/)
assert.doesNotMatch(trafficPanel(s,{tab:'lines',page:0})[2],/货列/)
const at=s.now
for(let i=0;i<=metroSeats;i++)startTrip(s,{kind:'probe',from:home.id,to:factory.id,mode:'rail'})
go(s,at+5)
const copy=decode(encode(s)).s
go(s,at+20);go(copy,at+20)
assert.equal(encode(s),encode(copy))
const runs=s.traffic.services.filter(r=>r.at>=at&&r.project===p.id&&r.start==='-160,-40')
assert.ok(runs[0].peak===metroSeats&&runs[0].rejected===1)
assert.equal(runs[1].at-runs[0].at,railPassenger(s,true))
assert.ok(runs[1].passengers>=1)
apply(s,{kind:'close',id:5,minutes:180})
assert.ok(p.on&&!home.connected&&findRoute(s,home,factory,'rail').rail)
assert.equal(findRoute(s,home,factory,'haul'),null)
apply(s,{kind:'close',id:9,minutes:90})
assert.ok(!p.on&&!graph(s).rails)
go(s,s.now+90)
assert.ok(p.on&&!home.connected)
console.log('✓ 市议会批准施工，居民购票，满载顺延，候车存档续跑，渡线关闭不运货，断电停运后恢复')

// Three disconnected roads. Provide power to isolate routing and force a
// transfer at the shared middle node. No spurious through leg or free ride.
{
  const w=newCity()
  const plan=spec=>apply(w,{kind:'plan',spec})
  for(const [x,z] of [[-420,-20],[-300,-140],[-120,-20]]){
    const road=plan({type:'road',x,z,endX:x+60,endZ:z})
    const power=plan({type:'power',x:x+20,z:z-20,turn:0})
    for(const q of [road,power])q.status='open'
  }
  for(const [x,z,endX,endZ] of [[-420,-20,-300,-140],[-300,-140,-120,-20]]){
    const rail=plan({type:'rail',underground:true,x,z,endX,endZ})
    rail.status='open'
  }
  invalidate(w);distribute(w)
  const route=findRoute(w,'-420,-20','-120,-20','rail')
  assert.equal(route.parts.filter(q=>q.underground).length,2)
  assert.equal(route.cost,w.policy.railFare*2)
  assert.equal(findRoute(w,'-420,-20','-120,-20','haul'),null)
}
console.log('✓ 同站换乘跨越三个不相连街区，两段分别计费')
