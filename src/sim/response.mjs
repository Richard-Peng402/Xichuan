// Response calls own the dispatch record and the reserved crew. Vehicle
// movement, queuing, diversions and fare collection use the ordinary network.
import {dayStart,dayIndex,clamp,chance,check,number,note,pushTail,person,project,household,firm,money,schedule} from './common.mjs'
import {responsePlan,conversion,equip} from './responsePlan.mjs'
import {serviceFactor} from './envelopes.mjs'
import {familyEntry} from './housing.mjs'
import {submit,raise} from './council.mjs'
import {available,operatingPayment} from './finance.mjs'
import {findRoute} from './network.mjs'
import {startTrip,estimate} from './traffic.mjs'

export const emergencyTypes={
  medical:{name:'急救',base:'综合医院',kind:'car',teams:3,fee:278,target:15},
  police:{name:'治安报案',base:'社区警务站',kind:'car',teams:3,fee:114,target:20},
  fire:{name:'火警',base:'消防站',kind:'truck',teams:2,fee:429,target:12}
}
export const responseStatus={out:'赶往现场',return:'转送入院',care:'住院观察',site:'现场处置',done:'已办结',missed:'未能完成'}
export const stationKind=p=>p.response==='hospital'?'medical':p.type==='safety'?(p.response==='fire'?'fire':'police'):''
const enable=s=>s.services.response??={at:s.now,count:0,history:[],active:{},calls:0,drills:0,served:0,onTime:0,spending:0}
export function finishResponse(s,p,w){
  const u=responsePlan[w.response]
  check(!p.response&&u?.type===p.type,'应急改造工程不符')
  equip(p,w.response)
  const f=firm(s,p.firm)
  // Only upgrade generated titles or known template labels. Names entered
  // by the player and renamed facilities keep their identity.
  const generated=/^社区(?:诊所|警务站) \d+$/.test(p.name)
  const template=['北门诊所','北岸诊所','松岭诊所','北门警务站'].includes(p.name)
  if((generated||template)&&!p.namedByPlayer&&!p.history.some(r=>r.text?.includes('改名为'))){
    const before=p.name
    p.name=generated?p.name.replace(/^社区(?:诊所|警务站)/,u.name):p.name.replace(/(?:诊所|警务站)$/,u.name)
    if(f?.name===before)f.name=p.name
  }
  if(f){f.max+=u.jobs;f.target+=u.jobs}
  if(w.response==='fire'){
    p.enrolled=p.capacity=0
    for(const h of s.families)if(h.safety===p.id)h.safety=0
  }
  enable(s)
  return '完成改造，已设为'+u.name+'。'
}
export function stationStatus(s,p){
  const kind=stationKind(p)
  if(!kind)return null
  const demand=emergencyTypes[kind],medical=kind==='medical'
  const budget=(medical?s.policy.health:s.policy.safety)*serviceFactor(s,p)/100
  const staff=firm(s,p.firm)?.workforce||0
  const factor=p.on?clamp(Math.min(staff*1.35,budget,s.funds.coverage),0,1):0
  const teams=Math.floor(factor*demand.teams),beds=medical?Math.floor(factor*16):0
  let busy=0,occupied=0
  for(const r of Object.values(s.services.response?.active||{})){
    if(r.station!==p.id)continue
    if(r.state!=='care')busy++
    if(medical&&!r.drill)occupied++
  }
  const problem=!p.on?p.issue||'设施停运':!teams?staff*1.35<1/demand.teams?'人员不足':'经费不足':
    busy>=teams?'出勤队伍全忙':medical&&occupied>=beds?'床位已满':''
  return {kind,staff,budget,teams,busy,beds,occupied,problem}
}
export function changeResponse(s,c){
  if(c.op==='enable')return enable(s)
  const p=project(s,c.id)
  check(p?.status==='open'&&!p.purchase,'请先选择已交付且未征收的设施')
  if(c.op==='equip'){
    const role=conversion(p),u=responsePlan[role]
    check(u&&!p.response&&!p.order&&!p.contract?.operation&&!p.motions.some(id=>s.motions[id-1]?.status==='queued'),'设施正在办理其他事项或不具备应急改造条件')
    const level=s.projects.some(v=>v.on&&v.response===role)?.6:1
    const m=submit(s,'upgrade',p.name+' · 改设'+u.name,{project:p.id,amount:u.amount,response:role,level},'规划者')
    m.study=u.description+' 设备运抵后施工 '+u.days+' 天，新增 '+u.jobs+' 个岗位。'
    p.motions.push(m.id)
    return m
  }
  check(c.op==='drill'&&Object.hasOwn(emergencyTypes,c.type),'请选择演练类型')
  check(s.services.response&&p.access&&p.type!=='monument','请先启用应急联动并选择临街建筑')
  check(!Object.values(s.services.response.active).some(r=>r.drill&&r.type===c.type),'同类演练仍在进行')
  return dispatch(s,{type:c.type,site:p.id,drill:true})
}
function pay(s,r,amount){
  const v=s.services.response
  const paid=operatingPayment(s,amount,r.drill?'应急演练':'应急出勤',emergencyTypes[r.type].name+' #'+r.id,{project:r.station})
  v.spending=money(v.spending+paid)
  r.fee=money(r.fee+paid)
}
function finish(s,r,success,message){
  const v=s.services.response
  r.state=success?'done':'missed';r.end=s.now;r.result=message
  if(success&&!r.drill){
    v.served++
    if(r.minutes<=emergencyTypes[r.type].target)v.onTime++
  }
  delete v.active[r.id]
  pushTail(v.history,r,96)
  if(!r.drill&&(!success||r.minutes>emergencyTypes[r.type].target))raise(s,'family',2,'公共安全事件未能及时响应。')
  note(s,r.drill?'演练':emergencyTypes[r.type].name,project(s,r.site).name+' · '+message,r.drill?0:!success&&r.type==='fire'?2:1,{project:r.site})
}
function consequence(s,r,success,reason=''){
  if(r.drill)return finish(s,r,success,success?'演练完成，未造成实际损失。':reason)
  const p=project(s,r.site),h=household(s,r.family),a=person(s,r.patient)
  const delay=success?Math.max(0,r.minutes-emergencyTypes[r.type].target):45
  let effect=''
  if(r.type==='medical'&&a){
    if(a.inCare===r.id)delete a.inCare
    if(a.alive&&a.local){
      const shift=success?Math.max(2,17-Math.floor(delay*.4)):-16
      a.health=money(clamp(a.health+shift,0,100))
      effect='发病前 '+r.before+' → 发病后 '+r.acute+' → '+(success?'出院 ':'未收治 ')+a.health
      pushTail(a.life,{at:s.now,text:success?'完成住院观察，'+effect:'急救未能完成，'+effect},28)
      const home=household(s,a.family)?.home
      if(home&&a.location===r.station&&!a.trip)schedule(s,s.now+2,'personDepart',{person:a.id,to:home,purpose:'return',deadline:0},5)
    }else effect='患者已离开本市或离世'
  }else if(r.type==='fire'){
    const points=Math.min(40,Math.round(3+delay*.56))
    const before=p.condition
    p.condition=Math.max(0,p.condition-points)
    effect='火损使完好率从 '+Math.round(before)+'% 降至 '+Math.round(p.condition)+'%'
    pushTail(p.history,{at:s.now,text:effect},120)
  }else if(h){
    const value=240+Math.floor(chance(r.id+s.initialSeed)*1520)
    const loss=success?Math.min(value,Math.round(delay*value/45)):value
    if(loss)familyEntry(s,h,-loss,'失窃损失',{project:p.id})
    h.stress=clamp(h.stress+(loss?7:1),0,100)
    effect=loss?'追回部分财物，家庭损失 '+loss+' 元':'及时追回财物，家庭未受财产损失'
    if(loss===value)effect='失窃尚未追回，家庭损失 '+loss+' 元'
    pushTail(h.discussion,{at:s.now,text:effect},26)
  }
  finish(s,r,success,(reason?reason+'。':'')+effect)
}
function dispatch(s,call){
  const v=s.services.response,t=emergencyTypes[call.type],site=project(s,call.site)
  const r={...call,id:++v.count,at:s.now,state:'out',station:0,fee:0,legs:[]}
  v.active[r.id]=r
  if(r.drill)v.drills++
  else v.calls++
  const patient=person(s,r.patient)
  if(patient){
    r.before=patient.health
    patient.health=money(Math.max(0,patient.health-20))
    r.acute=patient.health
  }
  let best=Infinity,why='没有'+t.base,ready=false
  for(const p of s.projects){
    if(p.status!=='open'||stationKind(p)!==r.type||p.id===r.site)continue
    const q=stationStatus(s,p)
    if(q.problem){if(!ready)why=t.base+' · '+q.problem;continue}
    ready=true
    const path=findRoute(s,p,site,t.kind)
    if(!path){why='道路中断，无法抵达';continue}
    const time=estimate(s,path,s.now,false).minutes
    if(time<best){best=time;r.station=p.id}
    else if(!Number.isFinite(time))why='没有可用船班'
  }
  if(!r.station||available(s).cash<t.fee){
    consequence(s,r,false,r.station?'出勤经费不足':why)
    return r
  }
  r.eta=best
  pay(s,r,t.fee)
  if(patient)patient.inCare=r.id
  startTrip(s,{kind:'response',from:r.station,to:r.site,mode:t.kind,purpose:'rescue',ref:{id:r.id}})
  return r
}
export function responseArrival(s,id,report){
  const r=s.services.response?.active[id]
  if(!r)return
  const station=project(s,r.station),a=person(s,r.patient)
  if(report.cost)pay(s,r,report.cost)
  r.legs.push({from:report.from,to:report.to,at:report.at,minutes:report.minutes,trip:report.id,road:[...new Set(report.steps.flatMap(q=>q.via||[]))]})
  if(!report.ok||!station?.on||stationKind(station)!==r.type)return consequence(s,r,false,report.why||'出勤设施已停运或改设')
  if(r.state==='out'){
    r.minutes=s.now-r.at
    if(a){
      if(!a.alive||!a.local||a.location!==r.site||a.trip)return consequence(s,r,false,'患者已不在原地')
      r.state='return'
      startTrip(s,{kind:'response',from:r.site,to:r.station,mode:'car',purpose:'transfer',ref:{id:r.id}})
      return
    }
    r.state='site'
    r.until=s.now+(r.drill?10:r.type==='fire'?36:21)
  }else{
    if(r.state!=='return'||!a?.local||!a.alive||a.trip)return consequence(s,r,false,'转送中断')
    r.state='care'
    a.location=r.station
    a.sickDays++
    r.until=s.now+(a.health<48?960:360)
  }
  schedule(s,r.until,'incident',{end:r.id},4)
}
// Scheduled alarms sample actual occupied premises at call time. An isolated
// random stream keeps a new emergency roll from changing migration or votes.
export function responseDay(s){
  if(!s.services.response){
    if(!s.projects.some(p=>p.status==='open'&&p.response))return
    enable(s)
  }
  if(!s.population)return
  const seed=s.initialSeed+dayIndex(s.now)*23719
  const volume=s.population
  const rates={medical:volume*.00021,police:volume*.00014,fire:volume*.000044}
  let serial=0
  for(const [type,rate] of Object.entries(rates)){
    const n=Math.floor(rate)+(chance(seed+serial++)<rate%1?1:0)
    for(let i=0;i<n;i++){
      const ticket=seed+(++serial)*1319
      const time=Math.max(s.now+1,dayStart(s.now)+350+Math.floor(1000*chance(ticket+54)))
      schedule(s,time,'incident',{type,ticket},4)
    }
  }
}
function chooseSubject(s,type,ticket){
  if(type==='fire'){
    const sites=s.projects.filter(p=>p.status==='open'&&p.access&&(p.sector||p.units)&&!p.purchase)
    if(!sites.length)return
    let risk=-1,site
    for(let i=0;i<4;i++){
      const p=sites[Math.floor(chance(ticket+i)*sites.length)]
      const score=100-p.condition+(p.type==='factory'?9:0)+(p.watered?0:12)
      if(score>risk){site=p.id;risk=score}
    }
    return {type,site}
  }
  let risk=-1,selected
  for(let i=0;i<32;i++){
    const h=s.families[Math.floor(chance(ticket+i)*s.families.length)]
    if(!h?.local||!h.home||project(s,h.home)?.status!=='open')continue
    if(type==='police'){
      if(!h.safety||i>2)return {type,site:h.home,family:h.id}
      selected={type,site:h.home,family:h.id}
      continue
    }
    for(const id of h.memberIds){
      const a=person(s,id)
      if(!a.alive||!a.local||a.inCare||a.age<6||a.trip||a.location!==h.home||a.outsideUntil||a.regional||a.guardian)continue
      const score=100-a.health+(a.age>65?11:0)+(h.clinic?0:8)
      if(score>risk){selected={type,site:h.home,family:h.id,patient:a.id};risk=score}
    }
    if(i>=4&&selected)break
  }
  return selected
}
export function incident(s,d){
  if(d.end){
    const r=s.services.response?.active[d.end]
    if(!r||s.now!==r.until)return
    const p=project(s,r.station)
    const on=p?.on&&stationKind(p)===r.type&&stationStatus(s,p).teams>0
    consequence(s,r,on,on?'':'设施停运或班组不足')
    return
  }
  const call=chooseSubject(s,d.type,d.ticket)
  if(call)return dispatch(s,call)
}
export function verifyResponse(s){
  const v=s.services.response
  for(const p of s.projects)if(p.response)check(responsePlan[p.response]?.type===p.type,'应急设施用途不符')
  for(const m of s.motions)if(m.data.response)check(m.type==='upgrade'&&responsePlan[m.data.response]?.type===project(s,m.data.project)?.type,'应急改造议案异常')
  for(const w of s.services.work)if(w.response)check(w.type==='upgrade'&&responsePlan[w.response]?.type===project(s,w.project)?.type,'应急工单异常')
  for(const e of s.queue)if(e.kind==='incident'){
    const d=e.data
    check(v&&(d.end?v.active[d.end]?.until===e.at:Object.hasOwn(emergencyTypes,d.type)&&Number.isSafeInteger(d.ticket)),'应急日程缺失')
  }
  if(!v)return
  const list=Object.values(v.active)
  check(v.calls+v.drills===v.count&&v.served<=v.calls&&v.onTime<=v.served&&v.spending>=0&&v.history.length<=96,'出勤统计异常')
  const seen=new Set()
  for(const r of [...list,...v.history]){
    const active=v.active[r.id]===r
    number(r.id,1,v.count,'出勤编号',true)
    check(!seen.has(r.id)&&Object.hasOwn(emergencyTypes,r.type)&&Object.hasOwn(responseStatus,r.state)&&
      project(s,r.site)?.access&&(!r.station||project(s,r.station)?.type===(r.type==='medical'?'clinic':'safety'))&&
      r.fee>=0&&r.at<=s.now&&Array.isArray(r.legs)&&r.legs.length<=2&&r.legs.every(l=>Array.isArray(l.road)),'出勤记录异常')
    seen.add(r.id)
    if(!active){check(r.end>=r.at&&r.end<=s.now,'未办结的出勤记录');continue}
    if(r.patient)check(person(s,r.patient)?.inCare===r.id,'患者住院记录异常')
    if(r.until)check(s.queue.some(e=>e.kind==='incident'&&e.data.end===r.id&&e.at===r.until),'缺少出勤结束日程')
    else check(Object.values(s.traffic.trips).some(t=>t.kind==='response'&&t.ref.id===r.id)||
      s.queue.some(e=>e.kind==='arrived'&&e.data.kind==='response'&&e.data.ref.id===r.id),'缺少出勤车辆')
  }
}
