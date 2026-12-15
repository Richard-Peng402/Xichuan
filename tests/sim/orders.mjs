import assert from 'node:assert/strict'
import {day,money,tonnes} from '../../src/sim/common.mjs'
import {offerTo,heldSupply} from '../../src/sim/wholesale.mjs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {batchRecord,settledRows} from '../../src/sim/orders.mjs'
import {encode,decode} from '../../src/sim/archive.mjs'
import {go,logisticsCity,dispatchSteel} from '../../tools/rail-diversion.mjs'

const s=logisticsCity(),c={kind:'broker',id:9,depot:18,good:'steel',amount:600}
const f=s.firms[8],old=f.cash,today=s.market.imports.steel,initial=encode(s)
const q=offerTo(s,c.id,c.depot,c.good,c.amount)
assert.equal(q.why,'')
assert.equal(q.until-q.begin,1200)
for(const changes of [{id:4},{depot:17},{amount:3},{amount:NaN},{amount:55.1},{amount:5001},{amount:950},{good:'__proto__'},{good:'electronics'},{good:'machinery'}]){
  assert.throws(()=>apply(s,{...c,...changes}))
  assert.ok(encode(s)===initial)
}
const impaired=decode(initial).s
impaired.firms[8].cash=money(q.value+q.holdback-1)
assert.throws(()=>apply(impaired,c),/准备金/)
impaired.firms[8].cash=old
impaired.firms[8].stressDays=3
assert.throws(()=>apply(impaired,c),/债务/)
const first=dispatchSteel(s)
assert.equal(heldSupply(s,'steel'),tonnes(q.available-600))
assert.equal(s.market.imports.steel,today)
assert.equal(f.cash,money(old-q.value))
assert.equal(s.logistics.orders[first].count,30)
assert.throws(()=>apply(s,c))
console.log('✓ archived regional inventory consumed once, reserve, demand, refusal, prepayment and 30 t/h berth throughput')
go(s,s.now+222)
const rail=decode(encode(s)).s
apply(s,{kind:'close',id:17,minutes:day})
const end=s.now+90*day
go(s,end)
go(rail,end)
const copy=decode(encode(s)).s
for(const world of [s,copy,rail]){
  const book=world.logistics.orders[first]
  assert.ok(book.end)
  assert.equal(book.delivered,600)
  assert.equal(book.returned,0)
  assert.equal(book.finished,30)
  assert.equal(book.value,q.value)
  assert.ok(!world.logistics.closed.some(b=>b.order===first),'test must extend beyond the latest 220 shipments')
  assert.equal(settledRows(world,first).length,30)
  for(let i=0;i<30;i++){
    const b=batchRecord(world,first+i)
    assert.ok(b.route.length)
    assert.equal(b.amount,20)
    assert.equal(b.status,'delivered')
    assert.equal(b.index,1+i)
  }
}
assert.equal(s.logistics.orders[first].roads,600)
assert.ok(rail.logistics.orders[first].rail>=20)
copy.logistics.orders[first].roads--
assert.throws(()=>validate(copy),/不符/)
console.log('✓ after 90 days and reload, all 30 batches, amounts and actual routes remain accessible. Corrupt order rejected.')

