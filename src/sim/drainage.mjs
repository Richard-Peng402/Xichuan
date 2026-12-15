// Small-catchment model. A millimetre of rainfall over one m² produces
// one litre before infiltration. All shared storage is allocated once.
// The projections and storm history are game parameters in SI units.
import {catalog} from './defs.mjs'
import {clamp,day,dayIndex,chance,firm,project,sum,check,pushTail} from './common.mjs'
import {street,nodeKey,skeleton,frontage,setbackFor,quote} from './land.mjs'
import {installed} from './upgrades.mjs'
export const designRain=46
export function horizontal(x,z,a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1]
  const k=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1)
  return Math.hypot(x-a[0]-k*dx,z-a[1]-k*dz)
}
export function nearest(p,line){
  let d=Infinity
  for(let i=1;i<line.points.length;i++)d=Math.min(d,horizontal(p.x,p.z,line.points[i-1],line.points[i]))
  return d
}
// Street drainage does not cross open water or borrow the power graph.
// A street closure leaves the buried culvert in place.
function basinIds(lines){
  const parents=new Map(),nodes=new Map()
  function root(i){
    let k=i
    while(parents.has(k))k=parents.get(k)
    if(k!==i)parents.set(i,k)
    return k
  }
  for(const p of lines){
    for(const [x,z] of p.points){
      const k=nodeKey(x,z),id=nodes.get(k)
      if(!id)nodes.set(k,p.id)
      else if(root(id)!==root(p.id))parents.set(root(id),root(p.id))
    }
  }
  return root
}
function capacity(s,p){
  const rated=installed(p)
  if(p.type==='park')return Math.round(rated*(p.condition>=35?1:.62))
  if(!p.on||p.broken||p.closedUntil>s.now)return 0
  const staff=firm(s,p.firm)?.workforce??1
  return Math.round(rated*clamp(.42+staff*.72,.42,1)*clamp(p.condition/70,0,1))
}
function exposure(t){
  if(!t.net)return 0
  const saturation=t.net/Math.max(1,t.length)
  return clamp(Math.round(27-(t.low+1.45)*17+14*saturation+(t.condition<70?8:0)),1,99)
}
export function catchments(s,mm=designRain,proposal=null){
  const open=s.projects.filter(p=>p.status==='open')
  if(proposal)open.push({...proposal,status:'open',on:true,condition:100,id:s.projects.length+1})
  const streets=open.filter(street),area=basinIds(streets)
  const rows=streets.map(p=>({
    id:p.id,width:catalog[p.type].w,low:Math.min(...p.points.map(q=>q[2])),group:area(p.id),
    length:p.length||Math.max(1,p.points.length-1)*20,condition:p.condition,
    area:0,roof:0,storage:0,devices:[],plots:[],nearby:[]
  }))
  const devices=[]
  let hard=0
  for(const t of rows){
    t.area=t.length*t.width
    hard+=t.area
  }
  for(const p of open){
    // A scenic footprint reserves space only. It has no roof load or outlet.
    if(!p.rect||p.type==='monument')continue
    const control=p.type==='park'||p.type==='basin'
    const pads=p.type==='park'?0:p.w*p.d
    hard+=pads
    if(!rows.length)continue
    let best=Infinity,owner
    for(let k=0;k<streets.length;k++){
      const dist=nearest(p,streets[k])
      if(dist<best){best=dist;owner=rows[k]}
      if(p.units&&dist<=72)rows[k].nearby.push(p.id)
    }
    // A corner parcel has just one outlet. No area is counted twice.
    owner.roof+=pads*(p.type==='basin'?.2:.68)
    owner.plots.push(p.id)
    if(!control)continue
    const radius=p.type==='park'?88:245,links=[]
    for(let k=0;k<streets.length;k++){
      const d=nearest(p,streets[k])
      if(rows[k].group===owner.group&&d<=radius&&Math.abs(rows[k].low-p.y)<(p.type==='park'?3.4:9))links.push(rows[k].id)
    }
    devices.push({id:p.id,rated:installed(p),capacity:capacity(s,p),remaining:0,used:0,links,allocations:[]})
  }
  for(const t of rows){
    t.gross=t.net=Math.round((t.area*.89+t.roof)*mm/1000)
    t.before=exposure(t)
  }
  // Prefer local rain gardens first, then the wider pump catchment.
  // Divide pumping between the most vulnerable streets in small increments.
  devices.sort((a,b)=>a.links.length-b.links.length||a.id-b.id)
  for(const d of devices){
    const choices=rows.filter(t=>d.links.includes(t.id))
    let available=d.capacity
    const allocations=new Map()
    while(available>0){
      let best=-1,first
      for(const t of choices){
        const score=exposure(t)
        if(t.net&&score>best){first=t;best=score}
      }
      if(!first)break
      const amount=Math.min(20,first.net,available)
      first.net-=amount;first.storage+=amount;available-=amount
      allocations.set(first.id,(allocations.get(first.id)||0)+amount)
    }
    for(const [id,amount] of allocations){
      d.allocations.push({id,amount})
      choices.find(t=>t.id===id).devices.push({id:d.id,amount})
    }
    d.used=d.capacity-available;d.remaining=available
  }
  for(const t of rows){
    t.risk=exposure(t)
    t.flood=t.low<0&&t.risk>=49&&t.net>t.length*.4
  }
  rows.sort((a,b)=>b.risk-a.risk||b.net-a.net||a.id-b.id)
  const gross=sum(rows,t=>t.gross),held=sum(devices,d=>d.used)
  return {mm,hard:Math.round(hard),gross,held,net:gross-held,rows,devices}
}
function report(s,data){
  const v=s.services
  v.runoff=data.net;v.hardscape=data.hard;v.held=data.held;v.gross=data.gross;v.rain=data.mm
  for(const t of data.rows){
    const p=project(s,t.id)
    p.runoff=t.net;p.floodRisk=t.risk;p.rainHeld=t.storage
  }
  for(const d of data.devices){
    const p=project(s,d.id)
    p.retained=d.used;p.retention=d.capacity
    p.outlets=d.links
  }
}
export function surveyDrainage(s){
  const data=catchments(s)
  report(s,data)
  return data
}
export function beginStorm(s,mm){
  const v=s.services
  mm??=32+Math.floor(chance(s.initialSeed^Math.imul(dayIndex(s.now),140913))*47)
  check(Number.isInteger(mm)&&mm>=10&&mm<=140,'降雨量异常')
  const data=catchments(s,mm)
  const roads=data.rows.filter(t=>t.flood&&project(s,t.id).on)
  const first=roads[0]
  const record={at:s.now,mm,gross:data.gross,held:data.held,net:data.net,exposed:roads.length,
    protected:data.rows.filter(t=>t.low<0&&t.before>=49&&!t.flood).map(t=>t.id),
    road:first?.id||0,risk:first?.risk||0,minutes:0,households:0}
  if(first){
    record.minutes=Math.round(clamp((first.risk-20)*13+first.net*.72,150,1400))
    record.households=sum(first.nearby,id=>project(s,id).households.length)
    const p=project(s,first.id)
    // Depth over the road crown, capped below the top of the kerb.
    p.pondDepth=clamp(Math.round(3+first.net/Math.max(1,first.length*first.width)*94),5,15)
    p.waterline=first.low+.055+p.pondDepth/100
    record.depth=p.pondDepth
    p.floods=(p.floods||0)+1;p.lastFlood=s.now
    for(const id of first.nearby){
      const home=project(s,id)
      home.lastFlood=s.now;home.floodStreet=p.id
    }
  }
  s.weather.rain=mm
  pushTail(v.storms??=[],record,48)
  return record
}
export function verifyStorms(s){
  const v=s.services
  if(v.held!=null)check(v.gross===v.runoff+v.held&&v.held>=0&&v.runoff>=0,'径流总量不符')
  for(const r of v.storms||[]){
    check(Number.isInteger(r.gross)&&r.gross===r.net+r.held&&r.held>=0&&r.net>=0&&r.mm>=10&&r.mm<=140,'雨量记录异常')
    if(r.road)check(street(project(s,r.road))&&r.minutes>=15,'积水路段异常')
  }
}

