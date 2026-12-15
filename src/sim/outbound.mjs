import {wageCredit} from './pension.mjs'
import {settleExposure} from './downtime.mjs'
// The urban leg uses ordinary passenger trips. Beyond the boundary there is
// one finite labour market. Its shifts and wages are individual contracts,
// without instantiating a second city or its resident households.
import {day,dayIndex,dayStart,calendar,clamp,person,household,project,firm,check,schedule,money,pushTail,chance,sum,drain} from './common.mjs'
import {serviceable} from './network.mjs'
import {installed} from './upgrades.mjs'
import {familyEntry} from './housing.mjs'
import {revenue} from './finance.mjs'

export const throughTime=34
export const returnMinutes=2*throughTime+8*60+45
export const regionalFare=18
const headway=4,first=410,coachSize=48
const local=a=>a?.local&&a.alive
const eligible=a=>local(a)&&a.age>=18&&a.age<65&&!a.job&&a.degree?.state!=='active'
const record=(s,a,text)=>{
  pushTail(a.life,{at:s.now,text},28)
  pushTail(household(s,a.family).discussion,{at:s.now,text:a.name+' · '+text},26)
}
export function endOutsideJob(s,a,why){
  if(!a.regional||a.outsideUntil)return
  record(s,a,'结束市外工作。'+why)
  delete a.regional
}
export function outsidePositions(s){
  const demand=clamp((s.market.heat-.31)/.73,.28,1.23)
  return Math.floor((110+Math.min(5400,s.population*.55))*demand)
}
export function commuterSeats(s,p){
  if(!p.upgrade||!serviceable(p))return 0
  const staff=firm(s,p.firm)?.workforce??0
  return Math.floor(installed(p)*clamp(Math.min(staff*1.18,s.funds.coverage),0,1)/coachSize)*coachSize
}
export function currentDispatch(s,id){
  return s.outbound?.hubs.find(q=>q.id===id)
}
function newHub(s,p){
  const seats=commuterSeats(s,p),runs=[]
  for(let i=0;i<seats/coachSize;i++){
    const at=dayStart(s.now)+first+i*headway
    if(at>=s.now+12)runs.push({at,seats:coachSize,booked:0,boarded:0,departed:false})
  }
  return {id:p.id,seats:runs.length*coachSize,runs,booked:0,boarded:0,missed:0,paid:0,wages:0,tax:0,fees:0}
}
function vacancy(s,a){
  const band=Math.min(2,Math.floor(a.skill))
  return {name:['区域配送','区域加工','区域商务'][band],
    wage:Math.round([5580,6520,7910][band]*clamp(.66+.34*s.market.heat,.84,1.15))}
}
const freeSeat=(table,j)=>{
  for(let i=0;i<table.length;i++){
    const r=table[(j+i)%table.length]
    if(r.booked<r.seats)return r
  }
}
function choose(s,a,h,tables,travel,offer){
  const home=project(s,h.home)
  if(!serviceable(home))return
  let best
  for(const {hub} of tables){
    if(hub.booked>=hub.seats)continue
    const p=project(s,hub.id)
    const j=Math.floor(chance(37*a.id+47*hub.id)*hub.runs.length)
    const run=freeSeat(hub.runs,j)
    if(!run)continue
    // Forecast the feeder at its actual departure minute. A transfer can
    // miss a pulse by a single minute. Back up to an earlier service, then
    // retain a personal margin learnt from previous real arrivals.
    const slack=7+a.id%7+(a.transferMargin||0)
    let out=travel(s,home,p,a,run.at-25)
    if(!out)continue
    let leave=Math.max(s.now,run.at-out.minutes-slack)
    for(let tries=0;tries<4;tries++){
      out=travel(s,home,p,a,leave)
      if(!out||leave+out.minutes<=run.at-slack||leave===s.now||tries===3)break
      leave=Math.max(s.now,run.at-out.minutes-slack-2)
    }
    const back=travel(s,p,home,a,run.at+returnMinutes)
    if(!out||!back||out.minutes+back.minutes>130||leave+out.minutes>run.at-2)continue
    const time=throughTime*2+out.minutes+back.minutes
    const fare=money(out.cost+back.cost+regionalFare)
    if(h.cash+Math.max(0,15000-h.debt)<fare)continue
    const net=money(offer.wage*(1-s.policy.incomeTax/100)-fare*22)
    const score=net-time*a.value*22+(a.regional?.hub===p.id?380:0)
    if(score<1800||best&&best.score>=score)continue
    best={hub,run,score,net,fare,minutes:out.minutes,back:back.minutes,leave}
  }
  return best
}
export function planOutbound(s,travel){
  return drain(planOutboundChunks(s,travel))
}
export function* planOutboundChunks(s,travel){
  let batch=0
  const sites=s.projects.filter(p=>p.type==='depot'&&p.upgrade&&p.status==='open')
  if(!sites.length&&!s.outbound)return
  const month=s.outbound??={days:[],hubs:[]}
  const at=dayStart(s.now),d=calendar(at),tables=sites.map(p=>({hub:newHub(s,p),batches:new Map()}))
  month.hubs=tables.map(t=>t.hub)
  const today={at,work:d.work,openings:outsidePositions(s),capacity:sum(month.hubs,x=>x.seats),
    eligible:0,booked:0,boarded:0,missed:0,paid:0,fees:0,wages:0,tax:0,unfilled:0,care:0}
  pushTail(month.days,today,31)
  const applicants=[]
  for(const a of s.people){
    if(++batch%384===0)yield
    if(a.outsideUntil)continue
    if(!eligible(a)){
      if(a.regional)endOutsideJob(s,a,a.job?'转到本地单位。':'不再参与招聘。')
      continue
    }
    const h=household(s,a.family)
    if(!h?.home||h.caregiver===a.id){
      if(h?.caregiver===a.id)today.care++
      endOutsideJob(s,a,'需要留在市内照看家庭。')
      continue
    }
    if(d.work&&a.health<32){
      a.sickDays++;a.health=clamp(a.health+5,0,100)
      if(h.clinic)schedule(s,at+545+a.id%100,'personDepart',{person:a.id,purpose:'clinic',to:h.clinic,deadline:0},5)
      endOutsideJob(s,a,'身体不适，暂停跨城通勤。')
      a.jobReason='因病休息'
      today.sick=(today.sick||0)+1
      continue
    }
    // A poor attendance record reduces priority. The seeded tie-break
    // rotates among equally qualified applicants without consuming RNG.
    const score=(a.regional?35:0)+Math.min(4,a.skill)*3-Math.min(24,(a.regional?.misses||0)*5)+
      Math.min(12,a.workDays*.08)+chance(1627*a.id+dayIndex(at)*137)*10
    applicants.push({a,h,score})
  }
  today.eligible=applicants.length
  // Do not assign an empty coach to every possible departure. Concentrate
  // light demand near 07:50 while preserving the same installed seat limit.
  const load=Math.min(today.openings,today.eligible)
  if(load>0&&load<today.capacity)for(const {hub} of tables){
    const size=Math.ceil(load/coachSize)
    const start=Math.floor((hub.runs.length-size+1)/2)
    if(size<hub.runs.length)hub.runs=hub.runs.slice(start,start+size)
    hub.seats=hub.runs.length*coachSize
  }
  if(!load)for(const {hub} of tables){hub.runs=[];hub.seats=0}
  today.scheduled=sum(month.hubs,h=>h.seats)
  applicants.sort((a,b)=>b.score-a.score||a.a.id-b.a.id)
  const index=new Map(tables.map(t=>[t.hub.id,t]))
  for(const {a,h} of applicants){
    if(++batch%64===0)yield
    const offer=vacancy(s,a)
    const full=today.booked>=Math.min(today.capacity,today.openings)
    const option=full?null:choose(s,a,h,tables,travel,offer)
    if(!option){
      const why=full?(today.capacity<=today.openings?'跨城班车运力已用完。':'区域本轮招聘已满。'):'没有合算且可往返的跨城班次。'
      endOutsideJob(s,a,why);a.jobReason=why
      continue
    }
    const {hub,run,minutes,back,net,fare,leave}=option
    const previous=a.regional
    if(previous?.hub!==hub.id)record(s,a,'接受'+offer.name+'岗位，经'+project(s,hub.id).name+'跨城，月薪 '+offer.wage+' 元。')
    a.regional={name:offer.name,wage:offer.wage,at:previous?.at??s.now,hub:hub.id,minutes,back,net,fare,leave,margin:a.transferMargin||0,
      worked:previous?.worked||0,misses:previous?.misses||0,depart:run.at,due:run.at+returnMinutes,stage:d.work?'waiting':'off'}
    a.jobReason=''
    if(s.stats.jobseekers)s.stats.jobseekers--
    run.booked++;hub.booked++;today.booked++
    if(!d.work)continue
    const batches=index.get(hub.id).batches
    if(!batches.has(run.at))batches.set(run.at,[])
    batches.get(run.at).push(a.id)
    schedule(s,leave,'personDepart',{person:a.id,purpose:'connector',to:hub.id,deadline:run.at-2,depart:run.at},5)
  }
  today.unfilled=today.eligible-today.booked
  for(const {hub,batches} of tables)for(const [at,riders] of batches){
    schedule(s,at,'coachOut',{hub:hub.id,riders},8)
  }
  s.stats.outboundJobs=today.booked
}


