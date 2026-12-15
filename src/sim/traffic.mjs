import {parkingOffer,reserveParking,settleParking,verifyStreets,parkingDay} from './streetControl.mjs'
import {passSignal} from './phase.mjs'
import {railway,railWagons} from './rail.mjs'
import {lineSeats} from './transit.mjs'
import {busMap,splitTransit,scheduled} from './transit.mjs'
import {catalog} from './defs.mjs'
import {day,dayStart,calendar,person,project,household,check,clamp,schedule,money,tonnes,pushTail,sum,clock} from './common.mjs'
import {graph,edgeList,address,edgeMinutes,findRoute,commuteRoutes,ticket,legalToll,resetFlow} from './network.mjs'
import {revenue} from './finance.mjs'
import {effectiveShare} from './projects.mjs'

export const modeNames={shuttle:'企业班车',rail:'市域列车',railCargo:'铁路货列',walk:'步行',car:'自驾',bus:'公交',ferry:'渡轮',truck:'货车',taxi:'出租车',coach:'通勤车'}
const runKey=(part,at)=>[part.mode,part.start,part.end,at].join('/')+(part.underground?'/metro':'')
const pointsFor=(g,key)=>g.nodes.get(key)?.pos
export function boardingTime(s,mode,ready){return scheduled(s,mode,ready)}
export function estimate(s,r,at,includeLegs=true){
  r=splitTransit(s,r)
  if(!r)return {minutes:Infinity,arrival:Infinity,cost:0,via:[]}
  let t=at,cost=r.cost
  const via=includeLegs?[]:null
  if(r.mode==='car'||r.mode==='taxi'){
    cost+=r.mode==='taxi'?14+r.length*.002:1.5+r.length*.0009
    t+=r.mode==='taxi'?7:2
  }
  for(const leg of r.parts){
    if(leg.mode==='ferry')t+=r.mode==='walk'?3:2
    if(leg.mode==='bus'||leg.mode==='rail')t+=2
    if(leg.mode==='railCargo')t+=5
    const start=scheduled(s,leg.mode,t,leg.service?.offsets[leg.from]||0,leg.service,leg.underground)
    if(via)via.push({mode:leg.mode,wait:start-t,at:start,until:start+leg.minutes})
    t=start+leg.minutes
  }
  t+=r.mode==='walk'?2:1
  return {minutes:t-at,arrival:t,cost:money(cost),via}
}
const carModes=['walk','bus','car'],taxiModes=['walk','bus','taxi']
const carTrain=[...carModes,'rail'],taxiTrain=[...taxiModes,'rail']
function allowedModes(g,who){
  return g.rails?(who.car?carTrain:taxiTrain):(who.car?carModes:taxiModes)
}
function acceptable(r,mode,forced){
  return r&&(mode!=='rail'||r.rail)&&(mode!=='walk'||r.length<=1650||forced)
}
function effort(s,r,mode){
  const onFoot=r.parking?r.parking.distance:mode==='walk'?r.length:mode==='rail'?sum(r.parts,p=>p.mode==='walk'?p.length:0):0
  return onFoot*(s.weather.storm?.050:.016)
}
// Parking is selected before dispatch, so a second driver never wins the
// same last bay. A shared lot has its own road address and an actual walk
// back to the destination. Never mutate the graph's shared route object.
function driveRoute(s,from,to,who,value,route=findRoute){
  const park=parkingOffer(s,to,who)
  if(park===false)return null
  const r=route(s,from,park?.node||to,'car',{value})
  if(!park||!r)return r
  const walk=park.distance?findRoute(s,park.node,to,'walk',{avoid:'ferry'}):null
  if(park.distance&&!walk)return null
  return {...r,parking:park,parts:walk?r.parts.concat(walk.parts):r.parts,cost:money(r.cost+park.fee),minutes:r.minutes+(walk?.minutes||0)}
}
const tripScore=(t,effort,mode,who,value)=>t.minutes+t.cost/value+effort+(mode===who.prefer?-7:0)
export function chooseTrip(s,from,to,who={},at=s.now,options={}){
  let best=null
  const g=graph(s),modes=options.mode?[options.mode]:allowedModes(g,who)
  const source=typeof from==='string'?null:from
  const value=who.value??.48
  const origin=source?address(source):from,target=typeof to==='string'?to:address(to)
  const routing={origin:g.nodes.get(origin),target:g.nodes.get(target),value}
  if(!routing.origin||!routing.target)return null
  for(const mode of modes){
    if(mode==='bus'&&(!s.policy.bus||source&&!source.transit))continue
    if(mode==='truck')routing.value=4
    const r=mode==='car'&&s.traffic.streets?driveRoute(s,origin,to,who,value):findRoute(s,origin,target,mode,routing)
    if(!acceptable(r,mode,options.mode))continue
    const t=estimate(s,r,at,false)
    if(t.minutes>150)continue
    const score=tripScore(t,effort(s,r,mode),mode,who,value)
    if(!best||score<best.score)best={minutes:t.minutes,arrival:t.arrival,cost:t.cost,via:null,mode,r,score}
  }
  // A full street should not strand a motorist beyond walking distance
  // if an ordinary taxi can still reach the destination.
  if(!best&&!options.mode&&who.car&&s.traffic.streets)return chooseTrip(s,from,to,{...who,car:false},at,options)
  if(best&&!options.quick)best.via=estimate(s,best.r,at).via
  return best
}
// A single morning snapshot. A route without a timetable has the same
// travel time at every interview. For scheduled legs reuse the route, but
// evaluate that exact departure minute. Boarding and payments stay individual.
export function commuteSurvey(s){
  const g=graph(s),sensitive=g.priced.size||g.rails,scale=s.projects.length+1
  const tables=new Map(),route=commuteRoutes(s)
  return function quote(world,from,to,worker,at){
    const value=worker.value??.48
    const band=sensitive?value:0
    let pairs=tables.get(band)
    if(!pairs){pairs=new Map();tables.set(band,pairs)}
    const key=from.id*scale+to.id
    let pair=pairs.get(key)
    if(!pair){
      if(pairs.size>=(g.index.length>1500?1024:24000))pairs.clear()
      pair=Object.create(null);pairs.set(key,pair)
    }
    let best=null
    for(const mode of allowedModes(g,worker)){
      if(mode==='bus'&&(!s.policy.bus||!from.transit))continue
      let q=pair[mode]
      if(q===undefined){
        const r=mode==='car'&&s.traffic.streets?driveRoute(s,from,to,{},value,route):route(s,from,to,mode,{value})
        if(!acceptable(r,mode,false)){pair[mode]=null;continue}
        const timed=r.ferry||r.rail||mode==='bus'
        pair[mode]=q={r:timed?r:null,effort:effort(s,r,mode),fixed:timed?null:estimate(s,r,at,false),clock:timed?new Map():null}
      }
      if(!q)continue
      let t=q.fixed||q.clock.get(at)
      if(!t){
        t=estimate(s,q.r,at,false)
        if(q.clock.size>=240)q.clock.clear()
        q.clock.set(at,t)
      }
      if(t.minutes>150)continue
      const score=tripScore(t,q.effort,mode,worker,value)
      if(!best||score<best.score)best={minutes:t.minutes,arrival:at+t.minutes,cost:t.cost,via:null,mode,r:null,score}
    }
    if(!best&&worker.car&&s.traffic.streets)return quote(world,from,to,{...worker,car:false},at)
    return best
  }
}
export function trafficState(){
  return {lastLoad:{},load:{},slots:{},runs:{},trips:{},counter:0,vehicles:[],past:[],lost:[],totals:{},stops:{},vehicle:0}
}
// The occupied minute and daily traffic counter belong to one directed
// lane. A midnight rollover preserves reservations which extend past 00:00.
// The load dictionary is only used for compatibility with early archives.
export function roadCount(s,key){
  return s.traffic.slots[key]?.volume??s.traffic.load[key]??0
}
export function roadPeak(s){
  let high=0
  for(const key in s.traffic.slots)high=Math.max(high,roadCount(s,key))
  return high
}
export function rollTraffic(s){
  parkingDay(s)
  const t=s.traffic,carry={}
  t.lastLoad=t.load;t.load={}
  for(const key in t.slots){
    const q=t.slots[key]
    if(q.volume)t.lastLoad[key]=q.volume
    if(q.at>=s.now||q.nextGreen>=s.now*60)carry[key]={at:q.at,used:q.used,volume:0,...(q.nextGreen?{nextGreen:q.nextGreen}:{})}
  }
  t.slots=carry
  t.vehicles=t.vehicles.filter(v=>v.end>=s.now)
  resetFlow(s)
}
function countTraffic(s,e,ready,load,epoch){
  const t=s.traffic
  if(e.bucket!==epoch){
    e.bucket=epoch
    const prev=t.slots[e.key]??={at:-1,used:0,volume:0}
    prev.volume??=t.load[e.key]||0
    e.volume=prev
  }
  const prior=e.volume
  const requested=Math.ceil(ready-1e-8)
  let at=Math.max(prior.at,requested)
  let used=prior.at===at?prior.used:0
  const capacity=e.capacity
  if(used+load>capacity){
    at+=Math.floor((used+load-1)/capacity)
    used=(used+load-1)%capacity+1
  }else used+=load
  prior.at=at;prior.used=used;prior.volume+=load
  return at-requested
}
function movement(s,part,mode,units,ids,detail=null){
  if(mode==='walk'&&part.minutes&&!detail)return s.now+part.minutes
  const t=s.traffic,g=graph(s)
  const load=mode==='walk'?0:mode==='coach'?1:mode==='truck'||mode==='bus'?units*2:units
  if(t.vehicles.length>=450&&t.swept!==s.now){
    t.vehicles=t.vehicles.filter(v=>v.end>=s.now);t.swept=s.now
  }
  // Drawing a subset of vehicles only changes visual arrays. Every move
  // still takes capacity in each road section, including those off-screen.
  const visible=load&&(t.vehicles.length<450||railway(mode)||mode==='ferry')
  const points=visible?[]:null,times=detail?[s.now]:null
  if(visible)points.push([...pointsFor(g,part.start),s.now])
  let minute=s.now,holds=null,controlled=false
  const edges=edgeList(g,part.keys)
  for(let i=0;i<part.keys.length;i++){
    const e=edges[i]
    if(load&&e.type!=='ferry'&&e.type!=='rail')minute+=countTraffic(s,e,minute,load,g.flow)
    const duration=edgeMinutes(s,e,mode,g)
    if(load&&e.signal){
      controlled=true
      const travel=duration-e.signal.expected
      const stop=clamp(1-(g.index[e.destination].width*.5+(mode==='bus'||mode==='truck'||mode==='coach'?8:5))/e.length,.09,.96)
      const start=minute+travel*stop
      const wait=passSignal(s,e,e.signal,start,load)
      if(visible&&wait>0){
        holds??={}
        holds[i]=[start,start+wait,stop]
      }
      minute+=travel+wait
    }else minute+=duration
    if(times)times.push(minute)
    if(visible)points.push([e.pos[0],e.pos[1],e.pos[2],minute])
  }
  const end=Math.max(s.now+1,Math.ceil(minute))
  if(visible){
    const vessel=part.mode==='ferry'
    if(!controlled)for(const a of points)a[3]=s.now+(a[3]-s.now)*(end-s.now)/Math.max(.0001,minute-s.now)
    const vehicle={id:++t.vehicle,start:s.now,end,points,links:edges.map(e=>e.pid),mode:vessel?'ferry':mode,load:mode==='coach'?(s.traffic.trips[ids[0]]?.count||ids.length):ids.length,passenger:ids[0]}
    if(holds)vehicle.holds=holds
    t.vehicles.push(vehicle)
    if(detail)detail.id=vehicle.id
  }
  if(detail){detail.times=times;detail.end=end}
  return end
}

