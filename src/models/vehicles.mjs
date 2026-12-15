import {raisedType} from './lettering.mjs'
import {sedan} from '../baked/sedan.mjs'
import {ferryHull} from './ferry.mjs'
import {rollingStock} from './rolling.mjs'
import {kit} from '../mesh.mjs'
import {row,pair,palette} from './craft.mjs'

const bodyColours=[0xf0e8d9,0xbb6248,0x537b8b,0xd8ad73,0x436968,0x9fa6a6]
export function vehicle(k,kind,skin=0){
  const {box:b,beam}=k,C=palette
  if(kind==='liner'){
    vehicle(k,'bus')
    raisedType(k,'城际',0,2.681,5.383,.199,.481,C.glow)
    b(0,1.108,5.345,.401,.103,.064,C.brass)
    pair(t=>b(t*1.23,1.294,0,.076,.084,10.432,C.brass))
    return
  }
  if(kind==='rail'||kind==='railCargo')return rollingStock(k,kind,skin)
  if(kind==='ferry')return ferryHull(k)
  const bus=kind==='bus',truck=kind==='truck',coach=kind==='coach',long=bus||truck
  const w=bus?2.44:truck?2.42:coach?2.13:1.802
  const l=bus?10.66:truck?8.412:coach?5.287:4.38
  const h=bus?3.13:truck?3.37:coach?2.317:1.48
  const paint=bus?0x208478:truck?0xd6d5cb:kind==='taxi'?0xe6a538:bodyColours[skin%6]
  const r=long?.443:coach?.369:.297
  if(bus||truck||coach)b(0,r+.024,0,w-.11,.397,l-.072,C.frame)
  if(truck){
    b(0,2.041,-1.136,w,2.418,l-2.345,paint)
    b(0,1.176,3.131,w,1.417,1.987,0x347672)
    b(0,2.257,3.139,w-.075,.819,1.892,C.navy)
    // Thin cab frame, air inlet and paired mirrors remain inside the
    // clearance envelope of the vehicle deck.
    b(0,1.173,4.142,1.331,.384,.062,C.navy)
    row(3,.102,u=>b(0,1.175+u,4.181,1.256,.027,.025,C.metal))
    b(0,1.749,4.125,w,.106,.084,C.ivory)
    b(0,.465,4.143,w-.032,.19,.139,C.iron)
    b(0,.677,4.145,.472,.161,.053,C.yellow)
    b(0,2.292,4.117,.049,.887,.084,C.frame)
    b(0,2.653,4.113,w,.119,.148,C.eave)
    b(0,2.858,3.317,1.376,.08,.967,C.grey)
    pair(t=>{
      b(t*.533,1.939,4.134,.748,.036,.062,C.iron,0,0,t*.177)
      b(t*.449,1.868,4.127,.318,.034,.057,C.iron,0,0,t*.606)
      b(t*.959,1.077,4.121,.261,.299,.042,C.copper)
      b(t*1.211,2.432,4.082,.229,.062,.062,C.frame)
      b(t*1.316,2.319,4.066,.139,.329,.138,C.frame)
      b(t*1.226,1.625,3.814,.047,.151,.288,C.metal)
      b(t*1.229,2.029,2.02,.046,2.393,.075,C.metal)
      b(t*1.228,3.208,-1.118,.045,.083,6.068,C.grey)
    })
    pair(t=>{
      for(const z of [2.251,3.992])b(t*1.151,2.236,z,.121,.887,.124,0x347672)
      b(t*.561,2.031,-4.209,1.096,2.14,.034,0xbac2bd)
      b(t*.189,2.112,-4.234,.041,1.867,.033,C.iron)
    })
    b(0,2.749,3.128,w,.17,1.966,0xf3ebd4)
    pair(t=>b(t*1.22,1.243,-1.109,.064,.169,5.993,C.clay))
  }else if(bus||coach){
    b(0,h*.335,0,w,h*.444,l,paint)
    k.shine(bus?0x301e0c:0x170f0a,()=>b(0,h*.721,0,w-.061,h*.384,l-.044,C.navy))
    b(0,h*.946,0,w,h*.113,l-.06,C.pale)
    b(0,h+.119,-.878,w*.649,.246,l*.327,C.stone)
    if(bus){
      b(0,1.337,5.334,2.341,.133,.047,C.cream)
      b(0,.469,5.356,2.271,.135,.126,C.frame)
      b(0,.757,5.364,.871,.396,.085,C.navy)
      b(0,.659,5.416,.472,.157,.032,C.brass)
      b(0,2.683,5.333,1.827,.336,.061,0x182f35)
      b(0,2.132,5.33,.052,.767,.052,C.frame)
      pair(t=>{
        b(t*.489,1.739,5.369,.664,.043,.031,C.iron,0,0,t*.274)
        b(t*1.223,2.629,5.111,.42,.052,.056,C.frame)
        b(t*1.393,2.468,5.174,.149,.294,.155,C.frame)
        b(t*1.008,.718,5.35,.104,.117,.048,C.yellow)
      })
    }
    pair(t=>{
      b(t*w*.5,h*.494,0,.054,.171,l-.219,C.ivory)
      row(bus?9:5,(l-.132)/(bus?8:4),z=>b(t*w*.496,h*.743,z,.093,h*.346,.106,C.cream))
      b(t*(w*.5+.031),h*.518,l*.348,.033,h*.77,.896,C.frame)
      for(const j of [-1,1])b(t*(w*.5+.053),h*.546,l*.348+.214*j,.014,h*.628,.367,C.blue)
      b(t*w*.33,h*.746,-l*.5+.012,.071,h*.321,.101,C.cream)
    })
  }else{
    const {points,faces}=sedan
    for(const [a,i,j,slot] of faces)k.tri(points[a],points[i],points[j],[paint,0x304e5c,C.iron][slot])
    pair(t=>{
      b(t*.768,1.145,-.217,.072,.511,.098,paint,0,0,t*.264)
      b(t*.872,.758,-.318,.058,.043,.169,C.metal)
    })
    b(0,.544,2.148,.816,.118,.032,C.frame)
    b(0,.511,-2.174,.477,.124,.026,C.cream)
    if(kind==='taxi')b(0,h+.062,-.114,.717,.157,.278,C.ivory)
  }
  for(const t of [-1,1]){
    for(const z of [l*.309,-l*.295]){
      beam([t*w*.389,r,z],[t*(w*.5+.044),r,z],r,C.navy,10)
      beam([t*w*.493,r,z],[t*(w*.5+.066),r,z],r*.508,C.metal,8)
    }
    const nose=bus||coach?l*.5:truck?4.116:2.162
    const tail=bus||coach?-l*.5:truck?-4.185:-2.165
    k.shine(0xffdc97,()=>b(t*w*.319,r+.262,nose,.324,.157,.081,C.glow))
    k.shine(0xd41103,()=>b(t*w*.341,r+.288,tail,.244,.179,.072,0xb54935))
  }
}
const cache=new Map()
export function vehicleGeometry(kind,skin=0){
  const key=kind+skin
  if(!cache.has(key)){
    const k=kit('Vehicle '+key,true)
    vehicle(k,kind,skin)
    cache.set(key,k.finish())
  }
  return cache.get(key)
}
