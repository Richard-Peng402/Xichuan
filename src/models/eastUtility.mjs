import {atelier,pair,row,tau,transform} from './craft.mjs'
import {landing,dockX} from './loadingDock.mjs'
import {terminal} from './terminal.mjs'
import {vehicle} from './vehicles.mjs'
import {face,mat,fence,pave,steps,garden} from './eastDetail.mjs'
import {house} from './eastHouse.mjs'
import {roof} from './eastRoof.mjs'
import {bell} from './eastStreet.mjs'

const iron=0x3e5357,aluminium=0x9ca7a6,teal=0x306d65,cream=0xf2e7d4,yellow=0xe1aa39
const half=Math.PI/2

// Utility courts use ceramic insulators, busbars and finned power units.
function power(a){
  const {k,low,jp,upgrade}=a,b=k.box
  const x=-5.404,z=-3.489
  house(a,x,z,12.829,11.417,2,{bays:5,porch:1.173,label:true,tint:jp?a.wash:0xb6a594})
  steps(a,x,3.38,3.143)
  pave(a,x,5.12,2.892,3.441)
  pave(a,x*.5,7.829,8.516,2.613)
  pave(a,0,10.545,3.06,2.87)
  garden(a,-10.018,7.568,4.49,4.78,jp?2:4,1.031)
  fence(a,12.794,-.344,20.869,half,1.931)
  fence(a,7.876,9.961,9.864,0,1.764)
  b(7.137,.094,-.658,9.608,.175,18.618,0x827c70)
  const n=upgrade?3:2
  row(n,5.786,(u,i)=>{
    const f=transform(k,7.125,.155,u-.696),B=f.box
    B(0,.178,0,6.456,.347,3.975,a.stone)
    B(-.259,1.51,0,4.721,2.569,2.484,teal)
    B(-.259,2.862,0,5.047,.158,2.749,iron)
    pair(t=>{
      B(3.067*t,2.879,0,.146,5.675,.139,iron)
      if(!low)row(17,.246,v=>B(v-.253,1.617,t*1.351,.078,1.901,.297,aluminium))
    })
    B(0,5.571,0,6.461,.205,.213,iron)
    row(3,1.354,v=>{
      f.cyl(v,3.479,0,.073,.144,1.194,iron,6)
      if(!low){
        row(5,.156,q=>f.cyl(v,3.47+q,0,.113,.178,.106,cream,6))
        f.beam([v,4.04,0],[v,5.531,0],.038,yellow,5)
      }
      if(i)B(v,5.575,-2.892,.058,.054,5.806,iron)
    })
  })
}
function filter(a,x,z,r){
  const {k,low}=a
  const n=low?12:24
  k.cyl(x,1.138,z,r,r,2.27,a.stone,n)
  k.cyl(x,2.194,z,r+.122,r+.129,.298,cream,n)
  k.cyl(x,2.338,z,r-.28,r-.28,.101,0x348b96,n)
  k.box(x,2.541,z,r*2+.267,.144,.781,aluminium)
  k.box(x,2.976,z,1.058,.763,1.059,teal)
  if(low)return
  const P=(i,y)=>[x+Math.sin(i*tau/n)*r,y,z+Math.cos(i*tau/n)*r]
  for(let i=0;i<n;i++){
    k.beam(P(i,3.07),P(i+1,3.07),.046,iron,5)
    if(i%2===0)k.beam(P(i,2.287),P(i,3.059),.047,iron,6)
  }
  pair(t=>k.box(x,2.992,z+t*.338,r*2,.057,.066,iron))
  row(6,.757,v=>k.box(x+v,2.792,z+.332,.042,.429,.039,iron))
}
function water(a){
  const {k,jp,upgrade,low}=a,b=k.box
  const X=jp?-1:1
  house(a,X*6.677,-4.528,12.181,10.266,2,{porch:1.245,bays:5,label:true})
  steps(a,X*6.677,1.85,3.316)
  pave(a,X*6.677,3.367,3.097,3.499)
  pave(a,X*3.336,6.657,9.712,3.279,3)
  pave(a,0,10.061,3.119,3.81)
  garden(a,X*8.961,9.748,8.197,2.682,jp?0:1,.948)
  filter(a,-X*7.647,-5.209,4.877)
  if(upgrade)filter(a,-X*7.647,5.428,4.06)
  else{
    b(-X*7.647,.381,4.351,8.242,.757,5.682,a.plinth)
    mat(k,-X*7.647,4.351,7.625,5.166,.767,0x51888b)
    row(5,1.289,u=>b(-X*7.647+u,.847,4.351,.164,.21,5.721,aluminium))
  }
  pair(t=>{
    const u=-X*1.965+t*.339
    b(u,.815,-.094,.231,.248,11.181,teal)
    for(const v of [-5.162,5.036])b(u-X*.968,.813,v,2.053,.231,.232,teal)
    if(!low)row(6,1.895,v=>b(u,.549,v,.406,.799,.402,a.granite))
  })
}
function rollDoor(a,x,z,w,num,A){
  const {k,low}=a,b=k.box
  b(x,2.434,z,w+.197,4.831,.291,iron)
  b(x,2.392,z+.093,w,4.691,.196,aluminium)
  pair(t=>b(x+t*w*.538,1.046,z+.247,.258,2.065,.261,yellow))
  if(!low){
    row(13,.307,u=>b(x,2.454+u,z+.196,w,.061,.032,0x798387))
    row(4,w*.236,u=>face(k,x+u,3.549,z+.23,w*.193,.466,0x40626e))
  }
  if(num){
    landing(A,x,z+2.942,num)
    b(x,.633,z+1.246,6.81,1.24,2.483,a.stone)
    b(x,1.284,z+1.246,7.03,.096,2.576,a.plinth)
    pair(t=>b(x+t*1.618,.887,z+2.534,.433,.788,.207,iron))
  }
}
function depot(a,A){
  const {k,jp,upgrade,low}=a,b=k.box
  // Match the logistics animation and the numbered departure boards.
  const x=-5.626,z=-6.542,w=31.117,d=16.657,front=z+d*.5+.11
  house(a,x,z,w,d,1,{base:8.543,omit:[0],roof:jp?'gable':'hip',eave:1.221,rise:3.816,entry:false})
  house(a,17.186,-9.304,10.49,10.968,2,{bays:3,porch:1.292,label:true})
  b(x,6.307,front+1.472,w+.687,.277,3.271,a.dark)
  b(x,6.739,front+1.436,w+.746,.157,3.418,a.roof,0,.236)
  b(x,7.821,front,w+.295,.353,.341,a.post)
  b(0,.044,10.557,50.251,.081,14.327,0x858983)
  row(5,w/4,u=>{
    b(x+u,4.071,front,.34,8.121,.375,a.wood)
    b(x+u,.103,10.793,.126,.024,12.283,cream)
    if(!low)k.beam([x+u,4.954,front],[x+u,6.228,front+2.316],.094,a.post,6)
  })
  for(let i=1;i<=4;i++)rollDoor(a,dockX(i),front,4.627,i,A)
  if(!low){
    row(36,w/36,u=>face(k,x+u,7.423,front+.051,.692,.49,0x426273))
    row(84,w/84,u=>b(x+u,6.841,front+1.437,.092,.071,3.415,a.tile,0,.236))
  }
  if(upgrade)terminal(A)
  else{
    row(3,3.051,(u,i)=>{
      const X=17.691+u
      b(X,1.375,5.649,2.628,2.587,6.127,[0x33686d,0x906045,0xd09346][i])
      b(X,2.689,5.649,2.712,.095,6.192,iron)
      if(!low)row(8,.305,v=>b(X+v,1.39,8.753,.061,2.323,.069,iron))
    })
    garden(a,18.711,14.775,8.821,2.978,jp?2:4,1.087)
    A.lamp(10.225,15.629)
  }
  A.lamp(-22.739,15.684)
}
function recycle(a,A){
  const {k,jp,upgrade,low}=a,b=k.box
  const x=-8.052,z=-7.726
  house(a,x,z,25.716,16.936,1,{base:6.783,omit:[0],entry:false})
  house(a,14.289,-9.458,12.358,12.721,2,{label:true,porch:1.461,bays:3})
  row(3,7.516,(u,i)=>{
    const X=x+u
    rollDoor(a,X,.829,5.684,0,A)
    b(X,5.361,1.031,3.476,.529,.177,[teal,0xb36134,iron][i])
    if(!low)row(i+1,.226,v=>b(X+v,5.366,1.152,.102,.264,.075,cream))
    b(X,.065,10.232,6.781,.074,15.131,0x8e8a82)
    pair(t=>mat(k,X+3.213*t,10.241,.087,14.652,.134,cream))
  })
  roof(a,k,x,5.936,2.154,26.543,3.218,.729,'gable')
  row(4,7.537,u=>b(x+u,2.953,3.135,.234,5.849,.224,a.wood))
  const count=upgrade?4:2
  row(count,3.122,(u,i)=>{
    const X=14.826+u
    b(X,.289,6.224,2.994,.384,7.741,iron)
    b(X,1.263,6.187,2.761,1.891,7.436,[teal,0x984d35,0xd19543,0x527692][i])
    b(X,2.201,6.157,2.842,.128,7.579,a.stone)
    if(!low)row(7,.982,v=>b(X,2.281,6.173+v,2.731,.077,.145,iron))
  })
  garden(a,15.04,15.058,13.285,3.452,jp?3:1,1.114)
  A.lamp(5.86,15.813)
}
function station(a,A){
  const {k,low,jp,upgrade}=a,b=k.box
  const x=-8.749
  const hall=house(a,x,-3.314,13.802,13.214,2,{bays:5,label:true,porch:1.932,balconies:true})
  const front=hall.front+1.929
  steps(a,x,front,4.756)
  bell(a,x,hall.top+(jp?3.758:1.386),-3.314)
  A.clock(x,5.162,front+.204,1.121)
  garden(a,-14.036,9.493,5.396,3.814,jp?2:4,1.107)
  pave(a,x,7.849,3.674,5.251)
  pave(a,x*.5-.315,11.703,10.793,2.447)
  b(8.513,.067,0,17.673,.137,24.497,0x707676)
  b(8.503,.227,-1.093,2.427,.346,19.618,a.plinth)
  pair(t=>{
    const X=8.503+t*4.425
    for(const s of [-1,1])row(6,3.433,u=>mat(k,X+s*2.751,u,.108,1.967,.161,cream))
    b(X,4.428,7.945,2.746,1.031,.163,teal)
    if(!low){
      k.plaque(X,4.452,8.035,2.52,.856,0,'line',t<0?'01':'02')
      row(6,.513,u=>mat(k,X+u,9.716,.262,1.382,.165,cream))
      if(t>0||upgrade)vehicle(transform(k,X,.143,-1.176),'bus')
    }
    for(const s of [-1,1])b(X+s,5.245,7.951,.076,1.084,.078,iron)
  })
  row(5,4.291,u=>{
    b(8.503,2.876,u-1.073,.313,5.702,.329,a.post)
    if(!low)pair(t=>k.beam([8.503,3.817,u-1.073],[8.503+3.775*t,5.587,u-1.073],.134,a.wood,6))
  })
  if(!low){
    A.bench(8.452,-2.926,half)
    A.bench(8.452,2.054,half)
  }
  b(8.503,5.621,-1.073,14.511,.188,18.924,a.wood)
  if(upgrade){
    row(6,2.338,u=>row(5,3.577,v=>{
      b(8.503+u,5.926,v-1.052,2.321,.091,3.413,iron,0,.093)
      b(8.503+u,5.994,v-1.036,2.231,.056,3.283,0x264862,0,.093)
    }))
  }else{
    roof(a,k,8.51,5.839,-1.071,14.665,19.225,1.927,'hip')
  }
}
export function eastUtility(a){
  const A=atelier(a.k,a.e.serial,a.low)
  switch(a.e.type){
    case 'power':return power(a)
    case 'water':return water(a)
    case 'recycle':return recycle(a,A)
    case 'depot':return depot(a,A)
    case 'station':return station(a,A)
  }
}
