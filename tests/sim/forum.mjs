import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {decode,encode} from '../../src/sim/archive.mjs'
import {currentForum,forumTopics,nextForum} from '../../src/sim/forum.mjs'
import {day,dayStart,household,person,project} from '../../src/sim/common.mjs'
import {go} from '../../tools/rail-diversion.mjs'
const read=k=>readFileSync(new URL('../../examples/'+k+'.qichuan.json',import.meta.url),'utf8')
const start=read('forum')
function prepare(slot='evening'){
  const {s}=decode(start),hall=project(s,s.casefile.hall),id=hall.id
  const choose=slot=>apply(s,{kind:'forumHours',id,slot})
  const g=forumTopics(s,hall)[0]
  assert.equal(g.title,'就医困难')
  assert.equal(g.records.length,6)
  assert.equal(g.members.size,6)
  assert.equal(g.members.get(272),5)
  if(slot!=='weekend')choose(slot)
  const at=nextForum(s,hall),registration=dayStart(at)+320
  go(s,registration-1)
  assert.equal(nextForum(s,hall),at)
  assert(!currentForum(hall))
  go(s,registration)
  const r=currentForum(hall)
  assert.equal(r.at,at)
  assert.equal(r.seats,24)
  assert.equal(r.guests.length,24)
  assert.equal(r.applicants,28)
  const before=encode(s)
  assert.throws(()=>choose(slot==='noon'?'weekend':'noon'))
  assert(encode(s)===before)
  return {s,hall,r,who:r.guests.find(q=>q.id===272)}
}
{
  const s=decode(read('city')).s,p=s.projects.find(v=>v.type==='hall')
  assert(!p.forum)
  assert.throws(()=>apply(s,{kind:'forumHours',id:p.id,slot:'evening'}))
  const m=apply(s,{kind:'upgrade',id:p.id})
  go(s,m.due)
  assert.equal(m.status,'passed')
  assert(!p.forum&&p.order)
  go(s,m.due+13*day)
  assert.equal(p.upgrade.paid,462000)
  assert.equal(p.forum.slot,'weekend')
  assert.equal(p.upgrade.at-s.services.work[p.upgrade.order-1].at>=12*day,true)
  assert.throws(()=>apply(s,{kind:'upgrade',id:p.id}))
  console.log('✓ council-funded conversion, normal dispatch, 12 days of works and 24 public seats')
}
let lottery
for(const [slot,total,yes,reason,signed] of [
  ['noon',3,1,'工作冲突',0],['weekend',12,11,'需要照护',2],['evening',20,19,'到场',5]
]){
  const {s,hall,r,who}=prepare(slot)
  const ids=r.guests.map(q=>q.id)
  if(lottery)assert.deepEqual(ids,lottery)
  lottery=ids
  go(s,who.leave)
  if(slot==='evening')assert(who.status==='在途'&&person(s,who.id).trip)
  const checkpoint=encode(s)
  go(s,r.end)
  assert.equal(r.total,total)
  assert.equal(r.yes,yes)
  assert.equal(r.guests.filter(q=>q.signed&&q.status==='到场').length,signed)
  assert.equal(who.status,reason)
  assert.equal(s.policy.health,100,'a public meeting may not enact a policy')
  assert(nextForum(s,hall)>=dayStart(r.at)+28*day)
  const residents=r.guests.filter(q=>q.vote!==undefined)
  for(const q of residents){
    const a=person(s,q.id),t=a.journeys.find(t=>t.id===q.journey)
    assert(t.ok&&t.from===q.home&&t.to===hall.id&&a.location===hall.id)
    assert.equal(t.purpose,'forum')
    assert.equal(t.at,q.arrival)
    assert(t.at<=r.cutoff&&q.paid===t.cost)
    if(t.cost)assert(household(s,q.family).ledger.some(v=>v.trip===t.id&&v.value===-q.paid))
    assert.equal(a.lastForum.vote,q.vote)
  }
  if(slot==='noon'){
    assert(!r.motion)
    assert(r.outcome.includes('原联署人'))
  }else{
    const m=s.motions[r.motion-1]
    assert(m.status==='queued'&&m.data.forum.hall===hall.id&&m.data.forum.yes===yes)
    assert.equal(m.data.key,'health')
    assert.equal(m.sponsor,'张新月')
    assert.equal(forumTopics(s,hall).length,0)
    if(slot==='evening'){
      assert.equal(who.paid,1.79)
      assert.equal(who.minutes,4)
    }
    go(s,r.end+160)
    for(const q of residents){
      const a=person(s,q.id)
      const t=a.journeys.find(t=>t.id>q.journey&&t.purpose==='return'&&t.from===hall.id)
      assert(t?.ok&&t.to===q.home)
    }
    go(s,m.due)
    assert.equal(m.status,'passed')
    assert.equal(s.policy.health,110)
  }
  const v=decode(checkpoint).s
  go(v,s.now)
  assert(encode(s)===encode(v))
  console.log('✓',slot,'same 24 invitations,',total,'voted,',yes,'yes,',signed,'signatories in attendance, exact replay')
}
{
  const {s,hall,r}=prepare()
  go(s,r.at)
  apply(s,{kind:'close',id:hall.id,minutes:90})
  go(s,r.end+200)
  assert.equal(r.total,0)
  assert(!r.motion&&r.outcome.includes('停用'))
  assert(r.guests.filter(q=>q.journey).every(q=>q.status==='场地停用'&&person(s,q.id).location===q.home))
  assert(hall.on)
  console.log('✓ venue shutdown after arrivals, no ballot and real return trips')
}
{
  const {s,r}=prepare()
  const other=apply(s,{kind:'policy',key:'health',value:120})
  go(s,r.end)
  assert.equal(r.related,other.id)
  assert(!r.motion&&r.outcome.includes('同类议案'))
  console.log('✓ council business pre-empts a competing public petition')
}
{
  const {s,r}=prepare()
  go(s,r.end)
  for(const change of [
    r=>r.yes--,r=>r.cases.pop()&&r.cases.reverse(),r=>r.seats++,r=>r.guests.push(r.guests[0]),
    r=>r.guests.find(q=>q.vote).vote=false,r=>r.guests.find(q=>q.vote).arrival++,r=>r.motion--,r=>r.hall++
  ]){
    const copy=decode(encode(s)).s
    change(currentForum(project(copy,copy.casefile.hall)))
    assert.throws(()=>validate(copy),/议事廊/)
  }
  console.log('✓ tampered session dates, registration, ballots, journeys and sponsoring link rejected')
}
