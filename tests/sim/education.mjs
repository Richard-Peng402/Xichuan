import assert from 'node:assert/strict'
import {apply,validate} from '../../src/sim/engine.mjs'
import {encode,decode} from '../../src/sim/archive.mjs'
import {day,dayStart,person,project,calendar} from '../../src/sim/common.mjs'
import {degrees,inCollege,settleDegree,eligibleCampus} from '../../src/sim/education.mjs'
import {graduate,scheduled} from '../../src/sim/school.mjs'
import {sample} from '../../tools/assetSets.mjs'
import {go} from '../../tools/rail-diversion.mjs'
import {newCity} from '../../src/sim/world.mjs'
import {scheme,edition} from '../../src/sim/editions.mjs'
import {schoolsPanel,studentPanel} from '../../src/game/schoolUI.mjs'

const campus=(s,id,mode)=>apply(s,{kind:'campus',id,mode})
const reload=s=>decode(encode(s)).s
const blue=()=>sample('city')
const enrolled=(s,id)=>s.people.filter(a=>a.local&&a.alive&&(a.age<6?a.care:a.school)===id)
for(const [mode,from,to] of [['primary',6,12],['junior',12,15],['senior',15,18],['trade',15,18]]){
  const s=blue(),p=project(s,20)
  const n=p.enrolled
  campus(s,20,mode);campus(s,13,'nursery');campus(s,46,'kinder')
  assert.equal(p.enrolled,n)
  assert.equal(p.nextCampus,mode)
  assert.throws(()=>campus(s,13,'university'),/学段/)
  assert.throws(()=>campus(s,12,'junior'),/校园/)
  const q=reload(s)
  go(q,dayStart(q.now)+day+1420)
  for(const [id,lo,hi] of [[20,from,to],[13,0,3],[46,3,6]]){
    const pupils=enrolled(q,id)
    assert.ok(pupils.length>0&&pupils.every(a=>a.age>=lo&&a.age<hi))
  }
  assert(q.people.some(a=>a.studies?.recent.issue==='stage'))
  if(mode==='trade')assert(enrolled(q,20).some(a=>a.studies.tradeMinutes>0))
}
{
  const s=blue(),a=person(s,3)
  a.age=18;a.studies.tradeMinutes=400*scheduled
  graduate(s,a)
  assert.equal(a.skill,2)
  assert.equal(a.education,'中职')
}
console.log('✓ 幼儿园和托育分龄，中小学按需分校，中职实训影响技能')
{
  const s=blue(),base=dayStart(s.now)+day
  assert.match(schoolsPanel(s,{id:20,tab:'programs'})[2],/综合学园/)
  campus(s,20,'academy')
  go(s,base+555)
  assert.ok(calendar(base).work)
  const a=person(s,131),d=a.degree,p=project(s,20)
  assert.ok(inCollege(a)&&!a.job&&!a.regional&&a.school===20&&d.recent.arrived&&d.recent.trip)
  assert.equal(d.track,'university')
  assert.ok(p.enrolled<=p.capacity&&enrolled(s,20).some(a=>a.age<18))
  assert.equal(studentPanel(s,{id:a.id})[0],'高等教育档案')
  apply(s,{kind:'close',id:20,minutes:480})
  const save=reload(s)
  for(const w of [s,save]){
    go(w,base+1420)
    const degree=person(w,131).degree
    assert.equal(degree.taught,45)
    assert.equal(degree.lost,305)
  }
  assert.ok(encode(s)===encode(save))
  const arrived=d.recent.arrived
  d.recent.arrived=s.now+1
  assert.throws(()=>validate(s),/高等教育/)
  d.recent.arrived=arrived
  d.taught++
  assert.throws(()=>validate(s),/高等教育/)
  d.taught--
  campus(s,20,'all')
  go(s,s.now+day*4)
  assert.ok(inCollege(a)&&d.paused>0&&!a.school)
  go(s,s.now+day*26)
  assert.equal(d.state,'left')
  assert.equal(a.education,'高中')
  assert.ok(!inCollege(a))
}
console.log('✓ 青麓有在职青年升学，暂停工作并实际通学，断电课损不重复，存档续跑一致，停招后保留原学历')
for(const track of ['university','vocational']){
  const s=blue(),spec=degrees[track]
  campus(s,20,track)
  go(s,s.now+day)
  const a=person(s,131),d=a.degree
  assert.equal(d.track,track)
  // Place the final academic day at the exact term boundary, and use
  // the recorded lesson for the remaining credits.
  d.days=spec.days-1
  d.taught=(spec.days-1)*scheduled
  d.start=d.recent.at-spec.years*365*day
  go(s,dayStart(s.now)+1420)
  settleDegree(s,a)
  assert.equal(d.days,spec.days)
  assert.equal(a.education,spec.credential)
  assert.equal(d.state,'graduated')
  assert.ok(a.skill>=spec.skill&&!a.school)
  const copy=reload(s)
  go(copy,copy.now+day)
  assert.ok(person(copy,a.id).search?.at>d.end||person(copy,a.id).job)
}
console.log('✓ 高职及大学按年限和实际课时结业，毕业重新应聘')
{
  const s=newCity()
  apply(s,{kind:'blueprint'})
  const p=apply(s,{kind:'place',mode:'city',spec:{...scheme(edition(59)),x:-40,z:-51,turn:0}})
  apply(s,{kind:'hearing',id:p.motions[0]})
  go(s,217*day+511)
  assert(eligibleCampus(p))
  campus(s,p.id,'university')
  go(s,218*day+630)
  assert.ok(p.campus==='university'&&p.higherCapacity<=40)
  assert.equal(p.session.limit,Math.floor(110*Math.min(1,p.session.staff/p.jobs)))
  assert.ok(encode(s)===encode(reload(s)))
}
console.log('✓ 书院可开大学课程，原有公开课独立核验')
