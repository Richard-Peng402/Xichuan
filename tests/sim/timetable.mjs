import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {day,project} from '../../src/sim/common.mjs'
import {decode,encode} from '../../src/sim/archive.mjs'
import {findRoute,address} from '../../src/sim/network.mjs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {departures,patterns,dispatchTime} from '../../src/sim/timetable.mjs'
import {busMap,previewTrunk,scheduled,splitTransit} from '../../src/sim/transit.mjs'
import {estimate,startTrip,sections} from '../../src/sim/traffic.mjs'
import {go} from '../../tools/rail-diversion.mjs'
const clone=s=>decode(encode(s)).s
const s=decode(readFileSync(new URL('../../examples/city.qichuan.json',import.meta.url),'utf8')).s
const spec={kind:'trunk',from:12,to:33,via:[44,45,47],out:'peak',back:'shift'}
const before=encode(s),sketch=previewTrunk(s,spec)
assert.equal(sketch.length,880)
assert.equal(encode(s)===before,true)
for(const bad of [{via:[39]},{via:[19]},{via:[47,44]},{via:[25,27,45,46]},{via:[44,44]},{via:[null]},{back:'unknown'}]){
  assert.throws(()=>apply(s,{...spec,...bad}))
  assert.equal(encode(s)===before,true,'rejected timetable modified the game')
}
apply(s,spec)
spec.via[0]=12
assert.equal(s.traffic.trunk.via[0],44)
spec.via[0]=44
const route=(a,b)=>findRoute(s,project(s,a),project(s,b),'bus')
const chosen=busMap(s).chosen
const [out,inbound]=chosen.directions
assert.deepEqual(out.nodes,inbound.nodes.slice().reverse())
assert.equal(out.pattern,'peak')
assert.equal(inbound.pattern,'shift')
const all=[12,44,45,47,33],named=all.map(i=>address(project(s,i)))
assert.deepEqual(out.nodes.filter(n=>named.includes(n)),named)
assert.equal(new Set(out.nodes).size,out.nodes.length)
const table=busMap(s)
const paths=table.lines.flatMap(r=>r.directions.flatMap(d=>d.keys))
assert.equal(paths.length,new Set(paths).size)
for(const from of all)for(const to of all){
  if(from===to)continue
  const leg=splitTransit(s,route(from,to))
  assert.equal(leg.parts.length,1)
  assert.equal(leg.parts[0].service,all.indexOf(from)<all.indexOf(to)?out:inbound)
  const t=estimate(s,route(from,to),s.now)
  const x=leg.parts[0],offset=x.service.offsets[x.from]
  assert.equal(t.via[0].at,scheduled(s,'bus',s.now+2,offset,x.service))
}
const ride=city=>{
  const id=startTrip(city,{kind:'probe',from:12,to:33,mode:'bus',purpose:'ride'})
  return city.traffic.trips[id]
}
const t=ride(s),at=t.next,r=t.run,cost=estimate(s,route(12,33),s.now).cost
assert.equal(at-s.now,20)
const stopped=clone(s),early=clone(s),enroute=clone(s)
const expected=sections(s,sketch)
go(s,at)
assert.ok(t.boardings===1&&t.steps.length===1&&t.cost===cost&&cost===4.25)
assert.deepEqual(t.steps[0].sections,expected)
const saved=clone(s)
go(s,at+10)
assert.equal(s.traffic.trips[t.id],undefined)
go(saved,at+10)
go(early,at+10)
assert.ok(encode(s)===encode(early)&&encode(s)===encode(saved))
const rider=enroute.traffic.trips[t.id]
go(enroute,at+1)
apply(enroute,{kind:'trunk',from:0,to:0})
go(enroute,at+10)
assert.equal(rider.steps.length,1,'boarded traveller was moved to a new bus')
assert.equal(rider.cost,cost)
const passenger=stopped.traffic.trips[t.id]
apply(stopped,{...spec,out:'even'})
assert.equal(passenger.reroutes,1)
assert.notEqual(passenger.run,r)
assert.equal(passenger.next-stopped.now,5)
assert.equal(passenger.cost,0)
apply(stopped,{kind:'close',id:42,minutes:90})
assert.equal(busMap(stopped).chosen,undefined)
assert.ok(busMap(stopped).reason)
const still=clone(stopped)
go(stopped,stopped.now+90)
go(still,stopped.now)
assert.equal(encode(still)===encode(stopped),true)
assert.ok(busMap(stopped).chosen)
assert.equal(busMap(stopped).chosen.directions[1].pattern,'shift')
assert.equal(passenger.cost,cost)
assert.equal(passenger.steps.filter(t=>t.cost).length,1)
assert.ok(passenger.steps.filter(t=>t.via).every(t=>!t.via.includes(42)))
assert.ok(passenger.boardings>=2)
validate(stopped)
let n=0
for(let headway=5;headway<=90;headway++)for(let lastBus=18;lastBus<=26;lastBus++){
  const p={headway,lastBus},even=departures(p)
  for(const pat of Object.keys(patterns)){
    const times=departures(p,pat)
    assert.equal(times.length,even.length)
    assert.equal(times[0],300)
    assert.equal(times.at(-1),even.at(-1))
    for(const [index,t] of times.entries()){
      if(index)assert.ok(t-times[index-1]>=5)
      assert.equal(dispatchTime(p,t,pat),t)
      assert.equal(dispatchTime(p,day+t+1,pat),day+(times[index+1]??(day+300)))
      assert.equal(dispatchTime(p,t-1,pat),t)
    }
    n++
  }
}
const peak=arr=>arr.filter(m=>m>=390&&m<540||m>=990&&m<1140).length
assert.ok(peak(departures(s.policy,'peak'))>peak(departures(s.policy)))
console.log('✓',n,'daily timetables, 20 stop pairs, longest route',out.length,'m, en-route dispatch change, three-leg detour, one fare, timetable restored')