function collect(s,p,amount){
  if(!amount)return
  const share=p.contract&&!p.contract.ended?effectiveShare(p):1
  const city=money(amount*share)
  if(city)revenue(s,city,p.type==='bridge'?'通行费':'运费',p.name,{project:p.id})
  p.publicFees=money(p.publicFees+city)
  if(p.contract)p.contract.settled=money(p.contract.settled+amount-city)
}
// The same directed leg can be used by dozens of passengers. Immutable
// physical section lists are shared. Money, queue order and time stay personal.
const portions=new WeakMap()
function segmentInfo(s,part){
  const g=graph(s)
  const old=portions.get(part)
  if(old?.graph===g)return old
  const via=[],pay=[],line=[]
  for(const e of edgeList(g,part.keys)){
    appendSection(line,e)
    if(!via.includes(e.pid))via.push(e.pid)
    if(e.type==='bridge'||e.type==='ferry'||e.type==='rail')pay.push(e)
  }
  const info={graph:g,via,pay,sections:line}
  portions.set(part,info)
  return info
}
function charge(s,t,part,meta){
  const g=graph(s)
  const user=t.person?person(s,t.person):null
  const discount=!!user&&['work','return','pickup'].includes(t.purpose)
  if(part.mode==='bus'&&!t.busPaid){
    const fare=money(s.policy.fare*t.count)
    const station=busMap(s).stations.get(g.nodes.get(part.start)?.component)
    if(station?.contract?.operation&&!station.contract.ended){
      const licensed=money(legalToll(station)*t.count*(discount?1-station.contract.discount/100:1))
      t.cost=money(t.cost+licensed);collect(s,station,licensed)
    }else{
      t.cost=money(t.cost+fare)
      revenue(s,fare,'公交票款','公交乘车',{person:t.person})
    }
    t.busPaid=true
  }
  for(const e of meta.pay){
    const p=project(s,e.pid)
    const factor=discount&&p.contract?.feeApproved?1-p.contract.discount/100:1
    const fee=money(ticket(s,p,t.mode)*factor*(t.mode==='coach'?1:t.count))
    collect(s,p,fee)
    t.cost=money(t.cost+fee);t.crossingFee=money(t.crossingFee+fee)
    p.dailyUsers+=t.count;p.lifetimeUsers+=t.count
    if(e.type==='rail'){
      t.rail=true
      if(part.mode==='railCargo'){
        const weight=s.logistics.cargo[t.ref.id]?.amount||0
        p.loads++;p.railGoods=tonnes(p.railGoods+weight)
        s.stats.railLoads++;s.stats.railTonnes=tonnes(s.stats.railTonnes+weight)
      }else{
        p.passengers+=t.count
        s.stats.railPassengers+=t.count
      }
      continue
    }
    if(e.type==='ferry'){t.ferry=true;s.stats.viaFerry+=t.count}
    else{t.bridge=true;s.stats.viaBridge+=t.count}
    s.stats.crossings+=t.count
  }
}
function complete(s,t,ok,why=''){
  delete s.traffic.trips[t.id]
  if(t.parking)settleParking(s,t,ok)
  const late=ok&&!!t.deadline?Math.max(0,s.now-t.deadline):0
  const report={id:t.id,person:t.person,kind:t.kind,count:t.count,from:t.from,to:t.to,mode:t.mode,purpose:t.purpose,start:t.start,at:s.now,
    ok,why,late,node:t.node,minutes:s.now-t.start,denied:t.denied,cost:t.cost,crossingFee:t.crossingFee,ferry:t.ferry,bridge:t.bridge,rail:t.rail,
    boardings:t.boardings,steps:t.steps}
  if(t.parking&&ok)Object.assign(report,{parking:t.parking.pool,parkingFee:t.parking.fee,parkingWalk:t.parking.distance})
  if(t.kind==='shuttle'){
    // One vehicle crosses, one toll is paid. The immutable itinerary
    // copied to the riders includes the actual waits and all diversions.
    const steps=t.steps.map((leg,i)=>({...leg,mode:leg.mode==='coach'?'shuttle':leg.mode,
      cost:0,line:leg.line||'企业班车',wait:(leg.wait||0)+(i===0?2:0)}))
    for(const id of t.ref.tickets){
      const a=s.traffic.trips[id]
      Object.assign(a,{steps,boardings:1+t.boardings,denied:t.denied,node:t.node,bridge:t.bridge,ferry:t.ferry})
      complete(s,a,ok,why)
    }
  }
  if(t.kind==='person'){
    if(t.employer)Object.assign(report,{employer:t.employer,convoy:t.convoy})
    const st=s.stats
    st.trips++;st.minutes+=report.minutes;st.travelFees=money(st.travelFees+t.cost)
    if(!ok)st.stranded++
    else if(late)st.late++
    else st.onTime++
    st.transfers+=Math.max(0,t.boardings-1)
    const a=person(s,t.person)
    if(a){
      if(a.trip===t.id)a.trip=0
      if(ok)a.location=t.to
      if(!a.journeys)a.journeys=[]
      pushTail(a.journeys,report,12)
      a.totalTrips=(a.totalTrips||0)+1
      a.totalLate=(a.totalLate||0)+(late?1:0)
      a.missed=(a.missed||0)+t.denied
      a.totalFare=money((a.totalFare||0)+t.cost)
    }
    pushTail(s.traffic.past,report,120)
    if(!ok)pushTail(s.traffic.lost,report,45)
  }
  schedule(s,s.now,'arrived',{kind:t.kind,ref:t.ref,count:t.count,report},3)
}
function wakeRun(s,run,at){
  if(run.wake!=null&&run.wake<=at)return
  run.wake=at
  schedule(s,at,'run',{key:run.key},8)
}
function joinQueue(s,t,part,ready,again=false){
  const traffic=s.traffic,boat=part.mode==='ferry',train=railway(part.mode),direct=boat||train
  const vehicle=boat&&['car','truck','taxi','coach'].includes(t.mode)
  const seats=vehicle?0:t.count,pcu=vehicle?(t.mode==='coach'?1:t.count*(t.mode==='truck'?2:1)):0
  const cap=train?(part.mode==='railCargo'?railWagons:graph(s).links.get(part.keys[0]).capacity):boat?(s.policy.ferrySeats??48):lineSeats(s,part.start)
  if(seats>cap||pcu>8)return complete(s,t,false,'单批需求超过班次容量')
  const index=direct?0:part.from,to=direct?1:part.to
  const service=direct?null:part.service,offset=service?.offsets[index]||0
  const at=scheduled(s,part.mode,ready,offset,service,part.underground)
  if(!Number.isFinite(at)||at-s.now>150){
    if((part.mode==='bus'||part.mode==='rail')&&t.kind==='person'){
      t.mode='walk';t.reroutes++;t.steps.push({mode:part.mode,at:s.now,denied:true,reason:'末班已过'})
      return continueTrip(s,t)
    }
    return complete(s,t,false,'没有可用班次')
  }
  if(again&&(t.denied>=30||at-t.waiting>210))return complete(s,t,false,'班次已满或错过末班')
  const base=at-offset,key=direct?runKey(part,at):service.uid+'/'+base
  let run=traffic.runs[key]
  if(!run){
    const line=direct?part:{mode:'bus',start:service.nodes[0],end:service.nodes.at(-1),keys:service.keys}
    run=traffic.runs[key]={key,at:base,part:line,ids:[],seats:0,pcu:0,capacity:cap,uid:service?.uid||'',
      project:direct?graph(s).links.get(part.keys[0]).pid:0,tonnes:0,
      label:service?.label||project(s,graph(s).links.get(part.keys[0]).pid).name+(train?(part.mode==='railCargo'?' · 货列':part.underground?' · 地铁':' · 客列'):''),
      loads:Array(line.keys.length).fill(0),times:direct?[base,base+edgeMinutes(s,graph(s).links.get(part.keys[0]),part.mode)]:service.offsets.map(n=>base+n),
      assigned:0,rejected:0,vehicle:0,wake:null}
  }
  run.ids.push(t.id)
  t.run=key
  if(!again)t.waiting=s.now
  t.ride={from:index,to,seats,pcu,ready:again?t.ride.ready:ready}
  t.next=Math.max(s.now,run.times[index])
  wakeRun(s,run,t.next)
}
function portion(g,run,r){
  const whole=run.part.keys,index=r.from*(whole.length+1)+r.to
  let pieces=g.segments.get(whole)
  if(!pieces){pieces=new Map();g.segments.set(whole,pieces)}
  let part=pieces.get(index)
  if(!part){
    const keys=whole.slice(r.from,r.to)
    const edges=edgeList(g,whole).slice(r.from,r.to)
    g.sections.set(keys,edges)
    part={mode:run.part.mode,keys,start:edges[0].from,end:edges.at(-1).to}
    if(run.part.underground)part.underground=true
    pieces.set(index,part)
  }
  return part
}
// When a link, dispatch base or feeder closes there is no reason to wait at
// a defunct stop. Re-route waiting riders in their original queue order.
function divert(s,t,mode){
  if(mode==='railCargo')t.noRail=true
  t.steps.push({mode,at:s.now,start:t.node,denied:true,reason:'线路调整，重新寻路',wait:s.now-t.waiting})
  t.run=null;t.ride=null;t.reroutes++
  continueTrip(s,t)
}
export function rerouteQueues(s){
  const g=graph(s),t=s.traffic,reroute=[]
  for(const run of Object.values(t.runs)){
    if(edgeList(g,run.part.keys)){
      if(!run.uid)continue
      const line=busMap(s).byId.get(run.uid)
      if(line&&s.policy.bus&&(run.vehicle||scheduled(s,'bus',run.at,0,line)===run.at))continue
    }
    delete t.runs[run.key]
    for(const id of run.ids)if(t.trips[id]?.run===run.key)reroute.push([t.trips[id],run.part.mode])
  }
  reroute.sort(([a],[b])=>(a.ride?.ready??a.waiting)-(b.ride?.ready??b.waiting)||a.id-b.id)
  for(const [trip,mode] of reroute)divert(s,trip,mode)
}
function logRun(s,run){
  if(run.part.mode==='ferry'&&nightSailing(run.at))s.stats.nightRuns=(s.stats.nightRuns||0)+1
  const t=s.traffic
  if(!t.services)t.services=[]
  pushTail(t.services,{key:run.key,uid:run.uid,project:run.project||0,tonnes:run.tonnes||0,label:run.label,mode:run.part.mode,at:run.at,start:run.part.start,end:run.part.end,
    capacity:run.capacity,passengers:run.assigned,...(run.deck?{deck:[...run.deck]}:{}),pcu:run.pcu,peak:run.seats,rejected:run.rejected,until:run.times.at(-1)},180)
}
function actualTimes(s,run,index){
  const g=graph(s)
  const ride=portion(g,run,{from:index,to:run.part.keys.length})
  const result={}
  movement(s,ride,run.part.mode,1,run.ids,result)
  run.vehicle=result.id||-1
  // Never leave a stop early. The occupied road may delay every following stop.
  for(let i=index;i<run.times.length;i++){
    run.times[i]=Math.max(run.times[i],Math.floor(result.times[i-index]+.12))
  }
  run.times[run.times.length-1]=Math.max(run.times.at(-1),result.end)
  const vehicle=result.id&&s.traffic.vehicles.at(-1)
  if(vehicle){
    vehicle.end=run.times.at(-1)
    vehicle.run=run.key
    vehicle.load=0
  }
}
function refuse(s,t,run,part){
  const {ride}=t
  if(part.mode==='ferry'&&nightSailing(s.now)&&isPassenger(t))s.stats.nightMiss=(s.stats.nightMiss||0)+t.count
  t.denied++;s.stats.denied+=t.count;run.rejected+=t.count
  t.steps.push({mode:part.mode,at:s.now,denied:true,reason:'满载',line:run.label,run:run.key,start:part.start})
  if(run.uid)Object.assign(part,{service:busMap(s).byId.get(run.uid),from:ride.from,to:ride.to})
  joinQueue(s,t,part,s.now+1,true)
}


