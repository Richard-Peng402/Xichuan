import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {requestBook,sumBids,serviceFactor} from '../../src/sim/envelopes.mjs'
import {offerBudget} from '../../src/sim/annual.mjs'
import {budgetFor} from '../../src/sim/programs.mjs'
import {encode,decode} from '../../src/sim/archive.mjs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {toMinute,money} from '../../src/sim/common.mjs'
import {go} from '../../tools/rail-diversion.mjs'
const raw=readFileSync('examples/budget.qichuan.json','utf8')
const year=2029
for(const factor of [1,.7]){
  const s=decode(raw).s,d=offerBudget(s,year)
  const b=requestBook(s,year,d.outlook,d.amount)
  const allocations={...b.lines,welfare:Math.floor(factor*b.lines.welfare)}
  const before=encode(s)
  const submit=allocations=>apply(s,{kind:'annual',year,lines:d.lines,allocations})
  for(const x of [-1,NaN,1.5,2*b.need.transport,1e12]){
    assert.throws(()=>submit({...allocations,transport:x}))
    assert.equal(encode(s)===before,true)
  }
  assert.throws(()=>submit({transport:20000}))
  const m=submit(allocations)
  assert.equal(m.status,'queued')
  assert.equal(serviceFactor(s,{type:'care'}),1)
  apply(s,{kind:'hearing',id:m.id})
  go(s,m.due)
  assert.equal(m.status,'passed')
  const q=budgetFor(s,year)
  assert.equal(sumBids(q.envelope.spent),0)
  go(s,toMinute(2029,2,1))
  assert(Math.abs(serviceFactor(s,{type:'care'})-factor)<.001)
  assert(q.envelope.spent.welfare>0)
  const jan=s.funds.months.find(m=>m.at===toMinute(year,1,1))
  assert.equal(money(sumBids(q.envelope.spent)),-jan.by['养护与运营'])
  const copy=decode(encode(s)).s
  const bad=structuredClone(copy)
  budgetFor(bad,year).envelope.spent.transport=1e11
  assert.throws(()=>validate(bad),/部门/)
  const changed=structuredClone(copy)
  budgetFor(changed,year).envelope.requested.transport++
  assert.throws(()=>validate(changed),/部门/)
  console.log('✓ voted service factor',factor,'Jan welfare',q.envelope.spent.welfare,'all operations',money(sumBids(q.envelope.spent)))
  go(copy,toMinute(2030,1,1));validate(copy)
  const full=budgetFor(copy,year)
  assert.equal(full.status,'closed')
  assert(full.envelope.spent.welfare<=allocations.welfare)
  assert.equal(serviceFactor(copy,{type:'care'}),1)
}
