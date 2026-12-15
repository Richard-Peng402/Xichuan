import {railway,nextTrain} from './rail.mjs'
import {patterns,dispatchTime} from './timetable.mjs'
import {installed} from './upgrades.mjs'
import {graph,address,edgeMinutes,findRoute,legalToll,ticket} from './network.mjs'
import {day,dayStart,project,money,check,note,sum} from './common.mjs'

// A station dispatches a route in each connected road district. A river
// crossing by boat is always a transfer, even inside one fare zone.
// Through lines are partitioned by physical edges, never by a rider's O/D.
function reverse(g,e){return g.edges[e.reverse]}
function lineKey(edges){
  let n=2166136261
  for(const e of edges){
    n=Math.imul(n^e.pid,16777619)
    n=Math.imul(n^((e.first<<12)|e.last),16777619)
  }
  return 'B'+(n>>>0).toString(36)
}
function straight(g,last,e){
  const a=g.index[last.source].pos,b=last.pos,c=e.pos
  return (b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1])>0
}
function trace(s,g,edges,used,siteNames,route,label,branch){
  let minutes=0,length=0
  const keys=[],nodes=[edges[0].from],offsets=[0]
  for(let i=0;i<edges.length;i++){
    const e=edges[i]
    used.add(e.key)
    keys.push(e.key)
    nodes.push(e.to)
    length+=e.length
    minutes+=edgeMinutes(s,e,'bus',g)
    if(siteNames.has(e.to)&&i+1<edges.length)minutes+=.12
    offsets.push(Math.floor(minutes+.12))
  }
  offsets[edges.length]=Math.max(1,Math.ceil(minutes))
  g.sections.set(keys,edges)
  const service={mode:'bus',uid:lineKey(edges),route,label,branch,nodes,keys,offsets,length:Math.round(length)}
  return service
}
function trunk(s,district,g){
  let home,job
  for(const p of district){
    if(p.units&&(!home||p.units>home.units))home=p
    if(p.jobs&&(!job||p.jobs>job.jobs))job=p
  }
  if(!home||!job||address(home)===address(job))return []
  return findRoute(s,home,job,'bus',{avoid:'ferry'})?.parts[0]?.keys.map(key=>g.links.get(key))||[]
}
export function checkTrunk(s,pref){
  const {from,to,via=[],out='even',back='even'}=pref
  check(Array.isArray(via)&&via.length<=3,'请选最多三个途经站')
  const ids=[from,...via,to]
  check(ids.every(id=>Number.isInteger(id)&&project(s,id)?.access),'公交站点无效')
  check(new Set(ids).size===ids.length,'出发、途经和到达站需要各不相同')
  check([out,back].every(k=>typeof k==='string'&&Object.hasOwn(patterns,k)),'请选择有效的发车安排')
}
// No city state is changed during a survey. A detour may use a bridge, never
// an unboarded ferry. A repeated vertex would make stop order ambiguous.
function survey(s,pref,stations){
  checkTrunk(s,pref)
  const lots=[pref.from,...pref.via||[],pref.to].map(id=>project(s,id))
  if(lots.some(p=>!p.on))return {error:'所选站点暂时停用，改由交通局临时调度。'}
  const g=graph(s),origin=g.nodes.get(address(lots[0]))
  if(!origin||!stations.has(origin.component))return {error:'该片区需要正常运行的公交换乘站。'}
  const nodes=new Set([origin.key]),edges=[]
  if(new Set(lots.map(address)).size!==lots.length)return {error:'请换一个出入口不同的站点。'}
  for(let i=1;i<lots.length;i++){
    const leg=findRoute(s,lots[i-1],lots[i],'bus',{avoid:'ferry'})?.parts[0]
    if(!leg)return {error:lots[i-1].name+'和'+lots[i].name+'之间缺少连续的道路或桥梁。'}
    for(const key of leg.keys){
      const edge=g.links.get(key)
      if(nodes.has(edge.to))return {error:'前往'+lots[i].name+'需原路折返。请调整途经站顺序或减少一站。'}
      nodes.add(edge.to)
      edges.push(edge)
    }
  }
  return {edges,nodes,keys:edges.map(e=>e.key),length:Math.round(sum(edges,e=>e.length)),minutes:Math.ceil(sum(edges,e=>edgeMinutes(s,e,'bus',g)))}
}
export function previewTrunk(s,pref){
  return survey(s,pref,busMap(s).stations)
}
function build(s){
  const g=graph(s),lines=[],covered=new Set(),via=new Map(),byId=new Map(),sites=new Map(),areas=new Map(),stations=new Map()
  for(const p of s.projects){
    if(!p.access||p.status!=='open')continue
    const key=address(p),node=g.nodes.get(key)
    if(!node)continue
    if(!sites.has(key))sites.set(key,[])
    sites.get(key).push(p.id)
    if(!p.on)continue
    if(p.type==='station'&&!stations.has(node.component))stations.set(node.component,p)
    if(!areas.has(node.pipes))areas.set(node.pipes,[])
    areas.get(node.pipes).push(p)
  }
  let chosen,reason=''
  function add(edges,pref){
    if(!edges.length)return
    const seen=new Set([edges[0].from,...edges.map(e=>e.to)])
    function extend(reverseDir){
      const base=reverseDir?edges.reverse().map(e=>reverse(g,e)):edges
      let last=base.at(-1)
      while(last){
        const next=g.index[last.destination].next.filter(e=>e.type!=='ferry'&&e.type!=='rail'&&!seen.has(e.to)&&!covered.has(e.key))
        last=next.find(e=>straight(g,last,e))||next.find(e=>e.pid===last.pid)||next[0]
        if(last){base.push(last);seen.add(last.to)}
      }
      return base
    }
    if(!pref){
      extend(false)
      edges=extend(true).reverse().map(e=>reverse(g,e))
    }
    const code=lines.length+1,label=code+' 路'
    const directions=[edges,edges.slice().reverse().map(e=>reverse(g,e))].map((path,j)=>{
      const service=trace(s,g,path,covered,sites,code,label,j)
      if(pref)service.pattern=(j?pref.back:pref.out)||'even'
      byId.set(service.uid,service)
      for(let i=0;i<service.keys.length;i++)via.set(service.keys[i],{service,index:i})
      return service
    })
    lines.push({code,label,directions})
    if(pref)chosen=lines.at(-1)
  }
  for(const district of areas.values()){
    const node=g.nodes.get(address(district[0]))
    if(!stations.has(node.component))continue
    if(s.traffic.trunk&&district.some(p=>p.id===s.traffic.trunk.from)){
      const result=survey(s,s.traffic.trunk,stations)
      if(result.edges){add(result.edges,s.traffic.trunk);continue}
      reason=result.error
    }
    add(trunk(s,district,g))
  }
  for(const edge of g.links.values()){
    if(edge.type==='ferry'||edge.type==='rail'||covered.has(edge.key)||!stations.has(g.index[edge.source].component))continue
    add([edge])
  }
  if(!chosen&&s.traffic.trunk&&!reason)reason='优先线路暂未连通。待站点和道路恢复后自动启用。'
  return {lines,via,byId,sites,stations,chosen,reason}
}
export function busMap(s){
  const g=graph(s)
  if(!g.lines)g.lines=build(s)
  return g.lines
}
export function routePreference(s,from,to,{via=[],out='even',back='even'}={}){
  if(from||to){
    const pref={from,to,via,out,back}
    const planned=previewTrunk(s,pref)
    check(planned.edges,planned.error)
    s.traffic.trunk={...pref,via:[...via]}
    note(s,'交通',[from,...via,to].map(id=>project(s,id).name).join(' → ')+' 双向直达，支线在交汇点换乘。',1,{project:from})
  }else{
    s.traffic.trunk=null
    note(s,'交通','直达线路恢复按住房与就业规模调度。',1)
  }
  s.networkVersion++;s.visualVersion++
}
export function stopName(s,key){
  const g=graph(s),node=g.nodes.get(key)
  const ids=busMap(s).sites.get(key)
  if(ids?.length)return project(s,ids[0]).name
  if(!node)return '停用站'
  const dock=node.next.find(e=>e.type==='ferry')
  if(dock)return project(s,dock.pid).name+'码头'
  const roads=[...new Set(node.next.map(e=>project(s,e.pid).name))]
  return roads.length>1?roads.slice(0,2).join(' / '):(roads[0]||'接驳站')+' ('+key+')'
}
export function lineSeats(s,key){
  const p=busMap(s).stations.get(graph(s).nodes.get(key)?.component)
  return s.policy.busSeats??(p?installed(p):26)
}
export function lineFare(s,key){
  const p=busMap(s).stations.get(graph(s).nodes.get(key)?.component)
  return p?.contract?.operation&&!p.contract.ended?legalToll(p):s.policy.fare
}
export function splitTransit(s,route){
  if(!route||route.mode!=='bus')return route
  if(!s.policy.bus)return null
  if(route.passenger)return route.passenger
  const table=busMap(s),parts=[]
  // The chosen express link can be longer than the shortest road path.
  // A rider between two stops on it gets one continuous ride with all
  // actual bridge charges. Other riders still follow the feeder network.
  const choice=table.chosen
  if(choice){
    for(const service of choice.directions){
      const from=service.nodes.indexOf(route.start),to=service.nodes.indexOf(route.end)
      if(from<0||to<=from)continue
      const g=graph(s),keys=service.keys.slice(from,to)
      let length=0,bridge=false,fee=lineFare(s,route.start)
      for(const key of keys){
        const edge=g.links.get(key)
        length+=edge.length
        if(edge.type==='bridge'){bridge=true;fee+=ticket(s,project(s,edge.pid),'bus')}
      }
      const minutes=Math.max(1,service.offsets[to]-service.offsets[from])
      const part={mode:'bus',service,from,to,start:route.start,end:route.end,keys,minutes}
      return route.passenger={...route,parts:[part],length,minutes,cost:money(fee),bridge,ferry:false,rail:false}
    }
  }
  let paid=false
  for(const leg of route.parts){
    if(leg.mode==='ferry'){parts.push(leg);continue}
    let part=null
    for(const key of leg.keys){
      const line=table.via.get(key)
      if(!line)return null
      const {service,index}=line
      if(!part||part.service!==service||part.to!==index){
        part={mode:'bus',service,from:index,to:index,start:service.nodes[index],keys:[],minutes:0}
        parts.push(part);paid=true
      }
      part.to=index+1
      part.keys.push(key)
      part.end=service.nodes[part.to]
      part.minutes=Math.max(1,service.offsets[part.to]-service.offsets[part.from])
    }
  }
  const cost=money(route.cost-s.policy.fare+(paid?lineFare(s,route.start):0))
  const result={...route,cost,parts}
  // Graph-only, never serialized on citizen records.
  route.passenger=result
  return result
}
export function scheduled(s,mode,ready,offset=0,service=null,underground=false){
  if(railway(mode))return nextTrain(s,mode,ready,underground)
  if(mode!=='bus'&&mode!=='ferry')return ready
  const p=s.policy
  if(mode==='bus'&&!p.bus)return Infinity
  const target=ready-offset
  if(mode==='ferry'){
    // Anchor an operating day at 05:10. The night watch takes over
    // after 23:30 and can run extra sailings across midnight.
    const base=dayStart(target-310)
    const regular=base+310+Math.max(0,Math.ceil((target-base-310)/p.ferryHeadway))*p.ferryHeadway
    if(regular<=base+1410)return regular+offset
    const period=p.nightFerry??60
    const next=base+1390+Math.ceil((Math.max(base+1411,target)-base-1390)/period)*period
    return Math.min(next,base+day+310)+offset
  }
  // A 25:00 departure still belongs to the previous operating day.
  return dispatchTime(p,target,service?.pattern)+offset
}
