// Double-ended ro-ro ferry. The 22.68 m working deck takes two lanes of
// four cars or two lorries. The covered lounge is above the loading gauge.
import {palette as C,row,pair,transform,tau} from './craft.mjs'

export const ferryLane=5.344
export const ferryBow=12.793
export const workingDeck=.924
const orange=0xe66025,dark=0x28404c
function lifering(g,x,y,z,t){
  const at=i=>[x,y+.286*Math.sin(i*tau/12),z+.286*Math.cos(i*tau/12)]
  for(let i=0;i<12;i++)g.beam(at(i),at(i+1),.07,i%3?orange:C.ivory,6)
}
function sides(g,t){
  const b=g.box,x=t*4.372
  const rail=(z,length,y)=>{
    b(x,y+.892,z,.088,.084,length,C.ivory)
    b(x,y+.458,z,.063,.053,length,C.ivory)
    const n=Math.ceil(length/1.31)
    row(n+1,length/n,u=>b(x,y+.468,z+u,.061,.956,.06,C.metal))
  }
  b(t*3.059,1.006,0,.193,.174,22.939,C.yellow)
  b(t*4.36,.997,0,.241,.33,22.317,C.eave)
  b(t*4.372,1.055,0,.129,.209,22.398,C.ivory)
  rail(0,21.944,1.078)
  rail(0,12.286,5.249)
  row(7,3.416,z=>{
    g.beam([t*4.397,.458,z],[t*4.628,.458,z],.416,dark,12)
    g.beam([t*4.611,.458,z],[t*4.647,.458,z],.239,C.base,10)
    g.beam([t*4.614,.458,z],[t*4.657,.458,z],.159,dark,10)
  })
  row(4,3.56,z=>{
    b(t*3.651,3.069,z,.833,4.312,.442,C.ivory)
    b(t*3.649,1.434,z,.897,.875,.518,C.eave)
    b(t*3.109,4.912,z,1.821,.422,.361,C.eave)
    g.beam([t*3.678,4.226,z],[t*2.891,5.024,z],.108,C.cream,6)
  })
  pair(d=>{
    b(x,3.194,5.362*d,.133,4.392,.145,C.pine)
    b(t*4.213,1.332,10.16*d,.483,.749,.463,C.navy)
    b(t*4.208,1.671,10.16*d,.671,.117,.492,C.grey)
    lifering(g,t*4.507,1.632,d*7.719,t)
    lifering(g,t*4.506,5.879,d*2.923,t)
  })
  // Mirror the two stairways to keep both end ramps free.
  const f=transform(g,t*3.715,workingDeck,0,t<0?Math.PI:0)
  row(21,.263,(u,j)=>{
    f.box(0,(j+1)*.21,u,1.011,.095,.293,C.stone)
    if(j%3===0)pair(d=>f.box(d*.484,(j+1)*.21+.439,u,.052,.934,.057,C.eave))
  },-5.13)
  pair(d=>f.beam([d*.484,1.068,-7.861],[d*.484,5.326,-2.472],.058,C.ivory,5))
  b(t*4.227,3.282,2.833*t,.272,4.679,1.149,C.cream)
  b(t*4.238,3.353,2.833*t,.314,1.086,.716,C.navy)
}
export function ferryHull(k){
  const b=k.box
  b(0,-.334,0,8.581,1.831,22.678,dark)
  b(0,.379,0,8.972,.619,22.909,C.eave)
  b(0,.775,0,8.974,.263,23.24,C.cream)
  b(0,.902,0,8.809,.044,23.176,0x717b79)
  b(0,.94,0,.104,.035,22.808,C.paint)
  pair(t=>{
    sides(k,t)
    const g=transform(k,0,0,0,t>0?0:Math.PI)
    g.box(0,.144,11.392,7.179,1.098,1.184,C.navy,0,-.384)
    g.box(0,.834,12.132,6.319,.165,1.341,C.grey)
    g.box(0,.921,12.714,6.343,.051,.149,C.yellow)
    row(11,.546,x=>g.box(x,.928,12.036,.069,.023,1.032,C.metal))
    pair(d=>{
      g.box(d*3.371,1.293,11.167,.194,.867,.759,C.eave)
      g.box(d*3.373,1.689,11.164,.245,.243,.867,C.yellow)
    })
  })
  b(0,5.136,0,9.124,.373,12.451,C.ivory)
  b(0,4.929,0,9.024,.136,12.317,C.eave)
  b(0,5.384,0,8.814,.146,12.334,0x859792)
  b(0,5.941,0,6.113,.979,11.198,C.ivory)
  b(0,6.934,0,6.144,1.119,11.201,C.blue)
  pair(t=>{
    row(9,1.225,(z,i)=>{
      const warmth=[0x593716,0x6e451e,0x3b2811,0x673c16,0x764722][(i+(t<0?2:0))%5]
      k.shine(warmth,()=>b(t*3.074,6.922,z,.044,.983,1.115,C.blue))
      b(t*3.105,7.152,z,.052,.048,1.112,C.eave)
    })
    row(5,1.19,(x,i)=>k.shine(i===2?0x855728:0x472c0e,()=>b(x,6.922,t*5.611,1.084,.967,.042,C.blue)))
    row(4,2.921,z=>{
      b(t*4.013,4.825,z,.842,.076,.234,C.navy)
      k.shine(0xffdf91,()=>b(t*4.013,4.766,z,.787,.07,.191,C.glow))
    })
  })
  b(0,7.576,0,6.218,.303,11.264,C.cream)
  b(0,7.834,0,6.592,.264,11.706,C.roof)
  b(0,8.014,0,6.711,.135,11.886,C.eave)
  pair(t=>{
    row(10,1.225,z=>b(t*3.086,6.943,z,.121,1.247,.104,C.cream))
    b(t*3.112,6.328,0,.082,.104,11.229,C.brass)
    row(6,1.19,x=>b(x,6.916,t*5.608,.139,1.186,.134,C.cream))
    b(0,6.287,t*5.643,6.135,.123,.099,C.eave)
    b(0,8.478,t*3.937,4.289,.892,2.757,C.ivory)
    k.shine(0x162328,()=>b(0,9.419,t*4.041,4.723,1.021,2.954,C.navy))
    b(0,9.987,t*4.079,5.032,.209,3.326,C.ivory)
    b(0,10.134,t*4.065,4.826,.114,3.167,C.roof)
    row(6,.918,u=>b(u,9.415,t*5.516,.079,1.043,.106,C.cream))
    pair(v=>b(t*2.343,9.469,v*4.39,.087,.983,.093,C.ivory))
    k.cyl(t*1.939,8.835,.043,.411,.425,1.653,C.copper,12)
    k.cyl(t*1.939,9.631,.043,.466,.446,.356,C.iron,12)
    k.shine(t>0?0x12ee53:0xff0b01,()=>k.cyl(t*2.306,10.197,4.608,.118,.139,.277,t>0?0x60c581:0xe15434,8))
  })
  b(0,9.662,0,.163,3.291,.171,C.ivory)
  b(0,11.051,0,2.176,.147,.288,C.ivory)
  b(0,11.529,0,.213,.721,.236,C.iron)
  k.shine(0xffface,()=>k.cyl(0,11.963,0,.139,.136,.263,C.glow,10))
}
// Return local poses for the vehicles actually admitted by this sailing.
// Reserve paired slots first so a mixed queue cannot strand the final truck.
export function deckPlaces(list){
  let slot=0
  return [...list].sort((a,b)=>(b==='truck')-(a==='truck')).map(kind=>{
    const size=kind==='truck'?2:1
    const lane=slot>=4?1:-1,z=(slot%4+size*.5-2)*5.67
    slot+=size
    return {kind,x:lane*1.554,y:workingDeck+.015,z}
  })
}
