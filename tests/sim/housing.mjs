import assert from 'node:assert/strict'
import {newCity} from '../../src/sim/world.mjs'
import {day,money,sum,household} from '../../src/sim/common.mjs'
import {apply,advanceTo,validate} from '../../src/sim/engine.mjs'
import {initialPlan,layouts} from '../../src/sim/plans.mjs'
import {encode,decode} from '../../src/sim/archive.mjs'
import {verifyTitles,titleAt,monthlyPayment,housingMonth} from '../../src/sim/housing.mjs'
import {assessment} from '../../src/sim/landRights.mjs'
import {available} from '../../src/sim/finance.mjs'

const duplicate=s=>decode(encode(s)).s
const run=(s,t)=>{
  while(s.now<t||s.queue[0]?.at<=t){
    const result=advanceTo(s,t)
    if(s.pending.length)apply(s,{kind:'decision',id:s.pending[0].id,index:1})
    else assert.ok(result.processed||result.reached)
    validate(s)
  }
}
assert.equal(monthlyPayment(360000,0,300),1200)
const id=12
function founding(mode){
  const s=newCity()
  const selection=initialPlan(s).map(spec=>({spec,mode:spec.type==='residence'?mode:'city'}))
  apply(s,{kind:'blueprint',selection})
  // A second rental block before the first election gives tenants an alternative.
  run(s,59*day)
  apply(s,{kind:'place',mode:'city',spec:layouts.delta.future[1]})
  run(s,168*day)
  const p=s.projects[id-1]
  assert.equal(p.housing.sell,mode==='private')
  if(mode!=='private'){
    const m=apply(s,{kind:'sales',id,allow:true})
    assert.throws(()=>apply(s,{kind:'sales',id,allow:true}))
    run(s,m.due)
    assert.equal(m.status,'passed')
    assert.ok(p.housing.sell)
  }
  run(s,(mode==='city'?340:367)*day+650)
  assert.ok(p.housing.units.some(t=>t.owner))
  assert.ok(p.housing.units.some(t=>t.resident&&!t.owner))
  assert.ok(p.housing.units.filter(t=>t.sold).length<=p.housing.quota)
  return s
}
const s=founding('city'),p=s.projects[id-1]
const owned=p.housing.units.filter(t=>t.owner)
const tenants=p.households.filter(id=>!household(s,id).owner)
assert.ok(owned.every(t=>t.owner===t.resident&&t.share===0))
assert.ok(owned.length<=Math.floor(p.units*.35))
const initial=encode(s)
// A second vote three weeks later has a different electorate of interested
// property owners, and abstentions can prevent the statutory majority.
{
  const v=decode(initial).s
  run(v,367*day+650)
  const later=apply(v,{kind:'acquire',id,purpose:'公共工程'})
  run(v,later.due)
  const conflicts=later.votes.filter(r=>r.abstain)
  assert.ok(conflicts.length)
  assert.ok(conflicts.every(r=>!r.yes&&v.families[v.people[r.resident-1].family-1].owner))
  assert.equal(later.status,'denied')
  assert.ok(!v.projects[id-1].purchase)
  assert.equal(v.funds.ledger.filter(t=>t.land).length,0)
  console.log('✓ later proposal denied after additional homeowners must recuse',later.yes,'votes,',conflicts.length,'recusals')
}
const old=s.families[0]
const oldDebt=old.mortgage.principal
assert.ok(oldDebt>0&&oldDebt<old.mortgage.original)
const test=apply(s,{kind:'inquire',id})
assert.ok(!test.all&&test.buyers.some(b=>!b.accept))
assert.throws(()=>apply(s,{kind:'acquire',id,purpose:'无效用途'}))
const fundsBefore=available(s)
const m=apply(s,{kind:'acquire',id,purpose:'公共工程'})
assert.deepEqual(fundsBefore,available(s),'no transfer upon planning')
assert.equal(p.purchase.tenantCount,tenants.length)
assert.equal(p.purchase.awards.length,owned.length)
assert.equal(p.purchase.compensation,sum(p.purchase.awards,a=>a.amount))
assert.throws(()=>apply(s,{kind:'acquire',id,purpose:'城市更新'}))
run(s,m.due)
assert.equal(m.status,'passed')
const a=p.purchase
assert.equal(a.amount,a.paid)
assert.ok(a.source.capital===a.amount&&a.source.cash===0)
const after=s.funds.ledger.filter(t=>t.at===a.approved&&t.project===id&&t.land)
assert.equal(money(sum(after,t=>t.delta)),-a.amount)
assert.equal(a.clearance+a.compensation,a.amount)
assert.ok(!a.awards.some(b=>tenants.includes(b.family)))
assert.ok(a.awards.every(b=>money(b.net+b.loanPaid)===b.amount))
assert.equal(a.awards.find(b=>b.family===old.id).loanPaid,oldDebt)
assert.ok(!old.owner&&!old.mortgage)
assert.ok(old.ledger.some(t=>t.reason==='产权征收补偿'))
assert.ok(tenants.every(n=>!household(s,n).ledger.some(t=>t.reason==='产权征收补偿')))
const copy=duplicate(s)
run(s,a.clearAt-1)
assert.equal(p.status,'open')
run(s,a.clearAt)
assert.equal(p.status,'removed')
assert.equal(p.households.length,0)
assert.ok(a.moves.length&&s.unhoused.length>0)
assert.ok(a.moves.every(r=>s.unhoused.includes(r.family)))
run(s,a.clearAt+31*day)
run(copy,a.clearAt+31*day)
assert.ok(encode(s)===encode(copy),'resettlement must replay byte-for-byte')
assert.ok(!s.unhoused.length)
assert.ok(a.moves.some(r=>r.settled&&r.newHome!==id))
assert.ok(a.moves.some(r=>!household(s,r.family).local))
console.log('✓ entitlement, awards, mortgage payoff, no tenant payment, demolition on day 7, rehousing or emigration',a.moves.length)
const debt=decode(initial).s
const f=debt.families[0]
for(let i=0;i<3;i++){
  f.cash=100
  debt.now+=day*31
  housingMonth(debt,f,debt.projects[id-1])
  verifyTitles(debt)
}
assert.ok(!f.owner&&!f.mortgage&&f.rent>0)
assert.equal(titleAt(debt.projects[id-1],f).lessor,'区域住房基金')
console.log('✓ three missed payments lead to foreclosure and tenancy')
const privateCity=founding('private')
const x=privateCity.projects[id-1]
const assessmentBefore=assessment(x,privateCity)
const inquiry=apply(privateCity,{kind:'inquire',id})
assert.ok(inquiry.buyers.some(v=>v.name==='松林置业'))
const purchase=apply(privateCity,{kind:'acquire',id,purpose:'商业开发'})
run(privateCity,purchase.due+day*5)
assert.equal(purchase.status,'denied')
assert.equal(x.purchase,null)
assert.ok(!privateCity.funds.ledger.some(t=>t.land))
assert.ok(x.housing.units.some(t=>t.owner)&&x.status==='open')
console.log('✓ no use of restricted capital for commercial clearance, denied motion preserves private rights',assessmentBefore.amount)

