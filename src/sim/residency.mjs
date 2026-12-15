// A high stress level opens a household decision. It is possible to recover
// while weighing an exit, without erasing the history of the discussion.
import {avg,check,clamp,day,dayIndex,person,project,money,pushTail} from './common.mjs'

export const exitReason={
  income:'支出长期超过收入',power:'用水用电或住宅服务中断',route:'住所失去对外交通',
  work:'家中没有稳定岗位',care:'没有可用的日托名额',housing:'未找到负担得起的住房',
  space:'常住名额不足',kin:'由城外亲属照护',strain:'家庭生活负担过重'
}
const preference={'稳健':11,'进取':0,'独立':3,'顾家':9}
const talk=(s,h,text)=>pushTail(h.discussion,{at:s.now,text},26)
const working=a=>a.local&&a.alive&&a.age>=18&&a.age<65
const hasWork=a=>a.job||a.regional&&a.regional.stage!=='missed'
function hardship(h,home,adults,kids){
  if(h.cash<0)return 'income'
  if(!home)return 'housing'
  if(!home.connected)return 'route'
  if(!home.on)return 'power'
  if(adults.some(working)&&!adults.some(a=>working(a)&&hasWork(a)))return 'work'
  if(kids.some(a=>a.age<6)&&!h.care)return 'care'
  return ''
}
function openReview(s,h,adults,kids,issue){
  // Estimate the number of days without fresh earnings. No speculative
  // proceeds from selling the present home enter the decision.
  const rent=h.owner?h.mortgage?.instalment||0:h.rent
  const daily=money(Math.max(1,rent/30+3.6*(kids.length+adults.length)+(h.basket?h.basket.local+h.basket.external:29*(kids.length+adults.length))))
  const reserves=Math.min(3650,Math.floor(Math.max(0,h.cash-h.arrears)/daily))
  const tenure=Math.min(16,Math.floor((s.now-h.at)/(140*day)))
  const school=kids.some(a=>a.school)
  const budget=Math.round(1.55*Math.sqrt(Math.min(800,reserves)))
  const family=(school?12:0)+(h.owner?15:0)+tenure
  const opinions=adults.map(a=>{
    const localTies=Math.min(8,(a.contacts||[]).filter(id=>person(s,id)?.local).length)
    const income=hasWork(a)?15:0
    const temperament=preference[a.temper]||0
    const days=clamp(7+budget+family+localTies+income+temperament,7,120)
    return {id:a.id,days,localTies,income,temperament}
  })
  const wait=Math.round(avg(opinions,v=>v.days,7))
  h.review={at:s.now,issue,reason:issue,stage:'pending',until:s.now+wait*day,opinions,
    reserves,daily,tenure,school,owner:h.owner,budget,calm:0,pressure:h.stress,cash:h.cash}
  talk(s,h,exitReason[issue]+'。家人决定再观察 '+wait+' 天，同时比较市内外的生活条件。')
}
export function settleReview(s,h,stage){
  const r=h.review
  if(r?.stage!=='pending')return
  r.stage=stage;r.end=s.now
  if(stage==='stay')talk(s,h,'家庭决定留下，暂时不再寻找异地住所。')
}
export function exitDecision(s,h){
  if(!h.local)return ''
  if(h.cash< -14500)return 'income'
  // A compulsory relocation already has a separate 21-day housing search.
  if(!h.home||h.stress<72&&h.review?.stage!=='pending')return ''
  const members=h.memberIds.map(id=>person(s,id)).filter(a=>a?.local&&a.alive)
  const adults=members.filter(a=>a.age>=18),kids=members.filter(a=>a.age<18)
  if(!adults.length)return ''
  const issue=hardship(h,project(s,h.home),adults,kids)
  if(h.review?.stage!=='pending'){
    if(!issue)return ''
    openReview(s,h,adults,kids,issue)
  }
  const r=h.review
  r.reason=issue;r.calm=issue?0:r.calm+1
  if(h.stress<55||r.calm>=7){settleReview(s,h,'stay');return ''}
  if(issue&&s.now>=r.until&&h.stress>=91)return issue
  return ''
}
export function departure(s,h,reason){
  settleReview(s,h,'left')
  const residents=h.memberIds.map(id=>person(s,id)).filter(a=>a.local&&a.alive)
  h.exit={reason,count:residents.length,cash:h.cash,stress:h.stress,home:h.home,tenure:dayIndex(s.now-h.at)}
}
const validReason=k=>Object.hasOwn(exitReason,k)
export function verifyReview(s,h){
  const r=h.review
  if(r){
    check(Number.isSafeInteger(r.at)&&r.at>=h.at&&r.at<=s.now&&Number.isSafeInteger(r.until)&&
      validReason(r.issue)&&(r.reason===''||validReason(r.reason))&&['pending','stay','left','ended'].includes(r.stage)&&
      (r.stage==='pending'?h.local&&!r.end:Number.isSafeInteger(r.end)&&r.end>=r.at&&r.end<=s.now)&&
      Number.isSafeInteger(r.calm)&&r.calm>=0&&r.calm<=7&&Number.isFinite(r.daily)&&r.daily>0&&
      Number.isSafeInteger(r.reserves)&&r.reserves>=0&&r.reserves<=3650&&Array.isArray(r.opinions)&&r.opinions.length>0,
      '家庭去留商议异常')
    const seen=new Set()
    for(const v of r.opinions){
      check(person(s,v.id)?.id===v.id&&!seen.has(v.id)&&Number.isSafeInteger(v.days)&&v.days>=7&&v.days<=120,'家庭成员去留意见异常')
      seen.add(v.id)
    }
    check(r.until===r.at+day*Math.round(avg(r.opinions,v=>v.days)),'家庭复议日期异常')
  }
  if(h.exit)check(!h.local&&h.departed&&validReason(h.exit.reason)&&Number.isSafeInteger(h.exit.count)&&h.exit.count>0&&
    h.exit.count<=h.memberIds.length&&Number.isFinite(h.exit.cash)&&h.exit.stress>=0&&h.exit.stress<=100,'迁出理由或人数异常')
}
