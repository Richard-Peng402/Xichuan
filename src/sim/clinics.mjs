// One place per resident, with the whole household registered at one
// reachable clinic. A rule change reorders applicants, never the physical
// limits on staff, power or treatment space.
import {calendar,day,dayStart,check,person,project,household,number} from './common.mjs'
import {findRoute} from './network.mjs'

export const clinicRules=['按登记顺序','按健康需求','按轮候时长']
export const clinicReason={assigned:'已分到门诊',missing:'尚无诊所',offline:'诊所未运行',distance:'没有可达的诊所',full:'可达诊所不能再容纳全户'}
const ruleOf=s=>s.policy.clinicRule??0
const serviceable=p=>p.type==='clinic'&&p.status==='open'
function applicants(s,rerank,mode){
  const lines=[]
  for(const h of s.families){
    if(!h.local||!h.home)continue
    let count=0,lowest=100
    for(const id of h.memberIds){
      const a=person(s,id)
      if(a.local&&a.alive){count++;lowest=Math.min(lowest,a.health)}
    }
    if(!count)continue
    const prior=h.medical
    const continuous=prior?.home===h.home&&dayStart(s.now)-dayStart(prior.at)<=day
    const wait=continuous?prior.wait:0
    const rank=!rerank&&continuous?prior.rank:Infinity
    const incumbent=continuous&&!!h.clinic
    // The medical-need group is the same one used by resident petitions.
    // Whole families are served together, even at the last remaining slot.
    const group=lowest<48?0:lowest<65?1:2
    lines.push({h,count,lowest,wait,rank,group,incumbent})
  }
  if(mode)lines.sort((a,b)=>a.rank-b.rank||(mode===1?a.group-b.group||Number(b.incumbent)-Number(a.incumbent):0)||b.wait-a.wait||a.h.id-b.h.id)
  return lines
}
function evaluate(s,mode,apply){
  const clinics=s.projects.filter(serviceable)
  const active=clinics.filter(p=>p.on)
  const available=new Map(active.map(p=>[p.id,p.capacity||0]))
  const near=new Map()
  const month=calendar(s.now).start,prior=s.services.clinics
  const rerank=prior?.mode!==mode||prior.month!==month
  const policy=apply&&s.services.clinicMotion?s.motions[s.services.clinicMotion-1]:null
  const lines=applicants(s,rerank,mode)
  const q={at:s.now,mode,month,families:0,people:0,assigned:0,served:0,urgent:0,nowUrgent:0,nextUrgent:0,
    gained:[],lost:[],moved:0}
  let rank=0
  for(const line of lines){
    const {h,count,lowest,wait,group}=line
    let options=near.get(h.home)
    if(!options){
      options=[]
      const home=project(s,h.home)
      for(const p of active){
        const r=findRoute(s,home,p,'walk')
        if(r&&r.minutes<=50)options.push({id:p.id,minutes:r.minutes})
      }
      options.sort((a,b)=>a.minutes-b.minutes||a.id-b.id)
      near.set(h.home,options)
    }
    let id=0,minutes=0
    for(const item of options){
      const room=available.get(item.id)
      if(room>=count){
        id=item.id;minutes=item.minutes
        available.set(id,room-count)
        break
      }
    }
    const had=h.clinic
    q.families++;q.people+=count
    if(!group){
      q.urgent++
      if(had)q.nowUrgent++
      if(id)q.nextUrgent++
    }
    if(!had&&id)q.gained.push(h.id)
    else if(had&&!id)q.lost.push(h.id)
    else if(had&&had!==id)q.moved++
    if(id){q.assigned++;q.served+=count}
    if(!apply)continue
    const reason=id?'assigned':!clinics.length?'missing':!active.length?'offline':!options.length?'distance':'full'
    const record=h.medical,ordered=rerank||!Number.isFinite(line.rank)
    const start=ordered?s.now:record.orderAt
    const newlyApplied=ordered||!record
    const priority=newlyApplied?group:record.group
    const priorWait=newlyApplied?wait:record.priorWait
    h.clinic=id
    h.medical={at:s.now,home:h.home,mode,rank:++rank,count,clinic:id,minutes,reason,
      orderAt:start,group:priority,priorWait,wait:id?0:wait+1,lowest}
  }
  if(apply){
    for(const p of clinics)p.enrolled=p.on?(p.capacity||0)-available.get(p.id):0
    if(policy?.clinics&&!policy.clinics.actual)policy.clinics.actual={...q}
    delete s.services.clinicMotion
    // Citywide daily totals are small. Keep per-household transfers only
    // for the vote that procured them.
    const {lost,gained,...daily}=q
    s.services.clinics={...daily,losing:lost.length,gaining:gained.length}
  }
  return q
}
export function registerClinics(s){
  evaluate(s,ruleOf(s),true)
}
export function projectClinics(s,mode){
  number(mode,0,2,'门诊分配办法',true)
  return evaluate(s,mode,false)
}
export function clinicScores(s,m){
  const d=m.clinics.proposal
  const balance=(d.nextUrgent-d.nowUrgent)/Math.max(1,d.urgent)
  const share=d.lost.length/Math.max(1,d.families)
  const turnover=(d.gained.length-d.lost.length)/Math.max(1,d.families)
  const fair=d.mode===2?6:0
  return {scores:[54+balance*23-share*15+fair,55+turnover*35-share*24,56-share*32,55+balance*16-share*9+fair],
    labels:['重点家庭覆盖','重新登记的负担','交接与连续性','分配公平'],
    block:ruleOf(s)===d.mode?'当前已按该办法登记':''}
}
export function clinicWeight(q,id){
  if(q.gained.includes(id))return {weight:16,reason:'所在家庭预计首次获得本轮门诊名额'}
  if(q.lost.includes(id))return {weight:-18,reason:'所在家庭预计失去本轮门诊名额'}
  return {weight:0}
}
export function verifyClinics(s){
  const bad='门诊登记记录不完整'
  number(ruleOf(s),0,2,'门诊分配办法',true)
  const daily=s.services.clinics
  if(daily){
    number(daily.at,0,s.now,'登记日',true)
    check(clinicRules[daily.mode]&&daily.month===calendar(daily.at).start&&daily.assigned<=daily.families&&
      daily.served<=daily.people&&daily.nextUrgent<=daily.urgent,bad)
  }
  if(s.services.clinicMotion){
    const m=s.motions[s.services.clinicMotion-1]
    check(m?.status==='passed'&&m.clinics?.proposal?.mode===ruleOf(s)&&!m.clinics.actual,bad)
  }
  for(const h of s.families){
    const r=h.medical
    if(!r)continue
    check(clinicRules[r.mode]&&project(s,r.home)?.units>0&&Object.hasOwn(clinicReason,r.reason)&&
      (!r.clinic||project(s,r.clinic)?.type==='clinic')&&(r.reason==='assigned')===!!r.clinic&&
      r.orderAt<=r.at&&r.at<=s.now&&Number.isSafeInteger(r.wait)&&r.wait>=0&&(r.wait===0)===!!r.clinic&&
      Number.isSafeInteger(r.rank)&&r.rank>0&&[0,1,2].includes(r.group)&&r.count>0&&
      Number.isFinite(r.lowest)&&r.lowest>=0&&r.lowest<=100&&Number.isFinite(r.minutes)&&r.minutes>=0&&r.minutes<=50,bad)
  }
  for(const m of s.motions){
    if(m.type!=='policy'||m.data.key!=='clinicRule')continue
    check(m.clinics?.proposal&&m.clinics.proposal.at===m.submitted,bad)
    for(const q of [m.clinics.proposal,m.clinics.actual].filter(Boolean)){
      check(q.mode===m.data.value&&clinicRules[q.mode]&&q.at<=s.now&&q.assigned<=q.families&&q.served<=q.people&&
        q.nowUrgent<=q.urgent&&q.nextUrgent<=q.urgent&&Array.isArray(q.gained)&&Array.isArray(q.lost),bad)
      const ids=[...q.gained,...q.lost]
      check(ids.length<=q.families&&new Set(ids).size===ids.length&&ids.every(id=>Number.isSafeInteger(id)&&household(s,id)),bad)
    }
    if(m.clinics.actual)check(m.status==='passed'&&m.clinics.actual.at>=m.votedAt,bad)
  }
}
