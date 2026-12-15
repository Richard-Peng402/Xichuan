import {castSigns,closePress} from './signage.mjs'
// Editable, static editions. Everything here is assembled by the game mesh
// library. The GLBs are not required by the offline HTML at runtime.
import {writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {encode,directory,bounds} from './glb.mjs'
import {city} from '../src/city.mjs'
import {preset} from '../src/presets.mjs'
import {regions} from '../src/mapPicker.mjs'
import {catalog,sectors,designs} from '../src/sim/defs.mjs'
import {upgrades} from '../src/sim/upgrades.mjs'
import {turnDial} from '../src/game/clocks.mjs'
import {fullCity} from '../src/models/cityscape.mjs'
import {pose,entry,parcelModel} from '../src/models/parcels.mjs'
import {roadStudy} from '../src/models/roadStudy.mjs'
import {appendWorks} from '../src/models/worksites.mjs'
import {riparian} from '../src/models/banks.mjs'
import {staticTypes,factoryTypes,sample,observation,rolling,products,surveyed} from './assetSets.mjs'

const ledger=[]
async function save(name,title,group,scene,extra={},snapshot=null){
  const signage=await castSigns(scene,snapshot)
  const record=encode(name,scene,{title,signage})
  if(signage)record.signs=signage.count
  ledger.push({...record,group,...extra})
  console.log(name,record.meshes,record.placements,record.uniqueTriangles,record.bytes)
  return record
}
async function gallery(){
  const entries=city()
  await save('riverside','滨水街区','gallery',entries)
  await save('gallery-roads','滨水街区道路','gallery',entries.filter(e=>e.layer==='roads'))
  for(const [type,seed] of Object.entries({hall:0,shop:4,villa:1,office:4,residence:2,factory:0})){
    const find=x=>entries.find(e=>e.layer==='buildings'&&e.g.name===x)
    const e=find(type+'-'+seed)??entries.find(e=>e.layer==='buildings'&&e.g.name.startsWith(type+'-'))
    assert(e,'Missing asset '+type)
    assert(Math.abs(bounds(e.g).min[1])<.00001,type+' base')
    await save('gallery-'+type,'滨水街区 · '+catalog[type].name,'gallery',[{...e,poses:[pose()]}])
  }
}
async function lots(){
  for(const type of staticTypes){
    const info=catalog[type]
    if(type==='factory'){
      for(const sector of factoryTypes){
        const group=parcelModel(type,0,1,false,sector)
        group.push(...products(sector,false))
        await save('factory-'+sector,sectors[sector].name+' · '+sectors[sector].product,'industry',group,{type,sector})
      }
    }else if(designs[type]){
      for(const [style,design] of designs[type].entries()){
        const floors={villa:[2,2,3],shop:[3,4,2],residence:[9,12,6],office:[16,12,22]}[type][style]
        const skin=[0,4,2][style]
        await save(type+'-'+style,design.name||design,'market',parcelModel(type,skin,floors,false,'',style),{type,style,skin,floors})
      }
      if(type==='shop')await save('shop-empty','待租铺面','market',parcelModel(type,4,4,false,'',1,true),{type,style:1,skin:4,floors:4,vacant:true})
    }else{
      await save(type,info.name,'civic',parcelModel(type),{type})
      if(upgrades[type])await save(type+'-plus',info.name+(type==='hall'?' · 广场议事廊':' · 扩建'),'civic',parcelModel(type,0,1,true),{type,upgrade:true})
    }
  }
}
async function maps(){
  for(const [id,m] of Object.entries(regions)){
    await save(id,m.name,'landscape',riparian(preset(id),id),{eye:m.eye,target:m.target})
  }
}
function datedScene(s,live=false){
  return (live?observation(s):fullCity(s)).map(e=>{
    if(!e.g.dials)return e
    const g={...e.g,p:e.g.p.slice(),n:e.g.n.slice()}
    for(const d of g.dials){
      turnDial(e.g.p,g.p,d,s.now);turnDial(e.g.n,g.n,d,s.now,true)
    }
    delete g.dials
    return {...e,g}
  })
}
async function workingCity(){
  const s=sample('city'),scene=datedScene(s)
  for(const [key,slug,title] of [['south','south','华亭大桥与南城'],['commute','guanlan','渡口的早班车'],['steel','port','洲上货站'],
    ['forumAfter','assembly','广场议事廊 · 晚间散会'],['move','tingzhou','交地与交房'],['moveAfter','xipu','交地三周后'],['pension','changqing','青岬海湾聚落'],['chengpu','chengpu','两岸早高峰']]){
    const town=sample(key)
    await save(slug,town.name+' · '+title,'city',datedScene(town,['pension','chengpu','move','moveAfter','forumAfter'].includes(key)),{map:town.map,at:town.now},town)
  }
  await save('qinglu',s.name+' · 双岸城区','city',scene,{map:s.map,at:s.now},s)
  await save('network','青麓路网与三种跨河通道','transport',scene.filter(e=>e.layer==='roads'||e.g.name==='Doorways and driveways'||e.layer==='cars'))
  for(const [name,label,key] of [['bridge','栖川大桥','Arch viaduct'],['rail','双岸高架线','Railway'],['ferry','西汀渡','Ferry ramps']]){
    const section=scene.filter(e=>e.g.name.endsWith(key))
    const p=s.projects.find(p=>p.type===name&&p.status==='open')
    assert(section.length===1&&p,name)
    if(name!=='bridge')section.push(...scene.filter(e=>e.layer==='cars'&&e.ids?.includes(p.id)))
    await save(name,label,'transport',section)
  }
}
async function transport(){
  const fleet=[],list=[]
  let index=0
  for(const {kind,i,g} of rolling()){
    const j=index++,long=kind==='rail'||kind==='railCargo'
    const x=kind==='ferry'?-23:long?-7+(j-12)*4:3.78*(j-5)
    const z=long?-23:kind==='ferry'?-16:5
    fleet.push(entry(g,'cars',pose(x,kind==='ferry'?1.17:0,z)))
    list.push([kind,i])
  }
  await save('fleet','公共交通、私家车与货物运输','transport',fleet,{vehicles:list})
  const s=surveyed(),works=[]
  for(const [j,type] of ['residence','hall','factory'].entries()){
    const p=s.projects.find(p=>p.type===type)
    for(const [idx,progress] of [.14,.47,.85].entries()){
      appendWorks(works,{...p,x:(idx-1)*94,y:0,z:(1-j)*66,name:p.name+' · '+Math.round(progress*100)+'%',turn:0,progress,status:'building'},false)
    }
  }
  await save('sites','地基、结构与封顶','works',works)
  for(const type of ['road','avenue']){
    const priority=type==='avenue'
    await save(type,catalog[type].name+' · '+(priority?'公交优先':'常规通行'),'transport',roadStudy(type,priority),{type,priority})
  }
  const stages=[]
  for(const [j,type] of ['park','basin'].entries())for(const [i,progress] of [.14,.47,.68,.85].entries()){
    appendWorks(stages,{x:(i-1.5)*50,y:0,z:(j-.5)*40,turn:0,id:1+i+j*4,name:catalog[type].name+' · '+Math.round(progress*100)+'%',type,progress,status:'building'},false)
  }
  await save('civil-works','园林绿化与调蓄泵站施工','works',stages)
  const route=[]
  for(const type of ['bridge','road','rail','ferry']){
    const p=s.projects.find(p=>p.type===type)
    appendWorks(route,{...p,progress:.47,status:'building'},false)
  }
  await save('works','修路与架桥','works',route)
}
export async function exportAssets(){
  ledger.length=0
  let ready=false
  try{
    await gallery();await lots();await maps();await workingCity();await transport()
    ready=true
  }finally{await closePress(ready)}
  writeFileSync(new URL('library.json',directory),JSON.stringify(ledger,null,2)+'\n')
  console.log('Files',ledger.length,'total bytes',ledger.reduce((n,r)=>n+r.bytes,0))
}
