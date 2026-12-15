import {kit} from '../mesh.mjs'
import {palette as C,atelier,pair,row,transform} from './craft.mjs'
import {vehicleGeometry} from './vehicles.mjs'
import {atLot,entry} from './parcels.mjs'
import {firm} from '../sim/common.mjs'

// These are display units. Accounting stays in tonnes with three decimals.
// Small residuals and goods beyond yard capacity are inside the building.
export const rackLayout={
  steel:{unit:5.5,count:12,label:'卷材'},
  auto:{unit:1.35,count:15,label:'待发车'},
  farm:{unit:.58,count:12,label:'果蔬筐'},
  food:{unit:.76,count:16,label:'冷链托盘'},
  electronics:{unit:.36,count:10,label:'防潮箱'},
  machinery:{unit:1.3,count:8,label:'木箱'}
}
const goods=new Map(),positions=new Map()
function item(sector,i,low){
  if(sector==='auto'&&!low)return vehicleGeometry('car',(i*7+2+Math.floor(i/4))%6)
  const key=sector+'-'+(i%2)+'-'+low
  if(goods.has(key))return goods.get(key)
  const k=kit('Stock '+key),{b,beam,cy}=atelier(k)
  if(sector==='auto'){
    b(0,.67,0,1.69,.82,4.348,i%2?C.pale:C.teal)
    b(0,1.287,-.118,1.53,.415,2.52,C.navy)
  }else if(sector==='steel'){
    const y=1.411
    b(0,.139,0,2.198,.284,2.47,C.wood)
    beam([-.947,y,0],[.947,y,0],1.138,i%2?0x789094:0x556973,low?8:18)
    if(!low)pair(t=>{
      beam([t*.938,y,0],[t*.988,y,0],.435,C.navy,12)
      beam([t*.615,y,0],[t*.685,y,0],1.159,0xb8c4c5,16)
      b(0,.351,t*.899,2.19,.248,.22,C.wood)
    })
  }else{
    const type=sector==='machinery'?0:sector==='farm'?1:sector==='food'?2:3
    const shade=[0xc8955d,i%2?C.hedge:0xa0874e,i%2?0x849fa4:C.teal,i%2?0x395368:C.grey][type]
    b(0,.587,0,1.228,.928,1.133,shade)
    if(!low){
      for(const t of [-1,1]){
        b(t*.452,.092,0,.192,.151,1.164,C.wood)
        b(t*.341,.59,0,.061,.998,1.168,C.iron)
        row(4,.196,u=>b(0,.576+u,t*.567,1.128,.046,.044,type===0?C.cream:C.metal))
        b(.031,.725,t*.601,.43,.283,.023,C.pale)
        b(.032,.754,t*.618,.36,.094,.02,C.blue)
      }
    }else b(0,.091,0,1.199,.151,1.116,C.wood)
    if(type===1&&!low)row(3,.368,x=>row(3,.311,(z,j)=>cy(x,1.078,z,.089,.147,.165,(i+j)%2?0xc27f39:0xd6b64c,6)))
  }
  const mesh=k.finish();goods.set(key,mesh);return mesh
}
function slots(kind){
  if(positions.has(kind))return positions.get(kind)
  const out=[]
  if(kind==='steel'){
    for(const x of [-27.38,-24.437,-21.558])row(4,3.822,z=>out.push([x,.184,z+7.77,0]))
  }else if(kind==='auto'){
    for(const [X,Z,w,n] of [[-24.83,11.234,14,5],[5.633,8.549,10.618,4]]){
      for(const t of [-1,1])row(n,w/n,(u,i)=>{
        if((t===1&&i===n-1)||(t===-1&&i===1&&n===5))return
        out.push([X+u,.279,Z+t*3.399,t===1?0:Math.PI])
      })
    }
  }else{
    const [x,z,n,tiers]=({food:[4.25,10.62,4,2],farm:[11.899,12.45,3,2],electronics:[11.374,11.83,2,3],machinery:[2.23,16.166,4,1]})[kind]
    for(let k=0;k<tiers;k++)for(const t of [-1,1])row(n,1.39,u=>out.push([x+u,.197+k*(kind==='farm'?1.242:1.097),z+t*.731,0]))
  }
  positions.set(kind,out)
  return out
}
export function displayed(sector,amount){
  const rack=rackLayout[sector]
  return rack?Math.min(rack.count,Math.max(0,Math.floor((amount+.000001)/rack.unit))):0
}
export function rackCount(f){
  return f?.status==='active'?displayed(f.sector,f.stock[f.sector]||0):0
}
export function layProducts(entries,p,num,low=false){
  for(let j=0;j<num;j++){
    const g=item(p.sector,j,low)
    const where=atLot(p,...slots(p.sector)[j])
    const current=entries.find(e=>e.g===g)
    if(current){current.poses.push(where);current.ids.push(p.id)}
    else entries.push(entry(g,'stock',where,p.id,'stock'))
  }
}
export function storageSnapshot(s){
  const rows=[]
  for(const p of s.projects){
    if(p.status!=='open'||p.type!=='factory')continue
    const count=rackCount(firm(s,p.firm))
    if(count)rows.push([p,count])
  }
  return rows
}
export function storedGoods(snapshot,low=false){
  const entries=[]
  for(const [p,count] of snapshot)layProducts(entries,p,count,low)
  return entries
}

