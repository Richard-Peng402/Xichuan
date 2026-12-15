import assert from 'node:assert/strict'
import {newCity} from '../src/sim/world.mjs'
import {advanceTo,apply,validate} from '../src/sim/engine.mjs'
import {encode,decode,digest} from '../src/sim/archive.mjs'
import {edition,editions,programs,scheme} from '../src/sim/editions.mjs'
import {layouts} from '../src/sim/plans.mjs'
import {quote} from '../src/sim/land.mjs'
import {paintPlan,streetLots,alternatives} from '../src/sim/beauty.mjs'
import {streetSections} from '../src/sim/fronts.mjs'
import {valuation} from '../src/sim/housing.mjs'
import {assessment} from '../src/sim/landRights.mjs'
import {rentAt} from '../src/sim/population.mjs'
import {catchments} from '../src/sim/drainage.mjs'
import {day,dayStart,project,firm,person,household} from '../src/sim/common.mjs'
import {go} from '../tools/rail-diversion.mjs'

const district=layouts.delta
const specFor=(e,x=-40,z=-51)=>({...scheme(e),x,z,turn:0})
const place=(s,spec)=>apply(s,{kind:'place',mode:'city',spec})
const change=(s,id,next)=>apply(s,{kind:'restyle',changes:[{id,next}]})
const reload=s=>{
  const json=encode(s),copy=decode(json).s
  assert(encode(copy)===json,'导出后重新载入不一致')
  return copy
}
const reject=(s,action)=>{
  const before=encode(s)
  assert.throws(()=>apply(s,action))
  assert(encode(s)===before,'失败的操作残留部分变更 '+action.kind)
}
// Identical land, infrastructure and budget in every branch. No synthetic
// project, employee, vote or delivery is injected into the live state.
function servicedStreet(){
  const s=newCity()
  const sites=[district.lines[2],{type:'depot',x:-110,z:-51,turn:0},district.lots[3],district.lots[4]]
  apply(s,{kind:'blueprint',selection:sites.map(spec=>({spec,mode:'city'}))})
  go(s,80*day)
  assert(s.projects.every(p=>p.on&&p.status==='open'))
  return encode(s)
}
function catalogue(){
  const baseline=servicedStreet(),ids=new Set()
  let publicWorks=0,scenic=0
  assert.equal(editions.length,300)
  for(const e of editions){
    assert(!ids.has(e.id))
    ids.add(e.id)
    const s=decode(baseline).s,free=e.type==='monument'
    const spec=specFor(e),planned=quote(s,spec)
    assert(planned.ok,e.name+' '+planned.error)
    const p=place(s,spec)
    assert.equal(p.name,e.name)
    assert.equal(p.edition,e.id)
    assert.equal(p.type,e.type)
    assert.equal(p.floors,e.floors)
    assert.equal(p.cost,planned.site.cost)
    if(free){
      assert.equal(p.cost,0)
      assert.equal(p.opened,s.now)
      scenic++
    }else{
      assert.equal(p.status,'review',e.name)
      assert.equal(p.finance,null)
      assert(p.cost>0&&p.days>0&&p.tonnes>0)
      const id=p.motions[0]
      apply(s,{kind:'hearing',id})
      go(s,s.now+(p.days+60)*day)
      assert.equal(s.motions[id-1].status,'passed',e.name)
      assert.equal(p.status,'open',e.name+' '+p.issue)
      assert.equal(p.finance.spent,p.cost,e.name)
      assert.equal(p.materialUsed,p.tonnes)
      assert(p.powered&&p.watered&&p.connected,e.name)
      if(p.jobs)assert.equal(firm(s,p.firm).project,p.id,e.name)
      publicWorks++
    }
    assert.equal(p.status,'open',e.name)
    assert.equal(p.on,true,e.name)
    assert.equal(p.progress,1,e.name)
    const restored=project(reload(s),p.id)
    assert.equal(restored.edition,e.id)
    assert.equal(restored.name,e.name)
    assert.equal(restored.status,'open')
  }
  assert.equal(publicWorks,275)
  assert.equal(scenic,25)
  console.log('✓ 275 real appropriations, construction and deliveries, 25 instant ornaments, 300 model saves')
}
catalogue()