// The search is performed only on request. Each candidate is subjected
// to the same street frontage, slope, water and parcel checks as a manual lot.
export function floodSite(s,mm,type='basin'){
  check(type==='basin'||type==='park','请选择调蓄泵站或街心花园')
  const sk=skeleton(s),data=catchments(s,mm),c=catalog[type]
  const target=data.rows[0],focus=project(s,target?.id)
  check(focus,'需要先建成一条街道')
  let best=null
  const candidates=[]
  for(const a of sk.nodes.values()){
    if(!a.streets.some(id=>project(s,id)?.on))continue
    for(let turn=0;turn<4;turn++){
      const [dx,dz]=frontage(turn),gap=a.w*.5+c.d*.5+setbackFor(type)
      const spec={type,x:Math.round(a.pt[0]-dx*gap),z:Math.round(a.pt[1]-dz*gap),turn}
      const dist=nearest(spec,focus)
      if(dist<=(type==='park'?88:245))candidates.push({spec,dist})
    }
  }
  candidates.sort((a,b)=>a.dist-b.dist)
  for(const {spec,dist} of candidates){
    const q=quote(s,spec,{sk})
    if(!q.ok)continue
    const after=catchments(s,mm,q.site)
    const link=after.rows.find(t=>t.id===target.id)
    if(link.net>=target.net)continue
    const benefit=1000000*(target.flood&&!link.flood)+1000*(target.risk-link.risk)+(data.net-after.net)-dist*.1-q.site.cost/10000
    if(!best||best.benefit<benefit)best={spec,benefit}
  }
  check(best,'高风险道路附近没有可减轻径流的空地。可尝试扩大已建调蓄设施或先增设支路。')
  return best.spec
}
