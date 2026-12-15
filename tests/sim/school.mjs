import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {decode,encode} from '../../src/sim/archive.mjs'
import {day,dayStart,project,person,toMinute,calendar} from '../../src/sim/common.mjs'
import {schoolWindow,openRoll,rollCall,registerArrival,schoolStatus,lesson,closeRoll,assessment,graduate,scheduled} from '../../src/sim/school.mjs'
import {go} from '../../tools/rail-diversion.mjs'

const city=readFileSync(new URL('../../examples/city.qichuan.json',import.meta.url),'utf8')
const read=()=>decode(city).s
const campus=s=>project(s,20),student=s=>person(s,3)
const classes=s=>student(s).studies.recent
const s=read(),t=dayStart(s.now),n=scheduled
assert.equal(calendar(t).label,'7月19日 周一')
assert.equal(n,350)
assert.equal(classes(s).arrived,t+451)
assert.equal(lesson(s,classes(s)).taught,45)
assert.equal(campus(s).enrolled,53)
assert.equal(campus(s).bell.capacity,112)
assert.equal(assessment(student(s).studies,t).taught,228889)
assert.equal(person(s,131).studies.outcome.pass,true)
const closure=apply(s,{kind:'close',id:20,minutes:480})
assert.deepEqual(closure.actual.lessons,{pupils:53,days:1,lost:305})
go(s,t+775)
assert.equal(lesson(s,classes(s)).shut,145)
const reopened=decode(encode(s)).s
for(const q of [s,reopened]){
  go(q,t+1420)
  assert.equal(campus(q).on,true)
  assert.equal(classes(q).shut,305)
  assert.equal(classes(q).travel,0)
  assert.equal(classes(q).taught,45)
  assert.equal(q.people.filter(a=>a.studies?.recent.shut===305).length,53)
  const y=student(q).studies.years.at(-1)
  const pre={...y}
  closeRoll(q,student(q))
  assert.deepEqual(y,pre)
}
assert(encode(s)===encode(reopened))
console.log('✓ 53 pupils, 45 teaching minutes and 305 lost after an 8 h closure, identical lunch reload')
const later=read()
const booking=apply(later,{kind:'scheduleClosure',id:20,minutes:480,at:t+960})
assert.deepEqual(booking.forecast.lessons,{pupils:53,days:0,lost:0})
go(later,t+1420)
assert.equal(classes(later).taught,350)
assert.equal(classes(later).shut,0)
assert.equal(campus(later).on,false)
go(later,t+day+600)
assert.equal(campus(later).on,true)
assert.equal(classes(later).school,20)
assert.deepEqual(schoolWindow(campus(later),t+4*day+940,t+7*day+515),{pupils:53,days:2,lost:15})
const energy=read()
for(const id of [7,9,39])apply(energy,{kind:'close',id,minutes:60})
assert.equal(campus(energy).on,false)
go(energy,t+610)
assert.equal(lesson(energy,classes(energy)).shut,55)
apply(energy,{kind:'close',id:20,minutes:90})
go(energy,t+1420)
assert.equal(classes(energy).shut,145)
assert.equal(classes(energy).taught,205)
assert.match(classes(energy).reason,/电力/)
console.log('✓ after-school work, weekend and lunch excluded, overlapping campus and power outages charged once')
const offline=read()
apply(offline,{kind:'close',id:20,minutes:2*day})
go(offline,t+day+1420)
assert.equal(classes(offline).issue,'offline')
assert.equal(classes(offline).taught,0)
assert.equal(classes(offline).travel,0)
assert.equal(classes(offline).shut,0)
const none=decode(readFileSync(new URL('../../examples/budget.qichuan.json',import.meta.url),'utf8')).s
assert(none.people.some(a=>a.studies?.recent.issue==='missing'))
const synthetic={now:t+320,projects:[{id:1,type:'school',firm:1,status:'open',on:true,capacity:20}],firms:[{day:{day:{arrived:0}}}]}
const p=synthetic.projects[0],a={id:1,age:14,school:1}
openRoll(synthetic,p);rollCall(synthetic,a,1)
synthetic.now=t+530
registerArrival(synthetic,a,{start:t+445,id:12,to:1,ok:true})
synthetic.now=t+541
synthetic.firms[0].day.day.arrived=1
schoolStatus(synthetic,p)
synthetic.now=t+1420
closeRoll(synthetic,a)
assert.deepEqual([a.studies.recent.late,a.studies.recent.travel,a.studies.recent.shut,a.studies.recent.taught],[30,20,11,319])
synthetic.now+=day
assert.equal(rollCall(synthetic,a,2),1)
registerArrival(synthetic,a,{start:t+day+445,id:13,to:2,ok:false,why:'渡轮停开'})
closeRoll(synthetic,a)
assert.equal(a.studies.recent.travel,350)
assert.equal(a.studies.transfers,1)
assert.equal(a.studies.years[0].absent,1)
assert.equal(a.studies.years[0].late,1)
console.log('✓ no campus, offline, late teacher, late pupil, missed trip, transfer and multi-cause conservation')

// A cancelled final day cannot erase several years of attendance and
// attending only the last day cannot confer a credential.
for(const [taught,school,pass] of [[70000,0,true],[69999,20,false],[350,20,false]]){
  const a={age:18,school,studies:{years:[{year:2029,days:250,taught:0},{year:2030,days:200,taught:Math.max(0,taught-17500)},
    {year:2031,days:49,taught:Math.min(17150,Math.max(0,taught-350))},{year:2032,days:1,taught:350}]}}
  graduate({now:toMinute(2032,7,19)},a)
  assert.equal(a.studies.outcome.days,250)
  assert.equal(a.studies.outcome.pass,pass)
  assert.equal(a.skill,pass?1:0)
  assert.equal(a.education,pass?'高中':'基础教育')
}
for(const bad of [q=>classes(q).taught++,q=>student(q).studies.years[0].days--,
  q=>person(q,131).studies.outcome.pass=false,q=>campus(q).bell.outages[0].end=12,
  q=>campus(q).shutdowns.at(-1).actual.lessons.lost++]){
  const q=decode(encode(s)).s
  bad(q)
  assert.throws(()=>validate(q),/学业|课程/)
}
console.log('✓ threshold and period boundary, employment skills, tampered records rejected')