function scenery(){
  let s=newCity()
  const blank=newCity(),spec=specFor(edition(51),-100)
  assert(!quote(s,specFor(edition(57),-100)).ok,'场馆不能像装饰一样脱离道路')
  const p=place(s,spec),id=p.id
  assert(!p.walk&&!p.finance&&!p.firm)
  for(const key of ['cost','tonnes','days','jobs','kw','water','upkeep','publicFees'])assert.equal(p[key],0,key)
  assert.equal(s.motions.length,0)
  assert(!quote(s,{...spec,x:spec.x+1}).ok,'观赏地标仍应占据实体地块')
  for(const action of [
    {kind:'fund',mode:'city'},
    {kind:'close',minutes:15},
    {kind:'scheduleClosure',at:s.now+120,minutes:60},
    {kind:'acquire',purpose:'城市更新'},
    {kind:'repair'},{kind:'upgrade'}
  ])reject(s,{id,...action})
  s=reload(s)
  // Compare a city with and without the landmark through five budgets.
  for(const branch of [s,blank])go(branch,160*day+1200)
  for(const k of ['funds','services','service','logistics'])assert.deepEqual(s[k],blank[k],k)
  assert.equal(s.funds.totalOut,0)
  assert.equal(project(s,id).condition,100)
  assert.equal(project(s,id).lifetimeUsers,0)
  assert.equal(s.firms.length,0)
  assert.equal(s.motions.length,0)
  change(s,id,111)
  assert.equal(project(s,id).edition,111)
  s=reload(s)
  assert.equal(apply(s,{kind:'undoPaint'}),1)
  assert.equal(project(s,id).edition,51)
  change(s,id,171)
  apply(s,{kind:'removeScenery',id})
  assert(!s.lastPaint)
  reject(s,{kind:'undoPaint'})
  reject(s,{kind:'removeScenery',id})
  assert(quote(s,spec).ok,'移除后原位置应可复用')
  assert.equal(apply(s,{kind:'blueprint',selection:[{spec}]}),1)
  const copy=reload(s)
  assert.equal(copy.projects[0].status,'removed')
  assert.equal(copy.projects[1].status,'open')
  assert.deepEqual(copy.funds,blank.funds)
  assert.equal(copy.motions.length,0)
  // An isolated ornament must not dump runoff into the nearest road.
  const served=decode(servicedStreet()).s,before=catchments(served,68)
  const extra=place(served,specFor(edition(231),-40))
  assert.deepEqual(catchments(served,68),before)
  assert.equal(extra.edition,231)
  console.log('✓ off-road occupancy, no services, runoff, charges or capital approvals, remove and reuse')
}
function roadBoundary(){
  // Two separate works have exactly the same street name. The entrance at
  // their common endpoint is ambiguous until explicitly included.
  const s=newCity()
  const sites=[{...district.lines[2],endX:-40},{...district.lines[2],x:-40},
    {type:'depot',x:-110,z:-51,turn:0},district.lots[3],district.lots[4],specFor(edition(1))]
  apply(s,{kind:'blueprint',selection:sites.map(spec=>({spec,mode:'city'}))})
  go(s,193*day)
  const [west,east,depot,electric,water,villa]=s.projects
  assert(s.projects.every(p=>p.status==='open'))
  assert.equal(west.name,east.name)
  const options={road:west.id,theme:4},rows=paintPlan(s,options)
  assert.deepEqual(rows.map(r=>r.p.id),[depot.id,villa.id])
  assert(rows[1].ambiguous&&rows[1].skip&&!rows[1].next)
  assert.deepEqual(streetLots(s,east.id).map(r=>r.p.id),[villa.id,water.id,electric.id])
  const explicit=paintPlan(s,{...options,include:[villa.id],exclude:[depot.id]})
  assert(explicit[0].skip&&!explicit[0].next)
  assert.equal(edition(explicit[1].next).theme,4)
  const wrong=streetSections(s).find(q=>q.id===east.id).key
  assert.deepEqual(streetLots(s,west.id,wrong),[])
  console.log('✓ separate same-name roads and ambiguous entrance opt-in')
}
function activeCity(){
  const s=newCity()
  apply(s,{kind:'blueprint'})
  const venue=place(s,specFor(edition(57)))
  apply(s,{kind:'hearing',id:venue.motions[0]})
  reject(s,{kind:'restyle',changes:[{id:venue.id,next:117}]})
  go(s,217*day+511)
  assert(venue.on&&venue.firm&&venue.dailyCost>0)
  assert(venue.session?.booked>0&&venue.session.arrived===0)
  return reload(s)
}
// Recalculate the envelope checksum so each case exercises the simulation's
// own integrity checks rather than the generic broken-file warning.
function damagedVisit(s,...changes){
  const original=encode(s)
  for(const change of changes){
    const {payload}=JSON.parse(original),city=payload.city
    change(city.projects.find(p=>p.type==='venue'),city)
    const check=digest(JSON.stringify(payload))
    assert.throws(()=>decode(JSON.stringify({payload,check})),/场馆/,String(change))
  }
}
function venueVisit(s){
  const venue=s.projects.find(p=>p.type==='venue'),id=venue.id
  const first=s.queue.find(ev=>ev.kind==='personDepart'&&ev.data.purpose==='visit'&&ev.data.to===id)
  const ticket=first.data
  const guest=person(s,ticket.person)
  assert.equal(guest.location,ticket.from)
  assert.equal(household(s,guest.family).home,ticket.from)
  const [,hour,duration,seats]=programs[edition(venue.edition).use]
  const show=venue.session
  assert.equal(show.at,dayStart(s.now)+hour*60)
  assert.equal(show.minutes,duration)
  assert.equal(show.limit,Math.floor(seats*Math.min(1,show.staff/venue.jobs)))
  assert(show.booked<=show.limit&&show.staff>0)
  const tally=venue.lifetimeUsers
  assert.equal(ticket.session,show.at)
  assert.equal(venue.visits.length,20)
  const invitation=c=>c.queue.find(ev=>ev.id===first.id).data
  damagedVisit(s,
    p=>p.session.at++,
    p=>p.session.minutes++,
    p=>p.session.staff=-1,
    p=>p.session.limit++,
    p=>p.session.booked=p.session.limit+1,
    p=>p.session.booked=0,
    p=>p.session.arrived=p.session.booked+1,
    p=>delete p.session,
    p=>p.visits=null,
    p=>p.visits.pop(),
    p=>p.visits.at(-1).person=9999999,
    p=>p.visits.at(-1).trip=p.visits[0].trip,
    (p,c)=>p.visits.at(-1).trip=c.traffic.counter+1,
    (p,c)=>p.visits.at(-1).at=c.now+1,
    (p,c)=>c.projects[0].session=p.session,
    (p,c)=>invitation(c).person=0,
    (p,c)=>invitation(c).to=ticket.from,
    (p,c)=>invitation(c).session+=day)
  const end=show.at+duration
  const closed=reload(s)
  apply(closed,{kind:'close',id,minutes:24*60})
  go(closed,end+90)
  const unavailable=project(closed,id)
  assert(!unavailable.on&&unavailable.session.arrived===0)
  assert.equal(unavailable.lifetimeUsers,tally)
  assert.equal(person(closed,guest.id).location,ticket.from)
  go(s,first.at)
  assert(guest.trip,'已预约访客应经过实际出发事件')
  let travelling=reload(s)
  damagedVisit(travelling,
    (p,c)=>c.traffic.trips[guest.trip].ref.person=0,
    (p,c)=>c.traffic.trips[guest.trip].ref.session+=day)
  // A closure after departure still needs a valid return, without admission.
  const interrupted=reload(travelling)
  apply(interrupted,{kind:'close',id,minutes:120})
  go(interrupted,show.at+1)
  assert.equal(project(interrupted,id).lifetimeUsers,tally)
  assert.equal(person(reload(interrupted),guest.id).location,ticket.from)
  // The traffic engine finishes the journey and hands it to a separate
  // same-minute arrival event. Both sides must support a save and resume.
  while(person(travelling,guest.id).trip){
    const step=advanceTo(travelling,show.at,{maxEvents:1})
    assert.equal(step.processed,1)
  }
  const arrival=c=>c.queue.find(ev=>ev.kind==='arrived'&&ev.data.report.id===guest.trip)
  assert(arrival(travelling))
  damagedVisit(travelling,(p,c)=>arrival(c).data.ref.to=ticket.from)
  const refused=reload(travelling)
  apply(refused,{kind:'close',id,minutes:120})
  go(refused,refused.now)
  const leaveEarly=refused.queue.find(ev=>ev.kind==='personDepart'&&ev.data.person===guest.id&&ev.data.afterVisit)
  assert.equal(leaveEarly.at,refused.now+3)
  assert.equal(project(reload(refused),id).lifetimeUsers,tally)
  travelling=reload(travelling)
  go(travelling,show.at+1)
  const there=person(travelling,guest.id),open=project(travelling,id)
  assert.equal(there.location,id)
  const log=there.journeys.at(-1)
  assert(log.ok&&log.purpose==='visit'&&log.from===ticket.from&&log.to===id&&log.at>log.start)
  assert(log.steps.some(t=>t.via.length>0),'必须跨越实际路段')
  assert(open.visits.some(r=>r.trip===log.id&&r.person===there.id))
  assert(open.session.arrived>0&&open.session.arrived<=open.session.booked)
  assert.equal(open.lifetimeUsers,tally+open.session.arrived)
  assert.equal(open.dailyUsers,open.session.arrived)
  assert.equal(open.publicFees,0)
  assert(travelling.queue.some(ev=>ev.kind==='personDepart'&&ev.data.person===guest.id&&ev.data.afterVisit&&ev.at>=end))
  const leave=c=>c.queue.find(ev=>ev.kind==='personDepart'&&ev.data.person===guest.id&&ev.data.afterVisit)
  damagedVisit(travelling,
    p=>p.visits.at(-1).at--,
    p=>p.session.arrived--,
    p=>p.dailyUsers++,
    p=>p.lifetimeUsers=0,
    (p,c)=>leave(c).data.from=ticket.from,
    (p,c)=>delete leave(c).data.afterVisit,
    (p,c)=>leave(c).data.to=id)
  // A save between arrival and closing must retain the departure ticket.
  let finished=reload(travelling)
  go(finished,leave(finished).at)
  assert(person(finished,guest.id).trip)
  finished=reload(finished)
  go(finished,end+90)
  const back=person(finished,guest.id),r=back.journeys.at(-1)
  assert(r.ok&&r.purpose==='return'&&r.start>=end&&r.from===id&&r.to===ticket.from)
  assert.equal(back.location,ticket.from)
  assert(!back.trip)
  assert.equal(project(finished,id).lifetimeUsers,tally+open.session.arrived)
  assert.equal(project(reload(finished),id).lifetimeUsers,tally+open.session.arrived)
  go(finished,dayStart(end)+day+509)
  const morning=project(reload(finished),id)
  assert.equal(morning.dailyUsers,0)
  assert.equal(morning.session.at,show.at)
  go(finished,finished.now+1)
  assert.equal(project(reload(finished),id).session.at,show.at+day)
  console.log('✓ venue closure, trip handoff, admission, return, overnight saves and damaged attendance records')
}
function economics(s,p){
  return JSON.stringify({
    funds:s.funds,people:s.people,families:s.families,firms:s.firms,policy:s.policy,
    buildings:s.projects.map(({edition,keepFacade,...r})=>r),
    lease:rentAt(s,p),value:valuation(s,p),compensation:assessment(p,s),
    sessions:s.queue,clock:s.now
  })
}
function streetStyle(s){
  const hall=s.projects.find(p=>p.type==='venue'),house=s.projects.find(p=>p.type==='residence')
  const jobSite=s.projects.find(p=>p.type==='care'),shop=s.projects.find(p=>p.type==='shop')
  const road=s.projects.find(p=>p.name==='洲上街').id
  const theme=1,options={road,theme,seed:37}
  assert(house.skin===2&&house.households.some(id=>household(s,id).rent>0))
  assert(s.people.some(p=>p.job?.firm===jobSite.firm))
  assert(s.people.some(p=>p.job?.firm===hall.firm))
  assert(alternatives(hall).every(e=>e.use==='theatre'))
  const before=economics(s,house),snapshot=encode(s)
  const selected=paintPlan(s,options)
  assert(encode(s)===snapshot,'预览不能提交实际更改')
  const venue=selected.find(row=>row.p===hall)
  assert(venue.skip&&!venue.next)
  assert.equal(streetLots(s,road,'',-1).length+streetLots(s,road,'',1).length,selected.length)
  assert(streetLots(s,road,'',1).every(r=>r.sign===1&&r.p!==hall))
  assert(streetLots(s,road,'',-1).every(r=>r.sign===-1&&r.p!==house))
  const pick=selected.find(row=>row.p===shop).options.at(-1)
  assert.equal(paintPlan(s,{...options,picks:{[shop.id]:pick.id}}).find(row=>row.p===shop).next,pick.id)
  const individual=selected.find(row=>row.p===house).next
  change(s,house.id,individual)
  assert.equal(house.edition,individual)
  assert(economics(s,house)===before)
  apply(s,{kind:'undoPaint'})
  assert(!Object.hasOwn(house,'edition'))
  assert.equal(apply(s,{kind:'lockLook',id:shop.id}),true)
  const protectedRow=paintPlan(s,options).find(row=>row.p===shop)
  assert(protectedRow.skip&&!protectedRow.next)
  const manual=paintPlan(s,{...options,include:[hall.id]})
  const changes=manual.filter(r=>r.next).map(r=>({id:r.p.id,next:r.next}))
  assert(changes.some(v=>v.id===hall.id)&&changes.some(v=>v.id===jobSite.id))
  assert(changes.some(v=>v.id===house.id)&&!changes.some(v=>v.id===shop.id))
  const mismatch=editions.find(e=>e.type===house.type&&e.floors!==house.floors)
  for(const invalid of [
    [changes[0],changes[0]],
    [changes[0],{id:house.id,next:mismatch.id}],
    [{id:house.id,next:301}],
    [{id:hall.id,next:58}],
    [{id:house.id,next:51}]
  ])reject(s,{kind:'restyle',changes:invalid})
  assert.equal(apply(s,{kind:'restyle',changes}),changes.length)
  for(const {id,next} of changes){
    assert.equal(project(s,id).edition,next)
    assert.equal(edition(next).theme,theme)
  }
  assert(economics(s,house)===before,'美化改变了租约、岗位、估值、现金或活动安排')
  const restored=reload(s)
  assert(project(restored,shop.id).keepFacade)
  assert.equal(apply(restored,{kind:'undoPaint'}),changes.length)
  assert.equal(project(restored,hall.id).edition,57)
  assert.equal(apply(restored,{kind:'lockLook',id:shop.id}),false)
  assert(economics(restored,project(restored,house.id))===before)
  reject(restored,{kind:'undoPaint'})
  // Even a valid checksum cannot make a mismatched use or invalid undo id legal.
  for(const sabotage of [
    t=>t.projects[house.id-1].edition=mismatch.id,
    t=>t.projects[hall.id-1].edition=1,
    t=>t.lastPaint[0].to=0
  ]){
    const payload=JSON.parse(encode(s)).payload
    sabotage(payload.city)
    assert.throws(()=>decode(JSON.stringify({payload,check:digest(JSON.stringify(payload))})))
  }
  validate(s)
  console.log('✓ preview, selection, lock, compatible changes, household/worker/finance parity, undo and malformed saves')
}
scenery()
roadBoundary()
const city=activeCity()
streetStyle(reload(city))
venueVisit(city)
