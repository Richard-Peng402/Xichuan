import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decode,encode} from '../../src/sim/archive.mjs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {newCity} from '../../src/sim/world.mjs'
import {day,sum,person} from '../../src/sim/common.mjs'
import {governing,supportSeats,verifyGovernment} from '../../src/sim/coalition.mjs'
import {forecast,policyInfo,enactSystem} from '../../src/sim/council.mjs'
import {go} from '../../tools/rail-diversion.mjs'

const at=(s,d)=>go(s,d*day+550)
const start=newCity({name:'云汀',map:'bay',system:'council'})
apply(start,{kind:'blueprint'})
at(start,171)
const g=governing(start)
assert.ok(g&&g.members.length===2)
assert.deepEqual(g.count,[4,4,0,1])
assert.equal(g.yes,5)
assert.equal(supportSeats(g),5)
assert.equal(g.votes.filter(v=>v.yes).length,5)
assert.ok(g.votes.every(v=>v.resident&&person(start,v.resident)?.name===v.name))
assert.ok(g.talks.some(q=>q.seats>=5&&q.yes<5))
assert.equal(g.clauses[0].stage,'scheduled')
assert.equal(start.policy.scrubber,0)
assert.ok(g.clauses[0].target>0)
assert.throws(()=>apply(start,{kind:'appoint',key:'head',choice:0}))
at(start,186)
const promise=start.motions[g.clauses[0].motion-1]
const poll=forecast(start,promise)
assert.ok(poll.votes.some(v=>v.coalition>0))
assert.equal(promise.status,'queued')
assert.equal(start.policy.scrubber,0)
at(start,200)
const chosen=decode(readFileSync(new URL('../../examples/parliament.qichuan.json',import.meta.url),'utf8')).s
delete chosen.casefile
assert.ok(encode(start)===encode(chosen),'fresh play and archive must match')
assert.equal(start.policy.scrubber,20)
assert.equal(g.clauses[0].stage,'enacted')
const oldProjects=start.projects.map(p=>[p.id,p.name,p.fund])
const switchLaw=(s,value)=>apply(s,{kind:'policy',key:'scrubber',value})
const reverse=switchLaw(start,0)
assert.ok(forecast(start,reverse).votes.some(v=>v.coalition<0))
at(start,217)
assert.equal(reverse.status,'passed')
assert.equal(g.clauses[0].stage,'dispute')
assert.ok(g.clauses[0].review>start.now)
const restore=decode(encode(start)).s
const replay=decode(encode(start)).s
const restored=switchLaw(restore,20)
at(restore,254)
assert.equal(restored.status,'passed')
assert.equal(governing(restore).id,g.id)
assert.equal(governing(restore).challenge,undefined)
assert.equal(governing(restore).clauses[0].stage,'enacted')
at(start,237)
assert.deepEqual(g.withdrawn,[3])
assert.equal(supportSeats(g),4)
const challenge=start.motions[g.challenge-1]
assert.ok(challenge.status==='queued'&&challenge.autonomous)
assert.throws(()=>apply(start,{kind:'recall'}))
const signed=encode(start)
at(start,254);at(replay,254)
const reloaded=decode(signed).s
at(reloaded,254)
assert.ok(encode(start)===encode(replay)&&encode(start)===encode(reloaded))
const next=governing(start)
assert.equal(challenge.status,'passed')
assert.ok(g.ended&&g.endReason&&next.id!==g.id&&next.head!==g.head)
assert.equal(next.excluded,g.head)
assert.equal(next.votes.find(v=>v.id===g.head).yes,false)
assert.equal(start.council.head.id,next.head)
assert.deepEqual(start.projects.slice(0,oldProjects.length).map(p=>[p.id,p.name,p.fund]),oldProjects)
assert.equal(start.council.term,restore.council.term)
assert.equal(start.council.seats.length,9)
assert.equal(supportSeats(next),8)
assert.equal(next.yes,7)
assert.ok(next.clauses.every(q=>q.stage==='scheduled'))
at(start,320)
assert.ok(next.clauses.some(q=>q.stage==='enacted'))
validate(start)
console.log('✓ elected 4/4/1, five confidence votes, rollback and cure diverge, recall',challenge.yes,
  'votes; mandate',next.yes,'of',sum(next.count),'same seats, same projects')
// An adopted charter between submission and vote ends the old mandate.
// A pending motion cannot remove the new executive.
const transition=decode(encode(restore)).s
const m=apply(transition,{kind:'recall'})
transition.council.transition={system:'manager',at:transition.now,motion:m.id}
enactSystem(transition,'manager')
const manager=transition.council.head.name
at(transition,270)
assert.equal(m.status,'expired')
assert.equal(transition.council.head.name,manager)
assert.equal(governing(transition),undefined)
validate(transition)
const fake=decode(encode(start)).s
fake.council.investitures[0].yes++
assert.throws(()=>verifyGovernment(fake,policyInfo),/投票/)
console.log('✓ stale recall lapses after a charter transition, bad roll call rejected')

