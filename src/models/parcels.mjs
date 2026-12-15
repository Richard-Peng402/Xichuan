import {edition,fitted} from '../sim/editions.mjs'
import {eastBuilding} from './east.mjs'
import {westBuilding} from './west.mjs'
import {landmarkBuilding} from './landmarks.mjs'
import {loggia,forumGarden} from './forum.mjs'
import {bayPose} from './coachYard.mjs'
import {vehicleGeometry} from './vehicles.mjs'
import {urbanBlock,shopService,courtyard} from './blocks.mjs'
import {kit,rng,shade} from '../mesh.mjs'
import {architecture} from '../architecture.mjs'
import {manufactureSite} from './industry.mjs'
import {plant} from '../landscape.mjs'
import {catalog} from '../sim/defs.mjs'
import {civic} from './civic.mjs'
import {utility} from './utility.mjs'
import {atelier,row,pair,tau,transform,palette} from './craft.mjs'

const structures=new Map(),trees=new Map()
const civicTypes=['school','clinic','park','care','safety']
const utilities=['basin','power','water','recycle','depot','station']
export function pose(x=0,y=0,z=0,ry=0,s=1){return {x,y,z,ry,s}}
export function entry(g,layer,where=pose(),id=0,zone='city',lod=0){
  return {g,poses:[where],ids:[id],layer,zone,lod}
}
export function atLot(p,x=0,y=0,z=0,ry=0,s=1){
  const r=p.turn*Math.PI/2
  return pose(p.x+x*Math.cos(r)+z*Math.sin(r),p.y+y,p.z-x*Math.sin(r)+z*Math.cos(r),r+ry,s)
}
// Lot geometry is shared by design, not by project ID, so repeating a frontage
// or changing the number of households will not duplicate its vertex arrays.
export function grow(entries,where,species,zone='city'){
  if(!trees.has(species)){
    const k=kit('Species '+species);plant(k,species);trees.set(species,k.finish())
  }
  const g=trees.get(species)
  let group=entries.find(e=>e.g===g&&e.zone===zone)
  if(!group){group={g,poses:[],layer:'plants',zone};entries.push(group)}
  group.poses.push(where)
}
function farArchitecture(k,type,skin,floors){
  const A=atelier(k,skin,true),{b,C,wall,window,ivory,roofHip,shell,flat}=A
  if(type==='hall'){
    shell(0,-2,42,20,9.68,ivory,1)
    pair(t=>{
      roofHip(14.12*t,10,-2.2,15.3,22.42,2.42)
      row(4,3.03,x=>b(t*13.9+x,5.37,8.13,2.16,6.6,.32,C.blue))
    })
    shell(0,.31,15.82,22.31,13.52,C.ivory,1)
    roofHip(0,13.68,.31,17.4,24,2.66)
    shell(0,-1.54,7.74,8.29,24.7,C.ivory,1)
    roofHip(0,24.82,-1.54,9.041,9.383,3.272)
    A.cy(0,28.906,-1.54,.04,.251,2.84,C.bronze,6)
    A.clock(0,21.187,2.726,1.62)
    b(0,6.67,11.59,14.79,11.71,.447,C.navy)
    A.arcade(0,12.211,13.57,12.4,11.35,6)
    A.stairs(0,12.46,16.53,1,7)
    return
  }
  if(type==='factory'){
    shell(5,-11.64,56,26.2,10.91,ivory)
    flat(5,10.97,-11.64,56,26.2)
    row(8,6.77,u=>b(u+5,5.67,1.76,4.75,8.264,.22,C.blue))
    A.cy(-31.64,10.5,-24,.86,1.3,21,C.clay,12)
    A.cy(-25,7.48,-19,2.5,2.5,15,C.metal,12)
    shell(-21.54,9,21.45,14.42,7.18,C.brick)
    roofHip(-21.54,7.291,9,22.57,15.54,2.62)
    return
  }
  if(type==='office'){
    const top=2+skin%4
    for(const [i,count,w,d,x,z] of [[0,2,23.9,20.15,0,0],[2,floors-2-top,21.1,18,0,-.5],[floors-top,top,16,15.6,skin%2?-2.48:2.48,-1.7]]){
      b(x,(i+count*.5)*3.7,z,w,count*3.7,d,C.blue)
      for(let j=0;j<count;j++)b(x,(i+j)*3.7+.31,z,w+.32,.55,d+.32,C.metal)
      for(let side=0;side<4;side++){
        const f=wall(x,z,w,d,side)
        row(7,f.span/7.1,u=>f.box(u,(i+count*.5)*3.7,.128,.186,count*3.7,.214,C.cream))
      }
    }
    return
  }
  const flatBlock=type==='residence',shop=type==='shop'
  const w=flatBlock?22.2:shop?18:12.32,d=flatBlock?14.513:shop?10:9.12,z=flatBlock?0:-.62,h=floors*3.108+.48
  shell(0,z,w,d,h,ivory)
  for(let side=0;side<4;side++){
    const f=wall(0,z,w,d,side)
    for(let l=0;l<floors;l++){
      const count=side%2?3:flatBlock?6:4
      row(count,f.span/(count+.4),u=>window(f,u,2.09+l*3.108,1.774,1.928))
      if(flatBlock&&side===0)pair(t=>f.box(t*6.69,1.088+3.108*l,.59,6.38,.862,1.39,C.stone))
    }
  }
  if(flatBlock){flat(0,h,0,w,d);b(3,h+1.22,-1,6,2.32,5,C.stone)}
  else roofHip(0,h+.15,z,w+1.38,d+1.25,2.319,skin%2?C.slate:C.eave)
}
function precinct(k,type,low,upgrade,e){
  const A=atelier(k,0,low),{C,b,bed,bench,lamp,fountain,shrub,fence,board}=A
  const {w,d}=catalog[type]
  const floorHeight=type==='factory'?.001:.195
  // A retaining course and a flush, accessible apron terminate at the setback.
  b(0,-.247,0,w-.042,.486,d-.042,C.base)
  b(0,(floorHeight-.046)/2,0,w-.016,floorHeight+.046,d-.016,type==='factory'?C.grey:C.ground)
  if(e&&type!=='hall')return
  const f=atelier(transform(k,0,floorHeight,0),0,low)
  if(type==='hall'){
    f.fountain(0,15.112,4.087)
    pair(t=>{
      if(t>0&&upgrade)forumGarden(f,low)
      else f.bed(t*19.19,14.08,17.51,16.15)
      f.bed(t*26.12,-8.26,4.91,25.842)
      f.bed(t*8.64,15.49,1.434,12.298)
      row(3,5.36,u=>f.bench(t*10.802,u+14.139,-t*Math.PI*.5))
      if(t<0||!upgrade)f.shrub(t*18.4,6.757,10.268,1.583)
      for(const z of [9.44,21.22])f.lamp(t*7.413,z)
      f.lamp(t*22.755,5.638)
    })
    f.board(-6.322,21.555,2.952,1.178)
    f.b(0,.014,21.662,11.659,.027,.109,C.bronze)
  }else if(type==='residence'||type==='office'){
    courtyard(f.k,type,low)
    pair(t=>{
      const res=type==='residence'
      const z=res?10.744:12.714
      f.bed(9.44*t,z,9.681,3.63)
      f.shrub(12.3*t,z,2.75,1.71)
      f.bench(6.402*t,z-.798)
      f.lamp(3.857*t,z)
      f.bed(13.937*t,-1.57,2.315,res?17.09:20.217)
    })
  }else if(type==='villa'){
    pair(t=>{
      f.bed(5.346*t,8.103,7.093,3.473)
      f.fence(5.311*t,9.606,3,2.414,.963,0,C.wood)
      f.shrub(7.775*t,8.11,1.728,1.849)
      f.bed(8.706*t,-1.31,1.965,12.437)
      f.fence(9.656*t,-.32,8,2.372,1.09,Math.PI*.5,C.wood)
    })
    f.fence(0,-9.802,8,2.403,1.108,0,C.wood)
  }else if(type==='shop'){
    pair(t=>{
      f.bed(10.535*t,5.661,2.304,6.53)
      f.lamp(9.253*t,7.855,2.805)
    })
  }
}
export function building(type,skin=0,floors=catalog[type].levels?.[2]||1,low=false,upgrade=false,sector='',style=0,vacant=false,appearance=0,role=''){
  const e=fitted(appearance,floors)
  if(appearance&&e?.type!==type)throw Error('建筑外观与用途不符')
  const key=[type,skin,floors,low,upgrade,sector,style,vacant,appearance,role].join('_')
  if(structures.has(key))return structures.get(key)
  const k=kit('Parcel '+(e?e.code+' ':'')+type+(sector?' '+sector:'')+' '+skin+' '+floors+(low?' distance':'')),site=kit('Plaza '+type+(low?' distance':''))
  precinct(site,type,low,upgrade,e)
  const offset=!e&&type==='hall'?-5.542:0
  const glass=type==='factory'&&sector==='farm'&&!low?kit('Greenhouse glazing'):null
  const local=transform(k,0,type==='factory'?0:.195,offset)
  if(e){
    const draw=e.serial>50?landmarkBuilding:e.theme===0||e.theme===4?eastBuilding:westBuilding
    draw(local,e,low,upgrade,vacant)
  }else if(civicTypes.includes(type))civic(local,type,skin,low,upgrade,role)
  else if(utilities.includes(type))utility(local,type,skin,low,upgrade)
  else if(type==='factory')manufactureSite(local,sector||'machinery',skin,low,glass)
  else if(style&&catalog[type].levels)urbanBlock(local,type,floors,skin,style,low,vacant)
  else if(low)farArchitecture(local,type,skin,floors)
  else architecture(local,type,skin,floors)
  if(type==='hall'&&upgrade)loggia(k,low)
  if(!e&&type==='shop'&&!style)shopService(local,skin,low,vacant)
  const data=[k.finish(),site.finish()]
  if(glass)data.push(glass.finish())
  structures.set(key,data)
  if(structures.size>120)structures.delete(structures.keys().next().value)
  return data
}
export function landscaping(entries,p,zone='city'){
  const tree=(x,z,i,s)=>grow(entries,atLot(p,x,.26,z,(x+z)*.4,s),i,zone)
  const type=p.type
  if(p.edition&&type!=='hall')return
  pair(t=>{
    if(type==='hall'){
      row(5,5.283,z=>tree(t*26.13,z-8.231,5,.984))
      if(t>0&&p.upgrade){
        for(const z of [9.91,14.242,19.15])tree(26.766,z,5,.575)
      }else for(const x of [14.18,19.838,25.3])for(const z of [10.264,17.614,21.46])tree(t*x,z,x>22?2:3,z<12?.71:.808)
    }else if(type==='residence'||type==='office'){
      for(const z of [-6.627,.134,6.96])tree(13.915*t,z,5,.78)
      tree(9.457*t,type==='office'?12.965:10.928,3,.668)
    }else if(type==='shop')tree(t*10.552,6.343,5,.579)
    else if(type==='villa')tree(8.593*t,-3.913,t===1?1:5,.62)
    else if(type==='care'){
      for(const z of [-9.513,-.193,7.242])tree(t*16.814,z,5,.682)
      tree(t*3.536,8.733,t===1?3:0,.531)
    }else if(type==='school'){
      tree(t*24.263,-11.6,5,1.078);tree(t*24.42,-4.048,5,1.218)
      for(const z of [3.3,15.328])tree(-15.824+t*4.349,z,2,.706)
    }else if(type==='park'){
      for(const x of [6.055,12.36])tree(x*t,-10.662,x<9?2:1,.893)
      tree(t*10.787,5.758,1,.746);tree(t*13.625,9.779,5,.917)
      tree(t*5.93,8.793,t<0?3:4,.502)
      tree(t*13.475,-4.409,5,1.116)
    }else if(type==='clinic')tree(-12.569,7.63+t*2.192,3,.638)
    else if(type==='station')tree(-14.336+t*1.108,9.128,5,.463)
    else if(type==='power')tree(-10.421+t*.988,7.818,5,.551)
    else if(type==='safety')tree(-11.377,4+t*3,5,.72)
    else if(type==='water')tree(8.717+t*3.89,10.036,5,.491)
    else if(type==='depot'){
      if(p.upgrade)tree(17.541+7.583*t,12.295,5,.472)
      else tree(18.291+3.47*t,15.773,5,.677)
    }
    else if(type==='factory')tree(-34.913,13.031+t*3.785,5,.602)
    else if(type==='basin')tree(15.487+t*2.922,12.735,5,.692)
    else if(type==='recycle')tree(15.634+t*3.895,16.701,5,.711)
  })
}
export function appendLot(entries,p,low=false,zone='city'){
  const [g,site,glass]=building(p.type,p.skin,p.floors,low,!!p.upgrade,p.sector,p.style,!!p.vacant,p.edition,p.response)
  const where=atLot(p)
  for(const [mesh,layer] of [[g,'buildings'],[site,'public'],[glass,'glass']]){
    if(!mesh)continue
    const current=entries.find(e=>e.g===mesh&&e.zone===zone)
    const item=current||entry(mesh,layer,where,p.id,zone,low?-1:1)
    if(current){current.poses.push(where);current.ids.push(p.id)}
    else entries.push(item)
    if(mesh.plates)(item.names??=[]).push(p.name||'')
  }
  landscaping(entries,p,zone)
}
export function parcelModel(type,skin=0,floors=catalog[type].levels?.[2]||1,upgrade=false,sector='',style=0,vacant=false,appearance=0,response=''){
  const entries=[]
  const model={id:1,x:0,y:0,z:0,turn:0,skin,type,floors,upgrade,sector,style,vacant,response,edition:appearance,name:edition(appearance)?.name}
  appendLot(entries,model)
  if(type==='depot'&&upgrade)entries.push(entry(vehicleGeometry('liner'),'cars',bayPose(model,1),1))
  return entries
}
