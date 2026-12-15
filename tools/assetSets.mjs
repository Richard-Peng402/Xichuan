import {scenarios} from './scenarioList.mjs'
import {metroScale} from './metro-scale.mjs'
import {scheme,editions,refits} from '../src/sim/editions.mjs'
import {nextForum,currentForum} from '../src/sim/forum.mjs'
import {gunzipSync} from 'node:zlib'
import {visitTraffic} from '../src/game/mobility.mjs'
// The public geometry library and the renderer use these same constructors.
// Enumerate legal parcel variations including versions not in a showcase save.
import {surveyed} from '../src/studio/survey.mjs'
import {readFileSync} from 'node:fs'
import {catalog,designs} from '../src/sim/defs.mjs'
import {upgrades} from '../src/sim/upgrades.mjs'
import {layouts} from '../src/sim/plans.mjs'
import {apply} from '../src/sim/engine.mjs'
import {day,dayStart,project} from '../src/sim/common.mjs'
import {go} from './rail-diversion.mjs'
import {decode} from '../src/sim/archive.mjs'
import {junctions,street} from '../src/sim/land.mjs'
import {metroEntrance} from '../src/models/subway.mjs'
import {vehicleGeometry} from '../src/models/vehicles.mjs'
import {building,parcelModel,entry,pose} from '../src/models/parcels.mjs'
import {district,fullCity} from '../src/models/cityscape.mjs'
import {layProducts,rackLayout} from '../src/models/stockyard.mjs'
import {roadStudy} from '../src/models/roadStudy.mjs'
import {appendWorks} from '../src/models/worksites.mjs'
import {streetClosure} from '../src/models/closures.mjs'
import {preset} from '../src/presets.mjs'
import {riparian} from '../src/models/banks.mjs'
import {city} from '../src/city.mjs'
export const staticTypes=Object.keys(catalog).filter(k=>!['monument','venue'].includes(k)&&!catalog[k].linear&&k!=='zone')
export const factoryTypes=Object.keys(rackLayout)
export const vehicleTypes={car:6,coach:1,taxi:1,bus:1,truck:1,liner:1,ferry:1,rail:1,railCargo:4}
export function* allParcels(){
  for(const e of [...editions,...refits])
    for(const upgrade of upgrades[e.type]?[false,true]:[false])
    for(const vacant of e.type==='shop'?[false,true]:[false])
      yield {...scheme(e),upgrade,vacant,sector:''}
  for(const type of staticTypes){
    const [a,b]=catalog[type].levels||[1,1]
    for(const sector of type==='factory'?factoryTypes:[''])
    for(const upgrade of upgrades[type]?[false,true]:[false])
    for(let style=0;style<(designs[type]?.length||1);style++)
    for(let floors=a;floors<=b;floors++)
    for(const vacant of type==='shop'?[false,true]:[false])
    for(let skin=0;skin<6;skin++){
      const lot={type,skin,floors,upgrade,sector,style,vacant}
      yield lot
      if(type==='clinic'||type==='safety')yield {...lot,response:type==='clinic'?'hospital':'fire'}
    }
  }
}
export const parcelKey=p=>[p.type,p.sector||'main',p.style,p.floors,p.skin,p.upgrade?'plus':'std',p.vacant?'idle':'busy'].join('-')+(p.edition?'-v'+p.edition:'')+(p.response?'-'+p.response:'')
export const buildParcel=(p,low)=>building(p.type,p.skin,p.floors,low,p.upgrade,p.sector,p.style,p.vacant,p.edition,p.response)
export const parcelWithGarden=p=>parcelModel(p.type,p.skin,p.floors,p.upgrade,p.sector,p.style,p.vacant,p.edition,p.response)
export function sample(key){
  if(key==='forumAfter'){
    const s=sample('forum'),id=s.casefile.hall,p=project(s,id)
    apply(s,{kind:'forumHours',id,slot:'evening'})
    go(s,nextForum(s,p)+55)
    const r=currentForum(p)
    if(!r?.finished||!r.motion||r.total!==20||r.yes!==19)throw Error('议事廊记录与场景不符')
    return s
  }
  if(key==='moveAfter'){
    // Same camera and time of day, different occupancy. Resolve the case
    // through the regular vote, clearance and daily rental market.
    const s=sample('move'),id=s.casefile.motion,m=s.motions[id-1]
    apply(s,{kind:'hearing',id});apply(s,{kind:'reviewLand',id})
    go(s,m.due)
    const home=project(s,m.data.project)
    if(!home.purchase?.approved)throw Error('未通过征收拨款')
    go(s,dayStart(home.purchase.clearAt)+22*day+650)
    if(home.status!=='removed'||!home.purchase.moves.every(q=>q.settled))throw Error('汀州尚未完成迁居')
    return s
  }
  const zip=key==='chengpu'
  const url=new URL('../examples/'+key+'.qichuan.json'+(zip?'.gz':''),import.meta.url)
  return decode(zip?gunzipSync(readFileSync(url)).toString():readFileSync(url,'utf8')).s
}
export function trafficSnapshot(s,time=s.now){
  const result=[],counts=new Map()
  visitTraffic(s,time,(kind,skin,where,id)=>{
    if(!where)return
    const key=kind+skin,n=counts.get(key)||0
    if(n>=(kind==='ferry'?60:130))return
    counts.set(key,n+1)
    const at={...where}
    if(at.rx){
      // Same Y-X-Z yaw and slope as the live WebGL instance.
      const y=at.ry*.5,x=at.rx*.5
      at.qx=Math.cos(y)*Math.sin(x);at.qy=Math.sin(y)*Math.cos(x)
      at.qz=-Math.sin(y)*Math.sin(x);at.qw=Math.cos(y)*Math.cos(x)
    }
    result.push(entry(vehicleGeometry(kind,skin),'cars',at,id))
  })
  return result
}
export function observation(s,low=false){
  return fullCity(s,low,trafficSnapshot(s))
}
export function products(sector,low){
  const stock=[]
  layProducts(stock,{x:0,y:0,z:0,turn:0,id:1,sector},rackLayout[sector].count,low)
  return stock
}
export function* rolling(){
  for(const [kind,num] of Object.entries(vehicleTypes))
    for(let i=0;i<num;i++)yield {kind,i,g:vehicleGeometry(kind,i)}
}
export const siteTypes=[...staticTypes,'venue']
export const siteProgress=[.14,.47,.68,.85]
// Include each fixed alignment and its barriers, even when an example
// opens after commissioning. User-drawn curves and flood heights remain dynamic.
function routeWorks(projects,low){
  const work=[],links=projects.filter(p=>p.points&&p.status==='open')
  const nodes=junctions(links)
  for(const p of links){
    if(street(p))streetClosure(work,{...p,closedUntil:1},nodes,low,'city')
    for(const progress of siteProgress)appendWorks(work,{...p,status:'building',progress},low)
  }
  return work
}
export function* workshopScenes(){
  yield ['metro', [false,true].flatMap(low=>[false,true].map(work=>entry(metroEntrance(low,work),'roads')))]
  yield ['riverside',city()]
  for(const [map] of Object.entries(layouts)){
    yield [map,riparian(preset(map),map)]
    const s=surveyed(map)
    for(const low of [false,true]){
      const lod=low?'far':'near'
      yield [map+'-district-'+lod,district(s.projects,low,'city',s)]
      const first=s.projects.find(p=>p.type==='road')
      first.busPriority=true
      yield [map+'-priority-'+lod,district(s.projects,low,'city',s)]
      first.busPriority=false
      const dots=junctions(s.projects.filter(p=>p.points))
      const geometry=[]
      const seen=new Set()
      for(const p of s.projects){
        if(seen.has(p.type))continue
        seen.add(p.type)
        if(street(p)){
          const waterline=Math.min(...p.points.map(n=>n[2]))+.17
          streetClosure(geometry,{...p,closedUntil:360,closureReason:'低洼路段积水',waterline},dots,low,'city')
        }
        for(const progress of siteProgress)appendWorks(geometry,{...p,status:'building',progress},low,'city')
      }
      yield [map+'-works-'+lod,geometry]
      yield [map+'-routes-'+lod,routeWorks(s.projects,low)]
    }
  }
  for(const low of [false,true]){
    const lod=low?'far':'near'
    for(const type of ['road','avenue'])for(const priority of [false,true]){
      yield [type+'-'+(priority?'priority':'normal')+'-'+lod,roadStudy(type,priority,low)]
    }
    for(const type of siteTypes){
      const [first,last]=catalog[type].levels||[1,1]
      for(let floors=first;floors<=last;floors++){
        const steps=[]
        for(const progress of siteProgress)appendWorks(steps,{
          type,progress,id:1,name:catalog[type].name,x:0,y:0,z:0,turn:0,floors,status:'building'
        },low)
        yield [type+'-'+floors+'-site-'+lod,steps]
      }
    }
  }
  for(const key of [...scenarios,'moveAfter','forumAfter']){
    const s=sample(key)
    for(const low of [false,true]){
      const dated=key==='pension'||key==='chengpu'||key==='move'||key==='moveAfter'||key==='forum'||key==='forumAfter'
      const edition=['south','commute','city','steel'].includes(key)
      const lod=low?'far':'near'
      yield [key+'-sample-'+lod,dated?observation(s,low):edition?fullCity(s,low):district(s.projects,low,'city',s)]
      if(scenarios.includes(key))yield [key+'-works-'+lod,routeWorks(s.projects,low)]
    }
  }
  // Same inherited road network and all 1,600 towers as the stress save.
  // The number of tenancies has no effect on the geometry.
  const dense=metroScale(1)
  for(const low of [false,true]){
    const lod=low?'far':'near'
    yield ['metro-scale-'+lod,district(dense.projects,low,'city',dense)]
    yield ['metro-scale-works-'+lod,routeWorks(dense.projects,low)]
  }
  for(const sector of factoryTypes)for(const low of [false,true])yield ['stock-'+sector,products(sector,low)]
  for(const {kind,i,g} of rolling())yield ['vehicle-'+kind+'-'+i,[entry(g,'cars',pose())]]
}
export function stats(entries){
  const unique=[...new Set(entries.map(e=>e.g))]
  const sum=(xs,fn)=>xs.reduce((a,b)=>a+fn(b),0)
  return {meshes:unique.length,instances:sum(entries,e=>e.poses.length),vertices:sum(unique,g=>g.p.length/3),
    triangles:sum(unique,g=>g.i.length/3),displayed:sum(entries,e=>e.g.i.length*e.poses.length/3),
    bytes:sum(unique,g=>g.i.byteLength+g.p.byteLength+g.n.byteLength+g.c.byteLength+(g.radiance?.byteLength||0))}
}
export function bench(){
  const s=sample('city'),world=fullCity(s),r={}
  for(const [name,entries] of [
    ['city',world],['district',district(s.projects,false,'city',s)],['far',district(s.projects,true,'city',s)],['hall',parcelModel('hall')],
    ['tower',parcelModel('office',0,24,false,'',2)],['yard',parcelModel('factory',0,1,false,'steel')],['gallery',city()]
  ])r[name]=stats(entries)
  return r
}

export {surveyed}
