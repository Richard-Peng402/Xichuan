// Build a temporary subdivision along a straight frontage. The proposals are
// ordinary specifications. They never reserve land, spend money or draw RNG.
import {catalog} from './defs.mjs'
import {alive,check,mixSeed,project,sum} from './common.mjs'
import {quote,skeleton,street,nodeKey,setbackFor} from './land.mjs'
import {groupFor} from './network.mjs'

const patterns={
  mixed:['residence','shop','residence','park','office','shop','residence','villa'],
  neighbourhood:['residence','care','park','school','clinic','residence'],
  residence:['residence'],villa:['villa'],shop:['shop'],office:['office'],
  business:['shop','office','shop','office','park'],park:['park'],
  utility:['power','water','basin','recycle'],industry:['factory','depot','factory']
}
export const frontageUses={mixed:'商住混合',neighbourhood:'住宅与学校',residence:'出租公寓',villa:'庭院住宅',shop:'沿街商铺',office:'办公楼',business:'商务中心',park:'街心花园',utility:'市政供应',industry:'工业物流'}
const suffix={residence:'公寓',villa:'院',shop:'商铺',office:'大厦',park:'花园',school:'学校',care:'托育园',clinic:'诊所',power:'配电所',water:'净水站',basin:'泵站',recycle:'回收站',factory:'厂',depot:'货站',zone:'地块'}
export function streetSections(s){
  const roads=[]
  for(const p of s.projects){
    if(!street(p)||p.shape||!alive(p)||p.purchase)continue
    let j=0
    while(j<p.points.length-1){
      const axis=p.points[j][0]===p.points[j+1][0]?1:0
      let k=j+1
      while(k+1<p.points.length&&p.points[k][1-axis]===p.points[k+1][1-axis])k++
      const start=p.points[j][axis],end=p.points[k][axis]
      const offset=p.points[j][1-axis],a=Math.min(start,end),b=Math.max(start,end)
      const key=p.id+'-'+j
      roads.push({key,id:p.id,first:j,last:k,name:p.name,axis,offset,a,b,length:b-a,
        sides:axis?['西','东']:['北','南'],orientation:axis?'南北':'东西'})
      j=k
    }
  }
  return roads
}
export function frontageSpec(s,sk,road,o,side,at,index,kind){
  const dx=road.axis?side:0,dz=road.axis?0:side
  const turn=road.axis?(dx<0?1:3):(dz<0?0:2)
  const def=catalog[kind],type=o.finance==='developer'&&def.levels?'zone':kind
  const c=catalog[type],i=Math.round(at/20)*20
  const point=road.axis?[road.offset,i]:[i,road.offset]
  const node=sk.nodes.get(nodeKey(...point))
  const gap=node.w/2+c.d/2+setbackFor(type)
  const x=road.axis?road.offset+gap*side:at,z=road.axis?at:road.offset+gap*side
  const seed=mixSeed(s.initialSeed+road.id*787+index*71+(side===1?912:0))
  const style=(seed>>7&255)%3,skin=(seed>>1&255)%6
  const order=road.sides[+(side>0)]+(index+1)
  const spec={type,x,z,turn,label:road.name.slice(0,9)+order+suffix[type]}
  if(def.levels){
    const [min,max,avg]=def.levels
    const floors=o.density==='low'?min:o.density==='high'?max:Math.max(min,Math.min(max,avg+(index+side*2)%3))
    if(type==='zone')Object.assign(spec,{landUse:kind,cap:floors})
    else Object.assign(spec,{floors,style,skin})
  }
  if(type==='factory')spec.sector=o.sector
  return {spec,order}
}
function attempt(s,sk,road,options,sign,draft,blocks){
  const side=road.sides[+(sign>0)],types=patterns[options.use]
  let x=road.a+1,index=0
  const offset=sign>0&&types.length>1?1:0
  const seen=new Set()
  while(x+20<=road.b){
    let accepted=false
    const tried=new Set()
    for(let j=0;j<types.length;j++){
      const kind=types[(index+offset+j)%types.length]
      if(tried.has(kind))continue
      tried.add(kind)
      const w=options.finance==='developer'&&catalog[kind].levels?catalog.zone.w:catalog[kind].w
      if(x+w>road.b)continue
      const at=x+w/2
      const {spec,order}=frontageSpec(s,sk,road,options,sign,at,index,kind)
      const q=quote(s,spec,{sk})
      const lot=q.site
      let blocked=q.error
      if(q.ok){
        const node=sk.nodes.get(nodeKey(...lot.access))
        if(!node?.streets.includes(road.id))blocked='入口朝向其他街道'
      }
      if(blocked){
        const key=side+blocked
        if(!seen.has(key)){blocks.push({side,reason:blocked});seen.add(key)}
        continue
      }
      const mode=catalog[kind].public?'city':options.finance==='developer'?'private':options.finance
      draft.push({spec,order,mode,include:true,extension:false,station:at-road.a})
      sk.lots.push({...lot,name:spec.label})
      x+=w+options.space
      accepted=true;index++
      break
    }
    if(!accepted)x+=2
  }
}
export function streetPlan(s,input={}){
  const roads=streetSections(s)
  const o={use:'mixed',finance:'private',density:'normal',space:4,side:'both',sector:'machinery',...input}
  check(roads.length,'请先规划一条街道或主干道。')
  check(Object.hasOwn(patterns,o.use)&&['private','joint','city','developer'].includes(o.finance),'用地或投资方案无效')
  check(['low','normal','high'].includes(o.density)&&[2,4,8,12].includes(o.space),'建筑高度或间距无效')
  check(['both','first','second'].includes(o.side),'选取沿街方向')
  check(['steel','farm','food','electronics','machinery','auto'].includes(o.sector),'生产行业无效')
  if(['park','utility'].includes(o.use))o.finance='city'
  if(o.use==='industry'&&o.finance==='developer')o.finance='private'
  const road=o.section?roads.find(a=>a.key===o.section):roads.find(a=>a.id===o.id)
  check((!o.section&&!o.id)||road,'所选路段已撤回或进入征收程序')
  const chosen=road||roads.reduce((a,b)=>a.length>=b.length?a:b)
  o.section=chosen.key
  const sk=skeleton(s),draft=[],blocks=[]
  if(o.side!=='second')attempt(s,sk,chosen,o,-1,draft,blocks)
  if(o.side!=='first')attempt(s,sk,chosen,o,1,draft,blocks)
  return {options:o,roads,road:chosen,blocks,draft}
}
// Supply belongs to this pipe network only. Projected loads include all
// proposals selected in this draft, excluding undeveloped market plots.
export function streetCapacity(s,road,items){
  const p=project(s,road.id)
  const grid=p?.on?s.service.grids.find(g=>g.id===groupFor(s,{access:p.points[road.first]})?.pipes):null
  const active=items.filter(q=>q.site.type!=='zone')
  const total=k=>sum(active,q=>q.site[k]||0)
  const supply=k=>sum(active,q=>q.site.type===k?catalog[k].supply:0)
  const addPower=supply('power')-total('kw'),addWater=supply('water')-total('water')
  return {
    ready:!!p?.on,priorPower:grid?grid.kw-grid.kwDemand:0,priorWater:grid?grid.water-grid.waterDemand:0,
    addPower,addWater,units:total('units'),jobs:total('jobs'),tonnes:total('tonnes'),earth:total('excavation'),
    delegated:items.length-active.length
  }
}
