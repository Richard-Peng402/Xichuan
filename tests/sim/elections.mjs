import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decode,encode} from '../../src/sim/archive.mjs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {day,person,household,sum} from '../../src/sim/common.mjs'
import {campaignDay,ensureMayor,standing} from '../../src/sim/elections.mjs'
import {holdElection} from '../../src/sim/council.mjs'
import {go} from '../../tools/rail-diversion.mjs'
const load=key=>decode(readFileSync(new URL('../../examples/'+key+'.qichuan.json',import.meta.url),'utf8')).s
const clone=s=>decode(encode(s)).s
const s=load('election'),target=load('city')
const c=s.council,r=c.campaign
assert.equal(c.term,1)
assert.equal(r.term,2)
assert.equal(r.until,c.nextElection)
assert.ok(r.at+31*day>=r.until)
const names=new Set(r.lists.map(q=>q.candidate))
assert.equal(names.size,4)
for(const q of r.lists){
  const a=person(s,q.candidate)
  assert.ok(a.local&&a.age>=18&&a.alive)
  assert.ok(!c.seats.some(m=>m.resident===a.id))
  assert.ok(q.reason&&q.key&&q.baseline!==q.target)
}
assert.throws(()=>apply(s,{kind:'appoint',key:'mayor',choice:1}))
for(const system of ['manager','council']){
  const v=clone(s)
  v.council.system=system
  campaignDay(v)
  // An institutional counterfactual at an identical point in the calendar.
  holdElection(v)
  const e=v.council.elections.at(-1)
  assert.equal(e.system,system)
  assert.ok(e.ballots>0)
  assert.equal(sum(e.headVotes),0)
  assert.ok(e.precincts.every(b=>!sum(b.mayor)))
  assert.ok(v.people.every(a=>a.vote?.term!==2||a.vote.direct==null))
  if(system==='council')assert.ok(v.council.seats.some(m=>m.id===v.council.head.id))
  else assert.ok(!v.council.seats.some(m=>m.name===v.council.head.name))
  assert.equal(clone(v).council.term,2)
}
go(s,r.until+day)
assert.equal(c.term,2)
const e=c.elections[1]
assert.equal(e.eligible,sum(e.precincts,b=>b.eligible))
assert.equal(e.ballots,sum(e.precincts,b=>b.ballots))
assert.equal(e.ballots,sum(e.headVotes))
assert.equal(e.ballots,sum(e.votes))
assert.equal(sum(e.allocation),9)
assert.ok(c.head.resident&&!c.seats.some(m=>m.resident===c.head.resident))
assert.equal(c.head.party,e.headVotes.indexOf(Math.max(...e.headVotes)))
assert.ok(e.precincts.length>=5)
const recorded=s.people.filter(a=>a.vote?.term===2)
assert.equal(e.eligible,recorded.length)
assert.ok(recorded.some(a=>a.vote.participated&&a.vote.direct!==a.vote.party))
for(const b of e.precincts){
  const local=recorded.filter(a=>a.vote.home===b.home)
  assert.equal(local.length,b.eligible)
  for(const [i,n] of b.votes.entries()){
    assert.equal(n,local.filter(a=>a.vote.party===i).length)
    assert.equal(b.mayor[i],local.filter(a=>a.vote.direct===i).length)
  }
}
assert.ok(!e.campaign.lists.some(q=>q.motion))
const deputy=clone(s)
const removed=person(deputy,c.head.resident)
removed.local=false
ensureMayor(deputy)
assert.ok(deputy.council.head.acting)
assert.ok(deputy.council.nextElection<=s.now+15*day)
const t=clone(s),a=t.people.find(a=>a.vote?.term===2&&a.vote.participated)
const old=a.vote.home,h=household(t,a.family)
h.home=0
assert.equal(a.vote.home,old)
h.home=old
a.vote.home=0
assert.throws(()=>validate(t),/计票|选票|登记人数/)
const u=clone(s)
u.council.elections[1].precincts[0].ballots--
assert.throws(()=>validate(u),/计票/)
console.log('✓ three systems, two ballots,',e.eligible,'registered,',e.ballots,'voted, nine-seat allocation, snapshot addresses, vacancy procedure and independent audit')
go(s,target.now)
const q=e.campaign.lists.find(q=>q.motion)
const m=s.motions[q.motion-1]
assert.equal(q.achievedAt,m.votedAt)
assert.equal(standing(s,q),'已兑现')
assert.equal(m.status,'passed')
assert.ok(m.autonomous&&m.data.platform.party===q.party)
assert.equal(s.policy[q.key],q.target)
delete target.casefile
delete s.casefile
assert.ok(encode(s)===encode(target),'election save must run forward to exactly reproduce the city handover')
console.log('✓ campaign → statutory election → autonomous',q.key,'proposal → recorded result → identical July city')
