// Municipal staff can study any operating street, including ones drawn by
// the player. Simulation caches, site tests and routes are shared with
// ordinary projects. A survey never reserves a parcel or advances the RNG.
import {quote,skeleton,nodeKey,intersects} from './land.mjs'
import {streetSections,frontageSpec} from './fronts.mjs'
import {estimate} from './traffic.mjs'
import {project,household,firm,person,sum,money,check,dayStart} from './common.mjs'
import {catalog} from './defs.mjs'
import {findRoute,groupFor,connected} from './network.mjs'
import {layouts} from './plans.mjs'

export const studyTypes={school:'社区学校',care:'托育园',clinic:'社区诊所',residence:'出租公寓',park:'街心花园',bridge:'跨河桥'}
export const studyUnit={school:'名学童',care:'名幼儿',clinic:'户家庭',residence:'个岗位',park:'名居民',bridge:'名职工'}
const store=new WeakMap()
const power=(s,p)=>s.service.grids.find(g=>g.id===groupFor(s,p)?.pipes)
const usable=(s,p)=>!!groupFor(s,p)?.street
const name=(s,p)=>project(s,p.id)?.name||'沿街'
const distance=(s,a,b)=>{
  const r=findRoute(s,a,b,'walk',{avoid:'ferry'})
  return r?r.minutes+2:Infinity
}
function demand(s,type){
  const groups=new Map()
  const add=(p,count,short)=>{
    if(!p?.on||!count)return
    let v=groups.get(p.id)
    if(!v){v={p,count:0,short:0};groups.set(p.id,v)}
    v.count+=count;v.short+=short
  }
  if(type==='residence'){
    for(const f of s.firms)if(!f.closed&&f.status!=='bankrupt')add(project(s,f.project),f.target,Math.max(0,f.target-f.workers.length))
  }else for(const h of s.families){
    if(!h.local||!h.home)continue
    const p=project(s,h.home)
    if(type==='clinic')add(p,1,h.clinic?0:1)
    else for(const id of h.memberIds){
      const a=person(s,id)
      if(!a?.local||!a.alive)continue
      if(type==='park')add(p,1,0)
      if(type==='school'&&a.age>=6&&a.age<18)add(p,1,a.school?0:1)
      if(type==='care'&&a.age<6)add(p,1,h.care?0:1)
    }
  }
  return [...groups.values()]
}
function workforce(s){
  const groups=new Map()
  for(const a of s.people){
    if(!a.local||!a.alive||!a.job)continue
    const home=project(s,household(s,a.family)?.home),dest=project(s,firm(s,a.job.firm)?.project)
    if(!home?.on||!dest?.on)continue
    const key=home.id+'-'+dest.id
    if(!groups.has(key))groups.set(key,{home,dest,count:0,base:distance(s,home,dest)})
    groups.get(key).count++
  }
  return [...groups.values()]
}
function bridgeScore(s,p,demand){
  const [a,b]=p.points.map(access=>({access}))
  const cross=Math.ceil(p.length/78),origins=[]
  let reach=0,gain=0,elapsed=0
  const walk=(x,y)=>distance(s,x,y)-2
  for(const r of demand){
    const v=Math.min(walk(r.home,a)+walk(b,r.dest),walk(r.home,b)+walk(a,r.dest))+cross+2
    if(v>15||v>=r.base)continue
    reach+=r.count;elapsed+=v*r.count
    if(!Number.isFinite(r.base)||r.base>15)gain+=r.count
    origins.push({id:r.home.id,to:r.dest.id,count:r.count,minutes:v})
  }
  return {reach,gain,minutes:reach?money(elapsed/reach):null,ready:true,
    merged:groupFor(s,a)?.pipes!==groupFor(s,b)?.pipes,origins}
}
function services(s,p,demand){
  const grid=power(s,p),kw=(grid?grid.kw-grid.kwDemand:0)-p.kw,water=(grid?grid.water-grid.waterDemand:0)-p.water
  const ready=kw>=0&&water>=0
  let reach=0,gain=0,elapsed=0
  const origins=[],transfer=[]
  const hour=p.type==='clinic'?570:445
  for(const r of demand){
    const v=p.type==='residence'?distance(s,p,r.p):distance(s,r.p,p)
    if(v>15){
      if(!['school','care','clinic'].includes(p.type))continue
      const path=findRoute(s,r.p,p,'walk')
      if(path?.ferry&&path.minutes<=50){
        const ride=estimate(s,path,dayStart(s.now)+hour,false)
        if(ride.minutes<=50)transfer.push({id:r.p.id,count:r.count,short:r.short,minutes:ride.minutes,fare:ride.cost})
      }
      continue
    }
    reach+=r.count;gain+=r.short;elapsed+=r.count*v
    origins.push({id:r.p.id,count:r.count,short:r.short,minutes:v})
  }
  origins.sort((a,b)=>b.short-a.short||b.count-a.count||a.id-b.id)
  const ferry=sum(transfer,r=>r.count),assisted=sum(transfer,r=>r.short)
  return {kw,water,ready,reach,gain,minutes:reach?money(elapsed/reach):null,origins,transfer,ferry,assisted,
    ferryMinutes:ferry?money(sum(transfer,r=>r.minutes*r.count)/ferry):null}
}
// Access and utilities first. No generic composite points are awarded.
// Separate places to avoid presenting a one-metre shift as a new option.
function compare(a,b){
  return Number(b.ready)-Number(a.ready)||b.gain-a.gain||(b.assisted||0)-(a.assisted||0)||b.reach-a.reach||
    (b.ferry||0)-(a.ferry||0)||(a.ferryMinutes||0)-(b.ferryMinutes||0)||
    (a.minutes??0)-(b.minutes??0)||a.site.cost-b.site.cost||Number(b.reserved)-Number(a.reserved)||
    a.site.x-b.site.x||a.site.z-b.site.z
}
function assess(s,type){
  const sk=skeleton(s),plans=layouts[s.map],sites=[],seen=new Set()
  const roads=streetSections(s).filter(r=>project(s,r.id).on)
  const bridge=type==='bridge',needs=bridge?workforce(s):demand(s,type)
  const suppliers=s.projects.filter(p=>p.type==='depot'&&p.on)
  function offer(spec,reserved=false,road=null){
    const key=[spec.x,spec.z,bridge?spec.endX:spec.turn,bridge?spec.endZ:0].join('/')
    if(seen.has(key))return
    seen.add(key)
    const q=quote(s,spec,{sk})
    if(!q.ok)return
    const p=q.site
    let stats
    if(bridge){
      const ends=p.points.map(access=>({access}))
      if(!ends.every(v=>usable(s,v))||!ends.some(v=>suppliers.some(d=>connected(s,d,v))))return
      stats=bridgeScore(s,p,needs)
    }else{
      if(!usable(s,p)||!suppliers.some(d=>connected(s,p,d)))return
      const entrance=sk.nodes.get(nodeKey(...p.access))
      if(road&&!entrance?.streets.includes(road.id))return
      road??=roads.find(r=>entrance?.streets.includes(r.id))
      stats=services(s,p,needs)
    }
    sites.push({spec:{...spec},site:p,...stats,reserved,street:road?.id||0})
  }
  for(const t of [...plans.future,...plans.lots,plans.bridge])if(t.type===type)offer(t,true)
  if(bridge){
    const byLine=new Map()
    for(const n of sk.nodes.values()){
      const r=n.streets.find(id=>project(s,id).on)
      if(!r)continue
      for(const axis of [0,1]){
        const key=axis+'/'+n.pt[axis]
        let row=byLine.get(key)
        if(!row){row=[];byLine.set(key,row)}
        for(const other of row){
          const [x,z]=other.pt,[endX,endZ]=n.pt
          if(Math.abs(x-endX)+Math.abs(z-endZ)<60)continue
          if(Math.abs(n.pt[2]-other.pt[2])>=Math.hypot(endX-x,endZ-z)*.063)continue
          offer({type,x,z,endX,endZ,label:name(s,{id:r}).slice(0,9)+'跨河桥'})
        }
        row.push(n)
      }
    }
  }else for(const r of roads){
    const w=catalog[type].w
    for(const sign of [-1,1])for(let x=r.a+w/2;x<=r.b-w/2;x+=4){
      const i=Math.floor((x-r.a)/20)
      const {spec}=frontageSpec(s,sk,r,{finance:'city'},sign,x,i,type)
      const place=r.sides[+(sign>0)]
      spec.label=r.name.slice(0,9)+place+String(i+1)+({school:'小学',clinic:'诊所',care:'托育园',park:'花园',residence:'公寓'})[type]
      if(type==='residence')spec.floors=catalog[type].levels[2]
      offer(spec,false,r)
    }
  }
  sites.sort(compare)
  const options=[]
  for(const a of sites){
    const p=a.site
    if(options.some(({site:q})=>p.rect?intersects(p.rect,q.rect,2):
      Math.min(...p.points.flatMap(([x,z])=>q.points.map(([u,v])=>Math.hypot(u-x,v-z))))<32))continue
    options.push(a)
    if(options.length===3)break
  }
  return {type,at:s.now,count:sites.length,roads:roads.length,options,
    demand:sum(needs,r=>r.count),unmet:sum(needs,r=>r.short||0)}
}
export function siteStudy(s,type){
  check(Object.hasOwn(studyTypes,type),'请选择可比较的设施')
  const token=[s.now,s.networkVersion,s.visualVersion,s.revision].join('/')
  let record=store.get(s)
  if(!record||record.token!==token){record={token,values:new Map()};store.set(s,record)}
  if(!record.values.has(type))record.values.set(type,assess(s,type))
  return record.values.get(type)
}
export function siteFacts(s,t){
  const {spec,site,origins,transfer,...metrics}=t
  return {...metrics,at:s.now,seats:catalog[site.type].seats||0,homes:site.units||0,cost:site.cost,excavation:site.excavation}
}
