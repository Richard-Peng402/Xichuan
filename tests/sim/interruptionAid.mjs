import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decode,encode} from '../../src/sim/archive.mjs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {available} from '../../src/sim/finance.mjs'
import {forecast} from '../../src/sim/council.mjs'
import {go} from '../../tools/rail-diversion.mjs'
import {money,sum,day} from '../../src/sim/common.mjs'
import {memberInterest} from '../../src/sim/politicalLife.mjs'

const read=()=>decode(readFileSync(new URL('../../examples/commute.qichuan.json',import.meta.url),'utf8')).s
const clone=s=>decode(encode(s)).s
const s=read()
const {depart,ferry,hub}=s.casefile
apply(s,{kind:'close',id:ferry,minutes:480})
go(s,depart)
const r=s.community.cases.at(-1)
const propose=(q,percent=50)=>apply(q,{kind:'aid',id:r.id,percent})
const slips=q=>q.families.flatMap(h=>h.ledger.filter(e=>e.reason==='停运救助'))
const payments=q=>q.funds.ledger.filter(e=>e.kind==='停运救助')
assert.deepEqual([r.topic,r.members,r.households,r.voices,r.lost],['suspension',33,22,23,10950.05])
assert.equal(slips(s).length,0)
const unattended=clone(s),authorised=clone(s)
apply(authorised,{kind:'delegate',key:'welfare',rank:2})
for(const q of [unattended,authorised]){
  go(q,depart+2*day)
  const m=q.motions.find(v=>v.type==='interruptionAid')
  assert.equal(m.sponsor,q===authorised?'社会服务局':'许可文')
  assert.equal(m.status,'queued')
  assert(!m.data.paidAt&&!slips(q).length)
}
const smaller=clone(s)
const bill=propose(smaller)
assert.throws(()=>propose(smaller,25),/待表决/)
assert.equal(forecast(smaller,bill).yes,4)
go(smaller,bill.due)
assert.equal(bill.status,'denied')
assert(!payments(smaller).length&&!slips(smaller).length)
assert.throws(()=>propose(smaller,50),/降低支出/)
const amend=propose(smaller,25)
go(smaller,amend.due)
assert.equal(amend.status,'passed')
assert.equal(payments(smaller)[0].delta,-2737.45)
assert.equal(slips(smaller).length,33)
assert.throws(()=>propose(smaller),/已经拨款/)

const planned=propose(s)
const first=r.claims[0]
assert(memberInterest(s,planned,{resident:first.person}).abstain,'a beneficiary cannot vote for their own award')
const poverty=clone(s)
poverty.funds.holdCash+=available(poverty).cash-100
assert.match(forecast(poverty,poverty.motions[planned.id-1]).block,/一般预算/)
const oldDue=planned.due
apply(s,{kind:'hearing',id:planned.id})
assert.equal(planned.hearing.participants,41)
assert.equal(planned.hearing.direct,35)
assert.equal(planned.hearing.support,68)
assert.equal(forecast(s,planned).yes,7)
go(s,oldDue)
assert(!slips(s).length&&planned.status==='queued')
const restored=clone(s)
go(s,planned.due);go(restored,planned.due)
assert(encode(s)===encode(restored))
assert.deepEqual([planned.status,planned.yes,r.paidAt],['passed',7,s.now])
const receipts=slips(s)
assert.equal(new Set(receipts.map(x=>x.person)).size,33)
assert.equal(money(sum(receipts,x=>x.value)),5475.19)
assert.equal(receipts.find(q=>q.person===first.person).value,189.89)
assert.deepEqual(payments(s).map(e=>[e.delta,e.account]),[[-5475.19,'cash']])
assert.throws(()=>propose(s,25),/已经拨款/)
const loaded=clone(s)
go(loaded,loaded.now+day)
assert.equal(slips(loaded).length,33)
const two=read()
apply(two,{kind:'close',id:hub,minutes:480})
apply(two,{kind:'close',id:ferry,minutes:480})
go(two,depart)
const claims=two.community.cases.filter(q=>q.topic==='suspension').flatMap(q=>q.claims)
assert.equal(claims.length,33)
assert.equal(new Set(claims.map(q=>q.person)).size,33)
for(const breakIt of [
  q=>q.motions[planned.id-1].data.claims[1].person=first.person,
  q=>q.motions[planned.id-1].data.paidAt++,
  q=>q.motions[planned.id-1].data.amount=0,
  q=>q.community.cases.find(t=>t.id===r.id).claims[1].loss++,
]){
  const bad=clone(s)
  breakIt(bad)
  assert.throws(()=>validate(bad))
}
console.log('✓ Refused aid pays nothing. A hearing or smaller request can secure a vote. Each foregone shift paid at most once.')

