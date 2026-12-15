import {recordClaim,repairClaim} from './recourse.mjs'
import {responsePlan} from './responsePlan.mjs'
import {finishResponse} from './response.mjs'
import {installed,upgrades,implementUpgrade,canImprove,demandRatio} from './upgrades.mjs'
import {catalog} from './defs.mjs'
import {day,dayStart,check,clamp,project,firm,household,person,money,pushTail,sum,note,mark,schedule} from './common.mjs'
import {available,operatingPayment,addClaim} from './finance.mjs'
import {address,connected,graph,distribute,findRoute,closest} from './network.mjs'
import {startTrip} from './traffic.mjs'
import {raise,submit,chief} from './council.mjs'

export function services(){
  return {generated:0,waiting:0,loaded:0,received:0,processed:0,landfill:0,recovered:0,collection:0,loadId:0,
    capacity:0,waitingLoads:{},routes:[],lastNotice:0,work:[],dirty:0,air:100,runoff:0,hardscape:0}
}
export function repairPrice(p){
  return Math.ceil((2400+p.cost*.087*clamp(1-p.condition/100,0,1))/100)*100
}
// Replacing the failing equipment can keep a worn plant operating while
// capital is tight. Repeated small interventions cost more per point than
// commissioning a complete overhaul.
export function urgentRepair(p){
  if(!p||p.condition>=35||p.status!=='open'||p.purchase||p.order)return null
  const target=43
  const amount=Math.ceil((2400+p.cost*.00102*(target-p.condition))/100)*100
  return {target,amount}
}
export function requestRepair(s,id,author='规划者',urgent=false){
  const p=project(s,id)
  check(p&&p.status==='open'&&!p.purchase,'该设施没有维修条件')
  check(!p.order&&!s.motions.some(m=>m.status==='queued'&&m.data.project===id&&['priorityBudget','repair'].includes(m.type)),'已有待办维修或改造')
  check(p.condition<98||p.broken,'设施状态良好，无须大修')
  const patch=urgent?urgentRepair(p):null
  check(!urgent||patch,'完好率低于 35% 的设施才可申请抢修')
  const m=submit(s,'repair',p.name+(patch?'应急抢修':'专项大修'),{project:id,...(patch||{amount:repairPrice(p)})},author,patch?1:2)
  const claim=repairClaim(p,m.data.amount)
  if(claim)m.data.recoverable=claim
  if(patch)m.study='先更换失效部件，完好率恢复到 '+patch.target+'%。全项大修估价 '+repairPrice(p)+' 元。'
  p.motions.push(m.id)
  return m
}
export function requestUpgrade(s,id,author='规划者'){
  const p=project(s,id)
  check(canImprove(s,p),'此项扩容暂不可实施。请核对设施状态、合同及在办事项')
  const u=upgrades[p.type]
  const m=submit(s,'upgrade',p.name+' · '+u.name,{project:id,amount:u.amount,level:demandRatio(s,p),extra:u.extra},author)
  p.motions.push(m.id)
  return m
}
export function startOrder(s,m){
  const p=project(s,m.data.project)
  if(!p)return
  if(m.type==='priorityBudget')p.busPriorityPlan=false
  if(m.status!=='passed')return
  const amount=m.data.amount
  if(p.order||p.status!=='open'||p.purchase||m.type==='upgrade'&&((m.data.response?p.response:p.upgrade)||p.contract?.operation)||available(s).cash<amount){m.status='expired';return}
  const paid=operatingPayment(s,amount,m.type==='upgrade'?'设施扩容':m.data.target?'设施抢修':'设施大修',m.title,{project:p.id,motion:m.id})
  const id=s.services.work.length+1
  const order={id,motion:m.id,type:m.type,project:p.id,paid,at:s.now,state:'dispatch',crew:0,parts:0,attempt:0,trip:0}
  if(m.type==='repair'&&m.data.target)order.target=m.data.target
  if(m.type==='upgrade'&&m.data.response)order.response=m.data.response
  s.services.work.push(order);p.order=id
  schedule(s,s.now+90,'dispatchRepair',{id},4)
  note(s,'养护',m.title+'已拨款，等待维修人员与零件。',1,{project:p.id,motion:m.id})
}
function workCrew(s,w){
  const dest=project(s,w.project)
  if(dest?.status!=='open'){
    w.state='cancelled'
    if(dest)dest.order=0
    return null
  }
  return dest
}
export function dispatchRepair(s,id){
  const w=s.services.work[id-1],p=workCrew(s,w)
  if(!p||w.state!=='dispatch')return
  w.attempt++
  const depots=s.projects.filter(v=>v.type==='depot'&&v.on)
  const source=closest(s,p,depots,'truck')?.p
  if(!source){
    // The regional utility contractor also covers blackouts that shut the
    // local depot itself. Its crew takes two days to bring a parts shipment.
    w.state='external'
    schedule(s,s.now+2*day,'outsideRepair',{id},4)
    return
  }
  const staff=firm(s,source.firm)?.workforce||0
  if(staff<.2&&w.attempt<4){
    schedule(s,s.now+720,'dispatchRepair',{id},4)
    return
  }
  w.state='travelling';w.origin=source.id
  w.trip=startTrip(s,{kind:'repair',from:source.id,to:p.id,mode:'truck',purpose:'service',ref:{id}})
}
export function crewArrives(s,id,ok){
  const w=s.services.work[id-1],p=workCrew(s,w)
  if(!p)return
  if(!ok){
    w.state='dispatch'
    schedule(s,s.now+360,'dispatchRepair',{id},4)
    return
  }
  w.state='repair';w.arrived=s.now;w.crew=4;w.parts=Math.ceil(p.cost/(w.target?5600000:2500000))
  const duration=w.type==='upgrade'?(w.response?responsePlan[w.response]:upgrades[p.type]).days*day:w.type==='priorityBudget'?5*day:Math.ceil(120+14*Math.max(0,(w.target||100)-p.condition))
  w.due=s.now+duration
  schedule(s,w.due,'repairDone',{id},4)
}
export function finishRepair(s,id){
  const w=s.services.work[id-1],p=workCrew(s,w)
  if(!p||w.state!=='repair'||!w.crew||!w.parts)return
  w.state='done';w.end=s.now;p.order=0
  recordClaim(s,p,w)
  if(w.type!=='upgrade'){p.broken=false;p.condition=Math.max(p.condition,w.target||100)}
  if(w.type==='priorityBudget')p.busPriority=true
  const text=w.response?finishResponse(s,p,w):w.target?'完成应急抢修，完好率 '+Math.floor(p.condition)+'%。仍需安排后续养护。':w.type==='upgrade'?implementUpgrade(s,p,w):w.type==='priorityBudget'?'完成公交优先改造，公交提速，普通车道容量调整。':'已修复，恢复运营。'
  pushTail(p.history,{at:s.now,text},120)
  note(s,'养护',p.name+text,1,{project:p.id,motion:w.motion})
  mark(s,true);distribute(s)
}
// Quantities here are kilograms. Waiting at source, on a truck, received
// at a terminal and processed material are disjoint buckets.
function makeWaste(s,p,amount){
  const v=s.services
  if(!amount)return
  p.waste=(p.waste||0)+amount
  v.generated+=amount;v.waiting+=amount
}
function capacity(s,p){
  if(!p?.on)return 0
  const staff=firm(s,p.firm)?.workforce||0
  return Math.floor((p.type==='recycle'?installed(p):700)*clamp(staff*1.35,0,1)*s.funds.coverage)
}
export function planCollections(s){
  const v=s.services
  const plants=s.projects.filter(p=>p.type==='recycle'&&p.on)
  const terminals=s.projects.filter(p=>p.type==='depot'&&p.on)
  v.collection=0;v.capacity=0
  for(const p of [...plants,...terminals]){
    p.wasteLimit=capacity(s,p)
    p.remaining=p.wasteLimit
    v.capacity+=p.remaining
  }
  for(const p of s.projects){
    if(p.status!=='open'||p.type==='monument')continue
    const f=firm(s,p.firm)
    const residents=sum(p.households,id=>household(s,id)?.memberIds.filter(j=>person(s,j)?.local).length||0)
    makeWaste(s,p,Math.ceil(residents*.87+(f&&!f.service?(f.lastProduction||0)*8:0)))
  }
  const waiting=s.projects.filter(p=>p.waste&&!p.truck).sort((a,b)=>b.waste-a.waste||a.id-b.id)
  for(const p of waiting){
    let target=closest(s,p,plants.filter(a=>a.remaining>0),'truck')?.p
    if(!target)target=closest(s,p,terminals.filter(a=>a.remaining>0),'truck')?.p
    if(!target)continue
    const id=++v.loadId,amount=Math.min(2600,target.remaining,p.waste)
    const load=v.waitingLoads[id]={id,origin:p.id,plant:target.id,amount,created:s.now,state:'reserved'}
    target.remaining-=amount;p.truck=id
    schedule(s,s.now+45+id%23,'collection',{id},4)
  }
  if(v.waiting>Math.max(450,4*s.population)&&s.now-v.lastNotice>10*day){
    v.lastNotice=s.now
    note(s,'环卫','生活与生产垃圾积压 '+v.waiting+' 千克，检查货站、资源回收中心与通路。',1)
    raise(s,'green',9,'垃圾积压引起社区投诉。')
  }
}
export function collection(s,id){
  const b=s.services.waitingLoads[id]
  if(!b||b.state!=='reserved')return
  b.state='out'
  b.trip=startTrip(s,{kind:'waste',from:b.plant,to:b.origin,mode:'truck',purpose:'waste',ref:{id}})
}
function archive(s,b,status){
  const v=s.services,p=project(s,b.origin)
  if(p.truck===b.id)p.truck=0
  delete v.waitingLoads[b.id]
  b.state=status;b.end=s.now;pushTail(v.routes,b,80)
}
export function wasteArrival(s,id,report){
  const v=s.services,b=v.waitingLoads[id]
  if(!b)return
  const p=project(s,b.origin),target=project(s,b.plant)
  if(b.state==='out'){
    if(!report.ok||!target.on){archive(s,b,'missed');return}
    b.state='loaded';b.picked=s.now
    b.amount=Math.min(p.waste,b.amount)
    p.waste-=b.amount;v.waiting-=b.amount;v.loaded+=b.amount
    b.trip=startTrip(s,{kind:'waste',from:b.origin,to:b.plant,mode:'truck',purpose:'waste',ref:{id}})
    return
  }
  if(b.state!=='loaded')return
  v.loaded-=b.amount
  if(!report.ok||!target.on){
    p.waste+=b.amount;v.waiting+=b.amount
    archive(s,b,'returned')
    return
  }
  target.bunker=(target.bunker||0)+b.amount
  v.received+=b.amount;v.collection+=b.amount
  archive(s,b,'delivered')
}
export function processWaste(s){
  const v=s.services
  let dirty=0
  for(const p of s.projects){
    if(p.waste>Math.max(40,p.households.length*5))dirty++
    if(!p.bunker||!p.on)continue
    const n=Math.min(p.bunker,capacity(s,p))
    const price=money(n*(p.type==='recycle'?.45:1.85))
    if(!n||available(s).cash<price)continue
    operatingPayment(s,price,'垃圾清运',p.name+' 处理 '+n+' 千克',{project:p.id})
    const recovered=p.type==='recycle'?Math.floor(n*.73):0
    v.recovered+=recovered;v.landfill+=n-recovered
    v.processed+=n;v.received-=n;p.bunker-=n
  }
  v.dirty=dirty
}
export function maintenanceReview(s){
  const d=s.council.departments.transport
  if(!d.rank||s.now-(d.lastRepair||0)<10*day)return
  const limit=(d.rank===2?65:35)+(chief(s,'transport')?.stance==='进取'?10:0)
  const cash=available(s).cash
  const priority=p=>['power','water','depot','ferry','bridge'].includes(p.type)?8:p.units||p.type==='road'||p.type==='avenue'?4:0
  const ranked=s.projects.filter(p=>p.status==='open'&&p.condition<limit&&!p.order&&!p.purchase&&
    !s.motions.some(m=>m.data.project===p.id&&m.status==='queued')).sort((a,b)=>a.condition-b.condition-priority(a)+priority(b))
  if(!ranked.length)return
  const annual=s.funds.months.slice(-4,-1)
  const running=annual.length?sum(annual,v=>v.expense)/annual.length:0
  // Never let one unaffordable or repeatedly rejected proposal prevent a
  // different facility from obtaining its own hearing and repair crew.
  const viable=[]
  for(const p of ranked){
    const last=s.motions.findLast(m=>m.type==='repair'&&m.data.project===p.id)
    const rejected=last?.status==='denied'&&s.now-last.votedAt<30*day
    const full=repairPrice(p),patch=urgentRepair(p)
    const small=patch&&(rejected||full>cash||full>cash*.58&&cash-full<running)
    if(rejected&&(!small||last.data.target))continue
    const price=small?patch.amount:full
    if(price<=cash)viable.push({p,small})
  }
  if(!viable.length)return
  const {p,small}=viable[0]
  requestRepair(s,p.id,'交通与设施养护处',!!small)
  d.lastRepair=s.now
}
export function verifyServices(s){
  const v=s.services
  check(v.generated===v.waiting+v.loaded+v.received+v.processed,'垃圾产生与去向不符')
  check(v.recovered+v.landfill===v.processed,'终端处理记录不符')
  check(v.waiting===sum(s.projects,p=>p.waste||0)&&v.received===sum(s.projects,p=>p.bunker||0),'环卫库存不符')
  check(v.loaded===sum(Object.values(v.waitingLoads),b=>b.state==='loaded'?b.amount:0),'垃圾车装载量不符')
}
