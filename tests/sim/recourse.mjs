import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decode,encode} from '../../src/sim/archive.mjs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {day,money,project} from '../../src/sim/common.mjs'
import {distribute} from '../../src/sim/network.mjs'
import {urgentRepair,repairPrice} from '../../src/sim/services.mjs'
import {repairClaim,takeoverInfo} from '../../src/sim/recourse.mjs'
import {go} from '../../tools/rail-diversion.mjs'
const read=key=>decode(readFileSync(new URL('../../examples/'+key+'.qichuan.json',import.meta.url),'utf8')).s
{
  const v=read('bridge'),p=v.projects.find(p=>p.type==='water')
  assert.throws(()=>apply(v,{kind:'repair',id:p.id,urgent:true}))
  p.condition=11;p.broken=true
  distribute(v)
  assert.ok(!p.on)
  assert.ok(urgentRepair(p).amount<repairPrice(p))
  const m=apply(v,{kind:'repair',id:p.id,urgent:true})
  assert.ok(!p.order)
  assert.throws(()=>apply(v,{kind:'repair',id:p.id}))
  go(v,m.due)
  assert.equal(m.status,'passed')
  assert.equal(p.condition<20,true)
  const w=v.services.work[p.order-1]
  assert.equal(w.target,43);assert.equal(w.paid,m.data.amount)
  const r=decode(encode(v)).s
  for(const t of [r,v])go(t,m.due+6*day)
  assert.equal(w.state,'done')
  assert.ok(w.crew&&w.parts&&p.condition>=43&&p.condition<44&&p.on)
  assert.ok(encode(r)===encode(v))
  console.log('✓ partial repair has a distinct budget, crew, parts and completion. Mid-job save is deterministic')
}
{
  const s=read('city'),b=project(s,16),p=project(s,17)
  assert.throws(()=>apply(s,{kind:'takeover',id:38}))
  const bridge=b.contract.recourse,rail=p.contract.recourse
  assert.ok(bridge.cash>0&&bridge.open>0)
  assert.equal(bridge.cash,b.book.by['代修追偿'])
  assert.equal(rail.cash||0,p.book.by['代修追偿']||0)
  assert.ok(rail.open>0&&rail.billed>0&&rail.list.length>=2)
  for(const x of [b,p]){
    const c=x.contract,o=c.recourse
    assert.ok(o.billed<=money(c.expectedMaintenance-c.paidMaintenance-c.penalty))
    assert.equal(o.billed,money(o.cash+o.open))
    const claim=repairClaim(x,1e9)
    assert.ok(claim<=money(c.expectedMaintenance-c.paidMaintenance-c.penalty-o.billed))
  }
  const m=apply(s,{kind:'takeover',id:p.id})
  assert.ok(m.due>=s.now+30*day)
  assert.throws(()=>apply(s,{kind:'takeover',id:p.id}))
  assert.equal(takeoverInfo(s,p).pending,m.id)
  assert.ok(p.contract.operation)
  const a=decode(encode(s)).s
  const change=apply(a,{kind:'amend',id:17,terms:{maintenance:80,years:32}})
  go(a,m.due)
  assert.equal(change.execution,'effective')
  assert.equal(a.motions[m.id-1].status,'denied')
  assert.ok(a.projects[16].contract.operation)
  go(s,m.due-1)
  const restored=decode(encode(s)).s
  assert.ok(p.contract.operation)
  for(const x of [s,restored])go(x,m.due+3*day)
  assert.ok(encode(s)===encode(restored))
  assert.equal(m.status,'passed')
  assert.ok(p.contract.ended&&p.contract.defaulted&&!p.contract.feeApproved)
  assert.equal(p.operator,'市政府')
  assert.equal(rail.open,0)
  assert.equal(money(rail.cash+rail.lost),rail.billed)
  assert.ok(rail.lost>0)
  assert.throws(()=>apply(s,{kind:'takeover',id:p.id}))
  validate(s)
  rail.cash++
  assert.throws(()=>validate(s),/追偿/)
  console.log('✓ distinct remedies, withholding on collected income, vote after notice, revised agreement protects operator, residual loss on transfer')
}
{
  const s=read('city')
  apply(s,{kind:'delegate',key:'transport',rank:2})
  go(s,s.now+2*day)
  const take=s.motions.filter(m=>m.type==='takeover')
  assert.equal(take.length,1)
  assert.equal(take[0].sponsor,'交通局')
  assert.ok(take[0].autonomous&&take[0].status==='queued')
  console.log('✓ autonomous department files for takeover through council')
}
