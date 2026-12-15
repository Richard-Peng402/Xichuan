import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {day,dayStart,calendar,household,project,money,sum} from '../../src/sim/common.mjs'
import {decode,encode} from '../../src/sim/archive.mjs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {available,depositReserve} from '../../src/sim/finance.mjs'
import {vacantForMoves} from '../../src/sim/landReview.mjs'
import {go} from '../../tools/rail-diversion.mjs'

const start=readFileSync(new URL('../../examples/move.qichuan.json',import.meta.url),'utf8')
const open=(body=start)=>{
  const {s}=decode(body),id=s.casefile.motion,m=s.motions[id-1]
  const p=project(s,m.data.project),b=project(s,s.casefile.building)
  return {s,id,m,p,b,a:p.purchase,act:kind=>apply(s,{kind,id})}
}
const settle=a=>dayStart(a.clearAt)+22*day+320
const spending=s=>s.funds.ledger.filter(t=>t.land)
const payment=(s,a)=>{
  assert.equal(money(sum(spending(s),t=>t.delta)),-a.amount)
  assert.equal(a.paid,a.amount)
  assert.equal(a.compensation+a.clearance,a.amount)
  assert.equal(sum(a.awards,t=>t.amount),a.compensation)
  assert.equal(a.awards.length,4)
  for(const t of a.moves){
    const h=household(s,t.family),award=a.awards.find(r=>r.family===t.family)
    assert.equal(!!award,t.owner)
    const payouts=h.ledger.filter(r=>r.reason==='产权征收补偿')
    assert.equal(payouts.length,Number(t.owner))
    if(award){
      assert.equal(money(award.loanPaid+award.net),award.amount)
      assert.equal(award.paid,a.approved)
      assert(!h.owner&&!h.mortgage)
    }
  }
}
{
  const {s,p,m,a,b,act}=open()
  assert.equal(a.moves.length,16)
  assert.equal(m.data.tenants,12)
  assert.equal(m.land.claims.length,15)
  assert.equal(m.land.requests,15)
  assert.equal(m.land.claims.filter(c=>c.refusal).length,2)
  assert.equal(m.land.extra,0)
  assert.deepEqual(m.land.sites,[{project:16,count:2}])
  assert.deepEqual(m.land.sites,vacantForMoves(s,p.id))
  assert.equal(b.status,'building')
  assert.equal(a.amount,1533594)
  go(s,m.due)
  assert.equal(m.status,'passed')
  assert.equal(m.yes,5)
  assert.throws(()=>act('reviewLand'),/复核/)
  assert.equal(a.clearAt,s.now+day*7)
  payment(s,a)
  go(s,a.clearAt)
  assert.equal(s.unhoused.length,16)
  assert(a.moves.every(t=>!t.search&&!t.early))
  go(s,settle(a))
  assert.equal(b.status,'building')
  assert.equal(s.population,67)
  assert.equal(a.moves.filter(t=>!household(s,t.family).local).length,15)
  assert.equal(a.moves.filter(t=>t.settled).length,1)
  console.log('✓ original terms, 7 days, 16 in temporary lodging, 1 local lease and 15 departures')
}
let retry
{
  const {s,m,p,a,act}=open()
  act('hearing')
  assert.equal(m.hearing.support,38)
  go(s,m.due)
  assert.equal(m.status,'denied')
  assert.equal(m.yes,4)
  assert.equal(spending(s).length,0)
  assert.equal(a.paid,0)
  assert.equal(p.purchase,null)
  assert.equal(p.lastPurchase,a)
  assert.equal(p.households.length,16)
  assert(a.moves.every(t=>household(s,t.family).owner===t.owner))
  assert.throws(()=>act('reviewLand'))
  retry=encode(s)
  console.log('✓ hearing without a revision, 4 votes, ownership and occupancy retained')
}
{
  const {s,p,m,a,b,act}=open()
  const oldDue=m.due,before=available(s),initial=m.data.amount
  act('hearing')
  const second=m.due
  act('reviewLand')
  assert.equal(second,oldDue+2*day)
  assert.equal(m.due,second+3*day)
  assert.equal(m.land.resolution.source,'planner')
  assert.equal(a.notice,21)
  assert.equal(m.data.amount,initial)
  assert.deepEqual(available(s),before)
  const snapshot=encode(s)
  assert.throws(()=>act('reviewLand'))
  assert.throws(()=>act('hearing'))
  assert(encode(s)===snapshot)
  go(s,oldDue)
  go(s,second)
  assert.equal(m.status,'queued')
  assert.equal(spending(s).length,0)
  assert.equal(vacantForMoves(s,p.id)[0].count,1,'vacancies are not reservations')
  const saved=encode(s)
  go(s,m.due)
  assert.equal(m.status,'passed')
  assert.equal(m.yes,5)
  assert.equal(m.votes.filter(v=>v.abstain).length,3)
  assert.equal(a.clearAt,m.due+21*day)
  payment(s,a)
  go(s,a.clearAt-1)
  const prior=a.moves.filter(t=>t.early)
  assert.deepEqual(prior.map(t=>t.family),[5])
  assert.equal(prior[0].newHome,16)
  assert.equal(p.households.length,15)
  assert.equal(s.unhoused.length,0)
  assert.equal(b.status,'building')
  go(s,a.clearAt)
  assert.equal(p.status,'removed')
  assert.equal(s.unhoused.length,15)
  assert(a.moves.every(t=>t.search.days===(t.early?1:21)))
  const secondCity=decode(encode(s)).s
  go(s,settle(a))
  assert.equal(calendar(b.delivered).stamp,'2029-01-13')
  assert.equal(s.unhoused.length,0)
  assert.equal(b.households.length,15)
  assert.equal(s.population,97)
  for(const q of a.moves){
    assert.equal(household(s,q.family).home,q.newHome)
    if(!q.early)assert(q.newHome===b.id&&q.settled===b.delivered)
  }
  for(const v of [decode(saved).s,secondCity]){
    go(v,s.now)
    assert(encode(s)===encode(v),'leases, votes and ledgers after reload must be identical')
  }
  console.log('✓ heard and revised, superseded ballots ignored, 3 recusals, 1 early and 15 delivery-day leases, exact replay')
}
for(const rank of [0,1,2]){
  const {s,p}=open(retry)
  if(rank!==1)apply(s,{kind:'delegate',key:'housing',rank})
  const m=apply(s,{kind:'acquire',id:p.id,purpose:'公共工程'})
  const a=p.purchase
  if(rank===2){
    assert.equal(m.land.resolution.source,'department')
    assert.equal(a.notice,21)
    assert.equal(a.paid,0)
    assert.equal(m.status,'queued')
    go(s,m.land.initialDue)
    assert.equal(spending(s).length,0)
    go(s,m.due)
    payment(s,a)
  }else assert(!m.land.resolution&&a.notice===7)
  validate(s)
}
console.log('✓ only full housing delegation triggers a discretionary review, the council retains spending authority')
for(const [purpose,short] of [['公共工程',false],['商业开发',false],['商业开发',true]]){
  const {s,p}=open(retry)
  // Price shock after a documented sale. Proof of purchase governs the
  // correction, even if a discretionary review is not delegated.
  s.market.heat=.4
  if(short)depositReserve(s,4000000,{})
  const m=apply(s,{kind:'acquire',id:p.id,purpose}),r=m.land,a=p.purchase
  assert.equal(r.resolution.source,'receipt')
  assert.equal(r.extra,231280)
  assert.equal(m.data.amount,r.initial+r.extra)
  assert.equal(m.data.amount,1515338)
  assert.equal(m.data.source.capital,purpose==='公共工程'?a.amount:0)
  assert.equal(a.paid,0)
  for(const c of r.claims){
    const award=a.awards.find(v=>v.family===c.family)
    if(!c.owner){assert(!c.original&&!c.receipt&&!c.correction&&!award);continue}
    assert.equal(award.preReview,c.original)
    assert.equal(award.amount,Math.round(c.receipt*1.12))
  }
  assert.throws(()=>apply(s,{kind:'reviewLand',id:m.id}))
  go(s,m.due)
  if(!short){
    payment(s,a)
    assert.equal(a.source.cash,purpose==='商业开发'?a.amount:0)
  }else {
    assert(available(s).capital>a.amount&&available(s).cash<a.amount)
    assert.equal(m.status,'denied')
    assert(!p.purchase&&!spending(s).length)
  }
}
console.log('✓ four documented owner amounts corrected, tenants never receive an award, cash restrictions upheld')
for(const change of [
  (r,a)=>a.compensation++,
  (r,a)=>a.notice=7,
  r=>r.requests--,
  r=>r.extra++,
  r=>r.claims[1].receipt=200,
  r=>r.claims[0].unit=2,
  r=>r.sites[0].count++,
  r=>r.resolution.source='department',
  r=>r.resolution.previousDue++,
  (r,a,s,m)=>m.revision++,
  (r,a)=>a.moves[0].early=true,
  (r,a)=>a.moves[0].settled=123
]){
  const {s,m,a,act}=open()
  act('reviewLand')
  change(m.land,a,s,m)
  assert.throws(()=>validate(s),/征收复核/)
}
console.log('✓ rejected altered claimants, schedules, notices, payments, moves and evidence')
