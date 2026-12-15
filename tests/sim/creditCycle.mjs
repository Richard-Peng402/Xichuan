import assert from 'node:assert/strict'
import {newCity} from '../../src/sim/world.mjs'
import {calendar,day,project,firm,household} from '../../src/sim/common.mjs'
import {apply,advanceTo,validate} from '../../src/sim/engine.mjs'
import {encode,decode} from '../../src/sim/archive.mjs'
import {familyCredit,firmCredit} from '../../src/sim/creditCycle.mjs'
import {buyQuote,valuation,titleAt} from '../../src/sim/housing.mjs'
import {creditCyclePanel} from '../../src/game/creditCycleUI.mjs'

const go=(s,t)=>{
  while(s.now<t||s.queue[0]?.at<=t){
    advanceTo(s,t)
    if(s.pending.length)apply(s,{kind:'decision',id:s.pending[0].id,index:1})
  }
  validate(s)
}
const before=newCity({map:'bay'})
apply(before,{kind:'blueprint'})
go(before,240*day+1425)
const id=before.projects.find(p=>p.housing).id
const bill=apply(before,{kind:'sales',id,allow:true})
go(before,439*day+1425)
assert.equal(bill.status,'passed')
const h=before.families.find(f=>f.mortgage&&f.memberIds.length>1)
assert.ok(h)
const fixed=h.mortgage.rate
assert.match(creditCyclePanel(before,{})[2],/启用本地信贷/)
apply(before,{kind:'enableCycle'})
assert.throws(()=>apply(before,{kind:'enableCycle'}))
const seed=encode(before),clone=()=>decode(seed).s
const control=clone(),shock=clone()
const shop=shock.firms.find(f=>f.sector==='retail')
const supplier=shock.firms.find(f=>f.sector==='food')
assert.ok(shop.supplierCredit.owed>0)
const priorRisk=firmCredit(shock,shop).score
// A single exogenous loss. Loan policy, payroll, supplier impairment,
// collateral, tax and feedback to employment all run through the engine.
shop.cash=-95000
assert.ok(firmCredit(shock,shop).score<priorRisk)
for(const s of [control,shock])go(s,calendar(s.now).end+440)
const next=calendar(shock.now).end+440
assert.ok(shop.unpaid&&shop.supplierCredit.late)
const replay=decode(encode(shock)).s
for(const s of [control,shock])go(s,next)
while(replay.now<next)go(replay,Math.min(next,replay.now+day))
assert.ok(encode(replay)===encode(shock),'Reloading at a stressed month changed outcomes')
assert.equal(shop.status,'bankrupt')
const m=shock.market.credit.history.at(-1)
assert.equal(m.writeOff,supplier.supplierCredit.lost)
assert.ok(m.writeOff>0&&m.bankrupt===1&&m.pressure>.2)
assert.ok(firmCredit(shock,supplier).limit<firmCredit(control,firm(control,supplier.id)).limit)
assert.ok(shock.market.heat<control.market.heat&&shock.market.interest>control.market.interest)
assert.ok(valuation(shock,project(shock,id))<valuation(control,project(control,id)))
assert.ok(m.tax<control.market.credit.history.at(-1).tax)
assert.equal(household(shock,h.id).mortgage.rate,fixed)
const frozen=encode(shock)
for(const tab of ['cycle','homes','families','firms'])assert.ok(creditCyclePanel(shock,{tab})[2].length>150)
assert.ok(encode(shock)===frozen,'Opening the panel changed credit')
console.log('✓ supplier losses',m.writeOff,'risk spread',m.spread,'tax',control.market.credit.history.at(-1).tax,'→',m.tax,'fixed contracts and deterministic reload')

const city=clone(),family=household(city,h.id),home=project(city,id),title=titleAt(home,family)
const start=familyCredit(city,family)
for(let i=1;i<=3;i++){
  go(city,calendar(city.now).end-1)
  family.cash=100
  go(city,city.now+1)
  if(i<3)assert.equal(family.mortgage.missed,i)
}
assert.ok(title.resale.auction&&!family.owner)
assert.ok(familyCredit(city,family).limit<start.limit)
assert.match(buyQuote(city,family,home).reason,/信用/)
assert.equal(city.market.credit.history.at(-1).auctions,1)
const broken=decode(encode(city)).s
broken.market.credit.pressure=1.1
assert.throws(()=>validate(broken),/信贷压力/)
for(let i=0;i<40&&title.resale;i++)go(city,calendar(city.now).end)
assert.ok(title.owner&&!title.resale)
assert.ok(home.housing.resaleReceipts>=title.value)
assert.ok(city.market.credit.history.some(x=>x.resales))
assert.ok(home.housing.transactions.some(t=>t.unit===title.unit&&t.text==='购入二手住房'))
console.log('✓ missed instalments, foreclosure, temporary mortgage lockout, later second-hand purchase',title.value)
