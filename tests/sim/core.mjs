// Headless regression suite for real game actions, with no renderer or DOM.
import assert from 'node:assert/strict'
import {newCity} from '../../src/sim/world.mjs'
import {catalog,backgrounds,systems,limit} from '../../src/sim/defs.mjs'
import {layouts,initialPlan} from '../../src/sim/plans.mjs'
import {day,calendar,dayIndex,clock,project,firm,person,sum,money,schedule,nextEvent,durationSeconds,targetAfter,toMinute} from '../../src/sim/common.mjs'
import {apply,advanceTo,validate} from '../../src/sim/engine.mjs'
import {encode,decode} from '../../src/sim/archive.mjs'
import {forecast,hearing} from '../../src/sim/council.mjs'
import {guaranteeLoss} from '../../src/sim/economy.mjs'
import {boardingTime,startTrip} from '../../src/sim/traffic.mjs'
import {reserveBerth} from '../../src/sim/logistics.mjs'
import {available,principal,publicDeficit,verifyFunds,fundingPlan} from '../../src/sim/finance.mjs'
import {legalToll,distribute,findRoute} from '../../src/sim/network.mjs'
import {room,reserveBirth,deliverBirth} from '../../src/sim/population.mjs'
import {beforeAndAfter,summary} from '../../src/sim/observatory.mjs'

