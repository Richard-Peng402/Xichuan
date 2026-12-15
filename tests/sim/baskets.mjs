import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decode,encode} from '../../src/sim/archive.mjs'
import {day,money} from '../../src/sim/common.mjs'
import {go} from '../../tools/rail-diversion.mjs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {testPrice,basketReview,verifyPurchases} from '../../src/sim/baskets.mjs'

const s=decode(readFileSync(new URL('../../examples/south.qichuan.json',import.meta.url),'utf8')).s
const market=s.projects.find(p=>p.name==='农贸市场')
apply(s,{kind:'relet',id:market.id})
go(s,s.now+30*day)
const before=encode(s)
const f=s.firms[market.firm-1],opening=f.lease.opening,actual=f.store.days.at(-1)
assert.equal(opening.homes,284)
assert.equal(actual.families,47)
for(const id of s.market.purchases.offers.map(q=>q.id)){
  const trial=testPrice(s,id,0)
  const record=s.firms[id-1].store.days.at(-1)
  assert.equal(trial.next,record.bills)
  assert.equal(trial.served,record.families)
  assert.equal(trial.proposed,record.volume)
  assert.equal(trial.gained.length+trial.lost.length,0)
}
assert.throws(()=>testPrice(s,f.id,-27),/范围/)
const q=testPrice(s,f.id,-2)
assert.equal(q.gained.length,98)
assert.equal(q.served,145)
assert.equal(q.next,8024.04)
assert(q.supply>=q.proposed)
const b=basketReview(s,1)
assert.equal(b.local,66.15)
assert.equal(b.comparisons.length,2)
assert(b.comparisons[0].repeat)
assert(b.comparisons[0].price>b.comparisons[1].price)
assert(b.comparisons[0].value<b.comparisons[1].value)
for(const c of s.families){
  if(c.basket?.at!==q.at)continue
  const receipt=basketReview(s,c.id)
  assert.equal(c.basket.shop,receipt.shop)
  assert.equal(c.basket.local,receipt.local)
}
assert.equal(encode(s)===before,true,'trial affected operating cash or customer behaviour')
// Arm a stockout only in a replay. The rival no longer loses 98 buyers
// when the outlet in question has just a kilogram to offer.
const copy=decode(before).s
const shelf=copy.market.purchases.offers.find(o=>o.id===f.id)
shelf.stock=.001
assert(testPrice(copy,f.id,-10).served<=1)
assert.throws(()=>verifyPurchases(copy),/购物凭证/)
const bad=decode(before).s
bad.families[0].basket.local=money(bad.families[0].basket.local+1)
assert.throws(()=>validate(bad),/购物凭证/)
console.log('Local grocery replay: stock and price, zero change = actual, −2% 47 → 145, 98 switches, repeat buyer and no live cash mutation')
