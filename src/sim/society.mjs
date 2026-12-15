import {day,dayStart,dayIndex,calendar,clamp,money,tonnes,sum,project,firm,household,person,note,number,check,chance,schedule,pushTail,drain} from './common.mjs'
import {ambition,goals} from './lifePlans.mjs'
import {monthlyPension} from './pension.mjs'
import {familyEntry,valuation} from './housing.mjs'
import {address,graph,findRoute} from './network.mjs'

export const strata=['拮据','温饱','稳定','宽裕','富足']
export const levels=[2200,4500,8000,13500]
export const pastimes={stroll:'公园散步',exercise:'户外运动',snack:'茶点',lunch:'外出用餐',shopping:'休闲购物',soldOut:'未能消费'}
const band=value=>levels.reduce((i,threshold)=>i+Number(value>=threshold),0)
function achieved(s,a,h){
  switch(a.aim){
    case 'childhood':return h.home&&a.health>=80
    case 'study':return a.school&&a.schoolDays>=10||a.degree?.state==='graduated'
    case 'career':return a.skill>=3||a.job?.level>=2
    case 'home':return h.owner
    case 'family':return h.home&&a.job?.shift==='day'&&(!h.caregiver||h.care)
    case 'security':return h.debt===0&&h.cash>=120000
    case 'community':return a.contacts.length>=5&&a.lastOuting?.at>=s.now-60*day
    case 'health':return a.health>=80&&a.lastOuting?.at>=s.now-60*day
  }
}
function milestones(s,a,h,r,initial){
  const next=ambition(a,h)
  if(!initial&&a.aim&&!a.achieved&&achieved(s,a,h)){
    a.achieved=s.now
    a.happiness=clamp(a.happiness+3,0,100)
    pushTail(a.life,{at:s.now,text:'达成人生目标「'+goals[a.aim][0]+'」。'},28)
    r.met++
  }
  if(a.aim!==next){a.aim=next;a.aimSince=s.now;delete a.achieved}
  if(a.age<18&&a.originBand===undefined){
    a.originBand=h.statusBand;a.originFamily=h.id
  }
  if(a.age>=18&&a.originBand!==undefined&&a.originFamily!==h.id){
    r.grown++
    if(h.statusBand>a.originBand)r.gains++
    if(h.statusBand<a.originBand)r.losses++
  }
}
function fresh(){return {outings:0,paid:0,contacts:0,spent:0,missed:0}}
export function enableSociety(s){
  check(!s.society,'已启用居民生活')
  s.society={start:s.now,history:[],recent:[],period:fresh()}
  drain(socialMonth(s,true))
  note(s,'居民','开始记录家庭阶层与代际变化。市民根据人生目标调整择业、购房与休闲计划。')
}
// Per-household equivalent income. Only wages net of tax and regional
// pensions count, avoiding the double counting of loans or a sale of assets.
export function* socialMonth(s,initial=false){
  const v=s.society
  if(!v||!initial&&v.start===s.now)return
  const r={at:s.now,initial,counts:[0,0,0,0,0],higher:0,lower:0,met:0,grown:0,gains:0,losses:0,...v.period}
  const incomes=[]
  let i=0
  for(const h of s.families){
    if(++i%96===0)yield
    if(!h.local||!h.memberIds.length)continue
    const people=h.memberIds.map(id=>person(s,id)).filter(a=>a?.local&&a.alive)
    if(!people.length)continue
    const p=project(s,h.home)
    const tax=1-s.policy.incomeTax/100
    const income=initial?sum(people,a=>a.age>=65?monthlyPension(a):tax*(a.job?.wage||a.regional?.wage||0)):(h.earnedCents||0)/100
    h.earnedCents=0
    const net=h.cash+(h.owner&&p?valuation(s,p):0)-h.debt-(h.mortgage?.principal||0)-(h.mortgage?.unpaid||0)
    const eq=Math.sqrt(people.length)
    const disposable=Math.max(0,Math.round(income/eq))
    const index=Math.round(disposable+clamp(net*.002/eq,-1200,5400))
    h.equivalent=disposable;h.netAssets=Math.round(net);h.livingIndex=index
    incomes.push(disposable)
    const current=band(index)
    if(h.statusBand===undefined)h.statusBand=current
    else if(h.statusBand!==current&&h.trendBand===current){
      const was=h.statusBand
      h.statusBand=current
      if(was<current)r.higher++
      else r.lower++
      h.bandChange={at:s.now,was}
      pushTail(h.discussion,{at:s.now,text:'家庭连续两个月生活水平变化，从「'+strata[was]+'」进入「'+strata[current]+'」。'},26)
    }
    h.trendBand=current
    r.counts[h.statusBand]++
    for(const a of people)milestones(s,a,h,r,initial)
  }
  incomes.sort((a,b)=>a-b)
  const count=incomes.length,total=sum(incomes)
  r.median=count?Math.round((incomes[(count-1)>>1]+incomes[count>>1])/2):0
  r.gini=total?Math.round(1000*incomes.reduce((n,x,j)=>n+(2*j+1-count)*x,0)/(count*total))/1000:0
  pushTail(v.history,r,120)
  v.period=fresh()
}