function goHome(s,a,coach=0){
  const h=household(s,a.family)
  if(local(a)&&!a.trip&&h?.home&&a.location!==h.home)
    schedule(s,s.now+2,'personDepart',{person:a.id,purpose:'return',to:h.home,deadline:0,...(coach?{coach}:{})},5)
}
export function reachCoach(s,a,d,r){
  const job=a.regional
  if(!job||job.depart!==d.depart){
    if(r.ok)goHome(s,a)
    return
  }
  job.arrival=s.now
  job.feeder=r.id;job.outCost=r.cost
  if(r.ok){
    const diff=s.now+2-job.depart
    a.transferMargin=clamp(job.margin+(diff>0?3+Math.ceil(.77*diff):diff< -13?-2:diff> -3?2:0),0,38)
  }
  if(job.stage==='missed'){
    if(r.ok){
      job.problem='换乘迟到 '+Math.max(0,s.now+2-job.depart)+' 分钟'+(r.denied?'，接驳中遇满载':'')
      goHome(s,a)
    }
    return
  }
  if(r.ok)job.stage='gate'
  else job.problem=r.why
}
export function departCoach(s,data){
  const hub=currentDispatch(s,data.hub),today=s.outbound.days.at(-1)
  const run=hub?.runs.find(r=>r.at===s.now)
  check(run&&!run.departed&&data.riders.length===run.booked,'跨城班次与预约人数不符')
  const site=project(s,hub.id),ready=serviceable(site)
  const aboard=[]
  run.departed=true
  for(const id of data.riders){
    const a=person(s,id),job=a?.regional
    const valid=eligible(a)&&job?.depart===run.at&&job.hub===hub.id
    if(!valid||!ready||a.trip||a.location!==hub.id||job.stage!=='gate'||job.arrival>run.at-2){
      today.missed++;hub.missed++
      if(!valid){
        if(job?.hub===hub.id&&job.depart===run.at)endOutsideJob(s,a,'已退出本次招聘。')
        continue
      }
      job.stage='missed';job.misses++
      job.problem=ready?job.problem||'未能在发车前 2 分钟完成换乘':'通勤月台停用'
      settleExposure(s,a,false)
      a.reason=job.problem;a.happiness=Math.max(0,a.happiness-3)
      if(job.misses===1||job.misses%5===0)record(s,a,job.problem+'，未领到当日跨城工资。')
      goHome(s,a)
      continue
    }
    run.boarded++;today.boarded++;hub.boarded++
    settleExposure(s,a,true)
    job.stage='outside'
    a.outsideUntil=job.due
    a.location=0
    a.totalFare=money((a.totalFare||0)+regionalFare)
    s.stats.travelFees=money(s.stats.travelFees+regionalFare)
    familyEntry(s,household(s,a.family),-regionalFare,'跨城往返票',{person:a.id,project:hub.id})
    today.fees+=regionalFare;hub.fees+=regionalFare
    aboard.push(a.id)
  }
  s.stats.outbound=today.boarded
  s.stats.coachMiss=today.missed
  if(aboard.length)schedule(s,s.now+returnMinutes,'coachBack',{hub:hub.id,riders:aboard},4)
}
export function returnCoach(s,data){
  const site=project(s,data.hub),hub=currentDispatch(s,data.hub),today=s.outbound.days.at(-1)
  // A coach already away can still drop people at a closed gate. If the
  // site was demolished in the meantime, use a surviving regional depot.
  const gate=site.status==='open'?site:s.projects.find(p=>p.type==='depot'&&p.status==='open')
  const delayed=[]
  for(const id of data.riders){
    const a=person(s,id),job=a?.regional
    if(!job||!a.outsideUntil||job.hub!==data.hub)continue
    if(job.stage==='outside'){
      const h=household(s,a.family)
      const wage=money(job.wage/21.75),tax=money(wage*s.policy.incomeTax/100)
      wageCredit(s,a,wage,true)
      familyEntry(s,h,wage,'区域市场工资',{person:id,project:site.id})
      familyEntry(s,h,-tax,'工资税',{person:id})
      revenue(s,tax,'工资税',a.name+' · 区域就业',{person:id})
      for(const ledger of [hub,today]){
        ledger.wages=money(ledger.wages+wage)
        ledger.tax=money(ledger.tax+tax);ledger.paid++
      }
      job.worked++;a.workDays++
      a.coachPay={at:s.now,hub:site.id,depart:job.depart,wage,tax,ticket:regionalFare,net:money(wage-tax-regionalFare),feeder:job.feeder,outCost:job.outCost}
      job.stage='due'
      if(job.worked%110===0&&a.skill<4){
        a.skill++;a.learning++
        record(s,a,'完成跨城岗位实习，技能提升至 '+a.skill+' 级。')
      }
    }
    if(!gate&&local(a)){
      a.outsideUntil=s.now+60;delayed.push(id)
      a.reason='原货站已清场，等待其他货站接驳'
      continue
    }
    delete a.outsideUntil
    job.stage='homeward'
    if(!local(a)){delete a.regional;continue}
    if(a.age>=65)endOutsideJob(s,a,'退休。')
    a.location=gate.id
    a.reason=''
    goHome(s,a,job.depart)
  }
  if(delayed.length)schedule(s,s.now+60,'coachBack',{hub:data.hub,riders:delayed},4)
}


