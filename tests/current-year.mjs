// Exercise the actual new-game defaults, including the calendar leap day.
// Use only public commands. At mandatory pauses keep the existing plan.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {foundCity,completeServices} from '../src/sim/current.mjs'
import {apply,advanceTo,validate} from '../src/sim/engine.mjs'
import {encode,decode} from '../src/sim/archive.mjs'
import {day,calendar,toMinute,sum,money} from '../src/sim/common.mjs'
import {backgrounds,systems} from '../src/sim/defs.mjs'
import {layouts} from '../src/sim/plans.mjs'
import {bureaus,sumBids} from '../src/sim/envelopes.mjs'
import {totalLines} from '../src/sim/programs.mjs'
import {scheduled} from '../src/sim/school.mjs'

function run(s,until,maxEvents){
  while(s.pending.length||s.now<until||s.queue[0]?.at<=until){
    if(s.pending.length){
      apply(s,{kind:'decision',id:s.pending[0].id,index:1})
      continue
    }
    const r=advanceTo(s,until,{maxEvents})
    assert.ok(r.reached||r.processed,'stalled on '+calendar(s.now).stamp)
  }
  assert.equal(s.now,until)
  validate(s)
}
function reload(s,camera){
  const save=encode(s,camera),copy=decode(save)
  assert.ok(encode(copy.s,copy.camera)===save,'save changed during round trip')
  assert.ok(completeServices(copy.s))
  return copy.s
}
function year(s,camera=null){
  const start=s.now,{year,month,date}=calendar(start)
  const until=toMinute(year+1,month,date)+start%day
  const trips=s.traffic.counter,calls=s.services.response.count
  // Save before the last two days. Replay the month-end in short batches
  // as well as one continuous run, then continue from the anniversary save.
  run(s,until-2*day)
  const copy=reload(s,camera)
  run(s,until)
  run(copy,until,37)
  assert.ok(encode(copy)===encode(s),'different event batch sizes changed the city')
  assert.ok(s.population>0&&s.firms.length>0&&s.traffic.counter>trips)
  assert.ok(s.services.response.count>calls&&s.council.press.at(-1).at>start)
  assert.equal(Object.keys(s.council.departments).length,12)
  const c=s.census
  assert.equal(s.population,c.immigrated-c.emigrated+c.born-c.died)
  assert.equal(s.population,s.people.filter(a=>a.local&&a.alive).length)
  const expected=Array.from({length:12},(_,i)=>toMinute(year,month+1+i,1))
  for(const rows of [s.market.credit.history,s.society.history]){
    assert.deepEqual(rows.filter(r=>r.at>start).map(r=>r.at),expected)
  }
  return reload(s,camera)
}

let count=0
for(const map of Object.keys(layouts))for(const background of Object.keys(backgrounds))for(const system of Object.keys(systems)){
  const setup={map,background,system}
  try{
    const s=foundCity(setup)
    assert.ok(completeServices(s)&&s.council.interim)
    assert.deepEqual([s.map,s.background,s.council.system],[map,background,system])
    assert.equal(s.projects.length,0)
    const n=apply(s,{kind:'blueprint'})
    assert.ok(n>0&&s.projects.length===n)
    const after=year(s)
    assert.ok(after.milestones.met&&after.projects.slice(0,n).every(p=>p.status==='open'))
    assert.ok(!after.council.interim&&after.council.handover)
    assert.equal(after.council.elections[0].system,system)
    assert.equal(after.census.records.length,12)
    console.log('✓',map,background,system,calendar(after.now).stamp,after.population,'residents',after.traffic.counter,'trips')
    count++
  }catch(err){throw new Error(JSON.stringify(setup),{cause:err})}
}
assert.equal(count,27)

const file=readFileSync(new URL('../examples/civic.qichuan.json',import.meta.url),'utf8')
const {s:initial,camera}=decode(file)
assert.ok(completeServices(initial)&&encode(initial,camera)===file)
const firstYear=calendar(initial.now).year+1
let town=initial
for(const y of [firstYear,firstYear+1]){
  const start=town.now,served=town.services.response.served
  const taught=sum(town.people,a=>a.degree?.taught||0)
  town=year(town,camera)
  const q=town.budgets.find(q=>q.year===y)
  assert.equal(q.status,'active')
  const voted=town.motions.find(m=>m.type==='annual'&&m.data.year===y&&m.status==='passed')
  assert.ok(voted.autonomous&&voted.votedAt>start)
  assert.deepEqual(q.envelope.lines,voted.data.envelope.lines)
  assert.deepEqual(Object.keys(q.envelope.spent).sort(),Object.keys(bureaus).sort())
  assert.ok(sumBids(q.envelope.spent)>0&&sumBids(q.envelope.spent)<=sumBids(q.envelope.lines))
  const closed=town.budgets.find(q=>q.year===y-1)
  assert.equal(closed.status,'closed')
  assert.equal(closed.amount,money(totalLines(closed.spent)+totalLines(closed.released)))
  assert.ok(town.services.response.served>served)
  assert.ok(town.services.response.history.some(r=>r.at>start&&r.legs.some(l=>l.trip&&l.road.length)))
  assert.ok(Object.values(town.traffic.streets.totals).some(r=>r.ew+r.ns>0))
  assert.ok(town.society.history.some(r=>r.at>start&&r.paid&&r.spent>0))
  assert.ok(town.market.credit.history.some(r=>r.at>start&&r.loans>0))
  assert.ok(sum(town.people,a=>a.degree?.taught||0)>taught)
  const degrees=town.people.map(a=>a.degree).filter(Boolean)
  for(const d of degrees)assert.equal(d.days*scheduled,d.taught+d.lost)
  console.log('✓',town.name,calendar(town.now).stamp,town.population,'residents',town.traffic.counter,'trips',
    town.services.response.served,'served',degrees.filter(d=>d.state==='graduated').length,'graduates')
}
assert.ok(town.people.some(a=>a.degree?.state==='graduated'&&a.degree.end>=initial.casefile.start))
console.log('✓',count,'first-year starts and two civic years, including reloads and event-by-event replay')