const allowance=h=>Math.max(0,Math.min(120,(h.cash-Math.max(2600,h.rent*2))*.009))*(h.stress>44?.4:1)
function choices(s,home,sites){
  // Bound route work per residential address. Shortlist nearby sites on
  // the same walking and ferry network before comparing actual paths.
  if(sites.length>16){
    const g=graph(s),origin=g.nodes.get(address(home))
    if(!origin)return []
    const parks=[],shops=[]
    for(const p of sites){
      const node=g.nodes.get(address(p))
      if(node?.component!==origin.component)continue
      const distance=(origin.pos[0]-node.pos[0])**2+(origin.pos[1]-node.pos[1])**2
      if(distance>(78*42)**2)continue
      const list=p.type==='shop'?shops:parks
      let i=list.length
      while(i>0&&list[i-1].distance>distance)i--
      if(i<8){list.splice(i,0,{p,distance});if(list.length>8)list.pop()}
    }
    sites=[...shops,...parks].map(entry=>entry.p)
  }
  const options=[]
  for(const p of sites){
    const r=findRoute(s,home,p,'walk')
    if(!r)continue
    const minutes=r.minutes+(r.ferry?r.parts.filter(leg=>leg.mode==='ferry').length*(3+s.policy.ferryHeadway*.5):0)
    if(minutes<=42)options.push({p,minutes,fare:2*r.cost})
  }
  return options
}
function visitPlan(s,a,h,options,seed){
  const budget=allowance(h),active=a.aim==='health'||a.aim==='community'
  let best=null
  for(const {p,minutes,fare} of options){
    const cash=budget-fare
    const eating=p.type==='shop'
    const cost=eating?firm(s,p.firm).price*.001:0
    if(cost>cash)continue
    const draw=chance(seed+p.id*101)
    const score=draw*17+(eating?Math.min(10,cash/11):active?11:5)-minutes*.52
    if(best&&score<=best.score)continue
    const activity=eating?cash>=cost*3&&draw>.85?'shopping':cash>=cost*2&&draw>.42?'lunch':'snack':active?'exercise':'stroll'
    best={score,activity,to:p.id}
  }
  return best
}
export function* planOutings(s){
  if(!s.society)return
  const sites=s.projects.filter(p=>p.status==='open'&&p.on&&(p.type==='park'||p.type==='shop'&&!p.vacant&&firm(s,p.firm)?.day.day.effective>0))
  if(!sites.length)return
  const busy=new Set(s.queue.filter(e=>e.kind==='personDepart'||e.kind==='forumDepart').map(e=>e.data.person))
  const options=new Map(),work=calendar(s.now).work,base=dayStart(s.now)
  const seed=s.initialSeed+dayIndex(s.now)*7919
  let i=0
  for(const a of s.people){
    if(++i%512===0)yield
    if(!a.local||!a.alive||a.age<18||a.schedule?.release>base||a.trip||a.inCare||a.outsideUntil||a.regional?.stage==='waiting'||busy.has(a.id)||a.health<40)continue
    const key=seed+a.id*23
    if(chance(key)>(work?.17:.44)+(a.aim==='community'?.18:0))continue
    const h=household(s,a.family),home=project(s,h.home)
    if(!home?.on||a.location!==home.id||h.caregiver===a.id)continue
    const where=address(home)
    if(!options.has(where)){options.set(where,choices(s,home,sites));if(options.size%16===0)yield}
    const plan=visitPlan(s,a,h,options.get(where),key)
    if(!plan)continue
    schedule(s,base+670+Math.floor(chance(key+7)*95),'personDepart',
      {person:a.id,purpose:'leisure',activity:plan.activity,to:plan.to,from:h.home,deadline:0},5)
  }
}
function encounter(s,a,p,v){
  const prior=p.lastGuest
  p.lastGuest={id:a.id,at:s.now}
  if(!prior||s.now-prior.at>=40||prior.id===a.id)return 0
  const b=person(s,prior.id)
  if(!b?.alive||!b.local||b.location!==p.id||b.trip||a.family===b.family||a.contacts.includes(b.id))return 0
  pushTail(a.contacts,b.id,14)
  if(!b.contacts.includes(a.id))pushTail(b.contacts,a.id,14)
  v.contacts++
  return b.id
}
export function outingResult(s,a,h,d,report){
  const town=s.society,p=project(s,d.to)
  if(!town||!d.activity)return 78
  const v=town.period
  let activity=d.activity,bill=0,contact=0
  if(!p?.on||p.status!=='open')activity='soldOut'
  else if(p.type==='shop'){
    const f=firm(s,p.firm),amount=({snack:.001,lunch:.002,shopping:.003})[activity]
    const price=money((f?.price||0)*amount)
    if(!amount||!f||p.vacant||f.status!=='active'||!f.day.day.effective||!(f.stock.retail>=amount)||price>allowance(h)){
      activity='soldOut'
    }else{
      bill=price
      f.stock.retail=tonnes(f.stock.retail-amount)
      f.sold=tonnes(f.sold+amount)
      f.cash=money(f.cash+bill);f.month.revenue=money(f.month.revenue+bill)
      f.leisureSales=money((f.leisureSales||0)+bill)
      familyEntry(s,h,-bill,pastimes[activity],{person:a.id,shop:f.id,project:p.id,trip:report.id})
      v.paid++;v.spent=money(v.spent+bill)
    }
  }else a.health=clamp(a.health+(activity==='exercise'?2:1),0,100)
  if(activity==='soldOut')v.missed++
  else{
    v.outings++
    contact=encounter(s,a,p,v)
    p.dailyUsers++;p.lifetimeUsers++
    a.happiness=clamp(a.happiness+(contact?4:2),0,100)
    a.lastOuting={at:s.now,project:p.id,activity,bill,contact}
  }
  pushTail(town.recent,{person:a.id,trip:report.id,at:s.now,project:p.id,activity,bill,contact},60)
  return activity==='soldOut'?5:activity==='snack'?40:78
}

