// Neighbourhood services. An extension adds a room, a taller wing or an
// arcade at the back, leaving the gate and the public path clear.
import {pair,row,atelier,transform} from './craft.mjs'
import {garden,steps,pave,lanternPost,fence,mat,face} from './eastDetail.mjs'
import {house} from './eastHouse.mjs'
import {gate,bell} from './eastStreet.mjs'

const half=Math.PI/2
function walk(a,v,w,z){
  pave(a,0,(z+v)*.5,w,z-v,3)
  steps(a,0,v,w)
  if(!a.low)for(const t of [-1,1])lanternPost(a,t*(w*.5+.676),z-1.454,1.632)
}
function court(a,x,z,d){
  const f=transform(a.k,x,0,z,half)
  const w=d*.584,c=0xf1e4be
  f.box(0,.037,0,d+.57,.111,w+.57,0xb16349)
  mat(f,0,0,d,w,.103,0x468077)
  pair(t=>{
    const u=t*(d*.5-1.194)
    mat(f,t*(d*.5-1.978),0,3.908,w*.432,.11,0xbe6947)
    mat(f,t*d*.496,0,.091,w,.124,c)
    mat(f,0,t*w*.497,d,.091,.124,c)
    f.box(t*(d*.5+.191),1.586,0,.206,3.109,.214,0x2d5453)
    f.box(t*(d*.5-.366),3.104,0,1.343,.231,.175,0x2d5453)
    f.box(t*(d*.5-.89),3.348,0,.095,1.123,1.826,0xe4d6b3)
    f.cyl(u,3.055,0,.258,.226,.088,0xcc5f32,8)
    if(a.low)return
    f.cyl(u,2.911,0,.224,.136,.262,0xecd6ad,8)
    for(const s of [-1,1])mat(f,t*(d*.5-1.978),s*w*.213,3.927,.08,.129,c)
    mat(f,t*(d*.5-3.906),0,.073,w*.432,.129,c)
  })
  mat(f,0,0,.088,w,.133,c)
  if(a.low)return
  const p=(i,r)=>[r*Math.sin(i*Math.PI/12),.136,r*Math.cos(i*Math.PI/12)]
  for(let i=0;i<24;i++)f.quad(p(i,1.529),p(i,1.61),p(i+1,1.61),p(i+1,1.529),c)
}
function school(a){
  const {k,low,upgrade,jp,e:{serial:s}}=a
  const A=atelier(k,s,low)
  const W=s===6?30.1:s===22?27.22:s===29?23.436:32.346
  const D=s===39?11.824:9.651,z=-13.019
  const levels=s===39?3:2
  const P=1.744
  const main=house(a,0,z,W,D,levels,{porch:P,balconies:true,bays:9,label:true})
  // The court changes sides with the footprint of the teaching wing.
  const side=(s===6||s===29?1:-1)*(jp?-1:1)
  const R=side*half
  const wingX=s===22?18.317:s===6?18.948:19.116
  const wingD=s===29?10.786:8.41
  const wingW=s===39?19.938:s===6?17.731:21.411
  house(a,-side*wingX,3.878,wingW,wingD,upgrade?2:1,{r:R,bays:5,porch:1.295,balconies:true})
  court(a,side*16.798,5.105,s===29?19.623:21.957)
  if(s===39){
    const y=main.top+(jp?3.76:.7)
    bell(a,0,y,z)
    A.clock(0,main.top-1.66,main.front+P+.196,1.03)
  }
  if(s===29||s===22)gate(a,0,18.985,5.269,3.453)
  pair(t=>{
    garden(a,t*5.131,4.473,3.239,9.826,jp?(t<0?3:2):s===6?4:0,1.234,0,a.tea)
    garden(a,t*17.208,18.671,14.281,1.839,jp?2:1,1.114)
    fence(a,t*15.156,20.401,22.763)
    if(!low){
      A.bench(7.317*t,3.43,-t*half)
      A.bench(7.317*t,7.112,-t*half)
      A.lamp(8.277*t,-1.366)
    }
  })
  walk(a,main.front+P,5.607,21.959)
  const x=-side*9.316
  k.cyl(x,4.03,-3.067,.052,.119,8.089,0x858b8a,8)
  k.box(x+1.246,7.07,-3.067,2.518,1.513,.068,jp?0xe8c489:0xb6492e)
  if(!low)face(k,x+1.244,7.07,-3.022,1.938,.193,jp?0x426265:0xf1d7a5)
}
// A raised playhouse, slide and swings, away from the access path.
function play(a,x,z){
  const f=transform(a.k,x,0,z),b=f.box
  const c=0xe3a843,timber=0x916348
  b(0,.03,0,9.971,.144,6.961,0xd09f67)
  b(2.828,1.477,-1.591,2.244,.176,2.146,0x237a75)
  f.cyl(2.828,3.473,-1.591,.094,1.95,.912,0xbf5a39,4,Math.PI/4)
  for(const t of [-1,1]){
    for(const s of [-1,1])b(2.828+t*.957,1.624,-1.591+s*.945,.182,3.082,.186,timber)
    b(2.828+t*.594,.934,1.096,.102,.207,3.759,0xc45a33,0,.405)
    for(const s of [-1,1])f.beam([-2.155+t*1.919,.126,s*1.211],[-2.155+t*1.919,2.645,0],.105,timber,6)
  }
  b(2.828,.811,1.105,1.083,.083,3.757,c,0,.405)
  b(-2.155,2.612,0,4.467,.171,.232,0x2e7665)
  if(a.low)return
  pair(t=>{
    const u=-2.155+t*.944
    pair(s=>b(u+.384*s,1.607,0,.046,1.938,.049,0x585f55))
    b(u,.622,0,.965,.109,.444,0xbe5d38)
    b(2.828+t*.966,2.248,-1.591,.143,.109,1.969,timber)
  })
  row(5,.296,(u,i)=>b(1.187+u,.285+i*.252,-1.608,.281,.124,1.154,timber))
}
function care(a){
  const {e:{serial:s},jp,low,upgrade,k}=a
  const side=jp?1:-1
  const W=s===7?24.338:s===15?21.412:25.71
  const z=s===7?-7.433:-8.717
  const P=s===31?1.858:1.342
  const main=house(a,0,z,W,8.211,upgrade?2:1,{porch:P,balconies:true,label:true,bays:7})
  if(s===15||s===31){
    house(a,-side*13.551,3.62,s===31?11.986:10.741,5.318,1,{r:side*half,porch:.965,bays:3})
  }else{
    garden(a,-side*12.487,5.161,5.736,9.468,jp?2:4,1.448)
    const A=atelier(k,s,low)
    for(const t of [-1,1])A.bench(-side*8.711,4.868+t*2.068,side*half)
    gate(a,0,12.487,4.219)
  }
  play(a,side*9.875,4.725)
  pair(t=>{
    garden(a,t*10.861,11.623,9.944,2.227,t<0?0:jp?2:4,.963)
    fence(a,t*10.376,14.047,14.483)
    fence(a,t*17.594,1.752,24.659,half)
  })
  walk(a,main.front+P,3.954,15.936)
}
function clinic(a){
  const {k,jp,low,upgrade,e:{serial:s}}=a
  const P=1.636
  const front=house(a,0,-6.073,s===23?18.26:s===30?22.84:17.478,9.857,upgrade?2:1,
    {porch:P,label:true,bays:5,balconies:true}).front+P
  const side=s===14?-1:1
  if(s===23||s===14){
    house(a,side*12.413,4.881,9.756,5.336,1,{r:-side*half,bays:3})
  }else{
    garden(a,side*10.766,6.855,4.321,7.731,jp?2:0,1.238,0,jp)
    gate(a,0,9.423,4.297,2.951)
  }
  garden(a,-side*9.322,7.071,7.241,6.107,jp?3:1,1.317,0,jp)
  walk(a,front,4.292,13.968)
  const A=atelier(k,s,low)
  if(!low){
    A.bench(-side*4.738,6.531,side*half)
    A.bench(-side*4.738,9.452,side*half)
  }
  const x=-side*7.799,z=11.847,b=k.box
  b(x,1.107,z,.315,2.146,.252,a.wood)
  b(x,2.259,z,2.315,2.313,.243,a.dark)
  b(x,2.259,z+.077,2.179,2.178,.185,0xfff7df)
  for(const t of [-1,1]){
    b(x,2.259,z+t*.189,1.514,.549,.091,0x238267)
    b(x,2.259,z+t*.204,.549,1.521,.087,0x238267)
  }
}
export function eastPublic(a){
  if(a.e.type==='school')return school(a)
  if(a.e.type==='care')return care(a)
  return clinic(a)
}
