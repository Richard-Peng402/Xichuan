import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decode,encode} from '../../src/sim/archive.mjs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {closureSurvey} from '../../src/sim/downtime.mjs'
import {dockPlan,dockSlot,dockImpact} from '../../src/sim/handling.mjs'
import {day,project} from '../../src/sim/common.mjs'
import {go} from '../../tools/rail-diversion.mjs'
import {batchRecord} from '../../src/sim/orders.mjs'
const packed=readFileSync(new URL('../../examples/steel.qichuan.json',import.meta.url),'utf8')
const read=()=>decode(packed).s,copy=s=>decode(encode(s)).s
const sample=read(),t=sample.now,order=sample.casefile.first
const port=s=>project(s,18)
const batch=(s,i=2)=>batchRecord(s,order+i-1)
const at=(s,i)=>dockSlot(s,batch(s,i))
const invoice=s=>s.logistics.orders[order]
const stop=(s,minutes,id=18)=>apply(s,{kind:'close',id,minutes})
const first=encode(sample),terms=dockPlan(sample,port(sample))
assert.equal(terms.jobs.length,30)
assert.deepEqual(terms.jobs.slice(0,3).map(j=>[j.door,j.work,j.done]),[[2,40,2],[3,40,0],[1,40,0]])
assert.equal(terms.jobs.at(-1).load,false)
assert.equal(dockImpact(sample,port(sample),t+day,t+day+80),null)
const impact=closureSurvey(sample,port(sample),t,480).apron
assert.deepEqual(impact,{affected:30,volume:580.167,delay:480,end:terms.until+480})
assert.equal(encode(sample)===first,true)
const a=read(),r=stop(a,480)
assert.deepEqual(r.actual.apron,impact)
const cost=invoice(a).value
assert.equal(at(a).paused,t)
assert.equal(at(a).done,2)
go(a,t+444)
assert.equal(batch(a).status,'loading')
assert.equal(batch(a).retries,0)
assert.equal(at(a).done,2)
assert.equal(dockPlan(a,port(a),a.now,r.end).jobs[0].finish,t+518)
const c=copy(a)
for(const s of [a,c]){
  go(s,t+480)
  assert.equal(at(s).done,2)
  assert.equal(at(s).delay,480)
  assert.equal(at(s).end,t+518)
  assert.equal(invoice(s).value,cost)
  go(s,t+497)
  assert.equal(at(s).done,19)
  stop(s,25);go(s,t+510)
  stop(s,70);go(s,t+580)
  assert.equal(at(s).done,19)
  assert.equal(at(s).delay,563)
  assert.equal(at(s).end,t+601)
  go(s,t+600)
  assert.equal(at(s).done,39)
  assert.equal(batch(s).status,'loading')
  go(s,t+601)
  assert.equal(batch(s).depart,t+601)
  assert.equal(at(s,3).start,t+601)
  go(s,t+day*3)
  assert.equal(invoice(s).delivered,600)
  assert.equal(invoice(s).value,cost)
  assert.equal(invoice(s).returned,0)
  assert.deepEqual(Array.from({length:28},(_,i)=>batch(s,i+3).depart-batch(s,i+2).depart),Array(28).fill(40))
  assert.equal(at(s).delay,563)
}
assert.deepEqual(encode(c)===encode(a),true)
const b=read()
const plan=apply(b,{kind:'scheduleClosure',id:18,at:t+38,minutes:120})
assert.equal(plan.forecast.apron.affected,29)
go(b,t+38)
assert.equal(plan.actual.apron.affected,29)
assert.equal(at(b,3).done,0)
go(b,t+158)
assert.equal(at(b,3).start,t+158)
assert.equal(at(b,3).delay,120)
assert.equal(at(b).delay,0)
const d=read()
stop(d,131,7);stop(d,197,9)
assert.equal(port(d).powered,false)
assert.equal(at(d).paused,t)
go(d,t+131)
assert.equal(at(d).end,t+169)
assert.equal(at(d).done,2)
const e=read()
stop(e,day*3)
go(e,t+day*2+60)
assert.equal(at(e).done,2)
const bad=copy(e)
batch(bad).dock.review++
assert.throws(()=>validate(bad),/货单/)
const missing=copy(e)
batch(missing).dock.until++
assert.throws(()=>validate(missing),/排期/)
go(e,t+day*3+38)
assert.equal(batch(e).depart,t+day*3+38)
assert.equal(batch(e).retries,0)
console.log('✓ Interruption of a working freight dock, delayed export, overlapping closures, power loss and overnight checks. 600 t delivered exactly once.')