export function verifyOutbound(s){
  const ledger=s.outbound
  if(!ledger){
    check(!s.people.some(a=>a.regional||a.outsideUntil)&&!s.queue.some(e=>e.kind==='coachOut'||e.kind==='coachBack'),'缺少跨城班次')
    return
  }
  const integer=x=>Number.isSafeInteger(x)&&x>=0
  const balance=x=>Number.isFinite(x)&&x>=0
  const depot=id=>project(s,id)?.type==='depot'
  check(Array.isArray(ledger.days)&&ledger.days.length>0&&ledger.days.length<=31,'区域用工记录不完整')
  let previous=-1
  for(const d of ledger.days){
    check(integer(d.at)&&d.at>previous&&d.at<=s.now&&dayStart(d.at)===d.at&&
      [d.eligible,d.booked,d.openings,d.capacity,d.boarded,d.paid,d.missed,d.unfilled].every(integer)&&
      d.booked<=Math.min(d.capacity,d.openings)&&d.paid<=d.boarded&&d.missed+d.boarded<=d.booked&&
      d.booked+d.unfilled===d.eligible&&d.fees===d.boarded*regionalFare&&
      balance(d.wages)&&balance(d.tax)&&d.wages>=d.tax,'跨城工资或席位记录有误')
    previous=d.at
  }
  const current=ledger.days.at(-1)
  check(current.scheduled==null||current.scheduled===sum(ledger.hubs,x=>x.seats),'发班容量异常')
  const depots=new Set(),openRuns=new Set()
  for(const hub of ledger.hubs){
    check(depot(hub.id)&&!depots.has(hub.id)&&hub.seats===hub.runs.length*coachSize&&
      hub.seats<=installed(project(s,hub.id))&&sum(hub.runs,r=>r.booked)===hub.booked&&
      sum(hub.runs,r=>r.boarded)===hub.boarded&&hub.paid<=hub.boarded,'货站月台容量不符')
    depots.add(hub.id)
    let t=0
    for(const r of hub.runs){
      check(integer(r.at)&&r.at>t&&dayStart(r.at)===current.at&&r.seats===coachSize&&integer(r.booked)&&
        integer(r.boarded)&&r.booked<=r.seats&&r.boarded<=r.booked&&(!r.boarded||r.departed)&&
        (r.departed?current.work&&r.at<=s.now:!current.work||!r.booked||r.at>=s.now),'跨城预约异常')
      if(current.work&&r.booked&&!r.departed)openRuns.add(r)
      t=r.at
    }
  }
  for(const key of ['booked','missed','boarded','paid','wages','tax','fees'])
    check(money(sum(ledger.hubs,h=>h[key]))===current[key],'跨城站点合计不符')
  const away=new Set(),waiting=new Set()
  for(const e of s.queue)if(e.kind==='coachOut'||e.kind==='coachBack'){
    const leaving=e.kind==='coachOut',seen=leaving?waiting:away
    const batch=e.data
    check(depot(batch.hub)&&Array.isArray(batch.riders)&&batch.riders.length>0&&batch.riders.length<=coachSize,'跨城班次无效')
    const run=leaving?currentDispatch(s,batch.hub)?.runs.find(q=>q.at===e.at):null
    if(leaving)check(openRuns.delete(run)&&run.booked===batch.riders.length,'预约与班次不符')
    for(const id of batch.riders){
      const a=person(s,id)
      check(a&&!seen.has(id)&&(leaving?(!a.regional||a.regional.depart===e.at&&a.regional.hub===batch.hub&&!a.outsideUntil):
        a.outsideUntil===e.at&&a.regional?.hub===batch.hub&&
        (a.regional.stage==='due'||a.regional.due===e.at&&current.at===dayStart(a.regional.depart)&&depots.has(batch.hub))),'跨城乘客重复或错班')
      seen.add(id)
    }
  }
  check(!openRuns.size,'预约班次缺少发车安排')
  for(const a of s.people){
    if(a.coachPay){
      const p=a.coachPay
      check(integer(p.at)&&p.at<=s.now&&p.at===p.depart+returnMinutes&&depot(p.hub)&&balance(p.wage)&&balance(p.tax)&&
        p.ticket===regionalFare&&p.net===money(p.wage-p.tax-p.ticket)&&balance(p.outCost??0)&&balance(p.homeCost??0),'跨城工资单有误')
    }
    check(!a.outsideUntil||away.has(a.id)&&!a.trip&&!a.job,'市外行程异常')
    if(!a.regional)continue
    const j=a.regional
    check(['waiting','gate','outside','due','homeward','missed','off'].includes(j.stage)&&
      !a.job&&depot(j.hub)&&balance(j.wage)&&j.wage<=100000&&integer(j.worked)&&integer(j.misses)&&integer(j.depart)&&
      j.due===j.depart+returnMinutes&&(['outside','due'].includes(j.stage)===away.has(a.id))&&
      (['waiting','gate'].includes(j.stage)===waiting.has(a.id))&&
      integer(j.leave)&&j.leave<=j.depart&&integer(j.minutes)&&integer(j.back)&&balance(j.fare),'跨城岗位登记有误')
  }
}


