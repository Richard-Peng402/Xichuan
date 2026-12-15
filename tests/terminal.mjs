import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decode,encode} from '../src/sim/archive.mjs'
import {dayStart,project} from '../src/sim/common.mjs'
import {go} from '../tools/rail-diversion.mjs'
import {apply} from '../src/sim/engine.mjs'
import {bayPose,platformOf,yardVehicles} from '../src/models/coachYard.mjs'
import {coachBoard} from '../src/models/departureBoard.mjs'
import {vehicleGeometry} from '../src/models/vehicles.mjs'
import {building} from '../src/models/parcels.mjs'

const sample=readFileSync(new URL('../examples/commute.qichuan.json',import.meta.url),'utf8')
const s=decode(sample).s,station=project(s,s.casefile.hub),dispatch=s.outbound.hubs[0],midnight=dayStart(s.now)
assert.equal(station.id,dispatch.id)
const yard=(q=s,site=station,time=q.now)=>{
  const out=[]
  yardVehicles(q,site,time,(where,run,bay)=>out.push({where,run,bay}))
  return out
}
const read=()=>coachBoard(s,station.id)
const at=minute=>{go(s,midnight+minute);return yard()}
const before=encode(s),parking=bayPose(station,1)
assert.deepEqual(yard().map(o=>o.where),[parking])
assert.deepEqual(read().rows,[['07:50','预约 33']])
assert.equal(read().text,'候车检票')
assert.equal(encode(s),before)
assert.equal(yard(s,{...station,upgrade:false}).length,0)
assert.equal(yard(s,{...station,on:false}).length,0)
assert.equal(yard(s,{...station,closedUntil:s.now+1}).length,0)
assert.equal(building('depot')[0].dials?.length||0,0)
assert.equal(building('depot',0,1,false,true)[0].dials?.length,2)
const liner=vehicleGeometry('liner')
for(let i=0;i<liner.p.length;i+=3){
  assert.ok(Math.abs(liner.p[i])<1.52&&liner.p[i+1]<3.65&&liner.p[i+1]>=0&&Math.abs(liner.p[i+2])<5.5)
}
for(let turn=0;turn<4;turn++){
  const p={...station,turn}
  for(let b=1;b<=2;b++){
    const lead=bayPose(p,b,1),stop=bayPose(p,b),axle=bayPose(p,b,.5)
    const distance=(q,r)=>Math.hypot(q.x-r.x,q.z-r.z)
    assert.ok(Math.abs(distance(stop,lead)-2*distance(stop,axle))<1e-6)
    assert.ok(lead.y<=axle.y&&axle.y<=stop.y)
    assert.ok(distance(stop,bayPose(p,3-b))>9)
  }
}
const extra=decode(sample).s,hub=extra.outbound.hubs[0]
for(let i=1;i<6;i++)hub.runs.push({...hub.runs[0],at:midnight+470+4*i})
assert.deepEqual(hub.runs.map(r=>platformOf(hub,r)),[1,2,1,2,1,2])
assert.deepEqual(yard(extra).map(v=>v.bay),[1,2])
assert.equal(coachBoard(extra,station.id).rows.length,3)
const actual=project(extra,station.id)
actual.powered=false
assert.ok(coachBoard(extra,station.id).off)
extra.outbound.days.at(-1).work=false
assert.equal(yard(extra).length,0)
at(469);assert.equal(read().text,'停止检票')
assert.equal(at(470)[0].run.boarded,33)
assert.equal(read().text,'早班结束')
assert.deepEqual(read().rows,[['07:50','乘车 33']])
const leaving=at(471)[0].where
assert.ok(leaving.z>parking.z)
assert.equal(at(472).length,0)
assert.equal(at(1061).length,0)
assert.deepEqual(at(1062)[0].where,leaving)
assert.deepEqual(at(1063)[0].where,parking)
assert.equal(s.outbound.days.at(-1).paid,33)
assert.equal(at(1067).length,0)
apply(s,{kind:'close',id:station.id,minutes:480})
assert.equal(read().notice,true)
assert.match(read().until,/01:47$/)
assert.equal(yard().length,0)
console.log('✓ Clock, two rotating bays, manifest board, 07:50 departure, 17:43 return, exceptions, no changes to the ledger')
