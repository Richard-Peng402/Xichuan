// Employers use the same timetable and street graph as the household.
// The employer can stagger a shift or charter one vehicle, but it cannot
// purchase a public departure, a seat on the ferry or a council vote.
import {day,dayStart,clock,project,firm,household,person,check,money,pushTail,note,schedule} from './common.mjs'
import {findRoute,serviceable} from './network.mjs'
import {chooseTrip,estimate,startCharter} from './traffic.mjs'
import {proposePolicy,raise} from './council.mjs'

export const shiftTimes={day:[510,1035],night:[930,1390]}
export const charterLimit=10
export function workHours(f,shift){
  const offset=shift==='night'?f?.transport?.early||0:0
  return offset?shiftTimes.night.map(t=>t-offset):shiftTimes[shift]
}
function budget(f){
  // First keep a week's payroll and protect overdue creditors.
  return f.unpaid||f.stressDays||f.supplierCredit.late?0:Math.max(0,f.cash-f.wage*f.target*.25)
}
function fare(s,p,home,release){
  const r=findRoute(s,p,home,'coach')
  if(!r||!r.length)return null
  const plan=estimate(s,r,release+2)
  const minutes=plan.minutes+2
  if(minutes>120)return null
  const cost=money(26+r.length*.016)
  return {mode:'shuttle',minutes,cost:0,arrival:release+minutes,price:cost,tolls:r.cost,ferry:r.ferry}
}
export function returnTrip(s,f,home,worker,shift,at,travel=chooseTrip){
  const p=project(s,f.project),ordinary=travel(s,p,home,worker,at)
  const x=f.transport
  if(shift!=='night'||home.id!==x?.to||!x.charter||!budget(f))return ordinary
  const option=fare(s,p,home,at)
  if(!option||ordinary&&ordinary.score<=option.minutes)return ordinary
  return option
}
function staffGroups(s,f){
  const groups=new Map()
  for(const id of f.workers){
    const a=person(s,id)
    if(!a?.alive||!a.local||a.job?.shift!=='night'||a.job.firm!==f.id)continue
    const home=project(s,household(s,a.family).home)
    if(!serviceable(home))continue
    let group=groups.get(home.id)
    if(!group){group={home,people:[]};groups.set(home.id,group)}
    group.people.push(a)
  }
  return [...groups.values()]
}
function analyse(s,f,group){
  const {home,people}=group,n=people.length
  const p=project(s,f.project),off=dayStart(s.now)+shiftTimes.night[1],who={value:.48}
  const normal=chooseTrip(s,p,home,who,off)
  if(!normal||normal.score<11)return null
  const publicBus=chooseTrip(s,p,home,who,off,{mode:'bus'})
  const boat=normal.r.ferry
  let actual=normal,early=0
  if(boat&&normal.minutes>24){
    for(const offset of [8,16,24]){
      const back=chooseTrip(s,p,home,who,off-offset)
      if(back&&back.score+offset*.4<actual.score+early*.4){actual=back;early=offset}
    }
  }
  const offer=fare(s,p,home,off-early)
  const cost=offer?money(offer.price+offer.tolls):0
  // A compact shift is cheaper than a new charter for thin commuter flows.
  // Value only the time of staff who can fit into one vehicle.
  const saving=offer?Math.min(n,charterLimit)*Math.max(0,actual.cost+(actual.minutes-offer.minutes)*.48):0
  const charter=!!(offer&&n>=4&&saving>=cost&&budget(f)>=cost)
  const expected=charter?offer.minutes:actual.minutes
  const last=publicBus?.minutes??null
  if(!charter&&!early&&normal.minutes<16&&(last!=null||n<4))return null
  return {to:home.id,n,early,charter,expected,cost,boat,last,ordinary:normal.minutes,
    weight:n*(normal.score+Math.max(0,normal.minutes-expected)),fee:offer?.price||0}
}
function petition(s,f,x){
  const pol=s.policy
  const key=x.boat?'nightFerry':!pol.bus?'bus':'lastBus'
  const value=x.boat?Math.max(15,Math.floor(pol.nightFerry/2)):key==='bus'?1:24
  if(pol[key]===value||key==='lastBus'&&pol.lastBus>=24)return
  if(!x.boat&&!s.projects.some(p=>p.on&&p.type==='station'))return
  let m=s.motions.find(m=>m.status==='queued'&&m.data.key===key)
  if(!m)m=proposePolicy(s,key,value,f.name+'职工代表')
  const support=key==='nightFerry'?m.data.value<pol[key]:m.data.value>pol[key]
  const weight=Math.max(1,Math.min(8,Math.ceil(x.n/2)))*(support?1:-1)
  m.lobby.push({at:s.now,party:1,weight,by:f.name+' · '+x.n+' 名夜班工人',firm:f.id})
  raise(s,'industry',Math.abs(weight),'夜班接驳成本过高',{firm:f.id,motion:m.id})
  x.motion=m.id;x.appeal=s.now
  pushTail(f.decisions,{at:s.now,text:'职工代表联络实业同盟，'+(support?'争取':'反对')+m.title+'。'})
}
function decide(s,f){
  const p=project(s,f.project)
  if(f.service||f.status!=='active'||!serviceable(p)||p.type!=='factory')return
  const choices=staffGroups(s,f).map(g=>analyse(s,f,g)).filter(Boolean)
  const choice=choices.sort((a,b)=>b.weight-a.weight||a.to-b.to)[0]
  if(!choice&&!f.transport)return
  const x=f.transport??={since:s.now,days:0,runs:0,rides:0,declined:0,failed:0,spent:0,fees:0,history:[],early:0,charter:false,to:0,pressure:0}
  const code=[x.to,x.early,x.charter].join('/')
  if(!choice){
    if(x.to){
      const text='通勤需求改变，恢复常规夜班时刻，自行返家。'
      pushTail(f.decisions,{at:s.now,text})
    }
    Object.assign(x,{early:0,charter:false,to:0,pressure:0,days:0,n:0})
    return
  }
  if(choice.to!==x.to){x.since=s.now;x.days=0;x.pressure=0}
  x.days++
  Object.assign(x,choice)
  // Compare at least three actual working days before changing contracts.
  if(x.days<3){x.early=0;x.charter=false;x.expected=x.ordinary;return}
  const changed=code!==[x.to,x.early,x.charter].join('/')
  if(changed||x.days===3){
    const [a,b]=workHours(f,'night')
    const text='夜班 '+clock(a)+' – '+clock(b)+'，'+(x.charter?'包车送往':'职工自行返回')+project(s,x.to).name+'，预计用时 '+x.expected+' 分钟。'
    pushTail(f.decisions,{at:s.now,text})
    if((x.early||x.charter)&&(!x.news||s.now-x.news>30*day)){
      note(s,'企业',f.name+text,1,{firm:f.id,project:f.project})
      x.news=s.now
    }
  }
  const excluded=x.charter?Math.max(0,x.n-charterLimit):x.n
  // Private provision takes pressure off the council. Riders left behind
  // and staff who cannot afford a charter continue to lobby.
  if(x.n>=3&&((x.expected>28&&excluded>1)||x.last===null&&excluded>=4&&x.ordinary>=15&&!x.early))x.pressure++
  else x.pressure=Math.max(0,x.pressure-1)
  if(x.pressure>=6&&(!x.appeal||s.now-x.appeal>70*day)){
    petition(s,f,x)
    x.pressure=0
  }
}
export function prepareShifts(s,working){
  const offsets=new Set()
  for(const f of s.firms){
    if(!working(s,f))continue
    decide(s,f)
    if(f.transport?.early)offsets.add(f.transport.early)
  }
  for(const early of offsets)schedule(s,dayStart(s.now)+shiftTimes.night[0]-early,'attendance',{shift:'night',early},9)
}
export function joinCharter(s,f,a,h){
  const x=f.transport
  if(!x?.charter||x.to!==h.home||a.location!==f.project||!a.schedule?.worked||a.schedule.shift!=='night')return false
  const home=project(s,h.home)
  if(!serviceable(home)||budget(f)<x.cost||returnTrip(s,f,home,a,'night',s.now)?.mode!=='shuttle')return false
  if(!x.booking){
    x.booking={at:s.now,to:h.home,ids:[]}
    schedule(s,s.now,'charterQueue',{firm:f.id},7)
  }
  x.booking.ids.push(a.id)
  return true
}
export function reserveCharter(s,id){
  const f=firm(s,id),x=f?.transport,b=x?.booking
  if(!b||b.at!==s.now)return
  // A simultaneous release is a tie. Workers passed over on the previous
  // evening get priority, then the least recently served. Workers already
  // on public platforms retain their independent, chronological order.
  const riders=b.ids.map(i=>person(s,i)).sort((a,b)=>(b.charterCredit||0)-(a.charterCredit||0)||
    (a.onCharter||0)-(b.onCharter||0))
  b.ids=riders.slice(0,charterLimit).map(a=>a.id)
  for(const a of riders.slice(charterLimit)){
    x.declined++
    a.lastCharterMiss=s.now
    a.charterCredit=(a.charterCredit||0)+1
    s.stats.charterDenied=(s.stats.charterDenied||0)+1
    schedule(s,s.now,'personDepart',{person:a.id,purpose:'return',to:b.to,deadline:0,refusedBy:id},7)
  }
  schedule(s,s.now+2,'charter',{firm:f.id},5)
}
function expense(f,x,amount){
  x.spent=money(x.spent+amount)
  f.cash=money(f.cash-amount)
  f.month.cost=money(f.month.cost+amount)
}
export function dispatchCharter(s,id){
  const f=firm(s,id),x=f?.transport,b=x?.booking
  if(!b)return
  delete x.booking
  const home=project(s,b.to),p=project(s,f.project)
  const riders=b.ids.map(i=>person(s,i)).filter(a=>a?.local&&a.alive&&!a.trip&&a.location===f.project)
  const option=f.status==='active'&&serviceable(p)&&serviceable(home)&&fare(s,p,home,b.at)
  if(!riders.length)return
  if(!option||budget(f)<option.price+option.tolls){
    for(const a of riders)schedule(s,s.now,'personDepart',{person:a.id,to:household(s,a.family).home,purpose:'return',deadline:0},5)
    x.failed++
    pushTail(f.decisions,{at:s.now,text:'出发前复查发现路线或资金不足，取消本班包车并通知员工改乘。'})
    return
  }
  expense(f,x,option.price)
  x.runs++
  for(const a of riders){a.charterCredit=0;a.onCharter=s.now}
  s.stats.boardings+=riders.length
  const r={number:x.runs,from:p.id,to:home.id,at:b.at,boarded:riders.length,charge:option.price,toll:0,ids:riders.map(a=>a.id)}
  pushTail(x.history,r,30)
  startCharter(s,f,r,riders)
}
export function settleCharter(s,ref,report){
  const f=firm(s,ref.firm),x=f.transport
  const r=x.history.findLast(v=>v.number===ref.number)
  if(r)Object.assign(r,{arrival:s.now,ok:report.ok,toll:report.cost,delay:report.denied,why:report.why})
  if(report.ok)x.rides+=report.count
  else x.failed++
  x.fees=money(x.fees+report.cost)
  expense(f,x,report.cost)
}
export function verifyShifts(s){
  for(const f of s.firms){
    const x=f.transport
    if(!x)continue
    check([0,8,16,24].includes(x.early)&&x.spent>=x.fees&&x.fees>=0&&x.runs>=0&&x.rides<=x.runs*charterLimit,'企业班车支出或班次异常')
    check(x.history.every(r=>r.boarded===r.ids.length&&r.boarded<=charterLimit&&new Set(r.ids).size===r.ids.length&&r.charge>0&&r.toll>=0),'企业班车记录异常')
    if(x.booking)check(s.queue.some(e=>e.data.firm===f.id&&(e.kind==='charterQueue'||e.kind==='charter'&&x.booking.ids.length<=charterLimit)),'企业班车待发记录异常')
  }
}

