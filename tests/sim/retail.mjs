import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {decode,encode} from '../../src/sim/archive.mjs'
import {project,firm,day,dayStart,sum,money,tonnes} from '../../src/sim/common.mjs'
import {storeStudy,verifyRetail} from '../../src/sim/retail.mjs'
import {go} from '../../tools/rail-diversion.mjs'

const s=decode(readFileSync(new URL('../../examples/south.qichuan.json',import.meta.url),'utf8')).s
const saved=encode(s),shops=s.projects.filter(p=>p.vacant&&p.type==='shop')
const market=shops.find(p=>p.name==='农贸市场')
assert.ok(shops.length>=3&&market)
const prospect=storeStudy(s,market)
assert.ok(prospect.nearby>0&&prospect.best.homes>0)
assert.ok(prospect.trials[0].homes<prospect.best.homes)
assert.ok(prospect.trials.some(q=>q.net<0)&&prospect.trials.some(q=>q.net>0))
assert.equal(encode(s),saved,'preview must be a read-only survey')
const previous=market.firm,start=s.now
apply(s,{kind:'relet',id:market.id})
const offer=market.leaseOffer
assert.equal(offer.opening.discount,prospect.best.discount)
assert.equal(offer.opening.homes,prospect.best.homes)
const r=decode(encode(s)).s
go(s,start+15*day-1)
assert.equal(market.firm,previous)
go(s,start+15*day)
assert.notEqual(market.firm,previous)
const shop=firm(s,market.firm)
assert.equal(shop.lease.former,previous)
assert.equal(shop.target,prospect.best.staff)
go(s,start+30*day);go(r,start+30*day)
assert.equal(encode(r),encode(s))
assert.ok(shop.price<=money(s.market.prices.retail*(1-offer.opening.discount/100)))
const a=shop.store.days.at(-1)
assert.ok(a.families>0&&a.present>0&&a.visitors>0)
assert.ok(a.visitors<=a.present)
assert.equal(a.at,dayStart(s.now)-day)
const baskets=s.families.filter(h=>h.basket?.shop===shop.id&&dayStart(h.basket.at)===a.at)
assert.equal(a.families,baskets.length)
assert.equal(a.volume,tonnes(sum(baskets,h=>h.basket.n)))
assert.equal(a.bills,money(sum(baskets,h=>h.basket.local)))
for(const h of baskets){
  const b=h.basket
  const line=h.ledger.findLast(t=>t.shop===shop.id)
  assert.equal(line.at,b.at)
  assert.equal(line.value,-money(b.local+b.external))
}
assert.ok(shop.store.days.some(d=>!d.families),'no-sale days are retained')
assert.equal(firm(s,previous).status,'bankrupt')
assert.equal(project(s,market.id).firm,shop.id)
console.log('✓',s.population,'residents, predicted',offer.opening.homes,'actual',a.families,'baskets',a.volume,'t',a.bills,'yuan, local on time',a.present-a.visitors,'external',a.visitors)
validate(s)
baskets[0].basket.shop=s.firms.length+1
assert.throws(()=>verifyRetail(s),/购物凭证/)

