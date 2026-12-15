// Repeated street-level lifts share one Blender-baked mesh per LOD and phase.
// Door faces +Z, into the walking strip. The full footprint stays 1.36 m deep.
import {kit} from '../mesh.mjs'
import {entry,pose} from './parcels.mjs'
import {palette as C,pair,row} from './craft.mjs'

const cache=new Map()
export function metroEntrance(low=false,work=false){
  const id=Number(low)+2*Number(work)
  if(cache.has(id))return cache.get(id)
  const k=kit('Metro lift '+id,true),b=k.box,blue=0x0068a6,ink=0x173849
  b(0,-.254,0,3.25,.593,1.318,C.base)
  if(work){
    b(0,1.207,0,3.166,2.38,1.249,C.pine)
    for(const y of [.354,2.23])b(0,y,0,3.236,.109,1.298,C.yellow)
    b(0,1.388,.646,1.86,.61,.084,C.ivory)
    row(3,.347,x=>b(x,1.388,.707,.17,.409,.072,C.rust,0,0,.523))
    if(!low)pair(s=>k.shine(0xff9018,()=>k.cyl(s*1.43,2.531,.42,.104,.133,.235,C.yellow,8)))
  }else{
    b(0,1.457,-.034,3.082,2.856,1.162,C.glass)
    b(0,.11,0,3.194,.174,1.336,C.stone)
    b(0,1.334,.532,1.625,2.294,.122,ink)
    pair(s=>{
      b(s*1.498,1.449,.003,.219,2.847,1.261,C.frame)
      b(s*.361,1.278,.604,.697,2.196,.058,C.metal)
      b(s*.36,1.546,.645,.457,1.07,.031,ink)
      if(low)return
      for(const y of [.39,2.193])b(s*1.137,y,0,.549,.119,1.195,C.cream)
      b(s*1.088,1.369,.592,.354,.436,.113,C.navy)
      b(s*1.088,1.413,.657,.226,.168,.033,C.glow)
      b(s*1.508,1.438,.628,.097,2.692,.042,C.brass)
    })
    b(0,2.709,.01,3.234,.453,1.312,blue)
    b(0,2.972,0,3.399,.114,1.36,C.cream)
    b(0,3.063,0,3.21,.125,1.28,C.frame)
    if(!low){
      row(5,.285,x=>b(x,2.704,.671,.172,.197,.024,C.cream))
      b(0,2.407,.64,.406,.083,.06,C.glow)
      b(0,1.266,-.622,2.944,2.317,.061,ink)
      row(7,.369,x=>b(x,1.296,-.643,.041,2.21,.042,C.blue))
    }
    pair(s=>b(s*.446,3.642,0,.109,1.144,.133,C.frame))
    b(0,4.031,0,1.577,1.287,.297,C.cream)
    b(0,4.031,0,1.455,1.168,.32,blue)
    k.shine(0x9cefff,()=>{
      pair(t=>pair(s=>{
        b(s*.431,4.031,.168*t,.144,.802,.055,C.ivory)
        k.beam([s*.421,4.374,.168*t],[0,3.927,.168*t],.084,C.ivory,6)
      }))
      b(0,2.479,.599,2.992,.037,.119,C.ivory)
    })
    k.light(0,2.462,.589,.049,3.65,1)
  }
  const g=k.finish()
  cache.set(id,g)
  return g
}
export function appendMetro(entries,p,low,zone,work){
  const g=metroEntrance(low,work)
  for(const [x,z,y,ry] of p.portals)entries.push(entry(g,'roads',pose(x,y,z,ry),p.id,zone))
}
