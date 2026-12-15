// A freight terminal has four physical doors and one handling crew. The
// three truck doors rotate; door four is reserved for the yard forklift.
// A job may span several outages. Rebooking does not return a prepayment,
// release inbound stock or create additional vehicles or accounting entries.
import {check,day,project,repairTimes,schedule,tonnes} from './common.mjs'

export const dockNumber=b=>(b.order&&b.index?b.index-1:b.id-1)%3+1
export const handlingMinutes=amount=>Math.ceil(60*amount/30)
export function dockSlot(s,b){
  if(!b)return
  const load=b.loadStart!=null,p=project(s,load?b.from:b.to)
  const start=load?b.loadStart:b.unloadStart
  if(p?.type!=='depot'||start==null)return
  const work=handlingMinutes(b.amount),end=b.dock?.until??start+work,paused=b.dock?.paused
  const live=b.status===(load?'loading':'unloading')
  const done=Math.max(0,Math.min(work,work-(end-(paused??s.now))))
  return {b,p,start,end,work,done,load,live,paused,door:dockNumber(b),delay:end-((b.dock?.planned??start)+work)}
}
function waiting(s,p){
  const jobs=[]
  for(const b of Object.values(s.logistics.cargo)){
    if(b.from!==p.id&&b.to!==p.id)continue
    const j=dockSlot(s,b)
    if(j?.live&&j.p===p&&(j.end>s.now||j.paused!=null))jobs.push(j)
  }
  return jobs.sort((a,b)=>a.start-b.start||a.b.id-b.b.id)
}
export function dockPlan(s,p,at=s.now,until=at){
  const jobs=waiting(s,p)
  let cursor=until,late=0,affected=0,volume=0,delay=0
  for(const j of jobs){
    const cut=j.paused??at
    if(j.end<=cut){
      j.begin=j.start;j.finish=j.end;j.extra=0
      continue
    }
    const left=Math.min(j.work,j.end-Math.max(j.start,cut))
    const resume=Math.max(j.start,cursor)
    j.begin=left<j.work?j.start:resume
    j.finish=resume+left
    j.extra=j.finish-j.end
    cursor=j.finish
    if(j.extra>0){
      late+=j.extra
      delay=Math.max(delay,j.extra)
      affected++
      volume+=j.b.amount
    }
  }
  return {jobs,affected,volume:tonnes(volume),delay,late,until:jobs.at(-1)?.finish}
}
export function dockImpact(s,p,at,until){
  const {affected,volume,delay,until:end}=dockPlan(s,p,at,until)
  return affected?{affected,volume,delay,end}:null
}
export function holdDockJob(s,b){
  const j=dockSlot(s,b)
  if(!j?.live||j.end<=s.now||j.paused!=null)return
  const d=b.dock??={planned:j.start,until:j.end}
  d.paused=s.now
  d.review=j.load?b.ready:b.due
}
export function checkHold(s,b){
  const d=b.dock
  if(d?.paused==null)return false
  const load=b.status==='loading'
  const p=project(s,load?b.from:b.to)
  if(p?.status!=='open')return false
  // The ordinary deadline becomes a cancellation check if the site is
  // still off. Keep one check alive for loss of buyer or removal of a site.
  d.review=s.now+day
  schedule(s,d.review,load?'cargoDepart':'unload',{id:b.id},4)
  return true
}
export function dockPower(s,p){
  if(!s.logistics?.cargo)return
  if(!p.on){
    for(const {b} of waiting(s,p))holdDockJob(s,b)
    return
  }
  const timetable=dockPlan(s,p)
  const changed=new Map()
  for(const j of timetable.jobs){
    if(j.paused==null)continue
    const {b}=j
    const d=b.dock
    changed.set(b.id,{kind:j.load?'cargoDepart':'unload',before:d.review,at:j.finish})
    if(j.load){b.loadStart=j.begin;b.ready=j.finish}
    else{b.unloadStart=j.begin;b.due=j.finish}
    d.until=j.finish
    delete d.paused;delete d.review
    if(j.finish===d.planned+j.work)delete b.dock
  }
  if(!changed.size)return
  for(const e of s.queue){
    if(e.kind!=='cargoDepart'&&e.kind!=='unload')continue
    const match=changed.get(e.data.id)
    if(!match||e.kind!==match.kind||e.at!==match.before)continue
    e.at=match.at
    changed.delete(e.data.id)
  }
  check(!changed.size,'货站恢复时找不到装卸安排')
  repairTimes(s)
  s.logistics.handling[p.id]=timetable.until
}
export function verifyDockJobs(s,all){
  const needed=new Map()
  for(const b of all){
    const d=b.dock
    if(!d)continue
    const j=dockSlot(s,b)
    check(j&&[d.planned,d.until,j.start].every(Number.isSafeInteger)&&d.planned>=b.at&&
      d.planned<=j.start&&d.until>=j.start+j.work,'货站装卸时间错误')
    if(!j.live)continue
    const hold=d.paused!=null
    if(hold)check(!j.p.on&&Number.isSafeInteger(d.paused)&&d.paused<=s.now&&d.paused<d.until&&
      Number.isSafeInteger(d.review)&&d.review>=s.now,'货站暂停记录错误')
    check((j.load?b.ready:b.due)===d.until&&d.until<=(s.logistics.handling[j.p.id]??0),'货站排期不符')
    needed.set(b.id,{at:hold?d.review:d.until,kind:j.load?'cargoDepart':'unload',num:0})
  }
  if(!needed.size)return
  for(const e of s.queue){
    if(e.kind!=='cargoDepart'&&e.kind!=='unload')continue
    const r=needed.get(e.data.id)
    if(!r)continue
    check(r.kind===e.kind&&r.at===e.at&&r.num===0,'装卸时刻与货单不符')
    r.num++
  }
  for(const r of needed.values())check(r.num===1,'货台缺少作业安排')
}
