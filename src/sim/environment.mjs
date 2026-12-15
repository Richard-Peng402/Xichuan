// All impact scores are local scenario indices. They are not measured
// pollutant concentrations, decibels or real-world health estimates.
import {clamp,day,dayIndex,person,project,household,firm,sum,money,tonnes,chance,check,pushTail} from './common.mjs'
import {sectors} from './defs.mjs'
import {street,nodeKey} from './land.mjs'
import {roadCount} from './traffic.mjs'
import {nearest} from './drainage.mjs'

const intensity={steel:4.65,machinery:2.46,electronics:1.35,auto:3.6,food:1.28,farm:.53}
export function treatmentCost(sector,volume,level){
  if(!level||!volume||!intensity[sector])return 0
  return money(volume*(36+intensity[sector]*38+sectors[sector].price*.009)*(level/80)**1.45)
}
// Charge at the time a shift produces goods. Mid-day policy changes
// cannot retrospectively clean up the morning's output.
export function recordFumes(s,f,volume){
  const rate=intensity[f.sector]
  if(!rate)return
  const control=s.policy.scrubber||0
  const raw=tonnes(rate*volume),retained=tonnes(raw*control/100)
  const amount=treatmentCost(f.sector,volume,control)
  f.stack??={raw:0,retained:0,fees:0}
  const d=f.stack
  d.raw=tonnes(d.raw+raw);d.retained=tonnes(d.retained+retained);d.fees=money(d.fees+amount)
  if(amount){
    f.month.treatment=money((f.month.treatment||0)+amount)
    f.cash=money(f.cash-amount);f.month.cost=money(f.month.cost+amount)
  }
}
const directions=['北','东北','东','东南','南','西南','西','西北']
export function wind(s,when=s.now){
  const d=Math.floor(dayIndex(when)/3),region=s.map==='delta'?2:s.map==='fjord'?0:5
  const n=chance(s.initialSeed+Math.imul(d,89669)),id=(region+Math.round(5*n)+Math.floor(d/16))%8
  const angle=id*Math.PI/4
  return {id,from:directions[id],to:directions[(id+4)%8],x:-Math.sin(angle),z:Math.cos(angle)}
}
function dayFlow(s,p){
  if(p.type==='rail'||p.type==='ferry')return p.dailyUsers||0
  let peak=0
  for(let i=1;i<p.points.length;i++){
    const a=nodeKey(...p.points[i-1]),b=nodeKey(...p.points[i])
    peak=Math.max(peak,roadCount(s,a+'>'+b)+roadCount(s,b+'>'+a))
  }
  return peak
}
function collect(s,sites){
  const weather=wind(s),sources=[],parks=[]
  for(const p of sites){
    const f=firm(s,p.firm)
    if(street(p)||p.type==='rail'||p.type==='ferry'){
      const count=dayFlow(s,p)
      if(!count)continue
      const light=p.type==='rail'
      sources.push({p,air:light?0:Math.min(27,count*.036),noise:Math.min(72,Math.sqrt(count)*(p.underground?.65:light?4.1:2.8)),radius:168})
    }else if(p.type==='park'&&p.on)parks.push(p)
    else if(p.status==='building'){
      sources.push({p,air:2,noise:18,radius:142})
    }else if(p.type==='factory'&&f?.outputToday>0){
      const gross=f.stack?.raw??(intensity[f.sector]||1)*f.outputToday
      sources.push({p,air:gross-(f.stack?.retained||0),noise:26+Math.min(50,f.outputToday*2.4),radius:365})
    }else if(p.on&&(p.type==='depot'||p.type==='recycle')){
      const truck=p.type==='depot'?7:4
      sources.push({p,air:truck,noise:27,radius:156})
    }
  }
  return {weather,sources,parks}
}
function evaluate(s,p,{weather,sources,parks}){
  let total=0,sound=0,high=0,source=0,canopy=0,green=0,smog=0,polluter=0
  for(const lot of parks){
    const trees=clamp(1-Math.hypot(p.x-lot.x,p.z-lot.z)/168,0,1)
    if(trees>canopy){canopy=trees;green=lot.id}
  }
  for(const e of sources){
    const q=e.p
    if(p.id===q.id)continue
    const dx=p.x-q.x,dz=p.z-q.z
    if(!q.points&&(Math.abs(dx)>e.radius||Math.abs(dz)>e.radius))continue
    const d=q.points?nearest(p,q):Math.hypot(dx,dz)
    if(d>=e.radius)continue
    const downwind=q.points?0:(dx*weather.x+dz*weather.z)/Math.max(1,d)
    const plume=(q.points?1:.79+.62*downwind)*(1-d/e.radius)
    const air=e.air*plume*(s.weather.storm?.54:1)
    const noise=e.noise*clamp(1-d/Math.min(202,e.radius),0,1)**1.62
    if(air>smog){smog=air;polluter=q.id}
    if(noise>high){high=noise;source=q.id}
    total+=air;sound+=noise*noise
  }
  const air=Math.round(clamp(100-total*(1-.17*canopy)-(p.waste>120?12:0),5,100))
  const noise=Math.round(clamp(Math.sqrt(sound)*(1-.24*canopy),0,100))
  const shade=Math.round(canopy*100)
  return {air,noise,shade,green,source,polluter,at:s.now}
}
export function predictSite(s,p){
  const site=collect(s,s.projects.filter(q=>q.status==='open'))
  return evaluate(s,p,site)
}
export function assessEnvironment(s){
  const v=s.services,sites=s.projects.filter(p=>p.status==='open'||p.status==='building'&&!p.points&&p.progress>0&&p.progress<.94)
  const models=collect(s,sites)
  let exposed=0,disturbed=0,weight=0,air=0,noise=0,park=0,houses=0,near=0
  for(const p of sites){
    if(p.points||p.status!=='open'||p.type==='monument')continue
    const old=p.environment,local=evaluate(s,p,models)
    const flood=p.lastFlood&&s.now-p.lastFlood<7*day?10:0
    const daily=clamp(Math.max(0,80-local.air)*.74+Math.max(0,local.noise-27)*.62+flood,0,100)
    local.load=money(old?old.load*.865+daily*.135:daily)
    local.burden=money(daily)
    p.environment=local
    if(!p.units)continue
    const residents=sum(p.households,id=>sum(household(s,id).memberIds,j=>person(s,j)?.local?1:0))
    houses++;near+=local.air
    if(local.air<72)exposed+=residents
    if(local.noise>=40)disturbed+=residents
    if(local.green)park+=residents
    if(!residents)continue
    weight+=residents;air+=local.air*residents;noise+=local.noise*residents
  }
  v.air=Math.round(weight?air/weight:houses?near/houses:100)
  v.noise=weight?Math.round(noise/weight):0
  v.wind=models.weather.from;v.downwind=models.weather.to
  v.exposed=exposed;v.disturbed=disturbed;v.park=park;v.sampled=s.now
  pushTail(v.readings??=[],{at:s.now,wind:v.wind,air:v.air,noise:v.noise,exposed,disturbed,park},90)
}
export function liveability(home){
  const q=home?.environment
  if(!q)return 0
  return Math.max(0,q.load-1)*.57-q.shade*.038
}
export function dailyExposure(s,a,home){
  const q=home?.environment
  if(!q)return
  const workplace=project(s,firm(s,a.job?.firm)?.project)
  const work=a.schedule?.worked&&workplace?.environment?.burden||0
  const harm=q.burden*(work?.68:1)+work*.32
  if(harm<8)return
  a.exposedDays=(a.exposedDays||0)+1
  if(harm>=14){
    const factor=a.age<15||a.age>=65?1.31:1
    const cost=money(Math.min(.6,(harm-10)*.009*factor))
    a.health=money(Math.max(Math.min(18,a.health),a.health-cost))
    a.exposureLoss=money((a.exposureLoss||0)+cost)
  }
}
export function verifyEnvironment(s){
  for(const p of s.projects){
    const d=p.environment
    if(d)check([d.air,d.noise,d.shade,d.load,d.burden].every(v=>Number.isFinite(v)&&v>=0&&v<=100),'地块环境记录异常')
  }
  for(const f of s.firms){
    const d=f.stack
    if(d)check(d.raw>=d.retained&&d.retained>=0&&d.fees>=0,'企业处理量异常')
  }
}
