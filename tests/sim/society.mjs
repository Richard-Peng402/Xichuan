import assert from 'node:assert/strict'
import {foundCity} from '../../src/sim/current.mjs'
import {newCity} from '../../src/sim/world.mjs'
import {calendar,day,person,household,project,firm,drain,sum,money} from '../../src/sim/common.mjs'
import {layouts} from '../../src/sim/plans.mjs'
import {encode,decode} from '../../src/sim/archive.mjs'
import {apply,advanceTo,validate} from '../../src/sim/engine.mjs'
import {jobPreference,ambition} from '../../src/sim/lifePlans.mjs'
import {socialMonth,outingResult,verifySociety} from '../../src/sim/society.mjs'
import {societyPanel} from '../../src/game/societyUI.mjs'
import {familyPanel,personPanel,populationPanel} from '../../src/game/people.mjs'

const go=(s,t)=>{
  while(s.now<t||s.queue[0]?.at<=t){
    advanceTo(s,t)
    if(s.pending.length)apply(s,{kind:'decision',id:s.pending[0].id,index:1})
  }
  validate(s)
}
const initially=newCity({map:'delta'})
apply(initially,{kind:'streets',op:'enable'})
apply(initially,{kind:'enableCycle'})
apply(initially,{kind:'blueprint'})
go(initially,138*day+980)
const seed=encode(initially),s=decode(seed).s
assert.equal(s.society,undefined)
assert.equal(seed===encode(s),true)
assert.match(societyPanel(s,{})[2],/启用居民生活/)
assert.match(populationPanel(s,{})[2],/go:society/)
apply(s,{kind:'enableSociety'})
assert.throws(()=>apply(s,{kind:'enableSociety'}))
assert.equal(sum(s.society.history[0].counts),s.families.filter(h=>h.local).length)
assert.ok(s.people.every(a=>!a.local||a.aim))
assert.ok(jobPreference({aim:'family'},{},'day')>jobPreference({aim:'family'},{},'night'))
assert.ok(jobPreference({aim:'career'},{skill:3},'day')>jobPreference({aim:'career'},{skill:1},'day'))
assert.equal(ambition({age:8},{}),'study')
assert.equal(ambition({age:65,temper:'独立'},{}),'community')
const park=apply(s,{kind:'place',mode:'city',spec:layouts.delta.future.at(-1)})
go(s,351*day+555)
assert.equal(park.status,'open')
for(let i=0;i<14&&!s.queue.some(e=>e.data.activity);i++)go(s,s.now+day)
assert.ok(s.queue.some(e=>e.data.activity),'No leisure activity before departure')
const replay=decode(encode(s)).s
go(s,392*day+775)
while(replay.now<s.now)go(replay,Math.min(s.now,replay.now+day))
assert.ok(encode(s)===encode(replay),'Stepped replay changed leisure outcomes')
const v=s.society,records=[...v.history,v.period]
assert.ok(v.history.some(x=>x.met>0)&&v.history.some(x=>x.higher>0))
assert.ok(v.history.some(x=>x.gini>0&&x.gini<1))
assert.ok(v.recent.some(q=>q.contact)&&v.recent.some(q=>!q.bill))
assert.equal(sum(records,x=>x.outings-x.paid),park.lifetimeUsers)
const q=v.recent.findLast(item=>item.bill>0&&person(s,item.person).journeys.some(t=>t.id===item.trip))
const p=project(s,q.project),f=firm(s,p.firm),a=person(s,q.person),h=household(s,a.family)
assert.equal(money(sum(records,r=>r.spent)),f.leisureSales)
assert.ok(h.ledger.some(x=>x.trip===q.trip&&x.value===-q.bill&&x.shop===f.id))
assert.ok(a.journeys.some(x=>x.id===q.trip&&x.purpose==='leisure'&&x.ok))
const frozen=encode(s)
for(const tab of ['goals','bands','generation','leisure'])assert.ok(societyPanel(s,{tab})[2].length>200)
assert.match(societyPanel(s,{tab:'goals',id:a.aim})[2],/go:person/)
assert.match(societyPanel(s,{tab:'bands',id:String(h.statusBand)})[2],/go:family/)
assert.match(familyPanel(s,{},h)[2],/家庭阶层/)
assert.match(personPanel(s,{},a)[2],/人生目标/)
assert.ok(frozen===encode(s),'Reading society panels changed household state')
console.log('✓ leisure visits, real trips and debit entries',sum(records,r=>r.paid),'receipts',f.leisureSales,'free park visits',park.lifetimeUsers,'new contacts',sum(records,r=>r.contacts))

// Isolate a no-stock arrival: neither party can book a sale.
const stock=f.stock.retail,paid=v.period.paid,cash=h.cash,vendor=f.cash,missed=v.period.missed
f.stock.retail=0
assert.equal(outingResult(s,a,h,{to:p.id,activity:'lunch'},{id:q.trip}),5)
assert.equal(v.period.paid,paid)
assert.equal(v.period.missed,missed+1)
assert.equal(f.cash,vendor)
assert.equal(h.cash,cash)
f.stock.retail=stock

// Isolate the 2-month confirmation period and the adulthood boundary.
const child=replay.people.find(b=>b.local&&b.age<18&&b.originBand<4)
const origin=household(replay,child.family)
const other=replay.families.find(t=>t.local&&t.statusBand<4&&t.id!==origin.id&&t.trendBand<4)
const initial=other.statusBand
child.age=18
function close(){
  replay.now=calendar(replay.now).end
  other.earnedCents=30000000
  drain(socialMonth(replay))
  verifySociety(replay)
  return replay.society.history.at(-1)
}
assert.equal(close().grown,0)
assert.equal(other.statusBand,initial)
origin.memberIds=origin.memberIds.filter(id=>id!==child.id)
child.family=other.id;other.memberIds.push(child.id)
const r=close()
assert.equal(other.statusBand,4)
assert.equal(other.bandChange.was,initial)
assert.ok(r.higher>0&&r.gains===1&&r.grown===1)
assert.match(societyPanel(replay,{tab:'generation'})[2],/go:person/)
const bad=decode(frozen).s
bad.society.period.paid=bad.society.period.outings+1
assert.throws(()=>validate(bad),/休闲结算/)
household(bad,h.id).statusBand=6
bad.society.period.paid=paid
assert.throws(()=>validate(bad),/家庭收入/)
console.log('✓ monthly income classes, independent adult comparison, deterministic reload and corruption guards')

// The fjord opens with homes and shops on opposite shores. Include
// departures and both passenger fares in destination choice.
const fjord=foundCity({map:'fjord'})
assert.ok(fjord.society&&fjord.market.credit&&fjord.traffic.streets)
apply(fjord,{kind:'blueprint'})
go(fjord,281*day+805)
const guests=fjord.people.flatMap(a=>a.journeys.filter(t=>t.purpose==='leisure'&&t.ok&&t.ferry))
assert.ok(guests.length&&guests.some(t=>t.cost>0))
assert.ok(fjord.society.history.some(r=>r.paid>0))
assert.ok(encode(fjord)===encode(decode(encode(fjord)).s))
console.log('✓ current start, ferry-borne leisure and save integrity')
