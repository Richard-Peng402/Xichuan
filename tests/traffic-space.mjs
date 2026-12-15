import assert from 'node:assert/strict'
import {Euler,Quaternion} from '../vendor/three.mjs'
import {sample,trafficSnapshot} from '../tools/assetSets.mjs'
import {go} from '../tools/rail-diversion.mjs'
import {vehicleGeometry} from '../src/models/vehicles.mjs'
import {footprint,overlaps,roadSpace} from '../src/models/trafficSpace.mjs'
import {locateVehicle,displayVehicle,visitTraffic} from '../src/game/mobility.mjs'
import {pose} from '../src/models/parcels.mjs'
import {encode} from '../src/sim/archive.mjs'

for(const k of ['truck','bus','coach','liner','taxi','car']){
  const a=footprint(k,pose()),{p}=vehicleGeometry(k)
  for(let i=0;i<p.length;i+=3)assert(Math.abs(p[i])<=a.w&&Math.abs(p[i+2])<=a.l,k+' outside clearance')
  for(const offset of [-120,-11.999,0,23.99]){
    const check=roadSpace()
    assert(check(k,pose(offset,0,offset)))
    assert(!check(k,pose(offset+.2,0,offset-.1,Math.PI*.5)))
    assert(check(k,pose(offset,6,offset)))
    assert(check(k,pose(offset+2*a.w+.01,0,offset)))
  }
}

const s=sample('chengpu')
let poses=0,omitted=0,grades=0
function check(t){
  const cars=[],ordered=[]
  visitTraffic(s,t,(kind,skin,v,id,track)=>{
    if(!v)return
    ordered.push(v)
    if(id)return // Terminal operations use their own real bays and doors.
    const nominal=locateVehicle(s,track,t)
    assert.deepEqual(displayVehicle(s,track,t),v)
    assert(Math.hypot(v.x-nominal.x,v.z-nominal.z)<=25)
    const a=footprint(kind,v)
    for(const b of cars)assert(!overlaps(a,b),'road vehicles intersect at '+t)
    cars.push(a)
  })
  const raw=s.traffic.vehicles.filter(v=>v.start<=t&&v.end>t&&locateVehicle(s,v,t))
  omitted+=raw.length-cars.length
  const models=trafficSnapshot(s,t)
  assert.equal(ordered.length,models.length)
  for(const [i,src] of ordered.entries()){
    const q=models[i].poses[0]
    assert(q.x===src.x&&q.y===src.y&&q.z===src.z&&q.ry===src.ry)
    if(!src.rx)continue
    const expected=new Quaternion().setFromEuler(new Euler(src.rx,src.ry,0,'YXZ'))
    assert(Math.abs(expected.dot(new Quaternion(q.qx,q.qy,q.qz,q.qw))-1)<1e-12)
    grades++
  }
  poses+=models.length
  return [raw.length,cars.length]
}
const base=encode(s)
const first=check(s.now)
console.log('Morning',first)
assert.equal(first[0],151)
assert(first[1]>80&&first[1]<151)
assert.equal(encode(s)===base,true)
for(let minute=0;minute<80;minute++){
  if(minute)go(s,s.now+1)
  for(const offset of [0,.33,.83])check(s.now+offset)
}
assert(poses>2000&&grades>10&&omitted>0)
console.log('✓ 07:30 raw vs separated',first,'240 instants,',poses,'poses,',grades,'on gradients,',omitted,'overlapping placements omitted')