// Retain the actual turn sequence even after a closure, replacement or
// rerouting. A long traversal of one street costs one directed index triple.
function appendSection(a,e){
  const i=a.length
  if(i&&a[i-3]===e.pid&&a[i-1]===e.first)a[i-1]=e.last
  else a.push(e.pid,e.first,e.last)
}
export function sections(s,part){
  const g=graph(s),a=[]
  for(const key of part.keys)appendSection(a,g.links.get(key))
  return a
}
export function usedSections(s,step){
  const parts=[]
  if(step.denied)return parts
  const line=step.sections
  if(!line)return (step.via||[]).map(id=>project(s,id)).filter(Boolean)
  for(let i=0;i+2<line.length;i+=3){
    const p=project(s,line[i])
    if(!p?.points)continue
    const from=line[i+1],to=line[i+2]
    const points=p.points.slice(Math.min(from,to),Math.max(from,to)+1)
    if(from>to)points.reverse()
    if(points.length>1)parts.push({...p,points})
  }
  return parts
}
const nightSailing=at=>at%day>1410||at%day<310
const isPassenger=t=>t.kind==='person'||t.kind==='shuttle'||t.kind==='external'||t.kind==='returning'
function setOff(s,t,part,arrive,run){
  const cost=t.cost
  const meta=segmentInfo(s,part)
  charge(s,t,part,meta)
  if(run){
    t.boardings++;s.stats.boardings+=t.count
    if(part.mode==='bus')s.stats.passengers+=t.count
    if(part.mode==='ferry'&&nightSailing(s.now)&&isPassenger(t)){
      s.stats.nightPeople=(s.stats.nightPeople||0)+t.count
      s.stats.nightWait=(s.stats.nightWait||0)+t.count*(s.now-t.waiting)
    }
  }
  t.steps.push({mode:part.mode,start:part.start,end:part.end,at:s.now,arrive,cost:money(t.cost-cost),sections:meta.sections,via:meta.via,run:run?.key||'',line:run?.label||'',wait:run?s.now-t.waiting:0})
  t.run=null;t.next=arrive;t.target=part.end;t.lastMode=part.mode
  schedule(s,arrive,'leg',{id:t.id},3)
}
export function departRun(s,key){
  const traf=s.traffic,run=traf.runs[key]
  if(!run||run.wake!=null&&run.wake!==s.now)return
  run.wake=null
  const g=graph(s),part=run.part
  if(!edgeList(g,part.keys)||run.uid&&(!s.policy.bus||!busMap(s).byId.has(run.uid))){
    rerouteQueues(s)
    return
  }
  const list=run.ids.map(id=>traf.trips[id]).filter(t=>t&&t.run===key)
  // Compatibility with a suspended, pre-section service. Such a service
  // already has seats reserved and completes under its original timetable.
  if(!run.times){
    delete traf.runs[key]
    if(!list.length)return
    const arrive=movement(s,part,part.mode,1,run.ids)
    for(const t of list)setOff(s,t,part,arrive,run)
    return
  }
  list.sort((a,b)=>a.ride.from-b.ride.from||a.ride.ready-b.ride.ready||a.id-b.id)
  if(!run.vehicle&&list.length)actualTimes(s,run,list[0].ride.from)
  run.ids=[]
  for(const t of list){
    const r=t.ride,when=run.times[r.from]
    if(when>s.now){
      run.ids.push(t.id);t.next=when;wakeRun(s,run,when)
      continue
    }
    const leg=portion(g,run,r)
    let peak=0
    for(let i=r.from;i<r.to;i++)peak=Math.max(peak,run.loads[i]+r.seats)
    if(peak>run.capacity||run.pcu+r.pcu>8){
      refuse(s,t,run,leg)
      continue
    }
    for(let i=r.from;i<r.to;i++)run.loads[i]+=r.seats
    run.seats=Math.max(run.seats,peak)
    run.pcu+=r.pcu
    if(part.mode==='ferry'&&r.pcu){
      run.deck??=[]
      for(let i=0;i<(t.mode==='coach'?1:t.count);i++)run.deck.push(t.mode)
    }
    run.assigned+=t.count
    if(part.mode==='railCargo')run.tonnes=tonnes((run.tonnes||0)+(s.logistics.cargo[t.ref.id]?.amount||0))
    const arrive=Math.max(s.now+1,run.times[r.to])
    setOff(s,t,leg,arrive,run)
    t.ride=null
  }
  const vehicle=run.vehicle>0&&traf.vehicles.find(v=>v.id===run.vehicle)
  if(vehicle){
    vehicle.load=run.seats
    if(part.mode==='ferry'){
      // Double-ended vessels keep their channel. The pair exchanges
      // banks on a departure, even when one of the decks is returning empty.
      const p=project(s,run.project||g.links.get(part.keys[0]).pid)
      if(p.sailing?.at!==s.now)p.sailing={at:s.now,lane:-(p.sailing?.lane||1)}
      vehicle.lane=g.links.get(part.keys[0]).first?-p.sailing.lane:p.sailing.lane
      vehicle.deck=run.deck||[]
      vehicle.pcu=run.pcu
    }
  }
  if(!run.uid||s.now>=run.times.at(-1)&&!run.ids.length){
    logRun(s,run)
    delete traf.runs[key]
  }else if(!run.ids.length)wakeRun(s,run,run.times.at(-1))
}


