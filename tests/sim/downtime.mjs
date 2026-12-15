import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {day,dayStart,project,person} from '../../src/sim/common.mjs'
import {encode,decode} from '../../src/sim/archive.mjs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {activeClosure,closureSurvey,nextClosure} from '../../src/sim/downtime.mjs'
import {go} from '../../tools/rail-diversion.mjs'

const packed=readFileSync(new URL('../../examples/commute.qichuan.json',import.meta.url),'utf8')
const read=()=>decode(packed).s
const copy=s=>decode(encode(s)).s
const base=read(),date=dayStart(base.now),id=base.casefile.ferry
const p=s=>project(s,id)
const order=(s,at,minutes=480)=>apply(s,{kind:'scheduleClosure',id,at,minutes})
const daily=s=>s.outbound.days.at(-1)
const cancel=(s,r)=>apply(s,{kind:'cancelClosure',id,plan:r.id})
const initial=encode(base)
for(const [hour,people,overlap] of [[405,62,33],[480,32,0],[720,65,0]]){
  const review=closureSurvey(base,p(base),date+hour,480)
  assert.deepEqual([review.people,review.booked],[people,overlap])
}
assert(encode(base)===initial,'preview must not change city state')
const s=read(),first=order(s,date+412)
assert.equal(first.forecast.booked,33)
assert.throws(()=>order(s,date+480),/已预约/)
assert.throws(()=>cancel(s,{id:239}))
cancel(s,first)
const second=order(s,date+480)
assert.equal(p(s).on,true)
assert.equal(second.id,first.id+1)
assert.throws(()=>cancel(s,first))
const copyBefore=copy(s)
go(s,first.at)
assert.equal(p(s).on,true)
assert(!activeClosure(s,p(s)))
assert.equal(nextClosure(p(s)),second)
go(s,second.at)
assert(!p(s).on)
assert.equal(activeClosure(s,p(s)),second)
assert(!nextClosure(p(s)))
assert.equal(second.actual.booked,0)
assert.equal(daily(s).boarded,33)
assert.throws(()=>cancel(s,second))
const during=copy(s)
go(s,second.end-1)
assert(!p(s).on)
go(s,second.end)
assert(p(s).on)
go(s,date+1130)
assert.equal(daily(s).paid,33)
for(const q of [copyBefore,during]){
  go(q,s.now)
  assert(encode(s)===encode(q),'cancelled or restored shutdown changed results')
}
const early=read(),bad=order(early,date+412)
go(early,bad.at)
const branch=copy(early)
go(early,date+1090)
go(branch,early.now)
assert(encode(early)===encode(branch))
assert.equal(bad.missed,33)
assert.equal(bad.lost,daily(s).wages)
assert.equal(bad.examples.length,6)
assert(bad.examples.every(v=>person(early,v).regional.stage==='missed'))
assert.equal(bad.boarded,0)
assert.equal(daily(early).paid,0)
assert.equal(p(early).on,true)

const night=read(),late=order(night,date+1320,480)
go(night,date+day+360)
assert(p(night).on)
assert(!activeClosure(night,p(night)))
assert.equal(p(night).closedUntil,0)
const changed=read(),booked=order(changed,date+480)
apply(changed,{kind:'close',id,minutes:120})
go(changed,date+480)
assert.equal(booked.state,'skipped')
go(changed,date+540)
assert(p(changed).on)
for(const [at,len] of [[base.now,60],[base.now+1,0],[base.now+366*day,30],[base.now+.5,480],[NaN,90]]){
  assert.throws(()=>order(base,at,len))
}
assert(encode(base)===initial)
const damaged=read(),v=order(damaged,date+480)
damaged.queue=damaged.queue.filter(e=>e.id!==v.event)
assert.throws(()=>validate(damaged),/缺少执行/)
console.log('✓ Planned closure, no-effect survey, cancellation, overnight resumption, appointment loss and three reloads')

