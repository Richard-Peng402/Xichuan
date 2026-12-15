import assert from 'node:assert/strict'
import {day,project,sum} from '../../src/sim/common.mjs'
import {quote,intersects} from '../../src/sim/land.mjs'
import {newCity} from '../../src/sim/world.mjs'
import {siteStudy,studyTypes} from '../../src/sim/sites.mjs'
import {apply,advanceTo,validate} from '../../src/sim/engine.mjs'
import {findRoute} from '../../src/sim/network.mjs'
import {reviewDesk} from '../../src/sim/mandates.mjs'
import {available} from '../../src/sim/finance.mjs'
import {encode,decode} from '../../src/sim/archive.mjs'
import {go} from '../../tools/rail-diversion.mjs'

for(const map of ['delta','fjord','bay']){
  const s=newCity({map})
  assert.equal(siteStudy(s,'clinic').options.length,0)
  apply(s,{kind:'blueprint'})
  go(s,367*day)
  const before=encode(s)
  let candidates=0,alternatives=0
  for(const type in studyTypes){
    const study=siteStudy(s,type)
    assert.ok(study.options.length<=3&&study.options.length>0)
    candidates+=study.count
    alternatives+=study.options.length
    for(const [i,v] of study.options.entries()){
      assert.equal(quote(s,v.spec).ok,true)
      assert.equal(v.reach,sum(v.origins,a=>a.count))
      if(type==='bridge')continue
      for(const opt of study.options.slice(0,i))assert.equal(intersects(v.site.rect,opt.site.rect),false)
      const covered=new Set()
      for(const o of v.origins){
        const home=project(s,o.id),job=type==='residence'
        const r=findRoute(s,job?v.site:home,job?home:v.site,'walk',{avoid:'ferry'})
        assert.equal(r.minutes+2,o.minutes)
        assert.ok(o.minutes<=15&&!r.ferry&&!r.rail)
        covered.add(o.id)
      }
      for(const t of v.transfer){
        assert.ok(!covered.has(t.id))
        assert.ok(t.minutes<=50)
      }
    }
  }
  assert.ok(before===encode(s))
  console.log('✓',map,candidates,'survey positions,',alternatives,'non-overlapping options, pedestrian routes agree. Unchanged simulation.')
  if(map==='delta'){
    const a=siteStudy(s,'school').options[0]
    assert.ok(a.gain>0&&!a.reserved)
    const demand=reviewDesk(s,'welfare').proposal
    assert.deepEqual(demand.spec,a.spec)
    const m=apply(s,{kind:'present',key:'welfare'})
    const issued=JSON.stringify(m.data)
    assert.ok(m.data.alternatives.length)
    const plan=apply(s,{kind:'plan',spec:a.spec})
    const next=siteStudy(s,'school')
    assert.ok(next.options.every(v=>!intersects(v.site.rect,plan.rect)))
    go(s,m.due)
    assert.equal(m.status,'expired')
    assert.equal(JSON.stringify(m.data),issued)
    assert.equal(s.projects.filter(p=>p.type==='school').length,1)
    assert.equal(plan.finance,null)
    console.log('✓ overlapping use before council vote expires the proposal without silently switching sites')
  }
  if(map==='fjord'){
    const v=siteStudy(s,'school').options[0]
    assert.ok(v.reach===0&&v.ferry>0&&v.ferryMinutes<=50&&v.assisted>0)
    const offline=decode(before).s
    apply(offline,{kind:'close',id:s.projects.find(p=>p.type==='ferry').id,minutes:day})
    assert.ok(!siteStudy(offline,'school').options.some(t=>t.ferry))
    const m=apply(s,{kind:'present',key:'welfare'})
    assert.equal(m.data.siting.assisted,v.assisted)
    const result=advanceTo(s,m.due)
    assert.ok(result.stopped&&s.pending[0]?.kind==='capital')
    const old=available(s)
    apply(s,{kind:'decision',id:s.pending[0].id,index:0})
    assert.deepEqual(available(s),old)
    const school=project(s,m.data.project)
    assert.equal(school.status,'review')
    go(s,550*day)
    assert.ok(school.on&&school.enrolled>0)
    assert.ok(s.people.some(a=>a.school===school.id&&a.schoolDays>0&&a.journeys.some(r=>r.ferry&&r.purpose==='school'&&r.ok)))
    validate(s)
    console.log('✓ ferry-assisted school access, service loss, planner approval, separate vote, opening and',school.enrolled,'students with real commutes')
  }
}
