// Worker-proposing deferred acceptance, separately for each shift.
// Existing contracts are safe until both sides agree to a replacement.
// Vacancies released by a transfer enter the next morning's local round.
import {clamp,dayIndex,project,firm,check,drain} from './common.mjs'
import {jobPreference} from './lifePlans.mjs'
import {returnTrip} from './shifts.mjs'
import {serviceable} from './network.mjs'

// One working day of applications. An applicant reviews every reachable
// vacancy, then pursues up to eight shift offers in order of preference.
export const applicationLimit=8
const order=(a,b)=>b.score-a.score||a.firm-b.firm||Number(a.shift==='night')-Number(b.shift==='night')
const strongest=(a,b)=>b.rank-a.rank||b.experience-a.experience||a.person-b.person
const term=o=>({firm:o.firm,shift:o.shift,score:o.score,wage:o.wage,minutes:o.minutes,
  returnMinutes:o.returnMinutes,returnMode:o.returnMode,commute:o.commute})
export function interview(s,a,h,needsDay,market){
  const previous=a.job,home=project(s,h.home)
  if(!serviceable(home))return
  if(previous&&(dayIndex(s.now)+a.id)%14!==0&&(needsDay?previous.shift==='day':a.happiness>=48))return
  const travel=market.travel
  const offers=[]
  let retained=null
  const routeClass=home.id+'/'+a.value+'/'+a.prefer+'/'+(a.car?1:0)
  const income=1-s.policy.incomeTax/100
  const active=market.open
  const own=previous&&market.incumbents[previous.firm]?.[previous.shift]
  const extra=own&&!own.vacant?1:0
  for(let k=0;k<active.length+extra;k++){
    const post=k<active.length?active[k]:own
    const {f,p,shift,departure,release}=post
    if(a.skill<f.skill||shift==='night'&&needsDay)continue
    const staying=previous?.firm===f.id&&previous.shift===shift
    if(!staying&&post.vacant<=0)continue
    const wage=Math.round(f.wage*(shift==='night'?1.17:1)*(1+(staying?previous.level:0)*.065))
    const preference=(shift==='night'?(a.temper==='进取'?425:-430):0)+(h.pilot&&p.type==='factory'?1850:0)+(s.society?jobPreference(a,f,shift):0)
    const maximum=wage*income+preference+(staying?540:0)
    if(!staying&&offers.length===applicationLimit&&Math.round(maximum)<offers.at(-1).score)continue
    // All members of a route class have the same origin, fare sensitivity,
    // mode preference and car access. They do not share individual scores.
    let commute=post.routes.get(routeClass)
    if(commute===undefined){
      const route=travel(s,home,p,a,departure)
      const back=route&&returnTrip(s,f,home,a,shift,release,travel)
      commute=back?{minutes:route.minutes,returnMinutes:back.minutes,returnMode:back.mode,commute:route.mode,
        burden:(route.cost+back.cost)*24+(route.minutes+back.minutes)*a.value*23}:null
      post.routes.set(routeClass,commute)
    }
    if(!commute)continue
    const score=Math.round(maximum-commute.burden)
    if(score<2350){f.hires.declined++;continue}
    if(!staying&&offers.length===applicationLimit&&score<offers.at(-1).score)continue
    const contract={firm:f.id,shift,score,wage,minutes:commute.minutes,returnMinutes:commute.returnMinutes,returnMode:commute.returnMode,commute:commute.commute}
    if(staying){retained=contract;continue}
    const professional=a.degree?.state==='graduated'&&f.skill>0
    const qualification=professional&&(a.degree.track==='university'?f.skill>=2:f.sector!=='services'&&!f.service)
    const skill=18*Math.min(a.skill-f.skill,1)+(f.skill?Math.min(8,a.skill*2):0)+(qualification?4:0)
    const experience=Math.min(20,Math.floor(a.workDays/14))
    const punctuality=20-Math.round(20*clamp(a.lateDays/(a.workDays+8),0,1))
    const routeFit=Math.max(0,16-Math.round((commute.minutes+commute.returnMinutes)*.16))
    const rank=skill+experience+punctuality+routeFit
    const item={...contract,rank,post,person:a.id,experience:a.workDays,skill,practice:experience,punctuality,routeFit,
      takeHome:Math.round(wage*income),preference}
    let pos=offers.length
    while(pos>0&&order(item,offers[pos-1])<0)pos--
    if(pos>=applicationLimit)continue
    offers.splice(pos,0,item)
    if(offers.length>applicationLimit)offers.pop()
  }
  if(retained)Object.assign(a.job,retained)
  const index=retained?offers.findIndex(o=>order(o,retained)>0):-1
  if(index>=0)offers.length=index
  if(!offers.length){
    if(!a.job)a.jobReason=needsDay?'暂无能兼顾接送的日班':'没有满足技能、收入和通勤条件的空缺'
    return
  }
  return {a,h,offers,tried:0}
}
export function match(s,applicants,sign,posts=[]){
  return drain(matchChunks(s,applicants,sign,posts))
}
export function* matchChunks(s,applicants,sign,posts=[]){
  let batch=0
  let queue=applicants
  while(queue.length){
    const changed=new Set(),next=[]
    for(const request of queue){
      if(++batch%512===0)yield
      const o=request.offers[request.tried++],post=o.post
      o.request=request
      post.candidates.push(o)
      post.f.applied++;post.applied++
      changed.add(post)
    }
    for(const post of changed){
      post.candidates.sort(strongest)
      for(const o of post.candidates.splice(post.vacant)){
        post.f.refused++
        const r=o.request
        if(r.tried<r.offers.length)next.push(r)
      }
    }
    queue=next
  }
  for(const post of posts){
    if(!post.vacant)continue
    const last=post.candidates.at(-1)
    const ledger=post.f.hires
    ledger.open+=post.vacant
    ledger[post.shift]={offered:post.vacant,applied:post.applied,signed:post.candidates.length,cutoff:last?.rank??null}
  }
  for(const request of applicants){
    if(++batch%128===0)yield
    const {a,h,offers,tried}=request
    const choice=offers[tried-1],ok=choice.post.candidates.includes(choice)
    const applications=[]
    for(let i=0;i<tried;i++){
      const o=offers[i],cut=o.post.candidates.at(-1)
      const won=ok&&i===tried-1
      // Keep the scoring inputs as of the interview, not mutable references
      // to the worker and company. A later promotion cannot rewrite a loss.
      applications.push({firm:o.firm,shift:o.shift,wage:o.wage,minutes:o.minutes,back:o.returnMinutes,rank:o.rank,
        cutoff:cut.rank,cutDays:cut.experience,score:o.score,required:o.post.f.skill,skill:o.skill,experience:o.practice,
        applied:o.post.applied,offered:o.post.vacant,takeHome:o.takeHome,preference:o.preference,
        punctuality:o.punctuality,routeFit:o.routeFit})
      const summary=o.post.f.hires
      const key=won?'selected':'rejected'
      const sample=summary[key]??=[]
      if(sample.length<6)sample.push({person:a.id,shift:o.shift,index:i+1,rank:o.rank})
    }
    a.search={at:s.now,days:a.workDays,level:a.skill,hired:ok,applications}
    if(ok){
      const f=choice.post.f
      f.hires.signed++
      sign(s,a,h,term(choice))
    }else if(!a.job)a.jobReason='本轮 '+tried+' 个申请均未进入录用名单'
  }
  for(const post of posts){
    const f=post.f
    if(f.applied)f.lastHiring=f.hires
  }
}
const whole=n=>Number.isSafeInteger(n)&&n>=0
function verifyRecord(s,h,requireApplicants){
    check([h.at,h.open,h.signed,h.declined].every(whole)&&h.at<=s.now,'招聘时间或岗位异常')
    let available=0,applied=0,signed=0
    for(const q of [h.day,h.night]){
      if(!q)continue
      check([q.offered,q.applied,q.signed].every(whole)&&q.signed===Math.min(q.offered,q.applied)&&
        (q.signed?whole(q.cutoff):q.cutoff===null),'班次录用数不符')
      available+=q.offered;applied+=q.applied;signed+=q.signed
    }
    check(available===h.open&&signed===h.signed&&(!requireApplicants||applied>0),'班次申请与入职数不符')
    for(const k of ['selected','rejected']){
      const rows=h[k]||[]
      check(Array.isArray(rows)&&rows.length===Math.min(6,k==='selected'?signed:applied-signed),'面试摘要数量不符')
      for(const r of rows){
        const q=h[r.shift]
        check(['day','night'].includes(r.shift)&&q&&s.people[r.person-1]?.id===r.person&&
          whole(r.index)&&r.index>0&&r.index<=applicationLimit&&whole(r.rank)&&
          (k==='selected'?r.rank>=q.cutoff:r.rank<=q.cutoff),'面试摘要无效')
      }
    }
    return {applied,signed}
}
export function verifyHiring(s){
  for(const f of s.firms){
    const h=f.hires
    if(f.lastHiring&&f.lastHiring!==h)verifyRecord(s,f.lastHiring,true)
    if(!h)continue
    const {applied,signed}=verifyRecord(s,h,false)
    check([f.applied,f.refused,h.open,h.signed,h.declined].every(whole)&&
      f.applied===signed+f.refused&&applied===f.applied,'招聘统计不符')
  }
  for(const a of s.people){
    const r=a.search
    if(!r)continue
    const rows=r.applications
    check(whole(r.at)&&r.at<=s.now&&whole(r.days)&&whole(r.level)&&typeof r.hired==='boolean'&&
      Array.isArray(rows)&&rows.length>=1&&rows.length<=applicationLimit,'申请轮次异常')
    for(let i=0;i<rows.length;i++){
      const q=rows[i],won=i===rows.length-1&&r.hired
      check(firm(s,q.firm)&&['day','night'].includes(q.shift)&&r.level>=q.required&&
        [q.wage,q.minutes,q.back,q.score,q.skill,q.experience,q.punctuality,q.routeFit,q.cutoff,q.cutDays].every(whole)&&
        (q.applied===undefined||([q.applied,q.offered,q.takeHome].every(whole)&&q.applied>0&&q.offered>0&&
          (won||q.applied>q.offered)&&Number.isSafeInteger(q.preference)&&q.takeHome+q.preference>=q.score))&&
        q.rank===q.skill+q.experience+q.punctuality+q.routeFit&&(won?q.rank>=q.cutoff:q.rank<=q.cutoff)&&
        (!i||rows[i-1].score>=q.score),'申请意愿或录用结果不符')
    }
  }
}
