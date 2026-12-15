import assert from 'node:assert/strict'
import {block,settle,cohort} from '../../tools/cohort.mjs'
import {limit} from '../../src/sim/defs.mjs'
import {reserveBirth,deliverBirth,room,newApplicant,householdDay,verifyPeople} from '../../src/sim/population.mjs'
import {day,toMinute,person} from '../../src/sim/common.mjs'
import {advanceTo} from '../../src/sim/engine.mjs'

function closeToLimit(){
  const s=cohort(limit-3),home=block(s)
  verifyPeople(s)
  const [first,second,third]=s.families
  const at=s.now+10
  assert.throws(()=>reserveBirth(s,first,2,at+.5))
  assert.equal(s.expected,0)
  assert.equal(s.queue.length,0)
  reserveBirth(s,first,2,at)
  assert.equal(room(s,1),true)
  assert.equal(room(s,2),false)
  let c=newApplicant(s)
  while(c.group.length<2)c=newApplicant(s)
  assert.throws(()=>settle(s,c,home))
  assert.equal(home.households.length,0)
  const single=newApplicant(s)
  single.group.length=1
  settle(s,single,home)
  assert.throws(()=>settle(s,single,home))
  assert.equal(room(s,1),false)
  assert.equal(s.population,limit-2)
  reserveBirth(s,second,2,at)
  reserveBirth(s,third,4,at)
  const willing=s.families.slice(4,40).find(h=>h.memberIds.length===2)
  willing.stress=80
  const original=s.people.length
  assert.equal(s.expected,8)
  verifyPeople(s)
  advanceTo(s,at,{maxEvents:1})
  assert.equal(s.population,limit)
  assert.equal(s.expected,6)
  assert.ok(willing.local)
  deliverBirth(s,first.id,2)
  assert.equal(s.census.born,2)
  advanceTo(s,at,{maxEvents:1})
  assert.equal(s.population,limit)
  assert.ok(!willing.local)
  assert.ok(second.local)
  assert.equal(s.census.born,4)
  const thirdSize=third.memberIds.length
  advanceTo(s,at,{maxEvents:1})
  assert.equal(s.population,limit-thirdSize)
  assert.equal(s.people.length,original+8)
  assert.ok(!third.local)
  assert.equal(s.census.bornOutside,4)
  assert.equal(s.expected,0)
  for(const id of third.memberIds.slice(-4)){
    const a=person(s,id)
    assert.ok(!a.local&&a.alive&&a.parentIds.length)
    assert.ok(a.parentIds.every(i=>person(s,i).children.includes(id)))
  }
  assert.ok(s.people.slice(-8).every(a=>a.age===0&&a.bornAt===at))
  verifyPeople(s)
  console.log('✓',limit,'individual residents, whole-household checks, 8 simultaneous births, voluntary departure before overflow household, all 8 children recorded')
}
function february(){
  const s=cohort(3),first=s.families[0]
  const birth=toMinute(2028,2,29,14,55)
  reserveBirth(s,first,1,birth)
  advanceTo(s,birth)
  const child=s.people.at(-1)
  const evening=(y,m,d)=>{s.now=toMinute(y,m,d,23,40);householdDay(s);return child.age}
  assert.equal(evening(2028,2,29),0)
  assert.equal(evening(2028,3,1),0)
  assert.equal(evening(2029,2,27),0)
  assert.equal(evening(2029,2,28),1)
  assert.equal(evening(2029,3,1),1)
  assert.equal(evening(2030,2,28),2)
  assert.equal(evening(2031,2,28),3)
  assert.equal(evening(2032,2,28),3)
  assert.equal(evening(2032,2,29),4)
  verifyPeople(s)
  console.log('✓ birthdays follow calendar including 29 February, newborn stays age zero')
}
february()
closeToLimit()