const validBand=i=>Number.isInteger(i)&&i>=0&&i<strata.length
const validTime=(s,t)=>Number.isSafeInteger(t)&&t>=s.society.start&&t<=s.now
const purchased=key=>key==='snack'||key==='lunch'||key==='shopping'
function validOuting(s,a,q){
  const site=project(s,q.project)
  return !!a&&!!site&&site.id===q.project&&validTime(s,q.at)&&Object.hasOwn(pastimes,q.activity)&&
    (q.contact===0||q.contact!==a.id&&person(s,q.contact)?.id===q.contact)&&
    (q.activity==='soldOut'?q.bill===0&&!q.contact:purchased(q.activity)?
      site.type==='shop'&&Number.isFinite(q.bill)&&q.bill>0&&q.bill<=120:site.type==='park'&&q.bill===0)
}
export function verifySociety(s){
  const v=s.society
  if(!v)return
  number(v.start,0,s.now,'居民生活起期',true)
  check(Array.isArray(v.history)&&v.history.length<=120&&v.history.length>0&&Array.isArray(v.recent)&&v.recent.length<=60,'居民生活记录异常')
  let previous=-1
  for(const r of v.history){
    check(validTime(s,r.at)&&r.at>previous&&(r.initial?r.at===v.start:r.at===calendar(r.at).start)&&
      Array.isArray(r.counts)&&r.counts.length===5&&r.gains+r.losses<=r.grown&&r.higher+r.lower<=sum(r.counts),'阶层变动记录异常')
    previous=r.at
    number(r.gini,0,1,'收入差距')
    for(const n of [...r.counts,r.higher,r.lower,r.met,r.gains,r.losses,r.grown,r.median])number(n,0,1e10,'收入分组',true)
  }
  for(const r of [...v.history,v.period]){
    for(const n of [r.paid,r.outings,r.contacts,r.missed])number(n,0,1e9,'休闲人次',true)
    check(r.paid<=r.outings&&r.contacts<=r.outings&&Number.isFinite(r.spent)&&r.spent>=0&&r.spent<=120*r.paid,'休闲结算异常')
  }
  for(const a of s.people){
    if(a.aim!==undefined)check(Object.hasOwn(goals,a.aim)&&validTime(s,a.aimSince)&&
      (a.achieved===undefined||validTime(s,a.achieved)&&a.achieved>=a.aimSince),'人生目标异常')
    if(a.originBand!==undefined)check(validBand(a.originBand)&&household(s,a.originFamily)?.id===a.originFamily,'代际记录异常')
    if(a.lastOuting)check(validOuting(s,a,a.lastOuting),'个人休闲记录异常')
  }
  for(const h of s.families){
    if(h.earnedCents!==undefined)check(Number.isSafeInteger(h.earnedCents),'家庭实收工资异常')
    if(h.statusBand!==undefined)check(validBand(h.statusBand)&&validBand(h.trendBand)&&Number.isSafeInteger(h.netAssets)&&
      Number.isSafeInteger(h.livingIndex)&&Number.isSafeInteger(h.equivalent)&&h.equivalent>=0&&band(h.livingIndex)===h.trendBand&&
      (!h.bandChange||validTime(s,h.bandChange.at)&&validBand(h.bandChange.was)),'家庭收入记录异常')
  }
  const trips=new Set()
  previous=-1
  for(const q of v.recent){
    const a=person(s,q.person)
    check(validOuting(s,a,q)&&a.id===q.person&&q.at>=previous&&!trips.has(q.trip),'休闲记录异常')
    number(q.trip,1,s.traffic.counter,'休闲行程',true)
    const report=a.journeys.find(t=>t.id===q.trip)
    check(report?report.purpose==='leisure'&&report.ok&&report.to===q.project&&report.at===q.at:
      a.journeys.length>=12&&a.journeys[0].at>=q.at,'休闲出行凭据异常')
    trips.add(q.trip);previous=q.at
  }
  for(const f of s.firms)if(f.leisureSales!==undefined)number(f.leisureSales,0,1e16,'休闲营业额')
}
