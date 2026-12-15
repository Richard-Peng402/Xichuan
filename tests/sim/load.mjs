import assert from 'node:assert/strict'
import {rushHour,populationGrid} from '../../tools/rush-hour.mjs'
import {roadPeak,roadCount,rollTraffic} from '../../src/sim/traffic.mjs'
import {day} from '../../src/sim/common.mjs'

const grid=populationGrid(10000)
for(const outage of [false,true]){
  const result=[true,false,false].map((f,j)=>rushHour(grid,outage,f,[192,192,1500][j]))
  const hash=outage?'ba5c8b41':'784942c8'
  for(const r of result){
    assert.deepEqual([r.passengers,r.late,r.refused,r.reroutes,r.stranded,r.hash],
      outage?[3321,54,59,229,0,hash]:[3321,44,53,0,0,hash])
  }
  assert.ok(result[0].focus&&!result[1].focus&&!result[2].focus)
}
// Old files counted traffic by road in load. New files retain only one value
// per directed lane. Outstanding minute reservations survive midnight once.
const {s}=grid,t=s.traffic
const key='-20,0>0,0',other='0,0>20,0',midnight=day*5
t.load={[key]:17}
t.slots={[key]:{at:midnight,used:4},[other]:{at:midnight-1,volume:42,used:1}}
assert.equal(roadCount(s,key),17)
assert.equal(roadPeak(s),42)
s.now=midnight
rollTraffic(s)
assert.equal(roadCount(s,key),0)
assert.deepEqual(t.lastLoad,{[key]:17,[other]:42})
assert.deepEqual(t.slots,{[key]:{at:midnight,used:4,volume:0}})
t.slots[key].volume=2
assert.equal(t.lastLoad[key],17)
s.now+=day;rollTraffic(s)
assert.deepEqual(t.slots,{})
assert.deepEqual(t.lastLoad,{[key]:2})
console.log('✓ 10k routine and outage trip hashes, timing-independent queues, old file and midnight reservation rollover')
