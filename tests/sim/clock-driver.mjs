import assert from 'node:assert/strict'
import {largeTown} from '../../tools/large-town.mjs'
import {go} from '../../tools/rail-diversion.mjs'
import {day,calendar} from '../../src/sim/common.mjs'
import {advanceTo,apply,validate} from '../../src/sim/engine.mjs'
import {encode,decode} from '../../src/sim/archive.mjs'
import {housingSurvey} from '../../src/sim/householdChoices.mjs'
import {rentAt} from '../../src/sim/population.mjs'
import {jumpGoal,pauseClock} from '../../src/game/runner.mjs'
import {clockDriver} from '../../src/game/clockDriver.mjs'

// Make every suspension point in the same single-player clock time out.
// A click during settlement must observe a complete event. A synchronous
// drain (hide/unload) must leave a delayed callback harmless.
const s=largeTown({count:2700})
go(s,31*day-21)
apply(s,{kind:'alert'})
const raw=encode(s),reference=decode(raw).s
const waiting=[],log=[],trace=[]
let t=0,commits=0,yields=0,reads=0
const driver=clockDriver(cb=>{waiting.push(cb);yields++},r=>{
  commits++;log.push('commit')
  if(r?.alert)trace.push(r.alert.text)
},e=>{throw e},()=>t+=20)
for(const goal of [31*day-1,31*day,31*day+320]){
  const u={jump:jumpGoal(s,'date',goal),speed:0}
  let guard=0
  do{
    driver.begin(s,u,0)
    if(driver.busy){
      assert.throws(()=>driver.begin(s,u,0),/结算/)
      const before=commits
      driver.after(()=>{
        assert(!driver.busy)
        assert.equal(commits,before+1)
        assert.equal(log.at(-1),'commit')
        validate(s);reads++
      })
      if(goal%day===0){
        driver.flush()
        assert(!driver.busy)
        assert.equal(commits,before+1)
      }
      while(waiting.length)waiting.shift()()
      assert.equal(commits,before+1)
    }
    assert(++guard<800)
  }while(u.jump)
  assert.equal(s.now,goal)
  advanceTo(reference,goal)
  if(reference.interrupt&&!reference.pending.length)apply(reference,{kind:'alert'})
  assert.equal(encode(s)===encode(reference),true,calendar(s.now).stamp+' '+s.now%day)
}
assert(reads>=3&&yields>25)
const copy=decode(raw).s,u={jump:jumpGoal(copy,'days',1),speed:0}
const stop=clockDriver(cb=>waiting.push(cb),()=>log.push('committed'),e=>{throw e},()=>t+=20)
stop.begin(copy,u,0)
assert(stop.busy)
stop.after(()=>{pauseClock(u);log.push('paused')})
stop.flush()
assert.deepEqual(log.slice(-2),['committed','paused'])
assert(!u.jump&&!u.speed)
const restored=decode(encode(copy)).s
const time=copy.now
while(waiting.length)waiting.shift()()
assert.equal(time,copy.now)
go(restored,31*day+420);go(copy,31*day+420)
assert(encode(restored)===encode(copy))

// Equal occupancies can have a different next vacant unit and ownership.
const p={id:1,type:'villa',units:3,households:[7],housing:{units:[{resident:7,share:1},{resident:0,share:0},{resident:0,share:1}]}}
const get=housingSurvey(s,rentAt).rent
assert.equal(get(s,p),rentAt(s,p))
p.households.push(10);p.housing.units[1].resident=10
assert.equal(get(s,p),rentAt(s,p))
p.housing.units[0].resident=0;p.housing.units[2].resident=9;p.households=[10,9]
assert.equal(get(s,p),rentAt(s,p))
console.log('✓',yields,'interruptible groups,',reads,'post-commit reads, month change, flush, pause, reload and resumption',trace)
