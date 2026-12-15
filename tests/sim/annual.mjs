import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {offerBudget} from '../../src/sim/annual.mjs'
import {apportion,budgetFor,eligibility,lineKeys,totalLines} from '../../src/sim/programs.mjs'
import {available,principal,operatingPayment} from '../../src/sim/finance.mjs'
import {day,sum,money,toMinute} from '../../src/sim/common.mjs'
import {newCity} from '../../src/sim/world.mjs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {decode,encode} from '../../src/sim/archive.mjs'
import {go} from '../../tools/rail-diversion.mjs'
const ref=key=>decode(readFileSync(new URL('../../examples/'+key+'.qichuan.json',import.meta.url),'utf8')).s
const clone=s=>decode(encode(s)).s
const a=ref('budget'),year=2029
const d=offerBudget(a,year),lines=d.lines,at=toMinute(2029,2,1)
assert.equal(a.motions[a.casefile.original-1].status,'denied')
assert.equal(a.funds.holdSocial??0,0)
assert.equal(d.amount,134400)
assert.deepEqual(lines,{rent:106100,transit:18900,care:9400,reserve:0})
assert.equal(eligibility({rentPaid:2100,grantReceived:900},'rent'),300)
assert.equal(eligibility({rentPaid:2100,grantReceived:2400},'rent'),0)
assert.equal(eligibility({tickets:1000},'transit'),220)
assert.equal(eligibility({daycare:1300},'care'),400)
for(let i=1;i<=180;i++){
  const claims=Array.from({length:i*3},(_,j)=>(i*j*7013)%78487)
  for(const cap of [0,1,7,sum(claims),sum(claims)+1000,Math.floor(sum(claims)*.631)]){
    const shares=apportion(cap,claims)
    assert.equal(sum(shares),Math.min(cap,sum(claims)))
    shares.forEach((v,j)=>{
      assert(Number.isSafeInteger(v)&&v>=0&&v<=claims[j])
      if(sum(claims)>cap)assert(Math.abs(v-cap*claims[j]/sum(claims))<1.000001)
    })
  }
}
const before=encode(a)
const submit=(s,v=lines)=>apply(s,{kind:'annual',year,lines:v})
assert.throws(()=>submit(newCity()),/首届议会/)
for(const v of [-1,100.5,NaN,Infinity,Math.floor(d.cash)+1]){
  assert.throws(()=>submit(a,{...lines,rent:v}))
  assert(encode(a)===before)
}
const implicit=clone(a)
assert.equal(apply(implicit,{kind:'annual',lines}).data.year,year)
assert.throws(()=>apply(a,{kind:'annual',year:null,lines}),/预算年度/)
validate(implicit)
const auto=clone(a),direct=clone(a)
apply(direct,{kind:'delegate',key:'treasury',rank:0})
go(direct,at)
assert(!budgetFor(direct,year))
assert.equal(direct.motions.filter(m=>m.type==='annual').length,1)
go(auto,at)
const q=budgetFor(auto,year)
assert(q&&q.status==='active')
assert(auto.motions[q.motion-1].autonomous)
assert.equal(auto.motions[q.motion-1].data.prior,a.casefile.original)
// The administration re-estimates actual ticket and childcare demand when it files.
assert.deepEqual(q.lines,{rent:106300,transit:18800,care:9300,reserve:0})
assert.equal(q.months[0].lines.rent.paid,8858.33)
assert.equal(q.months[0].lines.transit.paid,1566.66)
assert.equal(q.months[0].lines.care.paid,775)
function balance(s,q){
  const staged=totalLines(q.left)
  assert.equal(money(staged+totalLines(q.spent)+totalLines(q.released)),q.amount)
  for(const r of q.months){
    for(const [key,item] of Object.entries(r.lines)){
      assert(item.paid<=item.cap&&item.paid<=item.eligible)
      const paid=s.families.flatMap(h=>(h.benefits||[]).filter(v=>v.at===r.at&&v.key===key&&v.motion===q.motion))
      assert.equal(paid.length,item.families)
      assert.equal(sum(paid,x=>Math.round(x.value*100)),Math.round(item.paid*100))
      assert(paid.every(v=>v.value>0&&v.claim>=v.value))
      const bill=s.funds.ledger.find(v=>v.at===r.at&&v.motion===q.motion&&v.benefit===key)
      if(bill)assert.equal(-bill.delta,item.paid)
    }
  }
  validate(s)
}
balance(auto,q)
assert.equal(auto.funds.holdSocial,totalLines(q.left))
const prep=clone(a),m=submit(prep,{...lines,reserve:12000})
assert.throws(()=>submit(prep),/排入议程/)
assert.equal(prep.funds.holdSocial??0,0)
apply(prep,{kind:'hearing',id:m.id})
assert(m.hearing.direct&&m.hearing.participants)
go(prep,m.due)
assert.equal(m.status,'passed')
assert.equal(available(prep).cash,money(prep.funds.cash-prep.funds.holdCash-m.data.amount))
assert.equal(prep.funds.holdSocial,146400)
assert.equal(budgetFor(prep,year).status,'ready')
assert.throws(()=>submit(prep),/不能重复批准/)
const locked=clone(prep),saved=available(locked)
const loan=principal(locked)
assert.equal(operatingPayment(locked,saved.cash+123000,'周转','验证一般预算可用量'),saved.cash)
assert.equal(available(locked).cash,0)
assert.equal(locked.funds.holdSocial,146400)
assert.equal(principal(locked),loan)
assert.equal(available(locked).capital,saved.capital)
validate(locked)
const a2=clone(prep)
go(a2,toMinute(2028,12,31,23,59))
const reserve=a2.funds.reserve
go(a2,toMinute(year,1,1))
assert.equal(a2.funds.reserve,money(reserve+12000))
assert.equal(a2.funds.holdSocial,134400)
go(a2,at);go(prep,at)
assert(encode(prep)===encode(a2))
balance(a2,budgetFor(a2,year))
const bad=clone(prep)
bad.funds.holdSocial-=.01
assert.throws(()=>validate(bad),/拨款余额/)
const altered=clone(prep)
altered.budgets[0].months[0].lines.care.families=0
assert.throws(()=>validate(altered),/发放记录/)
const end=clone(prep)
apply(end,{kind:'delegate',key:'treasury',rank:0})
go(end,toMinute(2029,12,31,23,59))
const report=budgetFor(end,year)
assert.equal(report.status,'closed')
assert.equal(report.months.length,12)
assert.equal(end.funds.holdSocial,0)
balance(end,report)
const city=ref('city')
balance(city,budgetFor(city,2032))
console.log('✓ rejected first draft, delegation and revision, hearing, voted cash hold, reserve, 12 settlements, household receipts, year-end release, replay')

