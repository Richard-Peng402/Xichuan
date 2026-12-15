// Slow acceptance matrix. No production state is edited directly.
import assert from 'node:assert/strict'
import {newCity} from '../src/sim/world.mjs'
import {apply,advanceTo,validate} from '../src/sim/engine.mjs'
import {encode,decode} from '../src/sim/archive.mjs'
import {day,person,toMinute} from '../src/sim/common.mjs'
import {backgrounds,systems} from '../src/sim/defs.mjs'
import {layouts} from '../src/sim/plans.mjs'

function run(map,background,system,years){
  let s=newCity({map,background,system})
  assert.equal(s.projects.length,0)
  apply(s,{kind:'blueprint'})
  let events=0,approvals=0
  const target=toMinute(2028+years,1,2,23,45)
  for(let at=1425;at<=target;at+=day){
    while(s.now<at){
      const r=advanceTo(s,at)
      events+=r.processed
      if(s.pending.length){
        apply(s,{kind:'decision',id:s.pending[0].id,index:1})
        approvals++
      }
      assert.ok(r.reached||r.stopped||r.processed)
    }
    validate(s)
    if((at-1425)%(365*day)===0){
      const data=encode(s),copy=decode(data).s
      assert.ok(data===encode(copy),'save/load changed the city')
      s=copy
    }
  }
  assert.ok(s.milestones.met&&s.population>0&&s.firms.length)
  assert.equal(s.council.interim,false)
  const c=s.census
  assert.equal(s.population,c.immigrated-c.emigrated+c.born-c.died)
  for(const a of s.people)for(const id of a.parentIds)assert.ok(person(s,id).children.includes(a.id))
  for(const [j,m] of c.records.entries()){
    assert.equal(m.growth,m.arrivals-m.exits+m.births-m.deaths)
    if(j)assert.equal(m.local-c.records[j-1].local,m.growth)
  }
  const leaving=s.families.filter(h=>h.source==='成年分户').length
  if(years>=30)assert.ok(leaving>0&&c.died>0&&c.born>0)
  console.log([map,background,system,years,events,approvals,c.immigrated,c.emigrated,c.born,c.died,s.population,leaving].join(','))
}
console.log('map,background,system,years,events,decisions,immigrated,emigrated,born,died,population,adult_moves')
for(const m of Object.keys(layouts))for(const b of Object.keys(backgrounds))for(const c of Object.keys(systems))run(m,b,c,1)
run('bay','company','council',10)
run('fjord','settlers','manager',10)
run('delta','public','direct',30)
