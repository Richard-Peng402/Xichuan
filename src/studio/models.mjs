import {catalog,designs,sectors} from '../sim/defs.mjs'
import {upgrades} from '../sim/upgrades.mjs'
import {clamp} from '../sim/common.mjs'
import {vehicleGeometry} from '../models/vehicles.mjs'
import {entry,pose,parcelModel} from '../models/parcels.mjs'
import {rackLayout,layProducts} from '../models/stockyard.mjs'
import {roadStudy} from '../models/roadStudy.mjs'
import {appendWorks} from '../models/worksites.mjs'
import {vesselPose,crossingGeometry} from '../models/crossings.mjs'
import {railGeometry,trainPose} from '../models/railway.mjs'
import {appendStreets} from '../models/streets.mjs'
import {serviceStops} from '../models/stops.mjs'
import {surveyed} from './survey.mjs'

export const rooms=[
  ['公共建筑',['hall','school','care','clinic','safety','park']],
  ['居住与商业',['villa','residence','shop','office']],
  ['产业',['factory']],
  ['公用设施',['station','depot','power','water','basin','recycle']],
  ['道路与跨河',['road','avenue','bridge','ferry','rail']],
  ['交通工具',['bus','liner','coach','car','taxi','truck','boat','train','freight']]
]
const models=rooms.flatMap(r=>r[1])
export const types=models
export const vehicles={bus:'城市公交',liner:'跨城班车',coach:'通勤小巴',car:'私家车',taxi:'出租车',truck:'厢式货车',boat:'双层渡轮',train:'市域列车',freight:'货运列车'}
export const vehicleColors=['云白','赤陶','墨蓝','浅沙','松青','烟灰']
export const transportIcons={bus:'station',coach:'station',liner:'station',car:'road',taxi:'road',truck:'depot',boat:'ferry',train:'rail',freight:'rail'}
export const factories=Object.keys(rackLayout)
const machines={boat:'ferry',train:'rail',freight:'railCargo'}
export function caption(k){
  return vehicles[k]||({factory:'产业园区',road:'双车道街道',avenue:'四车道主干道',bridge:'栖川大桥',ferry:'渡轮码头',rail:'市域高架线'})[k]||catalog[k].name
}
export function clean(type,form={}){
  const def=catalog[type],hasLevels=!!def?.levels
  const sector=type==='factory'?(factories.includes(form.sector)?form.sector:'farm'):''
  const floor=hasLevels?clamp(Math.round(form.floors)||def.levels[2],def.levels[0],def.levels[1]):1
  return {type,skin:hasLevels||type==='car'?clamp(Math.round(form.skin)||0,0,5):0,
    floors:floor,style:hasLevels?clamp(Math.round(form.style)||0,0,designs[type].length-1):0,
    upgrade:!!upgrades[type]&&!!form.upgrade,sector,vacant:type==='shop'&&!!form.vacant,
    construction:!!def&&!def.linear?clamp(Math.round(form.construction)||0,0,4):0,
    priority:(type==='road'||type==='avenue')&&!!form.priority,
    stock:type==='factory'?clamp(Math.round(form.stock)||0,0,2):0,
    load:type==='freight'?clamp(Math.round(form.load)||3,1,3):0}
}
export function describe(p){
  const {type,sector,upgrade,construction,vacant}=p,u=upgrades[type]
  if(construction){
    if(type==='park')return ['','平整场地、放线定界，预埋喷泉给水管。','铺设步道和喷泉广场的石材。','搭设花架，铺设第一批草皮。','栽种花灌木、安装长椅，等待通水。'][construction]
    if(type==='basin')return ['','支设四格池体模板，浇筑泵房基础。','浇筑池壁，泵房立柱起架。','安装管道、安全护栏和屋架。','泵机与起重设备就位，蓄水试运行。'][construction]
    return ['','场地围挡、土方和基础施工。','结构逐层推进，起重设备就位。','安装外部防护网，继续逐层施工。','主体封顶，保留施工通道与防护设施。'][construction]
  }
  if(p.priority)return '朱红色侧线标示公交优先路段。候车亭按登车方向分设在两侧。'
  if(vacant)return '原经营者已离开。店面在新租户入驻前保持关闭。'
  if(u&&upgrade)return u.name+'，容量由 '+u.base+' 提至 '+(u.base+u.extra)+' '+u.unit+'。'
  if(type==='factory'){
    const f=sectors[sector],raw=Object.keys(f.inputs).map(i=>sectors[i]?.product||({metal:'有色金属',ore:'矿石'})[i])
    return (raw.length?'采购'+raw.join('、')+'，':'')+'生产'+f.product+'。成品暂存于货场，按批次发运。'
  }
  return catalog[type]?.desc||({bus:'在本地站点间按班次接送乘客。',coach:'从城际货站接送外地员工进城。',liner:'每班可搭乘 48 人，按城际月台预约发车。',car:'居民可以驾车通勤或接送家庭成员。',taxi:'可承接夜班和公交未覆盖的通勤。',truck:'沿道路运送原料、建材和成品。',boat:'两岸对开，驶近码头时逐渐减速。',train:'沿双线高架运行，在站台上下客。',freight:'运送成批货物。载荷变化会改变车上的集装箱数量。'})[type]
}
let reference=null
function crossings(){
  if(!reference){
    const s=surveyed()
    const network=[],nodes=appendStreets(network,s.projects,false,'city',serviceStops(s))
    reference={s,nodes}
  }
  return reference
}
export function specimen(p){
  const {type,skin,style,sector,floors,vacant,upgrade,construction,stock,load}=p
  if(vehicles[type]){
    const g=vehicleGeometry(machines[type]||type,type==='freight'?load:skin)
    return [entry(g,'cars',pose(0,0,0,Math.PI*.5))]
  }
  if(catalog[type].linear){
    if(type==='road'||type==='avenue')return roadStudy(type,p.priority)
    const {s,nodes}=crossings()
    const route=s.projects.find(q=>q.type===type)
    const track=type==='rail'
    const out=[entry(track?railGeometry(route):crossingGeometry(route,nodes),'roads')]
    if(track)out.push(entry(vehicleGeometry('rail'),'cars',trainPose(route,.41)))
    if(type==='ferry')for(const lane of [-1,1])out.push(entry(vehicleGeometry('ferry'),'cars',vesselPose(route,lane<0?.37:.63,lane)))
    return out
  }
  const q={type,x:0,y:0,z:0,id:1,name:caption(type),turn:0,floors,skin,sector,style}
  if(construction){
    const out=[]
    appendWorks(out,{...q,status:'building',progress:[0,.14,.47,.68,.85][construction]},false)
    return out
  }
  const entries=parcelModel(type,skin,floors,upgrade,sector,style,vacant,p.edition)
  if(sector)layProducts(entries,q,Math.round(rackLayout[sector].count*stock*.5))
  return entries
}
