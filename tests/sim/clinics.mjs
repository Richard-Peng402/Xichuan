import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {go} from '../../tools/rail-diversion.mjs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {forecast} from '../../src/sim/council.mjs'
import {projectClinics} from '../../src/sim/clinics.mjs'
import {decode,encode} from '../../src/sim/archive.mjs'
import {day,dayStart,project,household} from '../../src/sim/common.mjs'

const source=readFileSync(new URL('../../examples/city.qichuan.json',import.meta.url),'utf8')
const start=()=>decode(source).s
const s=start(),bill=value=>({kind:'policy',key:'clinicRule',value})
const registered=q=>q.families.filter(h=>h.local&&h.clinic)
const at=s.now
const before=encode(s)
const need=projectClinics(s,1),wait=projectClinics(s,2)
assert.equal(before===encode(s),true,'preview must not change residents or the queue')
assert.deepEqual([need.gained.length,need.lost.length,need.nowUrgent,need.nextUrgent,need.urgent],[22,22,0,5,5])
assert.deepEqual([wait.gained.length,wait.lost.length,wait.nextUrgent],[43,45,2])
assert.equal(household(s,98).medical.wait,650)
const population=registered(s).map(h=>h.id)
assert.throws(()=>apply(s,bill(3)))
assert.throws(()=>apply(s,bill(0)))
assert.throws(()=>apply(s,bill(1.2)))
const vote=apply(s,bill(1))
assert.throws(()=>apply(s,bill(2)),/同类/)
assert.deepEqual(vote.clinics.proposal,need)
assert(registered(s).every(h=>population.includes(h.id)))
assert(forecast(s,vote).votes.every(v=>v.interest===0))
go(s,vote.due)
assert(vote.status==='passed'&&vote.yes===6)
assert(!vote.clinics.actual)
assert.equal(s.policy.clinicRule,1)
assert.deepEqual(registered(s).map(h=>h.id),population)
const dayOne=dayStart(vote.votedAt)+day+320
const q=decode(encode(s)).s
go(q,dayOne-1);assert(!q.motions[vote.id-1].clinics.actual)
go(s,dayOne);go(q,dayOne)
assert.equal(encode(q)===encode(s),true)
const actual=vote.clinics.actual
assert.deepEqual([actual.nextUrgent,actual.gained.length,actual.lost.length,actual.served],[5,22,22,100])
for(const id of [98,99,133,135])assert.equal(household(s,id).clinic,21)
assert.equal(household(s,98).medical.priorWait,654)
assert.equal(registered(s).reduce((n,h)=>n+h.medical.count,0),project(s,21).enrolled)
assert(actual.gained.every(id=>household(s,id).clinic===21))
assert(actual.lost.every(id=>!household(s,id).clinic))
const frozen=JSON.stringify(actual)
const rows=registered(s).map(h=>h.id)
go(s,dayOne+day)
assert.deepEqual(registered(s).map(h=>h.id),rows)
apply(s,{kind:'close',id:21,minutes:2*day})
go(s,dayOne+2*day)
assert.equal(registered(s).length,0)
assert.equal(household(s,98).medical.reason,'offline')
go(s,dayOne+5*day)
assert.equal(household(s,98).clinic,21)
assert.equal(JSON.stringify(vote.clinics.actual),frozen)
const lost=start(),denied=apply(lost,bill(2))
const interests=forecast(lost,denied).votes
assert.equal(interests.filter(v=>v.interest===16).length,3)
assert.equal(interests.filter(v=>v.interest===-18).length,5)
assert(interests.every(v=>v.interest===0||v.interestReason.includes('门诊名额')))
go(lost,denied.due+day)
assert.equal(denied.status,'denied')
assert.equal(lost.policy.clinicRule,0)
assert.equal(denied.clinics.actual,undefined)
const heard=start(),item=apply(heard,bill(1))
apply(heard,{kind:'hearing',id:item.id})
go(heard,item.due+day)
assert.equal(item.yes,8)
assert.equal(item.hearing.support,58)
const auto=start()
apply(auto,{kind:'delegate',key:'welfare',rank:2})
go(auto,at+70*day)
const order=auto.motions.find(m=>m.clinics)
assert(order.autonomous&&order.department==='welfare'&&order.clinics.actual)
assert.equal(auto.policy.clinicRule,1)
assert.equal(project(auto,21).capacity,140)
assert.equal(order.clinics.actual.nextUrgent,order.clinics.actual.urgent)
const broken=decode(encode(s)).s
broken.motions[vote.id-1].clinics.actual.gained.push(98)
assert.throws(()=>validate(broken),/门诊登记/)
console.log('✓ Clinics: occupancy, alternatives, hearing, failed and successful votes, delay, outages and independent department action')

