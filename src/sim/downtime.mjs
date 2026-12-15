import {schoolWindow} from './school.mjs'
import {dockImpact} from './handling.mjs'
// A scheduled shutdown is a future operating order. Its announcement
// does not disconnect the grid or create a repair crew. The heap event
// rechecks the building and its bookings on the actual starting minute.
import {day,dayStart,calendar,clock,check,number,project,household,schedule,money,note} from './common.mjs'
import {graph} from './network.mjs'
import {chooseTrip} from './traffic.mjs'
import {splitTransit} from './transit.mjs'

export const nextClosure=p=>p?.shutdowns?.find(r=>r.state==='planned')
export const activeClosure=(s,p)=>p?.shutdowns?.findLast(r=>r.state==='started'&&r.at<=s.now&&s.now<r.end)
const intersects=(a,b,t,u)=>a<u&&b>t
const relevant=(r,id,start,finish)=>{
  if(r.from===id&&r.start>=start&&r.start<finish||r.to===id&&r.at>=start&&r.at<finish)return true
  return r.steps.some(t=>!t.denied&&t.via?.includes(id)&&intersects(t.at,t.arrive,start,finish))
}
// Only count riders with actual appointments. Avoid forecasting hypothetical
// city-wide demand as if it were a list of certain missed departures.
function exposed(s,p,a,start,end){
  const j=a.regional
  if(!j||j.depart<start||j.leave>=end||!['waiting','gate'].includes(j.stage))return false
  if(j.hub===p.id)return j.depart<end
  if(j.stage==='gate'||!p.points&&p.type!=='station')return false
  const home=project(s,household(s,a.family).home),gate=project(s,j.hub)
  if(!home||!gate)return false
  const r=chooseTrip(s,home,gate,a,j.leave)
  if(!r)return false
  const g=graph(s),parts=splitTransit(s,r.r).parts
  return r.via.some((leg,i)=>intersects(leg.at,leg.until,start,end)&&
    parts[i].keys.some(k=>g.links.get(k)?.pid===p.id))
}
export function closureSurvey(s,p,at,minutes,register=null){
  const end=at+minutes
  const work=calendar(at).work
  let base=dayStart(s.now)-day
  while(base>=0&&(calendar(base).work!==work||base+at-dayStart(at)+Math.min(day,minutes)>s.now))base-=day
  const start=base+at-dayStart(at),finish=start+Math.min(day,minutes)
  let trips=0,people=0,booked=0,wages=0
  // Use completed, retained local journey records from a comparable day.
  // Count a rider once even if they transferred or crossed several times.
  for(const a of s.people){
    if(!a.local||!a.alive)continue
    let seen=false
    for(let i=a.journeys.length-1;start>=0&&i>=0;i--){
      const r=a.journeys[i]
      if(r.at<start)break
      if(r.start>=finish||!r.ok||!relevant(r,p.id,start,finish))continue
      trips++;seen=true
    }
    if(seen)people++
    if(!exposed(s,p,a,at,end))continue
    booked++;wages+=money(a.regional.wage/21.75)
    if(register)(a.regional.closures??=[]).push({project:p.id,id:register.id})
  }
  const row={sample:start>=0?start:null,work,people,trips,booked,wages:money(wages)}
  if(p.type==='school')row.lessons=schoolWindow(p,at,end)
  if(p.type==='depot')row.apron=dockImpact(s,p,at,end)
  return row
}
function issue(s,p,at,minutes){
  const log=p.shutdowns??=[]
  const r={id:(log.at(-1)?.id||0)+1,ordered:s.now,at,end:at+minutes,state:'planned'}
  // Never evict an outstanding plan to make room for an immediate order.
  if(log.length>=16)log.splice(log.findIndex(q=>q.state!=='planned'),1)
  log.push(r)
  return r
}
export function planClosure(s,id,at,minutes){
  const p=project(s,id)
  check(p?.type!=='monument','观赏地标没有停运安排')
  check(p?.status==='open'&&!p.purchase,'设施必须已交付且没有进入征收程序')
  number(minutes,15,30*day,'停运时间',true)
  number(at,Math.max(s.now+1,p.closedUntil||0),Math.min(s.now+365*day,525960000-minutes),'停用时间',true)
  check(!nextClosure(p),'本设施已预约停用，可先撤销原安排')
  const r=issue(s,p,at,minutes)
  r.forecast=closureSurvey(s,p,at,minutes)
  r.event=schedule(s,at,'shutdown',{project:id,plan:r.id},2)
  note(s,'运营',p.name+'已预约于 '+calendar(at).stamp+' '+clock(at)+' 停用 '+minutes+' 分钟。',0,{project:id})
  return r
}
export function cancelClosure(s,id,plan){
  const p=project(s,id),r=nextClosure(p)
  check(r&&r.id===plan&&r.at>s.now,'预约已开始或不再有效')
  r.state='cancelled';r.cancelled=s.now
  note(s,'运营',p.name+'撤销了 '+calendar(r.at).stamp+' '+clock(r.at)+' 的停用安排。',0,{project:id})
  return r
}
export function startClosure(s,p,minutes,closeLink,r=null){
  if(r&&(p.status!=='open'||p.type==='monument'||p.broken||p.embargo||p.closedUntil>s.now)){
    r.state='skipped'
    note(s,'运营',p.name+'已有其他停用原因或已清场，原预约作废。',1,{project:p.id})
    return r
  }
  check(p?.type!=='monument','观赏地标无须检修停运')
  check(p?.status==='open'&&!p.broken&&!p.embargo,'设施尚未交付或已经停用')
  number(minutes,15,30*day,'停运时间',true)
  r??=issue(s,p,s.now,minutes)
  r.actual=closureSurvey(s,p,s.now,minutes,r)
  Object.assign(r,{state:'started',missed:0,boarded:0,lost:0,examples:[]})
  closeLink(s,p.id,minutes,r.event?'按预约暂停运营':'检修停运')
  return r
}
export function executeClosure(s,e,closeLink){
  const p=project(s,e.data.project),r=nextClosure(p)
  if(r&&r.id===e.data.plan&&r.event===e.id&&r.at===s.now)startClosure(s,p,r.end-r.at,closeLink,r)
}
export function settleExposure(s,a,boarded){
  const job=a.regional
  if(!job?.closures)return
  let assigned=false
  for(const link of job.closures){
    const r=project(s,link.project)?.shutdowns?.find(r=>r.id===link.id)
    if(!r?.actual)continue
    if(boarded)r.boarded++
    else{
      r.missed++
      r.lost=money(r.lost+money(job.wage/21.75))
      if(r.examples.length<6)r.examples.push(a.id)
      // A timetable overlap alone is not enough. File at most one claim
      // per shift, tied to a failed feeder or an unavailable departure gate.
      const t=a.journeys.find(x=>x.id===job.feeder)
      const failed=t&&!t.ok&&t.at>=r.at&&t.at<r.end
      const closed=job.hub===link.project&&job.problem==='通勤月台停用'&&s.now>=r.at&&s.now<r.end
      if(!assigned&&(closed||failed)){
        const day=s.outbound.days.at(-1)
        const files=day.filings??=[]
        let group=files.find(q=>q.project===link.project&&q.id===link.id)
        if(!group){group={...link,claims:[]};files.push(group)}
        group.claims.push({person:a.id,family:a.family,depart:job.depart,hub:job.hub,loss:money(job.wage/21.75)})
        assigned=true
      }
    }
  }
}
export function verifyClosures(s){
  const scheduled=new Map()
  for(const p of s.projects){
    if(!p.shutdowns)continue
    let last=0,plans=0
    check(Array.isArray(p.shutdowns)&&p.shutdowns.length<=16,'设施停用记录过长')
    for(const r of p.shutdowns){
      check(Number.isSafeInteger(r.id)&&r.id>last&&Number.isSafeInteger(r.at)&&Number.isSafeInteger(r.end)&&
        r.end-r.at>=15&&r.end-r.at<=30*day&&r.ordered<=s.now&&r.ordered<=r.at&&
        ['planned','started','skipped','cancelled'].includes(r.state),'停用记录错误')
      last=r.id
      for(const v of [r.actual,r.forecast])if(v?.lessons){
        const t=schoolWindow(p,r.at,r.end),q=v.lessons
        check(p.type==='school'&&q.days===t.days&&q.lost===t.lost&&Number.isSafeInteger(q.pupils)&&q.pupils>=0,'停用时段与课程不符')
      }
      if(r.state==='planned'){
        check(r.at>=s.now&&++plans===1&&Number.isSafeInteger(r.event)&&!scheduled.has(r.event),'停用计划重复或过期')
        scheduled.set(r.event,{id:p.id,r})
      }else if(r.state==='started'){
        check(r.at<=s.now&&r.actual&&[r.missed,r.boarded,r.actual.booked].every(v=>Number.isSafeInteger(v)&&v>=0)&&
          r.missed+r.boarded<=r.actual.booked&&r.lost>=0&&r.lost<=r.actual.wages&&Array.isArray(r.examples)&&
          r.examples.length<=Math.min(r.missed,6)&&r.examples.every(v=>s.people[v-1]),'停用与乘客记录不符')
      }
    }
  }
  if(!scheduled.size)return
  for(const e of s.queue)if(e.kind==='shutdown'&&scheduled.has(e.id)){
    const {id,r}=scheduled.get(e.id)
    check(id===e.data.project&&r.id===e.data.plan&&r.at===e.at,'预约时间不符')
    scheduled.delete(e.id)
  }
  check(!scheduled.size,'预约缺少执行时间')
}

