import {signalFor} from './phase.mjs'
import {nativeRoute} from '../native/paths.mjs'
import {schoolStatus} from './school.mjs'
import {dockPower} from './handling.mjs'
import {railMinutes,railPassenger,railSeats,metroSeats,railway} from './rail.mjs'
import {installed} from './upgrades.mjs'
import {catalog} from './defs.mjs'
import {clamp,money,open,project,sum} from './common.mjs'
import {nodeKey,distance,street,crossing} from './land.mjs'

const cache=new WeakMap()
export function operable(s,p){return open(p)&&!(p.closedUntil>s.now)&&!p.broken&&!p.embargo}
export function legalToll(p){
  const c=p.contract
  return c?.operation&&c.feeApproved&&!c.ended?c.price:0
}
function buildGraph(s){
  const nodes=new Map(),links=new Map(),edges=[]
  let rails=0,cargoRails=0
  function add(pos){
    const key=nodeKey(...pos)
    let n=nodes.get(key)
    if(!n){n={key,pos,index:nodes.size,next:[],width:0,junction:false,street:false};nodes.set(key,n)}
    return n
  }
  for(const p of s.projects){
    if(!p.points||!operable(s,p))continue
    const rail=p.type==='rail'
    if(rail){
      if(!p.on)continue
      rails++
      if(!p.underground)cargoRails++
    }
    const def=catalog[p.type],isStreet=street(p)
    let a=add(p.points[0])
    for(let i=1;i<p.points.length;i++){
      const b=add(p.points[i]),length=distance(a.pos,b.pos)
      const capacity=rail?(p.underground?metroSeats:railSeats):p.type==='ferry'?8:Math.max(4,def.lanes*5-(p.busPriority?3:0))
      for(const [from,to] of [[a,b],[b,a]]){
        const key=from.key+'>'+to.key+(rail?'#R'+p.id:'')
        const grade=(to.pos[2]-from.pos[2])/length
        const e={key,reverse:edges.length^1,pid:p.id,type:p.type,from:from.key,to:to.key,source:from.index,destination:to.index,pos:to.pos,length,grade,capacity,first:from===a?i-1:i,last:from===a?i:i-1,timing:null,flow:-1,poor:false,priority:undefined,bucket:null,volume:null}
        if(p.underground)e.underground=true
        if(!rail)from.width=Math.max(from.width,def.w)
        from.street||=isStreet
        from.next.push(e)
        links.set(key,e);edges.push(e)
      }
      a=b
    }
  }
  const index=Array.from(nodes.values())
  for(const n of index)n.junction=n.next.length>=3&&n.next.filter(e=>e.type!=='rail').length>=3
  function label(key,canReach){
    let count=0
    for(const n of nodes.values()){
      if(n[key])continue
      n[key]=++count
      const stack=[n]
      while(stack.length){
        const v=stack.pop()
        for(const edge of v.next){
          const next=index[edge.destination]
          if(!next[key]&&canReach(edge)){next[key]=count;stack.push(next)}
        }
      }
    }
  }
  label('component',edge=>edge.type!=='rail')
  label('pipes',edge=>edge.type!=='ferry'&&edge.type!=='rail')
  if(rails)label('railComponent',()=>true)
  if(rails!==cargoRails)label('goodsComponent',edge=>!edge.underground)
  const cargoRegion=rails===cargoRails?'railComponent':'goodsComponent'
  // Values of time can change a path only when a connected component
  // contains a priced connection. Reuse route geometry in free networks.
  const priced=new Set()
  for(const p of s.projects)if(crossing(p)&&operable(s,p)&&(p.type==='ferry'||p.contract)){
    priced.add(nodes.get(address(p))?.component)
  }
  return {version:s.networkVersion,nodes,links,edges,priced,rails,cargoRails,cargoRegion,flow:0,
    index,trees:new Map(),heap:{cost:[],id:[],size:0},sections:new WeakMap(),segments:new WeakMap(),seen:new Uint32Array(nodes.size),distance:new Float64Array(nodes.size),prev:Array(nodes.size),search:0,paths:new Map(),bundles:new Map()}
}
// Keep hot edge references on the graph. A trip still records portable
// direction keys only. After loading or a closure they must resolve again.
export function edgeList(g,keys){
  let edges=g.sections.get(keys)
  if(edges)return edges
  edges=[]
  for(const key of keys){
    const e=g.links.get(key)
    if(!e)return null
    edges.push(e)
  }
  g.sections.set(keys,edges)
  return edges
}
export function graph(s){
  let g=cache.get(s)
  if(!g||g.version!==s.networkVersion){g=buildGraph(s);cache.set(s,g)}
  return g
}
export function resetFlow(s){
  const g=cache.get(s)
  if(g){g.paths.clear();g.bundles.clear();g.trees.clear();g.lines=null;g.flow++}
}
export function invalidate(s){
  s.networkVersion++
  cache.delete(s)
}
const addresses=new WeakMap()
export function address(p){
  const v=p?.access||p?.points?.[0]
  if(!v)return null
  const last=addresses.get(v)
  if(last&&last.x===v[0]&&last.z===v[1])return last.key
  const key=nodeKey(v[0],v[1])
  addresses.set(v,{x:v[0],z:v[1],key})
  return key
}
export function groupFor(s,p){
  return graph(s).nodes.get(address(p))
}
export function attached(s,p){return !!groupFor(s,p)?.street}
export function connected(s,p,q){
  const key=graph(s).rails?'railComponent':'component'
  const group=groupFor(s,p)?.[key]
  return !!group&&group===groupFor(s,q)?.[key]
}
// Feeder capacity is allocated within a connected pipe grid, never over a ferry.
// Loss of electricity shuts down pumping even if the pipe itself remains intact.
export function distribute(s){
  const g=graph(s),grids=new Map(),depots=new Set(),lines=new Set(),tracks=[],yards=[]
  const levels={water:0,clinic:1,care:2,residence:3,villa:3,school:4,safety:4,station:5,depot:6,hall:7,shop:8}
  for(const p of s.projects){
    if(!open(p))continue
    if(p.type==='rail')tracks.push([p,p.on])
    if(p.type==='depot')yards.push([p,p.on])
    p.on=false;p.connected=false;p.powered=false;p.watered=false;p.transit=false
    p.issue=''
    if(!operable(s,p)){
      p.issue=p.broken?'失修停用':p.embargo?'合同中止':(p.closureReason||'临时停用')
      continue
    }
    if(p.type==='rail')continue
    if(p.points||p.type==='monument'){p.on=true;continue}
    const n=g.nodes.get(address(p))
    if(!n?.street){p.issue='出入口道路未通';continue}
    let grid=grids.get(n.pipes)
    if(!grid){
      grid={id:n.pipes,comp:n.component,sites:[],kw:0,water:0,kwUsed:0,waterUsed:0,kwDemand:0,waterDemand:0}
      grids.set(n.pipes,grid)
    }
    if(p.type==='power')grid.kw+=Math.floor(installed(p)*(p.condition<35?.72:1))
    grid.sites.push(p)
  }
  for(const grid of grids.values()){
    grid.sites.sort((a,b)=>(levels[a.type]??9)-(levels[b.type]??9)||a.id-b.id)
    for(const p of grid.sites){
      grid.kwDemand+=p.kw
      grid.waterDemand+=p.water
      if(grid.kw-grid.kwUsed>=p.kw){
        grid.kwUsed+=p.kw;p.powered=true
        if(p.type==='water')grid.water+=Math.floor(installed(p)*(p.condition<35?.72:1))
      }else p.issue='电力未接通或容量不足'
    }
    for(const p of grid.sites){
      if(!p.powered)continue
      if(grid.water-grid.waterUsed>=p.water){
        grid.waterUsed+=p.water;p.watered=true
        p.on=true
        if(p.type==='depot')depots.add(grid.comp)
        if(p.type==='station')lines.add(grid.comp)
      }else p.issue='供水未接通或容量不足'
    }
  }
  // Two substations share traction demand equally. Reserve both shares
  // atomically (including the case where both ends use the same grid).
  let changed=false
  for(const [p,was] of tracks){
    if(operable(s,p)){
      const ends=p.points.map(a=>g.nodes.get(nodeKey(...a)))
      const demand=new Map()
      p.connected=ends.every(n=>n?.street)
      for(const n of ends){
        const grid=grids.get(n?.pipes)
        if(grid)demand.set(grid,(demand.get(grid)||0)+p.kw/2)
      }
      for(const [grid,kw] of demand)grid.kwDemand+=kw
      if(!p.connected)p.issue='站外接驳街道已关闭'
      else if(ends.some(n=>!grids.has(n.pipes))||[...demand].some(([a,kw])=>a.kwUsed+kw>a.kw)){
        p.issue='两端牵引变电所均需 '+p.kw/2+' 千瓦'
      }else{
        for(const [grid,kw] of demand)grid.kwUsed+=kw
        p.powered=true;p.on=true
      }
    }
    if(!!was!==p.on)changed=true
  }
  if(changed)invalidate(s)
  const live=changed?graph(s):g
  // A freight path can connect an otherwise landlocked district to a
  // depot, without taking a water pipe or a bus over the railway.
  const reach=new Set()
  if(live.cargoRails){
    for(const p of s.projects)if(p.on&&p.type==='depot')reach.add(live.nodes.get(address(p))?.[live.cargoRegion])
  }
  const service={power:0,water:0,powerDemand:0,waterDemand:0,powerUsed:0,waterUsed:0,grids:[]}
  for(const g of grids.values()){
    const {sites,...info}=g
    service.grids.push({...info,sites:sites.map(p=>p.id)})
    service.power+=g.kw;service.water+=g.water
    service.powerDemand+=g.kwDemand;service.waterDemand+=g.waterDemand
    service.powerUsed+=g.kwUsed;service.waterUsed+=g.waterUsed
    for(const p of sites){
      p.connected=depots.has(g.comp)||!!live.cargoRails&&reach.has(live.nodes.get(address(p))?.[live.cargoRegion]);p.transit=lines.has(g.comp)&&s.policy.bus
      if(p.vacant)p.issue='企业已清算，'+(p.type==='shop'?'铺面':p.type==='office'?'办公楼':'厂房')+'待租'
      if(!p.connected&&p.on&&(p.units||p.sector))p.issue='缺少可达的城际货站'
    }
  }
  s.service=service
  for(const p of s.projects)if(p.bell)schoolStatus(s,p)
  for(const [p,was] of yards)if(p.on!==!!was)dockPower(s,p)
  resetFlow(s)
  return service
}
export function serviceable(p){return p?.on&&p.connected}
export function ticket(s,p,mode){
  if(p.type==='rail'){
    const base=p.contract?legalToll(p):s.policy.railFare
    return money(base*(['truck','haul','railCargo'].includes(mode)?4:1))
  }
  if(!crossing(p))return 0
  if(p.type==='ferry'&&!p.contract)return mode==='truck'?32:mode==='car'?12:s.policy.ferryFare
  const price=legalToll(p)
  if(mode==='walk'&&p.type==='bridge')return 0
  return money(price*(mode==='truck'?2:mode==='bus'&&p.type==='bridge'?.25:1))
}
export function edgeMinutes(s,e,mode,network){
  if(e.type==='rail')return railMinutes(e.length)
  if(mode==='walk'&&e.type!=='ferry')return e.length/(78-Math.max(0,e.grade)*216)
  const g=network||graph(s),p=project(s,e.pid)
  const condition=p.condition<35
  if(!e.timing||e.flow!==g.flow||e.poor!==condition||e.priority!==p.busPriority){
    e.timing={};e.flow=g.flow;e.poor=condition;e.priority=p.busPriority
  }
  if(mode==='taxi'||mode==='coach')mode='car'
  const timing=e.timing
  return timing[mode]??(timing[mode]=uncachedMinutes(s,e,mode,g))
}
function uncachedMinutes(s,e,mode,g){
  const p=project(s,e.pid)
  if(e.type==='ferry')return Math.ceil(3+e.length/156)
  if(mode==='walk')return e.length/(78-Math.max(0,e.grade)*216)
  const velocity=(mode==='bus'&&p.busPriority?1.36:1)*(e.type==='avenue'?40:e.type==='bridge'?36:28)*(mode==='truck'?.76:mode==='bus'?.84:1)
  const climb=1+Math.max(0,e.grade)*2.45
  const condition=p.condition<35?1.65:1
  const busy=clamp((s.traffic.lastLoad[e.key]||0)/(e.capacity*60),0,2)
  e.signal=signalFor(s,g,e)
  const delay=e.signal?.expected??(g.index[e.destination].junction?(mode==='bus'&&p.busPriority?.06:.32):0)
  return e.length*60/(1000*velocity)*climb*condition*(1+.65*busy**3)+delay
}
// Parallel heap buffers are reused by every path search. Relaxing a
// corridor no longer allocates two-element arrays for every road junction.
function offer(heap,cost,id){
  const f=heap.cost,v=heap.id
  let n=heap.size++
  while(n>0){
    const parent=(n-1)>>1
    if(f[parent]<=cost)break
    f[n]=f[parent];v[n]=v[parent];n=parent
  }
  f[n]=cost;v[n]=id
}
function pop(heap){
  const n=--heap.size
  if(!n)return
  const f=heap.cost,v=heap.id,last=f[n]
  let j=0
  while(j*2+1<n){
    let k=j*2+1
    if(k+1<n&&f[k+1]<f[k])k++
    if(f[k]>=last)break
    f[j]=f[k];v[j]=v[k];j=k
  }
  f[j]=last;v[j]=v[n]
}
function searchRoutes(s,g,a,b,intermodal,avoid,freight,surface,value,all){
  if(!intermodal&&!avoid){
    const result=nativeRoute(s,g,a,b,surface,value,all,edgeMinutes,ticket)
    if(result!==undefined)return result
  }
  return referenceRoutes(s,g,a,b,intermodal,avoid,freight,surface,value,all)
}
export function referenceRoutes(s,g,a,b,intermodal,avoid,freight,surface,value,all){
  if(g.search===4294967295){g.seen.fill(0);g.search=0}
  const {seen,distance,index}=g,prev=all?Array(index.length):g.prev
  const query=++g.search,queue=g.heap
  queue.size=0;offer(queue,0,a.index)
  seen[a.index]=query;distance[a.index]=0
  while(queue.size){
    const cost=queue.cost[0],id=queue.id[0]
    pop(queue)
    if(!all&&id===b.index)break
    if(cost!==distance[id])continue
    for(const e of index[id].next){
      if(freight&&e.underground||!intermodal&&e.type==='rail'||avoid&&(e.type===avoid||e.pid===avoid))continue
      const dest=e.destination
      if(seen[dest]===query&&distance[dest]<=cost)continue
      const rail=e.type==='rail'
      const wait=rail?(freight?railPassenger(s)+5:railPassenger(s,e.underground)*.5+2):
        e.type==='ferry'?s.policy.ferryHeadway*.5+3+(surface==='bus'?s.policy.headway*.5:0):0
      const fare=rail||e.type==='ferry'||e.type==='bridge'?ticket(s,project(s,e.pid),surface)/Math.max(.04,value):0
      const next=cost+edgeMinutes(s,e,surface,g)+wait+fare
      if(seen[dest]===query&&next>=distance[dest])continue
      prev[dest]=e;seen[dest]=query;distance[dest]=next
      offer(queue,next,dest)
    }
  }
  return all||seen[b.index]===query?prev:null
}
// A recruitment survey only asks about time and price. On an unpriced
// road network there is one continuous surface leg. Don't retain a list
// of every edge per rejected job. Buses still need their exact route keys
// for line transfers and timetables. Actual departures always use findRoute.
export function commuteRoutes(s){
  const g=graph(s)
  if(g.index.length<512||g.priced.size||g.rails)return findRoute
  const trail=[],prefixes=new WeakMap()
  function outline(start,end,mode,a,b,prev){
    const keys=[]
    let minutes=0,length=0
    if(mode==='bus'){
      for(let i=b.index;i!==a.index;){
        const e=prev[i]
        keys.push(e.key)
        i=e.source
      }
      keys.reverse()
    }else{
      // Keep unrounded prefix sums in travel order. The same street is
      // often used to reach dozens of employers. A tree dies with its cache.
      let prefix=prefixes.get(prev)
      if(!prefix){
        prefix=new Float64Array(2*g.index.length)
        prefixes.set(prev,prefix)
      }
      let i=b.index
      while(i!==a.index&&!prefix[2*i]){
        const e=prev[i]
        trail.push(e)
        i=e.source
      }
      length=prefix[2*i]
      minutes=prefix[2*i+1]
      while(trail.length){
        const e=trail.pop()
        length+=e.length
        minutes+=edgeMinutes(s,e,mode,g)
        prefix[2*e.destination]=length
        prefix[2*e.destination+1]=minutes
      }
    }
    minutes=a===b?0:Math.max(1,Math.ceil(minutes))
    return {start,end,mode,length,minutes,parts:a===b?[]:[{mode,keys,minutes}],cost:mode==='bus'?money(s.policy.fare):0}
  }
  return (world,from,to,mode,options)=>findRoute(world,from,to,mode,{...options,outline})
}
// Dijkstra with generalised cost. Different willingness to pay can select
// different routes over the same physical network; a ferry is still usable.
export function findRoute(s,source,destination,mode='walk',options={}){
  const g=graph(s)
  const start=typeof source==='string'?source:address(source)
  const end=typeof destination==='string'?destination:address(destination)
  const a=options.origin||g.nodes.get(start),b=options.target||g.nodes.get(end)
  const intermodal=mode==='rail'?!!g.rails:mode==='haul'&&!!g.cargoRails
  const region=intermodal?(mode==='rail'?'railComponent':g.cargoRegion):'component'
  if(!a||!b||a[region]!==b[region])return null
  const surface=mode==='rail'?'walk':mode==='haul'?'truck':mode
  const freight=mode==='haul'
  const {value=surface==='truck'?4:.6,avoid=''}=options
  // Most origin/destination pairs have no prices or exclusions. The two
  // indices address a graph-local bucket without serialising coordinates.
  // Priced links and closure avoidance must still key on personal preferences.
  const sensitive=intermodal||g.priced.has(a.component)
  const pair=a.index*g.index.length+b.index
  const outline=!sensitive&&!avoid&&options.outline
  let bucket,key
  if(!outline&&!sensitive&&!avoid){
    bucket=g.bundles.get(pair)
    if(!bucket){
      if(g.bundles.size>5000)g.bundles.clear()
      bucket=Object.create(null)
      g.bundles.set(pair,bucket)
    }else if(bucket[mode]!==undefined)return bucket[mode]
  }else if(!outline){
    key=pair+'/'+mode+'/'+(sensitive?value:0)+'/'+avoid
    if(g.paths.has(key))return g.paths.get(key)
  }
  // Residents on the same street often check dozens of jobs. On a
  // second distinct destination keep the entire shortest-path tree for
  // this origin, mode and price sensitivity. The heap and strict tie
  // order are identical to a single search. Flow and network changes
  // invalidate both caches. Bound tree storage independently of map size.
  const n=g.index.length
  // Large maps need tree reuse most. Budget predecessor slots instead
  // of abruptly falling back to a search for every new destination.
  const treeLimit=Math.min(6400,Math.floor(4800000/n))
  const shared=!avoid&&n>=44&&treeLimit>=2
  const treeMode=mode==='taxi'&&!sensitive?'car':mode
  const tag=shared?a.index+'/'+treeMode+(sensitive?'/'+value:''):''
  let prev=shared?g.trees.get(tag):undefined
  if(!prev){
    const all=prev===null||!!outline&&shared
    prev=searchRoutes(s,g,a,b,intermodal,avoid,freight,surface,value,all)
    if(shared){
      if(!g.trees.has(tag)&&g.trees.size>=treeLimit)g.trees.delete(g.trees.keys().next().value)
      g.trees.set(tag,all?prev:null)
    }
  }else if(g.trees.size>=treeLimit/2){
    // Keep frequently used return journeys when workers change streets.
    g.trees.delete(tag)
    g.trees.set(tag,prev)
  }
  if(!prev||a!==b&&!prev[b.index]){
    if(outline)return null
    if(bucket)bucket[mode]=null
    else g.paths.set(key,null)
    return null
  }
  if(outline)return outline(start,end,mode,a,b,prev)
  const route=[]
  for(let n=b.index;n!==a.index;){
    const e=prev[n]
    route.push(e);n=e.source
  }
  route.reverse()
  const parts=[]
  let edges
  for(const e of route){
    const legMode=e.type==='rail'?(freight?'railCargo':'rail'):e.type==='ferry'?'ferry':surface
    let leg=parts[parts.length-1]
    if(!leg||leg.mode!==legMode||legMode==='ferry'||railway(legMode)){
      leg={mode:legMode,start:e.from,end:e.to,keys:[],length:0,minutes:0,fee:0}
      if(e.underground)leg.underground=true
      parts.push(leg)
      edges=[]
      g.sections.set(leg.keys,edges)
    }
    edges.push(e)
    leg.end=e.to;leg.length+=e.length;leg.keys.push(e.key)
    leg.minutes+=edgeMinutes(s,e,surface,g)
    if(e.type==='bridge'||e.type==='ferry'||e.type==='rail')leg.fee+=ticket(s,project(s,e.pid),surface)
  }
  for(const p of parts){p.minutes=Math.max(1,Math.ceil(p.minutes));p.fee=money(p.fee)}
  const result={start,end,mode,parts,length:sum(parts,p=>p.length),minutes:sum(parts,p=>p.minutes),
    rail:parts.some(p=>railway(p.mode)),ferry:parts.some(p=>p.mode==='ferry'),bridge:route.some(e=>e.type==='bridge'),
    cost:money(sum(parts,p=>p.fee)+(mode==='bus'?s.policy.fare:0))}
  if(g.paths.size>16000)g.paths.clear()
  if(bucket)bucket[mode]=result
  else g.paths.set(key,result)
  return result
}
export function closest(s,source,list,mode='walk'){
  let shortest=Infinity,found
  for(const p of list){
    if(!p.on)continue
    const r=findRoute(s,source,p,mode)
    if(r&&r.minutes<shortest){
      shortest=r.minutes;found={p,route:r}
    }
  }
  return found
}
