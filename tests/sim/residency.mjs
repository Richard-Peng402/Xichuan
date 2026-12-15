import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {day} from '../../src/sim/common.mjs'
import {exitDecision,departure,verifyReview} from '../../src/sim/residency.mjs'
import {validate} from '../../src/sim/engine.mjs'
import {decode,encode} from '../../src/sim/archive.mjs'

function trial(cash,school=false,owner=false,temper='稳健'){
  const h={local:true,home:1,at:0,memberIds:[1,2],cash,rent:2500,arrears:0,owner,mortgage:owner?{instalment:2500}:null,stress:72,discussion:[]}
  const s={now:126*day,projects:[{id:1,on:true,connected:true}],people:[
    {id:1,local:true,alive:true,age:34,contacts:[2],temper},
    {id:2,local:true,alive:true,age:10,school:school?21:0}
  ]}
  assert.equal(exitDecision(s,h),'')
  assert.equal(h.review.stage,'pending')
  assert.equal(h.review.issue,'work')
  verifyReview(s,h)
  return {s,h,days:(h.review.until-s.now)/day}
}
const low=trial(1000)
const high=trial(80000)
assert(high.days>low.days)
assert.equal(trial(80000,true).days-high.days,12)
assert.equal(trial(80000,false,true).days-high.days,15)
assert.equal(low.days-trial(1000,false,false,'进取').days,11)
{
  const {s,h}=high
  h.stress=98
  s.now=h.review.until-day
  assert.equal(exitDecision(s,h),'')
  s.now+=day
  const copy=structuredClone({s,h})
  assert.equal(exitDecision(s,h),'work')
  departure(s,h,'work')
  assert.equal(h.exit.count,2)
  assert.equal(h.review.stage,'left')
  h.local=false;h.departed=s.now
  verifyReview(s,h)
  // The same decision morning with a new job. The resident keeps the
  // right to reconsider even when the pressure score is near its maximum.
  copy.s.people[0].job={firm:1}
  for(let i=0;i<7;i++){
    assert.equal(exitDecision(copy.s,copy.h),'')
    copy.s.now+=day
  }
  assert.equal(copy.h.review.stage,'stay')
  verifyReview(copy.s,copy.h)
}
{
  const {s,h}=low
  s.now=h.review.until
  h.cash=-14800
  assert.equal(exitDecision(s,h),'income')
  h.cash=18000
  h.stress=83
  assert.equal(exitDecision(s,h),'')
  s.projects[0].on=false
  h.stress=94
  assert.equal(exitDecision(s,h),'power')
  h.home=0
  assert.equal(exitDecision(s,h),'')
  h.review.until++
  assert.throws(()=>verifyReview(s,h),/复议日期/)
}
const city=decode(readFileSync(new URL('../../examples/south.qichuan.json',import.meta.url),'utf8')).s
const departures=city.families.filter(h=>h.exit)
assert.equal(departures.reduce((v,h)=>v+h.exit.count,0),city.census.emigrated)
assert(departures.some(h=>h.review?.stage==='left'))
assert(city.families.some(h=>h.review?.stage==='stay'))
const copy=decode(encode(city)).s
validate(copy)
assert.deepEqual(copy.families.map(h=>h.review),city.families.map(h=>h.review))
console.log('residency · different budgets and school ties, 7-day recovery, debt, loss of service, housing search, retained reviews')
