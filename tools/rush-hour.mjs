// Disconnected test districts scale the same wired street & bus workload up
// to 300k actual resident objects. This is not a 300k playable save. No rendering,
// daily planning, monthly settlement or disk I/O is timed inside the measurement.
import {cohort} from './cohort.mjs'
import {stats} from '../src/sim/world.mjs'
import {mark} from '../src/sim/common.mjs'
import {schedule,calendar,day,dayStart,project,person,household,mixSeed,durationSeconds} from '../src/sim/common.mjs'
import {distribute} from '../src/sim/network.mjs'
import {rerouteQueues,verifyTraffic,trafficState} from '../src/sim/traffic.mjs'
import {verifyPeople} from '../src/sim/population.mjs'
import {advanceTo} from '../src/sim/engine.mjs'
import {commission} from '../src/sim/economy.mjs'
import {digest} from '../src/sim/archive.mjs'
import {check} from '../src/sim/common.mjs'

export function populationGrid(n){
  const s=cohort(n),homes=[...s.projects],roads=[]
  s.now=3*day+420;s.policy.headway=12
  function add(type,props){
    const p={id:s.projects.length+1,type,name:'样本 '+s.projects.length,status:'open',on:true,condition:100,
      kw:0,water:0,finance:{share:1},cost:5000000,connected:true,...props}
    s.projects.push(p);return p
  }
  let departures=0
  for(let i=0;i<homes.length;i+=5){
    const z=200*i
    const from=[0,z,0],to=[1180,z,0]
    const path=Array.from({length:60},(_,j)=>[j*20,z,0])
    add('road',{points:path.slice(0,10)})
    roads.push(add('avenue',{points:path.slice(9,55)}))
    add('road',{points:path.slice(54)})
    const middle=[]
    for(let y=0;y<260;y+=20)middle.push([180,z+y,0])
    for(let x=180;x<1080;x+=20)middle.push([x,z+260,0])
    for(let y=260;y>=0;y-=20)middle.push([1080,z+y,0])
    add('road',{points:middle})
    add('station',{access:from});add('depot',{access:to})
    const job=add('office',{jobs:270,sector:'services',access:to})
    commission(s,job)
    const f=s.firms.at(-1)
    for(let j=0;j<5&&homes[i+j];j++){
      const home=homes[i+j]
      Object.assign(home,{kw:0,water:0,access:path[j*2]})
      for(const hid of home.households){
        const h=household(s,hid)
        for(const id of h.memberIds){
          const a=person(s,id)
          if(a.age<18||a.age>=65||mixSeed(id)%10>=4)continue
          a.job={firm:f.id,shift:'day',level:1,wage:7800}
          f.workers.push(id)
          const release=1035,deadline=510,ready=420+mixSeed(id*307+3)%85
          a.schedule={firm:f.id,shift:'day',release,deadline,ready,nursery:0,arrived:0,worked:false}
          departures++
        }
      }
    }
  }
  verifyPeople(s)
  return {s,roads,departures}
}

export function rushHour(grid,disrupted,representative,chunk=192){
  const {s,roads,departures}=grid
  // Reset all state that participates in the measurement, retaining resident identities.
  const base=(representative?3:4)*day
  s.now=base+420
  s.stats=stats(s.now)
  s.queue=[];s.traffic=trafficState();s.serial=0;s.interrupt=null
  for(const p of roads)p.closedUntil=0
  for(const a of s.people){
    if(!a.job)continue
    a.location=household(s,a.family).home;a.trip=0;a.journeys.length=0
    a.health=95;a.happiness=65;a.workDays=a.lateDays=0
    a.schedule.deadline=base+510;a.schedule.release=base+1035;a.schedule.arrived=0;a.schedule.worked=false
    schedule(s,base+a.schedule.ready,'personDepart',{person:a.id,purpose:'work',to:s.firms[a.job.firm-1].project,deadline:base+510},5)
  }
  for(const f of s.firms)f.day.day={arrived:0,late:0,lateArrived:0}
  mark(s,true);distribute(s)
  const begin=s.now,end=base+700
  let invalidations=0,chunks=[],events=0,reroutes=0
  const step=target=>{
    do{
      const start=performance.now()
      const r=advanceTo(s,target,{maxEvents:chunk})
      chunks.push(performance.now()-start)
      events+=r.processed
      if(!r.processed)break
    }while(s.queue[0]?.at<=target)
  }
  const t0=performance.now()
  step(base+462)
  if(disrupted){
    const t=performance.now()
    for(const p of roads)p.closedUntil=end+1
    mark(s,true);distribute(s);rerouteQueues(s)
    invalidations=performance.now()-t
    chunks.push(invalidations)
  }
  step(end)
  const elapsed=performance.now()-t0
  verifyTraffic(s)
  const st=s.stats
  check(!s.queue.length&&st.trips===departures&&!Object.keys(s.traffic.trips).length,'未结算出行')
  let hash=2166136261,late=0
  for(const a of s.people){
    if(!a.job)continue
    const r=a.journeys[0]
    check(r&&a.journeys.length===1&&a.trip===0,'个人通勤记录不完整')
    const denied=r.denied
    if(r.steps.some(v=>v.reason?.startsWith('线路调整')))reroutes++
    if(r.late)late++
    // Ignore absolute dates. Retain actual trip ID, leg, run time of day,
    // missed boarding, arrival minute, late status, fare, overload and refusal.
    hash=Math.imul((hash^a.id^r.id^r.minutes^r.at-base^r.late^Math.round(r.cost*100)^denied),16777619)
    for(const v of r.steps){
      hash=Math.imul(hash^v.at-base^((v.arrive||base)-base)^(v.denied?21:14)^(v.via?.[0]||0)^(v.wait||0),16777619)
      if(v.run)hash=Math.imul(hash^parseInt(digest(v.run.split('/')[0]),16),16777619)
    }
  }
  check(st.onTime+st.late+st.stranded===departures&&late===st.late,'到达统计不符')
  chunks.sort((a,b)=>a-b)
  const ms=x=>Math.round(x*10)/10
  return {
    residents:s.population,districts:roads.length,outage:disrupted,focus:calendar(begin).focus,chunk,
    passengers:departures,events,boardings:st.passengers,refused:st.denied,reroutes,late,stranded:st.stranded,
    elapsed:ms(elapsed),available1x:ms(durationSeconds(begin,end)*1000),
    slowest:ms(chunks.at(-1)),p99:ms(chunks[Math.floor(.99*chunks.length)]),invalidate:ms(invalidations),
    hash:(hash>>>0).toString(16),rssMiB:Math.round(process.resourceUsage().maxRSS/1024)
  }
}

