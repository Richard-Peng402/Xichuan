import assert from 'node:assert/strict'
import {newCity} from '../../src/sim/world.mjs'
import {day,project,person} from '../../src/sim/common.mjs'
import {apply,advanceTo,validate} from '../../src/sim/engine.mjs'
import {arrivalRate,rentAt} from '../../src/sim/population.mjs'
import {deliberate} from '../../src/sim/householdChoices.mjs'
import {familyPanel} from '../../src/game/people.mjs'

for(const population of [10000,100000,299980]){
  const world={population,market:{heat:1}}
  const stable=arrivalRate(world,20,20)
  assert.ok(Math.abs(stable*2*365/population-.012)<1e-6)
  assert.ok(arrivalRate(world,population*.08,population*.091)>stable)
  assert.equal(arrivalRate(world,0,85),0)
  assert.equal(arrivalRate(world,72,0),0)
}
const s=newCity()
apply(s,{kind:'blueprint'})
advanceTo(s,138*day+980)
validate(s)
const h=s.families[0],home=project(s,h.home)
const members=h.memberIds.map(id=>person(s,id))
const factory=s.projects.find(p=>p.type==='factory')
const alternative={...home,name:'议案测试住区',id:s.projects.length+1,access:factory.access}
s.projects.push(alternative)
h.leaseAt=s.now-130*day
// The two adults have jobs on different banks for a controlled dispute.
const near=s.firms.find(f=>f.project===h.care)
members[1].job={...members[1].job,firm:near.id,shift:'day'}
for(const a of members)a.trip=0
let result=deliberate(s,h,home,members,[alternative],()=>h.rent)
assert.ok(h.debate.voters.some(v=>v.yes)&&h.debate.voters.some(v=>v.no))
assert.equal(h.debate.agree,false)
assert.equal(result,null)
assert.ok(familyPanel(s,{tab:'decision'},h)[2].includes('反对'))
home.on=false
result=deliberate(s,h,home,members,[alternative],()=>h.rent)
assert.equal(result.id,alternative.id)
assert.ok(h.debate.emergency)
console.log('✓ household tradeoff saved, emergency move after loss of service. Dynamic migration at 10k, 100k and near cap.')