function advance(s,t,allow=true){
  while(s.now<t||s.queue[0]?.at<=t){
    const r=advanceTo(s,t)
    if(s.pending.length){
      if(!allow)return r
      apply(s,{kind:'decision',id:s.pending[0].id,index:1})
    }else if(!r.processed&&!r.reached)throw Error('no progress')
  }
  validate(s)
}
const clone=s=>decode(encode(s)).s
const noMutation=(s,cmd)=>{
  const old=encode(s)
  assert.throws(()=>apply(s,cmd))
  assert.equal(encode(s)===old,true,'failed action must not mutate state')
}
function city(options){
  const s=newCity(options)
  assert.equal(s.population+s.projects.length+s.firms.length,0)
  apply(s,{kind:'blueprint'})
  assert.equal(s.funds.totalOut,0)
  return s
}
function clockTest(){
  for(let year=2028;year<=2031;year++){
    const t=toMinute(year,1,1)
    assert.ok(Math.abs(durationSeconds(t,toMinute(year+1,1,1))-7200)<1e-5)
    for(let m=1;m<=12;m++){
      const start=toMinute(year,m,1),end=toMinute(year,m+1,1)
      let week=0,weekend=0
      for(let a=start;a<end;a+=day){
        const c=calendar(a)
        if(c.focus){if(c.work)week++;else weekend++;assert.equal(c.seconds,240)}
      }
      assert.deepEqual([week,weekend],[1,1])
      assert.ok(Math.abs(targetAfter(start,600)-end)<.00001)
    }
  }
  const s=newCity()
  s.policy.lastBus=25
  assert.equal(boardingTime(s,'bus',day+53),day+60)
  assert.equal(boardingTime(s,'bus',day+61),day+300)
  let q={queue:[],serial:0,now:0}
  for(const [t,r] of [[5,3],[8,9],[4,6],[5,1],[5,1]])schedule(q,t,'e',{},r)
  assert.deepEqual([1,2,3,4,5].map(()=>nextEvent(q.queue).id),[3,4,5,1,2])
  const berth=Array.from({length:5},()=>reserveBerth(s,1,0,20))
  assert.equal(berth.at(-1).until,200)
  assert.equal(guaranteeLoss(2e6,5e5,.6),900000)
  console.log('✓ calendar, representative days, stable events, bus after midnight, 30 t/h, net guarantee')
}
function archiveTest(){
  const s=city()
  for(const t of [17*day+418,135*day+471,200*day+470]){
    advance(s,t)
    const file=encode(s,{eye:[0,90,210],target:[1,0,2]}),copy=decode(file)
    assert.equal(copy.camera.eye[1],90)
    assert.throws(()=>decode(file.slice(0,-5)))
    assert.throws(()=>decode(file.replace('"name":"栖川"','"name":"已更改"')))
    if(t===200*day+470){
      assert.ok(Object.keys(s.traffic.trips).length>0,'train/bus must be in flight')
      assert.ok(Object.keys(s.logistics.cargo).length>0,'cargo also in flight')
    }
    const end=t+day*4
    advance(s,end)
    while(copy.s.now<end){const r=advanceTo(copy.s,end,{maxEvents:19});if(copy.s.pending.length)apply(copy.s,{kind:'decision',id:copy.s.pending[0].id,index:1})}
    assert.ok(encode(s)===encode(copy.s),'chunking and save/load must retain exact results')
  }
  console.log('✓ snapshots include unfinished works, occupied runs and cargo, byte-for-byte replay with different step sizes')
}
function works(){
  const s=newCity()
  const plan=layouts.delta
  noMutation(s,{kind:'place',spec:plan.lots[0],mode:'city'})
  noMutation(s,{kind:'appoint',key:'mayor',choice:0})
  noMutation(s,{kind:'policy',key:'incomeTax',value:80})
  const p=apply(s,{kind:'plan',spec:plan.lines[0]})
  noMutation(s,{kind:'place',spec:plan.lines[0],mode:'city'})
  noMutation(s,{kind:'fund',id:p.id,mode:'city',loan:1000})
  apply(s,{kind:'fund',id:p.id,mode:'city'})
  advance(s,4*day)
  assert.equal(p.status,'building')
  assert.ok(available(s).held>0&&s.funds.totalOut===0)
  noMutation(s,{kind:'cancel',id:p.id})
  advance(s,45*day)
  assert.equal(p.finance.spent,p.cost)
  assert.equal(p.totalSupply,p.tonnes)
  assert.equal(available(s).held,0)
  const depot=apply(s,{kind:'place',spec:plan.lots[0],mode:'city',loan:500000})
  advance(s,167*day)
  assert.equal(depot.status,'open')
  assert.equal(depot.finance.drawn,500000)
  assert.ok(principal(s)>0&&principal(s)<500000&&s.funds.escrow===0)
  assert.equal(s.population,0)
  console.log('✓ empty unsupplied start, road survey, appropriation, site deliveries, loan draw and repayment')
}
function bridges(){
  const s=city()
  advance(s,138*day+980)
  const q=apply(s,{kind:'plan',spec:layouts.delta.bridge})
  const id=q.id
  const snap=encode(s)
  assert.equal(q.status,'plan');assert.ok(s.population>=3)
  const branches={}
  for(const name of ['rejected','approved','private']){
    const w=decode(snap).s,p=project(w,id)
    const act=x=>apply(w,{id,...x})
    act({kind:'fund',mode:name==='private'?'private':'city'})
    if(name==='approved')apply(w,{kind:'hearing',id:p.motions.at(-1)})
    if(name==='private'){
      advance(w,w.now+day*6)
      assert.equal(p.status,'terms')
      act({kind:'terms',terms:{years:30,price:10,discount:0}})
      advance(w,w.motions.at(-1).due)
      assert.ok(p.permit.operation&&!p.permit.fee)
      assert.equal(legalToll(p),0)
      assert.ok(!p.finance)
    }
    advance(w,day*367+650)
    assert.ok(w.council.term>0&&w.council.handover)
    assert.ok(w.funds.months.some(m=>m.tax>0))
    assert.equal(w.population,w.census.immigrated+w.census.born-w.census.emigrated-w.census.died)
    const fam=w.families[0],a=person(w,1),b=person(w,2)
    assert.equal(fam.name,'林岚家')
    assert.ok(a.workDays>0&&b.workDays>0&&fam.ledger.some(x=>x.reason==='工资税'))
    assert.ok(w.services.generated>0&&w.services.processed>0)
    assert.ok(w.milestones.met)
    if(name==='rejected'){
      assert.equal(p.status,'plan');assert.equal(p.finance,null)
      assert.ok(w.motions[id-1].status==='denied')
      assert.ok(w.stats.viaFerry>0&&!w.stats.viaBridge)
    }else{
      assert.equal(p.status,'open')
      assert.equal(money(p.finance.spent+p.finance.privateSpent),p.cost)
      const {before,after}=beforeAndAfter(w)
      assert.ok(before.ferry>0&&after.bridge>0&&after.travel<before.travel)
      if(name==='approved'){
        assert.equal(p.finance.spent,p.cost)
        assert.equal(legalToll(p),0)
      }else{
        assert.equal(p.finance.spent,0)
        assert.deepEqual(p.motions.map(i=>w.motions[i-1].type),['operation','toll'])
        assert.ok(p.contract.settled>0&&p.contract.feeApproved)
        assert.equal(legalToll(p),10)
      }
    }
    branches[name]=w
    console.log('✓',name,p.status,p.motions.map(i=>w.motions[i-1].yes+'/'+w.motions[i-1].votes.length).join(', '),
      'public',p.finance?.spent||0,'mean commute/trip',summary(w).travel)
  }
  const p=project(branches.private,id)
  apply(branches.private,{kind:'price',id,price:10.3})
  assert.equal(p.contract.price,10.3)
  apply(branches.private,{kind:'price',id,price:15})
  assert.equal(p.contract.price,10.3)
  advance(branches.private,branches.private.now+day*10)
  const reviewed=branches.private.motions[p.motions.at(-1)-1]
  assert.equal(reviewed.type,'renegotiate')
  assert.ok(['passed','denied'].includes(reviewed.status))
  assert.equal(p.contract.price,reviewed.status==='passed'?15:10.3)
  apply(branches.rejected,{kind:'fund',mode:'private',id})
  assert.equal(project(branches.rejected,id).status,'bid')
  return branches.approved
}
function powersAndFlows(s){
  const w=clone(s)
  apply(w,{kind:'appoint',key:'treasury',choice:1})
  apply(w,{kind:'delegate',key:'transport',rank:2})
  const m=apply(w,{kind:'priority',id:1})
  const result=advanceTo(w,m.due+20*day)
  assert.ok(result.stopped&&w.pending.length)
  const restored=clone(w),pending=restored.pending[0]
  assert.equal(pending.kind,'road')
  assert.equal(advanceTo(restored,restored.now+20*day).processed,0)
  apply(restored,{kind:'decision',id:pending.id,index:0})
  const vote=restored.motions.at(-1)
  assert.equal(vote.type,'priorityBudget')
  assert.ok(!restored.projects[0].busPriority)
  advance(restored,restored.now+20*day)
  assert.equal(restored.projects[0].busPriority,true)
  const h=project(w,w.families[0].home)
  assert.ok(h.on)
  apply(w,{kind:'decision',id:w.pending[0].id,index:1})
  const power=w.projects.filter(p=>p.type==='power')
  for(const p of power)apply(w,{kind:'close',id:p.id,minutes:600})
  assert.ok(!h.on&&!w.service.water)
  const stopped=advanceTo(w,w.now+800,{stopOnAlert:true})
  assert.ok(stopped.stopped)
  apply(w,{kind:'alert'})
  advance(w,w.now+700)
  assert.ok(h.on&&h.connected&&w.service.water>0)
  const reform=apply(w,{kind:'reform',system:'manager'})
  advance(w,w.now+48*day)
  if(reform.status==='passed')assert.equal(w.council.system,'manager')
  assert.equal(w.council.departments.treasury.current,1)
  assert.equal(w.council.departments.transport.rank,2)
  console.log('✓ stop for planner decision, separate appropriation, crew on road, outage, restoration, institutional vote')
}
clockTest();works();archiveTest()
const full=bridges()
powersAndFlows(full)
console.log('All core tests passed')
