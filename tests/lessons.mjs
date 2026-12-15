import assert from 'node:assert/strict'
import {foundCity} from '../src/sim/current.mjs'
import {apply,validate} from '../src/sim/engine.mjs'
import {layouts} from '../src/sim/plans.mjs'
import {backgrounds,systems} from '../src/sim/defs.mjs'
import {calendar} from '../src/sim/common.mjs'
import {jumpGoal,runClock,terminal} from '../src/game/runner.mjs'
import {lessonStep,visitedLessonPage} from '../src/game/tutorial.mjs'

let combinations=0
const dates=new Set()
for(const map of Object.keys(layouts))for(const background of Object.keys(backgrounds))for(const system of Object.keys(systems)){
  const s=foundCity({map,background,system})
  const u={view:'',lesson:{visit:0,short:false}}
  assert.equal(lessonStep(s,u).target,'open:blueprint')
  apply(s,{kind:'blueprint'})
  let count=0
  while(!s.population){
    const q=lessonStep(s,u)
    const [op,kind,id]=q.target.split(':')
    assert.ok(++count<18,map+' '+background+' '+system+' '+q.target)
    if(op==='resumeJump'){u.jump=u.resume;u.resume=null}
    else{
      assert.equal(op,'until',map+' '+background+' '+system+' '+q.target)
      u.jump=jumpGoal(s,kind,id)
    }
    let r
    do{r=runClock(s,u,0,1000)}while(u.jump)
    assert.equal(s.pending.length,0)
    if(r.alert&&r.finished.at>s.now&&!terminal(s,r.finished))u.resume=r.finished
  }
  const initial=s.now
  assert.match(lessonStep(s,u).target,/^open:family:/)
  for(const [index,view] of ['family','services','traffic','annual'].entries()){
    u.view=view;u.tab=''
    if(!index){
      assert.ok(!visitedLessonPage(u))
      assert.equal(lessonStep(s,u).target,'tab:money')
      u.tab='money'
    }
    assert.ok(visitedLessonPage(u))
    assert.ok(!visitedLessonPage(u))
    assert.equal(lessonStep(s,u).i,index+6)
  }
  assert.equal(lessonStep(s,u).target,'lessonFinish')
  assert.equal(s.now,initial)
  validate(s)
  dates.add(calendar(s.now).stamp)
  combinations++
}
console.log('✓ tutorial via real event stops and first households',combinations,Array.from(dates))