function continueTrip(s,t,initial){
  const dest=project(s,t.to)
  if(!dest||dest.status!=='open'&&!(t.kind==='freight'&&dest.status==='building'))return complete(s,t,false,'目的地已关闭')
  if(t.reroutes>4||t.steps.length>25)return complete(s,t,false,'反复改道未能到达')
  if(t.parking){
    const lot=project(s,t.parking.pool)
    if(!lot.on&&!t.parked)return complete(s,t,false,'预订的停车场已停用')
    if(!t.parked&&t.node===t.parking.node)t.parked=true
    if(t.parked&&t.node===address(dest)){
      schedule(s,s.now+1,'alight',{id:t.id},3)
      return
    }
  }else if(t.node===address(dest)){
    if(t.mode==='walk'||t.mode==='bus'||t.mode==='rail')schedule(s,s.now+(t.mode==='walk'?2:1),'alight',{id:t.id},3)
    else complete(s,t,true)
    return
  }
  const routeMode=t.kind==='freight'&&graph(s).cargoRails&&!t.noRail?'haul':t.mode
  const target=t.parking&&!t.parked?t.parking.node:dest
  let route=splitTransit(s,initial||(t.parked?findRoute(s,t.node,dest,'walk',{avoid:'ferry'}):findRoute(s,t.node,target,routeMode,{value:t.value})))
  if(t.mode==='rail'&&!route?.rail&&!t.rail){
    // A feeder walk has already happened. The traveller is at the station,
    // so only onward transit or walking are valid, not a car left at home.
    const alt=chooseTrip(s,t.node,dest,{value:t.value},s.now,{mode:'bus'})
    const foot=chooseTrip(s,t.node,dest,{value:t.value},s.now,{mode:'walk'})
    const best=alt&&(!foot||alt.score<foot.score)?alt:foot
    t.mode=best?.mode||'walk'
    route=splitTransit(s,best?.r)
  }
  if(!route&&t.mode==='bus'){
    t.mode='walk';t.reroutes++
    route=findRoute(s,t.node,dest,'walk',{value:t.value})
  }
  if(!route)return complete(s,t,false,'路网中断')
  const part=route.parts[0]
  if(part.mode==='bus'||part.mode==='ferry'||railway(part.mode)){
    const pre=part.mode==='railCargo'?5:part.mode==='ferry'?(t.mode==='walk'?3:2):2
    return joinQueue(s,t,part,s.now+pre)
  }
  const arrive=movement(s,part,part.mode,t.count,[t.id])
  setOff(s,t,part,arrive,null)
}
export function legArrived(s,id,atDoor=false){
  const t=s.traffic.trips[id]
  if(!t)return
  if(atDoor)return complete(s,t,true)
  t.node=t.target
  continueTrip(s,t)
}
export function startTrip(s,request){
  const {kind='person',from,to,person:aid=0,mode,deadline,purpose,ref={},count=1}=request
  const who=person(s,aid),source=project(s,from),dest=project(s,to)
  const selected=mode?{mode}:source&&dest?chooseTrip(s,source,dest,who,s.now,{quick:true}):null
  const t={kind,id:++s.traffic.counter,from,to,node:request.resume||(source?address(source):''),ref,person:aid,purpose,count,deadline:deadline||0,
    value:who?.value||(kind==='freight'?4:.6),mode:selected?.mode||'walk',start:s.now,boardings:0,denied:0,steps:[],cost:0,
    reroutes:0,crossingFee:0,ferry:false,bridge:false,rail:false}
  if(ref.refusedBy){
    t.denied++
    t.steps.push({mode:'shuttle',at:s.now,start:t.node,denied:true,reason:'班车满员，改为自行返家',line:'企业班车'})
  }
  if(who?.trip)return complete(s,t,false,'上次行程尚未结束')
  if(!source||!dest||!selected)return complete(s,t,false,'缺少可达路线')
  if(who)who.trip=t.id
  s.traffic.trips[t.id]=t
  // The initial boarding still uses a personal schedule. Reuse the
  // just-scored geometry only before any time or network change.
  const initial=!request.resume&&selected.r&&who?.value===t.value?selected.r:null
  if(t.mode==='car'||t.mode==='taxi'){
    const managed=who&&t.mode==='car'&&s.traffic.streets
    const route=initial||(managed?driveRoute(s,source,dest,who,t.value):findRoute(s,source,dest,t.mode,{value:t.value}))
    if(!route)return complete(s,t,false,managed?'缺少道路或空闲泊位':'缺少道路')
    if(managed)reserveParking(s,t,route.parking)
    t.cost=money((t.mode==='taxi'?14+route.length*.002:1.5+route.length*.0009)*count)
    t.target=t.node
    schedule(s,s.now+(t.mode==='taxi'?7:2),'leg',{id:t.id},3)
  }else continueTrip(s,t,initial)
  return t.id
}
// The coach owns road occupancy. Personal tickets keep unique trip IDs and
// follow the same vehicle without joining the ferry queue a second time.
export function startCharter(s,f,b,riders){
  const traffic=s.traffic,masterId=traffic.counter+riders.length+1
  const tickets=riders.map(a=>{
    const id=++traffic.counter
    traffic.trips[id]={id,kind:'person',person:a.id,count:1,from:b.from,to:b.to,purpose:'return',mode:'shuttle',
      employer:f.id,start:b.at,steps:[],denied:0,boardings:0,cost:0,crossingFee:0,convoy:masterId,
      ref:{person:a.id,family:a.family,to:b.to,purpose:'return'}}
    a.trip=id
    return id
  })
  startTrip(s,{kind:'shuttle',from:b.from,to:b.to,purpose:'return',count:tickets.length,mode:'coach',ref:{firm:f.id,number:b.number,tickets}})
}
export function verifyTraffic(s){
  verifyStreets(s)
  for(const t of Object.values(s.traffic.trips)){
    if(t.convoy)check(s.traffic.trips[t.convoy]?.ref.tickets.includes(t.id)&&person(s,t.person)?.trip===t.id,'班车车票无法对应到乘客')
    if(t.kind==='shuttle')check(t.ref.tickets.length===t.count&&t.ref.tickets.every(id=>s.traffic.trips[id]?.convoy===t.id),'班车乘客记录错误')
  }
  for(const v of s.traffic.vehicles){
    if(v.mode!=='ferry'||!v.deck)continue
    check(Math.abs(v.lane)===1&&v.pcu<=8&&sum(v.deck,kind=>kind==='truck'?2:1)===v.pcu,'渡轮车位数量异常')
  }
  for(const run of Object.values(s.traffic.runs)){
    check(run.seats<=run.capacity&&run.pcu<=8&&run.seats>=0&&run.pcu>=0,'交通运力记录溢出')
    if(run.times){
      check(run.times.length===run.part.keys.length+1&&run.times.every((v,i)=>Number.isSafeInteger(v)&&(!i||v>=run.times[i-1])),'班次时刻失效')
      check(run.loads.length===run.part.keys.length&&run.loads.every(v=>v>=0&&v<=run.capacity),'区间超载')
    }
    for(const id of run.ids)check(s.traffic.trips[id]?.run===run.key,'乘客与车辆对应失效')
  }
  return true
}
