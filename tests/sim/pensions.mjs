import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {decode,encode} from '../../src/sim/archive.mjs'
import {monthlyPension,pensionGap,wageCredit,pensionsMonth,retire,verifyPensions,retirementOutlook} from '../../src/sim/pension.mjs'
import {offerBudget} from '../../src/sim/annual.mjs'
import {budgetFor} from '../../src/sim/programs.mjs'
import {available,principal} from '../../src/sim/finance.mjs'
import {calendar,household,money,person,toMinute,sum} from '../../src/sim/common.mjs'
import {go} from '../../tools/rail-diversion.mjs'
const sample=k=>decode(readFileSync(new URL('../../examples/'+k+'.qichuan.json',import.meta.url),'utf8')).s
const again=s=>decode(encode(s)).s
const year=2043
const make=()=>sample('pension')
const z=make(),m=person(z,64),u=person(z,11)
assert.equal(m.pension.months,160)
assert.equal(monthlyPension(m),2769.45)
assert.equal(pensionGap(m),180.55)
assert.equal(m.pension.paidMonths,8)
assert.equal(u.pension.months,173)
assert.equal(monthlyPension(u),2876.05)
assert.equal(z.retirements.months.at(-1).paid,1592574)
assert.equal(z.retirements.months.at(-1).count,5)
assert.deepEqual(retirementOutlook(z,year),{count:8,entering:3,households:2,amount:2980.05,need:2980.05})
const o=offerBudget(z,year)
assert.deepEqual(o.lines,{rent:10400,transit:900,care:300,senior:100,reserve:0})
const submit=(s,senior)=>apply(s,{kind:'annual',year,lines:{...o.lines,senior}})
for(const v of [3.78,-5,NaN,o.cash,undefined]){
  const data=encode(z)
  assert.throws(()=>submit(z,v))
  assert(encode(z)===data)
}
console.log('✓ two personal wage histories, region and city budgets separate, invalid requests atomic')
const claims=(s,id)=>household(s,id).benefits.filter(q=>q.key==='senior'&&calendar(q.at).year===year)
const at=(month,date=1)=>toMinute(year,month,date)
for(const amount of [500000,100,3000,0]){
  const s=make(),debt=principal(s)
  const m=submit(s,amount)
  apply(s,{kind:'hearing',id:m.id})
  go(s,m.due)
  assert.equal(principal(s),debt)
  assert.equal(m.id,67)
  assert.equal(m.hearing.count,63)
  if(amount===500000){
    assert.equal(m.status,'denied')
    assert.equal(m.yes,0)
    assert.equal(budgetFor(s,year),undefined)
    continue
  }
  assert.equal(m.status,'passed')
  assert.equal(budgetFor(s,year).lines.senior,amount)
  assert.equal(budgetFor(s,year).status,'ready')
  go(s,at(1,5))
  const a=person(s,11),r=a.pension
  assert.equal(a.age,65)
  assert(!a.job&&!a.regional)
  assert.equal(r.paidMonths,0)
  assert.equal(r.due,at(2))
  assert.equal(r.months,176)
  assert.equal(monthlyPension(a),2898.17)
  const copy=again(s)
  go(s,at(3));go(copy,at(3))
  assert(encode(s)===encode(copy))
  const t=budgetFor(s,year),[jan,feb]=t.months.map(p=>p.lines.senior)
  assert.equal(jan.eligible,180.55)
  assert.equal(feb.eligible,232.38)
  assert.equal(r.paidMonths,2)
  assert.equal(s.retirements.months.at(-1).count,6)
  assert.equal(s.retirements.months.at(-1).paid,1882391)
  assert.equal(t.spent.senior,amount===0?0:amount===100?16.66:412.93)
  if(amount===3000){
    assert.deepEqual(claims(s,7).map(b=>b.value),[51.83])
    assert.deepEqual(claims(s,33).map(b=>b.value),[180.55,180.55])
  }
  if(amount===100){
    assert.deepEqual(claims(s,7).map(b=>b.value),[1.86])
    assert.deepEqual(claims(s,33).map(b=>b.value),[8.33,6.47])
  }
  if(!amount)assert.equal(claims(s,7).length+claims(s,33).length,0)
  const before=encode(s)
  pensionsMonth(s);pensionsMonth(s)
  assert(encode(s)===before)
  assert.equal(money(sum(s.families.flatMap(h=>h.benefits||[]).filter(b=>b.motion===m.id&&b.key==='senior'),b=>b.value)),t.spent.senior)
  assert(available(s).cash>=0)
  console.log('✓',amount,'appropriation, Jan/Feb city payments',jan.paid,feb.paid,'with identical regional payroll')
}
const temp={now:0,people:[],families:[{id:1,local:true,cash:0,month:{income:0,cost:0},discussion:[],ledger:[]}]}
const a={id:1,family:1,age:64,name:'甲',alive:true,local:true,life:[]}
temp.people.push(a)
wageCredit(temp,a,9000)
wageCredit(temp,a,8800,true)
wageCredit(temp,a,0)
assert.equal(a.pension.months,1)
assert.equal(a.pension.credited,1600000)
temp.now=toMinute(2028,2,27)
wageCredit(temp,a,4700.25,true)
assert.equal(a.pension.outside,1350025)
assert.equal(a.pension.credited,2070025)
temp.now=toMinute(2028,2,29,23,40)
a.age=65
retire(temp,a)
wageCredit(temp,a,1000)
assert.equal(a.pension.credited,2070025)
temp.now=toMinute(2028,3,1)
pensionsMonth(temp)
assert.equal(temp.families[0].cash,1541.56)
assert.equal(temp.families[0].month.seniorGap,680)
a.alive=false;a.local=false
temp.now=toMinute(2028,4,1)
pensionsMonth(temp)
assert.equal(temp.families[0].cash,1541.56)
verifyPensions(temp)
for(const alter of [s=>s.retirements.paid++,s=>s.people[63].pension.credited+=10000,s=>s.people[63].pension.paidMonths++,
    s=>s.people[10].pension.current=-1,s=>s.people[10].pension.last=1,s=>s.retirements.months.at(-1).gaps=1000000]){
  const v=make()
  alter(v)
  assert.throws(()=>validate(v),/养老金/)
}
const commuters=sample('commute'),rider=person(commuters,47)
const regular=rider.pension?.outside||0
go(commuters,commuters.now+720)
assert.equal(rider.pension.outside-regular,Math.round(rider.coachPay.wage*100))
console.log('✓ credited payment cap, dual labour markets, leap birthday, unpaid/retired periods and invalid archive checks')
