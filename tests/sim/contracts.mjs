import assert from 'node:assert/strict'
import {newCity} from '../../src/sim/world.mjs'
import {advanceTo,validate,apply} from '../../src/sim/engine.mjs'
import {encode,decode} from '../../src/sim/archive.mjs'
import {layouts} from '../../src/sim/plans.mjs'
import {day,money,calendar,project} from '../../src/sim/common.mjs'
import {legalToll} from '../../src/sim/network.mjs'
import {endOfTerm,priceLimits,verifyContracts,maintenanceRate} from '../../src/sim/concessions.mjs'
import {available,operatingPayment,settleClaims,revenue,verifyFunds} from '../../src/sim/finance.mjs'

function go(s,at){
  while(s.now<at||s.queue[0]?.at<=at){
    advanceTo(s,at)
    while(s.pending.length)apply(s,{kind:'decision',id:s.pending[0].id,index:1})
  }
  validate(s)
}
const nowPlus=(s,d)=>go(s,s.now+d*day)
function reject(s,a){
  const before=encode(s)
  assert.throws(()=>apply(s,a))
  assert.ok(before===encode(s),'refused negotiation must leave the old offer intact')
}
const s=newCity()
apply(s,{kind:'blueprint'})
go(s,138*day+980)
const p=apply(s,{kind:'place',spec:layouts.delta.bridge,mode:'private'}),id=p.id
nowPlus(s,6)
reject(s,{kind:'terms',id,terms:{price:1}})
reject(s,{kind:'terms',id,terms:{maintenance:101}})
const m=apply(s,{kind:'terms',id,terms:{years:30,price:10,discount:0}})
go(s,m.due)
assert.ok(p.permit.operation&&!p.permit.fee&&!p.contract)
assert.equal(s.motions.at(-1).type,'toll')
go(s,day*367+650)
assert.equal(legalToll(p),10)
assert.deepEqual(priceLimits(s,p.contract),{base:10,min:9.7,max:10.3})
const snapshot=encode(s)
const clone=()=>decode(snapshot).s
apply(s,{kind:'price',id,price:10.3})
const r=apply(s,{kind:'price',id,price:10.31})
assert.ok(!r.immediate)
reject(s,{kind:'amend',id,terms:{years:38}})
assert.equal(legalToll(p),10.3)
console.log('✓ signed licences, no cumulative increase and no competing amendments')
{
  const v=clone(),b=project(v,id),c=b.contract
  const election=apply(v,{kind:'amend',id,terms:{years:35,price:38}})
  go(v,election.due)
  assert.equal(election.execution,'conditional')
  assert.equal(c.years,30);assert.equal(c.price,10)
  go(v,v.motions[election.next-1].due)
  assert.equal(election.execution,'stayed')
  assert.equal(c.years,30);assert.equal(c.price,10)
  assert.equal(c.amendments.length,0)
  console.log('✓ operation approved and fee denied, both old clauses remain effective')
}
{
  const v=clone(),b=project(v,id),c=b.contract
  const terms={years:32,price:8,discount:35,maintenance:85,index:5,conditionMin:87}
  const e=apply(v,{kind:'amend',id,terms})
  go(v,e.due)
  const restored=decode(encode(v)).s
  go(v,v.motions[e.next-1].due)
  go(restored,v.now)
  assert.ok(encode(restored)===encode(v))
  assert.equal(c.price,8);assert.equal(c.years,32)
  assert.equal(c.end,endOfTerm(c.start,32))
  assert.equal(e.execution,'effective')
  const before=c.paidMaintenance
  nowPlus(v,1)
  assert.equal(money(c.paidMaintenance-before),money(b.upkeep*.85))
  assert.equal(b.dailyCost,money(b.upkeep*.15))
  assert.equal(priceLimits(v,c).max,8.4)
  console.log('✓ signed 32 years, 35% discount, operator 85%, city 15%, cap 5%, saved mid-vote')
}
{
  const v=clone(),b=project(v,id),c=b.contract
  const e=apply(v,{kind:'amend',id,terms:{availability:900,maintenance:50}})
  go(v,e.due)
  assert.equal(v.motions.at(-1).type,'serviceBudget')
  assert.equal(c.availability,0)
  go(v,v.motions.at(-1).due)
  const a=available(v)
  operatingPayment(v,money(a.cash+a.reserve),'测试支出','现金压力测试',{},true)
  // Close two independent daily statements with no ordinary budget.
  maintenanceRate(v,b);maintenanceRate(v,b)
  verifyFunds(v);verifyContracts(v)
  assert.equal(c.cityPenalty,.45);assert.equal(c.cityDue,1800.45)
  revenue(v,50000,'转移支付','恢复现金')
  go(v,Math.floor(v.now/day)*day+1420)
  assert.equal(c.cityDue,0)
  assert.ok(c.cityPaidPenalty>=.45&&c.awards===c.servicePaid)
  assert.ok(v.funds.claims.every(x=>!x.left))
  assert.equal(v.funds.capital,a.capital+v.funds.holdCapital)
  console.log('✓ municipal late payment damages repaid to the party, no restricted capital diversion')
}
{
  const v=clone(),b=project(v,id),c=b.contract
  go(v,1070*day+1435)
  assert.ok(c.breaches>=60&&c.disputeAt>0)
  assert.equal(c.escrow,0)
  assert.equal(c.penalty,c.security)
  const collected=c.penalty
  nowPlus(v,20)
  assert.equal(collected,c.penalty)
  console.log('✓ 60 consecutive deficiencies draw posted guarantee once',c.penalty)
}
{
  const v=clone(),b=project(v,id),c=b.contract
  const e=apply(v,{kind:'amend',id,terms:{years:5,price:10,availability:8700,conditionMin:100}})
  apply(v,{kind:'hearing',id:e.id})
  nowPlus(v,15)
  assert.equal(e.execution,'effective')
  const t=c.end
  go(v,t-1)
  assert.ok(!c.ended&&c.operation&&legalToll(b)>0)
  go(v,t)
  assert.ok(c.ended&&!c.operation)
  assert.equal(legalToll(b),0)
  assert.equal(b.owner,'市政府')
  assert.equal(money(c.penalty+c.returned),c.security)
  assert.equal(c.escrow,0)
  reject(v,{kind:'price',id,price:1})
  console.log('✓ natural expiry on the exact minute',calendar(t).stamp,'returned',c.returned)
}
{
  const v=newCity(),plans=layouts.delta
  apply(v,{kind:'blueprint'})
  go(v,138*day+980)
  const h=apply(v,{kind:'place',mode:'joint',spec:plans.future.at(-1)})
  nowPlus(v,6)
  assert.equal(h.status,'terms')
  reject(v,{kind:'terms',id:h.id,terms:{availability:0}})
  const e=apply(v,{kind:'terms',id:h.id,terms:{maintenance:75,availability:220}})
  go(v,e.due)
  assert.equal(v.motions.at(-1).type,'serviceBudget')
  go(v,v.motions.at(-1).due)
  assert.equal(v.motions.at(-1).type,'appropriation')
  assert.ok(!h.contract)
  nowPlus(v,70)
  assert.equal(h.status,'open')
  assert.equal(h.contract.feeApproved,false)
  assert.ok(h.contract.servicePaid>0)
  assert.equal(h.finance.spent,money(h.cost*.4))
  assert.equal(h.dailyCost,money(h.upkeep*.25))
  reject(v,{kind:'price',id:h.id,price:20})
  console.log('✓ availability-based park contract, city construction 40%, maintenance 25%, no right to charge')
}
