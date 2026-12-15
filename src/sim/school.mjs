import {edition} from './editions.mjs'
import {calendar,day,dayStart,check,firm,project,sum,clamp} from './common.mjs'

// A workday has registration at 08:20. Lessons start with the staff day
// shift. Lunch and travel time never enter the denominator.
export const registration=500
export const periods=[[510,700],[790,950]]
export const scheduled=sum(periods,([a,b])=>b-a)
export const graduationRate=.80
const bell=periods[0][0],dismissal=periods.at(-1)[1]
function minutes(a,b){
  let n=0
  for(const [from,to] of periods)n+=Math.max(0,Math.min(to,b)-Math.max(from,a))
  return n
}
export const seatIssue={stage:'附近学校未开设对应学段',home:'尚未安顿住所',missing:'尚无已交付学校',offline:'没有开门的学校',far:'步行网络 50 分钟内无学校',full:'可达学校缺少同户学位'}
export function openRoll(s,p){
  if(!calendar(s.now).work)return
  p.bell={at:dayStart(s.now),capacity:p.capacity,outages:[]}
  schoolStatus(s,p)
}
// A school needs its building, utilities and at least one member of staff
// on site. Track transitions once per school, not once per child per frame.
export function schoolStatus(s,p){
  const b=p?.bell
  if(!b||b.at!==dayStart(s.now)||s.now>=b.at+dismissal)return
  const staff=firm(s,p.firm)?.day?.day
  const reason=p.status!=='open'?'学校已拆除':!p.on?p.issue||'校舍停用':
    staff?.arrived||staff?.lateArrived?'':'等待教职员到校'
  const now=Math.max(bell,s.now-b.at),last=b.outages.at(-1)
  if(last&&last.end===undefined){
    if(reason===last.reason)return
    if(now<=last.start)b.outages.pop()
    else last.end=now
  }
  if(reason)b.outages.push({start:now,reason})
}
export function updateRoll(s,f){
  if(f?.service){
    const p=project(s,f.project)
    if(p?.bell)schoolStatus(s,p)
  }
}
export function rollCall(s,a,school,issue=''){
  const at=dayStart(s.now)
  if(a.studies?.recent.at===at||!calendar(at).work)return
  const r=a.studies??={since:at,years:[],transfers:0,lastSchool:0}
  r.recent={at,school,issue}
  if(project(s,school)?.campus==='trade')r.recent.trade=true
  const old=r.lastSchool
  if(school)r.lastSchool=school
  if(school&&old&&old!==school){
    r.transfers++
    return old
  }
}
export function registerArrival(s,a,r){
  const v=a.degree?.state==='active'?a.degree.recent:a.studies?.recent
  if(!v||v.at!==dayStart(s.now)||v.school!==r.to||v.done||v.trip||r.start<v.at)return
  v.trip=r.id
  if(r.ok)v.arrived=s.now
  else v.failed=r.why||'行程中断'
}
export function interruption(b,now){
  return (b?.outages||[]).map(o=>{
    const end=o.end??clamp(now-b.at,o.start,dismissal)
    return {...o,end,lost:minutes(o.start,end),ongoing:o.end===undefined&&end<dismissal}
  }).filter(o=>o.lost||o.ongoing&&b.at+o.start<=now)
}
// Four disjoint sources of lost time. A late pupil does not lose the same
// lesson twice during a blackout. The pupil stays under supervision until
// the usual trip home if the school is temporarily unable to teach.
export function lesson(s,v){
  if(v.done)return v
  const t=clamp(s.now-v.at,0,dismissal)
  const planned=minutes(0,t)
  const late=v.arrived?Math.max(0,v.arrived-v.at-registration):0
  const start=v.arrived?v.arrived-v.at:t
  const travel=v.school?minutes(0,Math.min(start,t)):0
  let shut=0,reason=''
  const b=project(s,v.school)?.bell
  if(start<t&&b?.at===v.at)for(const o of b.outages){
    const lost=minutes(Math.max(o.start,start),Math.min(o.end??t,t))
    shut+=lost
    if(lost&&!reason)reason=o.reason
  }
  const taught=v.school?planned-travel-shut:0
  return {...v,late,shut,taught,planned,travel,reason}
}
function emptyTerm(year){
  return {year,days:0,unplaced:0,absent:0,late:0,partial:0,taught:0,travel:0,shut:0}
}
export function closeRoll(s,a){
  const r=a.studies,v=r?.recent
  if(!v||v.done||v.at!==dayStart(s.now)||s.now<v.at+dismissal)return
  const date=calendar(v.at)
  let y=r.years.at(-1)
  if(!y||y.year!==date.year)r.years.push(y=emptyTerm(date.year))
  const q=lesson(s,v)
  y.days++
  if(!v.school)y.unplaced++
  else if(!v.arrived)y.absent++
  else if(q.taught<scheduled)y.partial++
  if(q.late)y.late++
  y.taught+=q.taught
  y.travel+=q.travel
  y.shut+=q.shut
  if(v.trade)r.tradeMinutes=(r.tradeMinutes||0)+q.taught
  r.recent={...q,done:true}
}
export function assessment(r,asOf){
  const year=calendar(asOf).year
  const years=r.years.filter(y=>y.year>=year-2&&y.year<=year)
  const days=sum(years,y=>y.days),taught=sum(years,y=>y.taught)
  const rate=days?taught/(days*scheduled):null
  return {year,days,taught,rate,pass:days>0&&rate>=graduationRate}
}
export function graduate(s,a){
  const r=a.studies
  const v=r&&assessment(r,s.now)
  // Legacy saves may reach a birthday before their first recorded school day.
  const pass=v?.days?v.pass:!!(a.schoolDays||a.school)
  const trade=pass&&(r?.tradeMinutes||0)>=scheduled*400
  a.education=trade?'中职':pass?'高中':'基础教育'
  a.skill=trade?2:pass?1:0
  a.school=0
  if(v?.days)r.outcome={at:s.now,days:v.days,taught:v.taught,pass,...(trade?{trade:true}:{})}
  return '结束学龄阶段'+(v?.days?'，近三年在本市完成 '+Math.round(v.rate*1000)/10+'% 课时':'')+'，以'+a.education+'学历进入就业市场。'
}
export function verifySchools(s){
  const valid=n=>Number.isSafeInteger(n)&&n>=0
  const school=id=>valid(id)&&project(s,id)?.type==='school'
  const error='学业记录和课时不一致'
  for(const p of s.projects)if(p.bell){
    const b=p.bell
    check((p.type==='school'||p.type==='venue'&&edition(p.edition)?.use==='college')&&valid(b.at)&&b.at%day===0&&b.at<=s.now&&calendar(b.at).work&&
      valid(b.capacity)&&Array.isArray(b.outages)&&b.outages.length<=dismissal-bell,error)
    let end=bell
    for(const o of b.outages){
      check(o&&valid(o.start)&&o.start>=end&&o.start<dismissal&&typeof o.reason==='string'&&
        (o.end===undefined||valid(o.end)&&o.end<=dismissal&&o.end>o.start&&b.at+o.end<=s.now),error)
      end=o.end??dismissal
    }
  }
  for(const a of s.people){
    const r=a.studies
    if(!r)continue
    const v=r.recent
    check(v&&valid(r.since)&&r.since%day===0&&valid(v.at)&&v.at%day===0&&v.at>=r.since&&v.at<=s.now&&calendar(v.at).work&&
      valid(r.transfers)&&(!r.lastSchool? r.lastSchool===0:school(r.lastSchool))&&
      (v.school===0?Object.hasOwn(seatIssue,v.issue):school(v.school)&&v.school===r.lastSchool&&v.issue==='')&&
      (v.trip===undefined||valid(v.trip)&&v.trip<=s.traffic.counter)&&
      (v.arrived===undefined||valid(v.arrived)&&v.arrived>=v.at&&v.arrived<=s.now&&v.trip&&!v.failed)&&
      (!v.failed||typeof v.failed==='string'&&v.trip)&&Array.isArray(r.years)&&r.years.length<=14,error)
    let prior=calendar(r.since).year-1
    for(const y of r.years){
      check(y&&Object.keys(emptyTerm(0)).every(k=>valid(y[k]))&&y.year>prior&&y.year<=calendar(v.at).year&&
        y.days>0&&y.days<=262&&y.late<=y.days-y.unplaced-y.absent&&y.partial<=y.days-y.unplaced-y.absent&&
        y.taught+y.travel+y.shut===(y.days-y.unplaced)*scheduled&&y.travel>=y.absent*scheduled,error)
      prior=y.year
    }
    if(v.done){
      check(v.done===true&&v.at+dismissal<=s.now&&prior===calendar(v.at).year&&typeof v.reason==='string'&&
        [v.taught,v.shut,v.late,v.travel].every(valid)&&v.planned===scheduled&&
        v.taught+v.travel+v.shut===(v.school?scheduled:0)&&v.late===(v.arrived?Math.max(0,v.arrived-v.at-registration):0),error)
    }
    if(r.tradeMinutes!==undefined)check(valid(r.tradeMinutes)&&r.tradeMinutes<=sum(r.years,y=>y.taught),error)
    if(r.outcome){
      const o=r.outcome,q=assessment(r,o.at)
      check(a.age>=18&&valid(o.at)&&o.at<=s.now&&o.at>=v.at&&q.days===o.days&&q.taught===o.taught&&q.pass===o.pass&&!!o.trade===(o.pass&&(r.tradeMinutes||0)>=scheduled*400)&&(a.degree?.previous??a.education)===(o.trade?'中职':o.pass?'高中':'基础教育'),error)
    }
  }
}

// Preview the class timetable only. Future enrolment and overlap with a
// power failure or late arrivals are only known when a school day closes.
export function schoolWindow(p,at,end){
  let days=0,lost=0
  for(let base=dayStart(at);base<end;base+=day)if(calendar(base).work){
    const n=minutes(at-base,end-base)
    if(n){days++;lost+=n}
  }
  return {days,lost,pupils:p.enrolled||0}
}
