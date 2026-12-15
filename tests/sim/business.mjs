import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {newCity} from '../../src/sim/world.mjs'
import {commission,manufacture,postSales} from '../../src/sim/economy.mjs'
import {settleConsulting,verifyConsulting,serviceOrders,dailyOutput} from '../../src/sim/business.mjs'
import {day,calendar,sum,money,tonnes} from '../../src/sim/common.mjs'
import {go} from '../../tools/rail-diversion.mjs'
import {decode,encode} from '../../src/sim/archive.mjs'
import {validate} from '../../src/sim/engine.mjs'

function model(){
  const s=newCity({name:'委托测试'})
  s.now=2*day+1310
  function open(sector,jobs){
    const id=s.projects.length+1
    const p={id,type:sector==='services'?'office':'factory',name:sector+id,sector,jobs,cost:1e7,status:'open',on:true,connected:true}
    s.projects.push(p);commission(s,p)
    return s.firms.at(-1)
  }
  s.market.heat=1
  s.market.prices.services=5800
  s.market.demand.services=serviceOrders(s,1)
  const one=open('services',64),two=open('services',128),buyer=open('steel',42)
  return {s,one,two,buyer}
}
{
  const {s,one,two}=model()
  assert.equal(dailyOutput(one),9)
  assert.equal(dailyOutput(two),18)
  one.day.day.effective=64
  two.day.day.effective=128
  manufacture(s,'day')
  assert.equal(one.consulting.capacity,9)
  assert.equal(two.consulting.capacity,18)
  assert.equal(s.stats.output,0)
  const old=one.cash+two.cash,total=s.market.demand.services
  assert.equal(total,9.36)
  settleConsulting(s,postSales);verifyConsulting(s)
  assert.equal(one.consulting.capacity,0)
  assert.equal(one.sold,3.12)
  assert.equal(two.sold,6.24)
  assert.equal(one.stock.services,undefined)
  assert.equal(s.market.consulting.days.at(-1).expired,17.64)
  assert.equal(s.stats.consulting,total)
  assert.equal(money(one.cash+two.cash-old),money(total*5800-sum([one,two],f=>money(f.sold*5800*.093))))
  assert.equal(s.stats.output,0)
  s.now+=day
  s.market.demand.services=serviceOrders(s,1)
  assert.ok(s.market.demand.services>total)
  const cash=one.cash
  settleConsulting(s,postSales);verifyConsulting(s)
  assert.equal(one.cash,cash)
  assert.equal(s.market.consulting.days.at(-1).regional,0)
  assert.equal(two.produced,two.sold)
  assert.equal(weekendRate(s),0)
}
function weekendRate(s){
  while(calendar(s.now).work)s.now+=day
  return serviceOrders(s,1)
}
{
  const {s,one,two,buyer}=model()
  one.price=5217.25;one.day.day.effective=12
  two.price=4900;two.day.day.effective=128
  buyer.day.day.effective=42;buyer.stock.ore=100
  manufacture(s,'day')
  s.projects[two.project-1].on=false
  const oldCost=buyer.month.cost,oldCash=buyer.cash,oldCapital=one.cash
  settleConsulting(s,postSales);verifyConsulting(s)
  assert.equal(s.stats.output,22)
  const r=buyer.purchases.hist.at(-1)
  assert.equal(r.provider,one.id)
  assert.equal(r.amount,Math.floor(22*5600*.036*1000/5800)/1000)
  assert.equal(r.bill,one.consulting.clients.at(-1).bill)
  assert.equal(money(buyer.cash-oldCash),r.saved)
  assert.equal(money(oldCost-buyer.month.cost),r.saved)
  assert.equal(money(r.bill+r.saved),money(r.amount*5800))
  assert.equal(money(one.cash-oldCapital+one.month.cost),one.month.revenue)
  assert.equal(two.sold,0)
  assert.equal(tonnes(one.consulting.local+one.consulting.regional),one.sold)
  assert.ok(s.market.demand.services>0)
  assert.equal(s.market.consulting.days.at(-1).expired,18)
  r.provider=buyer.id
  assert.throws(()=>verifyConsulting(s),/服务商/)
}
{
  const {s,one,two}=model()
  // Old prepaid work is allowed once even in the absence of new arrivals.
  one.stock.services=12.5;one.produced=12.5
  two.price=6400
  settleConsulting(s,postSales);verifyConsulting(s)
  assert.equal(one.stock.services,3.14)
  assert.equal(one.produced,12.5)
  assert.equal(one.month.cost,0)
  assert.equal(s.stats.output,0)
}
const a=decode(readFileSync(new URL('../../examples/city.qichuan.json',import.meta.url),'utf8')).s
let at=Math.floor(a.now/day)*day+930
while(!calendar(at).work)at+=day
go(a,at)
assert.ok(a.firms.some(f=>f.consulting?.capacity>0))
const b=decode(encode(a)).s
go(a,at+4*day);go(b,at+4*day)
assert.equal(encode(a),encode(b))
assert.ok(a.firms.some(f=>f.consulting?.local>0&&f.consulting.regional>0))
assert.ok(a.market.consulting.days.some(r=>r.regional>0))
validate(a)
console.log('✓ service capacity, paid local substitution, finite orders, one-off legacy invoices, outages, week-end and exact mid-shift reload')