// A quote is not a contract. A household can use it when deciding where
// to move. The actual opening and seat must still clear the next round.
export function vacantOutside(s){
  const d=s.outbound?.days.at(-1)
  if(!d)return 0
  return Math.max(0,Math.min(outsidePositions(s),d.capacity)-d.booked)
}
export function quoteOutside(s,c,home,travel){
  if(!vacantOutside(s))return null
  const adults=c.group.filter(a=>a.age>=18&&a.age<65)
  const worker=c.group.some(a=>a.age<6)?adults[1]:adults[0]
  if(!worker)return null
  const offer=vacancy(s,worker)
  let best=null
  const depart=dayStart(s.now)+470
  for(const hub of s.outbound.hubs){
    const p=project(s,hub.id)
    if(!serviceable(p)||hub.booked>=commuterSeats(s,p))continue
    const out=travel(s,home,p,worker,depart-25),back=travel(s,p,home,worker,depart+returnMinutes)
    if(!out||!back||out.minutes+back.minutes>130)continue
    const net=money(offer.wage*(1-s.policy.incomeTax/100)-(out.cost+back.cost+regionalFare)*22)
    const time=out.minutes+back.minutes+2*throughTime
    const value=net-Math.max(9,worker.value*22)*time
    if(!best||value>best.value)best={...offer,regional:hub.id,net,value,minutes:out.minutes+throughTime,home:back.minutes+throughTime,mode:out.mode}
  }
  return best?.value>=1800?best:null
}

