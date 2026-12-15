import {address,graph,resetFlow} from './network.mjs'
import {street,nodeKey} from './land.mjs'
import {day,check,number,note,project,person,money} from './common.mjs'
import {revenue} from './finance.mjs'

// Shared parking is a management decision on city property. No private
// concession or private residential garage is converted into public land.
const publicLots={hall:38,station:24,venue:34,depot:16,clinic:12,park:8,hospital:48}
export function potential(p){
  if(!p||p.fund!=='city'||p.contract?.operation)return 0
  if(street(p))return p.shape||p.busPriority?0:Math.floor(p.length/20)
  return publicLots[p.type]||0
}
export function spaces(s,p){
  const cap=potential(p)
  return Math.min(cap,s.traffic.streets?.spaces[p.id]??(street(p)?cap:0))
}
export function usedSpaces(s,id){return s.traffic.streets?.counts[id]||0}
function checkPlan({cycle,east,offset}){
  number(cycle,60,180,'周期',true)
  number(east,25,75,'东西绿灯占比',true)
  number(offset,0,cycle-1,'相位提前秒数',true)
}
const localPools=new WeakMap()
export function manageStreet(s,c){
  const book=s.traffic.streets
  if(c.op==='enable'){
    check(!book,'已接入街道管理')
    s.policy.parkingFare??=0
    s.traffic.streets={lights:{},totals:{},drivers:{},counts:{},spaces:{}}
    resetFlow(s)
    note(s,'交通','路口按实际相位放行。公有街道路边泊位开放，公共停车场可按地块开放。')
    return
  }
  check(book,'请先启用信号与停车')
  const g=graph(s)
  if(c.op==='signal'){
    const {at,cycle,east,offset}=c
    check(g.nodes.get(at)?.junction,'只能调整通行中的交叉口')
    const plan={cycle,east,offset}
    checkPlan(plan)
    book.lights[at]=plan
    resetFlow(s)
    note(s,'交通','路口（'+at+'）调整为 '+cycle+' 秒周期，东西占有效绿灯的 '+east+'%。')
    return
  }
  check(c.op==='spaces','管理命令无效')
  const p=project(s,c.id),cap=potential(p)
  check(Number.isInteger(c.id)&&cap&&p.status==='open','请选择已交付的公有街道或配套停车场')
  number(c.spaces,0,cap,'开放泊位',true)
  check(c.spaces>=usedSpaces(s,p.id),'仍有车辆停放或已预约，不能缩减至该数量')
  book.spaces[p.id]=c.spaces
  localPools.delete(g)
  note(s,'交通',p.name+'开放 '+c.spaces+' 个公共泊位。',0,{project:p.id})
}

