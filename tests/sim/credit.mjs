import assert from 'node:assert/strict'
import {newCity} from '../../src/sim/world.mjs'
import {day,money,calendar,person,firm,sum,project,household} from '../../src/sim/common.mjs'
import {encode,decode} from '../../src/sim/archive.mjs'
import {apply,advanceTo,validate} from '../../src/sim/engine.mjs'
import {guaranteeLoss} from '../../src/sim/economy.mjs'
import {activeDepot,trade} from '../../src/sim/logistics.mjs'
import {available,revenue,operatingPayment} from '../../src/sim/finance.mjs'
import {termsForTenant} from '../../src/sim/reletting.mjs'

const go=(s,t)=>{
  while(s.now<t||s.queue[0]?.at<=t){
    advanceTo(s,t)
    if(s.pending.length)apply(s,{kind:'decision',id:s.pending[0].id,index:1})
  }
  validate(s)
}
const skip=(s,n)=>go(s,s.now+n*day)
const s=newCity({map:'bay'})
apply(s,{kind:'blueprint'})
go(s,439*day+1425)
const buyer=s.firms.find(f=>f.sector==='retail'),seller=s.firms.find(f=>f.sector==='food')
const id=buyer.id,sid=seller.id
const due=buyer.supplierCredit.owed
assert.ok(due&&seller.supplierCredit.lent===due)
assert.equal(money(s.invoices.issued-s.invoices.settled-s.invoices.writtenOff),due)
assert.ok(s.invoices.settled>0)
const seed=encode(s)
console.log('✓ live local supplier trade',s.invoices.issued,'paid',s.invoices.settled,'open',due)
function issue(method,seedValue=seed){
  const v=decode(seedValue).s
  const m=apply(v,{kind:'relief',id,amount:130000,method})
  assert.equal(m.status,'queued')
  assert.ok(!v.funds.ledger.some(t=>t.motion===m.id))
  go(v,m.due)
  assert.equal(m.status,'passed')
  return v
}
for(const type of ['tax','loan','grant','guarantee']){
  const v=issue(type)
  const f=firm(v,id)
  if(type==='tax')assert.ok(f.exemptUntil>v.now)
  else if(type==='grant')assert.ok(v.funds.ledger.some(t=>t.kind==='企业救助'&&t.delta===-130000))
  else if(type==='loan')assert.ok(f.loans.some(l=>l.kind==='municipal'&&l.principal===130000))
  else{
    assert.equal(v.funds.guarantees.at(-1).amount,130000)
    assert.ok(!v.funds.ledger.some(t=>t.kind==='企业救助'))
  }
}
const guarded=issue('guarantee')
skip(guarded,4)
const safe=decode(encode(guarded)).s
// Controlled cash shocks only. All repayments, payroll, production, loan
// collection, strikes, default, share losses and reopening use the game engine.
firm(safe,id).cash=-16000
skip(safe,45)
assert.equal(firm(safe,id).status,'active')
assert.equal(firm(safe,id).unpaid,0)
assert.equal(firm(safe,id).supplierCredit.late,0)
assert.equal(safe.funds.guarantees.at(-1).loss,undefined)
console.log('✓ smaller cash shortfall repaid before the next accounting month, no guarantee called')
const v=guarded,b=firm(v,id),supplier=firm(v,sid)
b.cash=-95000
skip(v,13)
assert.ok(b.restructured)
assert.ok(b.unpaid>0&&b.supplierCredit.late>0)
const before=encode(v)
skip(v,25)
const replay=decode(before).s
for(let n=0;n<25;n++)skip(replay,1)
assert.ok(encode(v)===encode(replay))
const e=b.estate,g=v.funds.guarantees.at(-1),p=project(v,b.project)
assert.equal(b.status,'bankrupt')
assert.ok(e&&e.wages>0&&g.loss>0&&p.vacant)
assert.equal(e.supplierLoss,supplier.supplierCredit.lost)
assert.equal(v.invoices.writtenOff,supplier.supplierCredit.lost)
assert.ok(supplier.supplierCredit.lost>0)
assert.equal(b.workers.length,0)
assert.equal(b.unpaid,0)
assert.equal(b.supplierCredit.owed,0)
assert.equal(g.loss,guaranteeLoss(g.principal,g.recovered,.6))
assert.equal(g.unpaid,0)
assert.ok(v.people.some(a=>a.life.some(m=>m.text.includes('追偿工资'))))
assert.equal(money(e.wages+e.loanPaid+e.supplierPaid+e.remaining),e.available)
console.log('✓ net guarantee',g.loss,'payroll recovered',e.wages,'supplier loss',e.supplierLoss,'after reorganisation, identical replay')
assert.throws(()=>apply(v,{kind:'relet',id:p.id}))
skip(v,28)
for(let k=0;k<16&&termsForTenant(v,p).reason;k++)skip(v,7)
assert.ok(!termsForTenant(v,p).reason)
const lease=apply(v,{kind:'relet',id:p.id})
assert.equal(lease.type,'lease')
go(v,lease.due)
assert.equal(lease.status,'passed')
assert.ok(p.vacant&&p.leaseOffer)
skip(v,16)
assert.ok(!p.vacant&&p.firm!==b.id)
const replacement=firm(v,p.firm)
assert.equal(replacement.lease.former,b.id)
assert.equal(replacement.publicEquity,0)
assert.equal(b.successor,replacement.id)
assert.equal(replacement.supplierCredit.lost,0)
assert.equal(replacement.unpaid,0)
assert.equal(b.cash,0)
skip(v,32)
assert.ok(replacement.lease.paid>0&&p.book.by['物业租金']>0)
console.log('✓ same legally zoned shop relet, failed operator history retained, separate firm and municipal rent')
{
  const w=newCity({map:'bay',background:'company'})
  apply(w,{kind:'blueprint'})
  go(w,242*day+480)
  const privateFirm=w.firms.find(f=>f.sector==='retail')
  assert.equal(privateFirm.publicEquity,0)
  for(const method of ['equity','purchase']){
    const state=decode(encode(w)).s
    const a=apply(state,{kind:'relief',id:privateFirm.id,method,amount:70000})
    apply(state,{kind:'hearing',id:a.id})
    go(state,a.due+4*day)
    const f=firm(state,privateFirm.id)
    assert.equal(a.status,'passed')
    assert.ok(f.publicEquity>0&&f.publicEquity<=1)
    assert.equal(f.publicEquity===1,method==='purchase')
  }
  console.log('✓ minority equity injection and municipal acquisition require separate approvals')
}