// A pool represents one street or one parking facility. Access must be
// within 180 metres on the walking graph, never across an unbridged river.
function candidates(s,g,key){
  let cache=localPools.get(g)
  if(!cache){
    const access=new Map()
    for(const p of s.projects){
      if(p.status!=='open'||!spaces(s,p))continue
      for(const point of p.points||[p.access]){
        const k=nodeKey(...point)
        if(!access.has(k))access.set(k,[])
        access.get(k).push(p)
      }
    }
    cache={access,near:new Map()}
    localPools.set(g,cache)
  }
  if(cache.near.has(key))return cache.near.get(key)
  const found=new Map(),seen=new Map([[key,0]]),queue=[key]
  for(let i=0;i<queue.length;i++){
    const here=queue[i],distance=seen.get(here),n=g.nodes.get(here)
    if(!n)continue
    for(const p of cache.access.get(here)||[]){
      if(!found.has(p.id)||found.get(p.id).distance>distance)found.set(p.id,{p,node:here,distance})
    }
    for(const e of n.next){
      const d=distance+e.length
      if(e.type==='ferry'||e.type==='rail'||d>180||d>=(seen.get(e.to)??Infinity))continue
      seen.set(e.to,d);queue.push(e.to)
    }
  }
  const list=Array.from(found.values()).sort((a,b)=>a.distance-b.distance||a.p.id-b.p.id)
  cache.near.set(key,list)
  return list
}
export function parkingOffer(s,to,who){
  if(!s.traffic.streets||!to||typeof to==='string'||to.units)return null
  const g=graph(s)
  for(const {p,node,distance} of candidates(s,g,address(to))){
    if(!p.on||usedSpaces(s,p.id)-(s.traffic.streets.drivers[who.id]?.pool===p.id?1:0)>=spaces(s,p))continue
    return {pool:p.id,node,distance,fee:s.policy.parkingFare}
  }
  return false
}
function release(s,id){
  const book=s.traffic.streets,old=book.drivers[id]
  if(!old)return
  delete book.drivers[id]
  const left=--book.counts[old.pool]
  if(!left)delete book.counts[old.pool]
}
export function reserveParking(s,t,offer){
  const book=s.traffic.streets
  if(!book||!t.person)return
  release(s,t.person)
  if(!offer)return
  const id=offer.pool
  book.counts[id]=(book.counts[id]||0)+1
  book.drivers[t.person]={pool:id,at:s.now,trip:t.id}
  t.parking=offer
}
export function settleParking(s,t,ok){
  const park=t.parking
  if(!park)return
  if(!ok){
    release(s,t.person)
    return
  }
  const p=project(s,park.pool)
  t.cost=money(t.cost+park.fee)
  s.stats.parked=(s.stats.parked||0)+1
  s.stats.parkingFees=money((s.stats.parkingFees||0)+park.fee)
  if(park.fee){
    revenue(s,park.fee,'停车费',p.name+'公共泊位',{person:t.person,project:p.id})
    p.publicFees=money(p.publicFees+park.fee)
  }
}
export function parkingDay(s){
  const book=s.traffic.streets
  if(!book)return
  for(const [id,d] of Object.entries(book.drivers)){
    if(!s.traffic.trips[d.trip]&&(!person(s,id)?.local||d.at<=s.now-day||!project(s,d.pool)?.on))release(s,id)
  }
  book.totals={}
}
export function verifyStreets(s){
  const book=s.traffic.streets
  if(!book)return
  number(s.policy.parkingFare,0,40,'停车费',true)
  const point=/^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/
  for(const [key,v] of Object.entries(book.lights)){
    check(point.test(key),'信号坐标无效')
    checkPlan(v)
  }
  for(const [key,v] of Object.entries(book.totals)){
    check(point.test(key)&&[v.ew,v.ns,v.delay].every(a=>Number.isSafeInteger(a)&&a>=0),'路口统计异常')
  }
  for(const [key,v] of Object.entries(book.spaces)){
    const p=project(s,key)
    check(p&&String(p.id)===key,'停车位置无效')
    number(v,0,street(p)?Math.floor(p.length/20):publicLots[p.type]||0,'公共泊位',true)
  }
  const counts={}
  for(const [key,d] of Object.entries(book.drivers)){
    check(person(s,key)&&String(person(s,key).id)===key&&Number.isInteger(d.pool)&&project(s,d.pool),'预约记录异常')
    number(d.at,0,s.now,'预约时间',true)
    number(d.trip,1,s.traffic.counter,'泊车行程',true)
    counts[d.pool]=(counts[d.pool]||0)+1
  }
  check(Object.keys(counts).length===Object.keys(book.counts).length&&Object.keys(counts).every(id=>book.counts[id]===counts[id]),'占用泊位数量异常')
  for(const t of Object.values(s.traffic.trips))if(t.parking){
    const d=book.drivers[t.person],p=t.parking
    check(t.mode==='car'&&d?.trip===t.id&&d.pool===p.pool&&point.test(p.node),'行程对应泊位缺失')
    number(p.fee,0,40,'预约价格',true)
    number(p.distance,0,180,'泊车距离')
  }
}
