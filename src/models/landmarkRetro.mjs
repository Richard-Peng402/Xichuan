import {pair,row,tau,atelier} from './craft.mjs'
import {shade} from '../mesh.mjs'
import {stone,cream,coping,plinth,iron,bronze,gold,glass,sky,ink,green,slate,red,brick,wood,light,circle,orb,plate,rail,arch,rim} from './landmarkSite.mjs'
import {masonry,barrel,portico,column,rose,crownRoof,copper} from './landmarkMasonry.mjs'
const rust=0x984129,tangerine=0xe89325,peach=0xff9867,mint=0x55d1ba,pink=0xe44d63,blue=0x285880
function bulbs(v,x,y,z,width,count,tone=light){
  row(count,width/(count-1),u=>v.beam([x+u,y,z],[x+u,y,z+.054],.062,tone,6))
}
function truss(k,a,b,w,yaw,c,low,count=8){
  const post=(i,s)=>[a[0]+(b[0]-a[0])*i/count+s*w*Math.cos(yaw),a[1]+(b[1]-a[1])*i/count,a[2]+(b[2]-a[2])*i/count+s*w*Math.sin(yaw)]
  pair(s=>k.beam(post(0,s),post(count,s),.134,c,low?4:7))
  for(let j=0;j<count;j++){
    const s=j%2?1:-1
    k.beam(post(j,s),post(j+1,-s),.091,c,low?4:6)
    if(!low)k.beam(post(j,s),post(j,-s),.067,shade(c,.837),5)
  }
}
function waterTower(a){
  const {k,b,cy,low,walk,at}=a
  walk(0,8.86,5.327,17.431)
  const P=(i,y)=>[Math.sin(i*tau/8)*6.741,y,Math.cos(i*tau/8)*6.741-1.472]
  for(let i=0;i<8;i++){
    const [x,,z]=P(i,0)
    b(x,.709,z,1.527,1.421,1.527,plinth)
    b(x,1.442,z,1.631,.241,1.631,stone)
    k.beam(P(i,1.45),P(i,19.75),.304,rust,low?5:10)
    for(let j=0;j<3;j++){
      const y=1.483+j*5.881
      k.beam(P(i,y),P(i+1,y),.214,iron,6)
      if(!low||j%2===0)k.beam(P(i,y),P(i+1,y+5.881),.082,rust,5)
      k.beam(P(i+1,y),P(i,y+5.881),.092,rust,5)
      if(!low)cy(x,y+.094,z,.418,.417,.684,rust,8)
    }
  }
  cy(0,9.821,-1.472,1.117,1.393,19.643,iron,12)
  cy(0,19.311,-1.472,8.037,4.892,3.18,rust,low?12:32)
  cy(0,24.735,-1.472,8.017,8.017,7.892,0xa65438,low?12:32)
  for(let j=0;j<5;j++){
    const y=20.868+1.926*j
    cy(0,y,-1.472,8.11,8.11,.161,iron,low?12:32)
    if(!low)circle(76,8.079,(x,z)=>cy(x,y+.23,z-1.472,.068,.076,.123,coping,5))
  }
  cy(0,20.347,-1.472,8.961,8.861,.234,iron,low?12:32)
  if(!low){
    circle(36,8.737,(x,z,t,i)=>{
      if(i%3===0)b(x*.918,24.723,z*.918-1.472,.152,7.916,.104,bronze,t)
      cy(x,20.956,z-1.472,.053,.057,.952,iron,5)
    })
    for(let y of [20.873,21.411])a.ring(0,y,-1.472,8.743,.054,iron,36)
    pair(t=>cy(t*.511,10.225,7.393,.061,.066,20.419,iron,6))
    row(58,.343,y=>b(0,y+10.186,7.393,1.105,.071,.082,coping))
  }
  cy(0,30.226,-1.472,.63,8.854,3.163,slate,low?12:32)
  if(!low)circle(32,8.845,(x,z,t)=>k.beam([x,28.667,z-1.472],[.576*Math.sin(t),31.815,.574*Math.cos(t)-1.472],.052,iron,5))
  cy(0,32.023,-1.472,.578,.701,.761,iron,8)
  a.garden(12.08,5.683,3.216,10.435)
}
function crane(a,x,z,r,scale,color){
  const {low,at}=a,v=at(x,0,z,r),b=v.box,h=scale*12.8
  for(let s of [-1,1])for(let t of [-1,1]){
    const X=3.336*s,Z=2.364*t
    b(X,.671,Z,1.098,1.297,1.863,iron)
    if(!low)pair(q=>v.beam([X-.602,.392,Z+q*.494],[X+.602,.392,Z+q*.494],.335,slate,10))
    v.beam([X,1.093,Z],[s*1.512,h*.54,t*1.223],.325,color,6)
    v.beam([s*1.544,h*.49,t*1.199],[X,2.857,-Z],.139,iron,6)
  }
  b(0,h*.535,0,5.28,.855,5.053,color)
  v.cyl(0,h*.535+.638,0,2.129,2.269,1.104,iron,12)
  b(0,h*.535+1.433,0,5.623,.447,7.554,slate)
  b(.12,h*.535+2.694,-1.691,4.523,2.59,3.926,color)
  b(1.421,h*.535+2.875,1.794,2.281,2.966,2.542,cream)
  b(1.421,h*.535+3.332,1.794,2.394,1.599,2.632,glass)
  b(1.421,h*.535+4.432,1.794,2.671,.285,2.952,iron)
  pair(s=>{
    v.beam([s*1.672,h*.55+1.462,-2.763],[s*.83,h*1.56,-1.953],.174,color,6)
    v.beam([s*1.672,h*.55+1.462,.139],[s*.83,h*1.56,-1.953],.177,color,6)
    const H=h*1.339,reach=9.815*scale
    const front=[0,H,reach]
    const rear=[0,h*.55+1.349,.748]
    if(s>0){
      truss(v,rear,front,.779,0,color,low)
      if(!low){
        const U=[rear[0],rear[1]+1.181,rear[2]-.293],V=[front[0],front[1]+.799,front[2]-.28]
        truss(v,U,V,.779,0,color,false)
        for(const t of [-1,1])for(let j=0;j<9;j++){
          const q=j/8,f=(j+(j%2?-1:1))/8
          const P=(t,p,q,r)=>[t*.778,p[1]+(q[1]-p[1])*r,p[2]+(q[2]-p[2])*r]
          v.beam(P(t,rear,front,q),P(t,U,V,q),.071,color,5)
          v.beam(P(t,rear,front,q),P(t,U,V,f),.058,color,5)
        }
        v.beam([-1.046,H+.291,reach],[1.046,H+.291,reach],.422,iron,10)
        row(4,.534,u=>v.box(u+1.385,h*.535+3.396,3.127,.087,1.684,.09,iron))
        pair(q=>row(3,.682,u=>v.box(1.421+q*1.199,h*.535+3.396,u+1.801,.079,1.61,.089,iron)))
      }
    }
    v.beam([s*.778,H,reach],[s*.83,h*1.56,-1.953],.048,iron,5)
    v.beam([s*.778,H,reach],[0,H-.097,reach+.641],.117,color,6)
    v.beam([s*.426,H,reach],[s*.199,h*.497,reach],.042,ink,5)
    if(!low)rail(v,0,h*.54+1.689,s*3.572,5.372,.879,iron,low)
  })
  b(0,h*.496,9.815*scale,.874,1.042,.615,tangerine)
  v.beam([0,h*1.563,-1.953],[0,h*.776,-5.085],.143,iron,6)
  b(0,h*.739,-4.648,3.442,1.831,1.841,coping)
  v.beam([-.978,h*1.56,-1.953],[.978,h*1.56,-1.953],.297,color,7)
  if(!low){
    v.beam([0,h*.493-.452,9.815*scale],[0,h*.493-1.303,9.815*scale],.105,iron,7)
    rim(v,.225,h*.493-1.237,9.815*scale+.097,.224,.125,iron,14)
    for(let j=0;j<3;j++)b(.179,h*.535+2.358+.261*j,.328,3.19,.109,.157,ink)
  }
}
function ironGate(a){
  const {k,at,b,cy,walk,low}=a
  walk(0,0,11.343,35.38)
  pair(s=>{
    const x=8.027*s
    b(x,1.419,0,3.517,2.833,5.21,brick)
    b(x,2.934,0,3.853,.363,5.583,cream)
    truss(k,[x,2.948,1.713],[x,17.284,1.713],1.313,0,iron,low)
    truss(k,[x,2.948,-1.713],[x,17.284,-1.713],1.313,0,iron,low)
    pair(t=>truss(k,[x+t*1.316,2.948,0],[x+t*1.316,17.284,0],1.71,Math.PI/2,iron,low))
    b(x,17.399,0,3.318,.471,4.185,gold)
    crownRoof(k,x,0,17.724,3.032,3.21,copper,low,8,true,gold,true)
    cy(x,22.217,0,.043,.114,2.615,bronze,8)
    const f=at(x+s*4.51,0,0)
    b(s*15,3.667,0,1.019,7.323,1.347,brick)
    arch(f,0,4.721,0,2.854,2.39,.591,1.431,iron,low)
    f.box(0,7.672,0,6.523,.469,2.213,copper)
    orb(k,s*15,8.444,0,.597,.719,gold,low?6:12)
    a.shrub(s*12.247,7.454,5.178,1.701)
  })
  for(const z of [-1.576,1.576]){
    arch(k,0,9.053,z,7.873,5.649,.476,.478,iron,low)
    arch(k,0,9.053,z,7.927,7.475,.293,.343,copper,low)
    if(!low){
      for(let i=0;i<=21;i++){
        const t=Math.PI*i/21,X=8.019*Math.cos(t)
        b(X,9.044+6.734*Math.sin(t),z,.127,.293+1.894*Math.sin(t),.244,gold)
      }
    }
  }
  row(11,1.311,u=>b(u,9.39+7.451*Math.sqrt(1-(u/7.994)**2),0,.17,.201,3.719,iron))
  b(0,15.234,0,13.726,1.149,3.627,green)
  if(!low){
    plate(k,0,15.232,1.867,8.812,1.201,a.e.name)
    bulbs(k,0,14.409,1.969,10.467,37)
    rose(k,0,18.123,.31,2.096,false)
    pair(s=>k.beam([s*1.476,15.332,0],[s*.373,17.149,0],.228,copper,7))
  }else orb(k,0,18.123,0,2.171,2.301,green,8)
}
function neonClock(a){
  const {k,at,b,cy,low,walk}=a
  a.block(0,-2.409,13.39,10.331,8.487,5,{levels:2,style:'metal',c:0x47757b})
  a.steps(2.772,8.413)
  b(0,16.717,-2.409,7.874,16.519,7.874,ink)
  for(let j=0;j<4;j++){
    const v=at(0,0,-2.409,j*Math.PI/2)
    v.box(0,16.557,4.042,5.744,17.032,.315,blue)
    pair(s=>{
      for(let i=0;i<3;i++){
        const h=15.286-i*.579
        v.box(s*(3.268-.482*i),8.699+h*.5,4.19,.279,h,.627,stone)
        if(!low)v.box(s*(3.268-.482*i),8.699+h*.5,4.526,.132,h,.156,i%2?mint:pink)
      }
    })
    row(6,1.693,h=>v.box(0,15.923+h,4.233,3.863,.682,.172,mint))
    v.box(0,25.788,4.219,8.633,8.289,.624,iron)
    atelier(v,0,low).clock(0,25.717,4.622,3.133)
    rim(v,0,25.717,4.893,3.262,.245,pink,32)
    if(!low)circle(32,3.833,(x,y)=>v.beam([x,y+25.717,4.583],[x,y+25.717,4.786],.079,light,6))
  }
  b(0,29.691,-2.409,9.56,.441,9.56,mint)
  for(let j=0;j<4;j++){
    const w=8.53-j*1.548
    b(0,30.734+j*1.619,-2.409,w,1.648,w,iron)
    b(0,31.474+j*1.619,-2.409,w+.126,.216,w+.126,j%2?mint:peach)
  }
  cy(0,39.192,-2.409,.054,.274,6.155,bronze,8)
  orb(k,0,42.198,-2.409,.466,.543,pink,8)
  a.garden(11.451,.611,4.233,14.87)
}
function drumTower(a){
  const {k,at,b,cy,low,walk}=a
  walk(0,8.593,6.286,17.61)
  cy(0,.489,-1.644,8.529,8.721,.952,plinth,16)
  cy(0,3.147,-1.644,4.023,5.017,5.347,iron,12)
  for(let j=0;j<6;j++)cy(0,1.234+j*.835,-1.644,5.338-j*.143,5.338-j*.143,.159,cream,12)
  circle(4,6.1,(x,z,t)=>{
    k.beam([x,.857,z-1.644],[x*.343,14.615,z*.343-1.644],.377,mint,low?5:10)
    k.beam([x,.857,z-1.644],[-x*.168,13.773,-z*.168-1.644],.257,iron,low?5:8)
  },Math.PI/4)
  cy(0,15.419,-1.644,1.391,2.452,21.282,blue,10)
  // Independent stacked drums with a ring bearing between each light box.
  for(let j=0;j<3;j++){
    const y=12.473+j*5.846,r=[5.312,7.257,4.795][j],R=r/Math.cos(Math.PI/8)
    cy(0,y,-1.644,R,R,4.678,iron,8,Math.PI/8+j*.316)
    pair(s=>cy(0,y+s*2.321,-1.644,R+.387,R+.394,.413,s>0?cream:mint,8,Math.PI/8+j*.316))
    cy(0,y-2.845,-1.644,r*.71,r*.76,.698,iron,16)
    circle(8,r,(x,z,t,i)=>{
      const v=at(x,y,z-1.644,t),w=r*.764,c=[pink,blue,tangerine,green][(i+j)%4]
      v.box(0,0,.073,w,3.897,.153,c)
      rim(v,0,0,.202,1.234,.212,cream,low?10:20)
      v.box(0,0,.172,1.071,1.071,.198,(j+i)%2?mint:peach,0,0,Math.PI/4)
      if(!low){
        for(const s of [-1,1]){
          bulbs(v,0,1.776*s,.176,w-.171,12)
          row(7,.448,y=>v.box(s*w*.449,y,.182,.087,.163,.092,light))
        }
      }
    },j*.316)
  }
  cy(0,27.331,-1.644,.567,5.166,1.714,blue,12)
  orb(k,0,30.229,-1.644,2.235,2.235,pink,low?8:16)
  if(!low)row(5,.677,y=>a.ring(0,30.229+y,-1.644,Math.sqrt(5.016-y*y),.077,light,24))
  a.garden(11.932,0,3.916,17.284)
}
function theatre(a){
  const {k,b,at,low}=a
  const c=0x254658
  a.block(0,-4.392,38.932,26.986,11.357,11,{style:'metal',c})
  for(let i=0;i<4;i++){
    const w=32.819-i*6.666,d=25.296-i*4.427,y=12.251+i*2.369
    b(0,y,-5.699,w,2.547,d,blue)
    b(0,y+1.115,-5.699,w+.436,.308,d+.452,gold)
  }
  pair(s=>{
    for(let j=0;j<3;j++){
      const x=s*(10.128+3.493*j),h=17.315-2.627*j
      b(x,h*.5,9.477,3.467,h,4.682,c)
      row(3,.722,u=>{
        b(x+u,h*.5+.449,11.969,.354,h+.873,.454,cream)
        if(!low)b(x+u,h*.5+.182,12.269,.119,h+.331,.233,j%2?pink:gold)
      })
    }
    a.shrub(15.25*s,16.564,6.46,1.281,false)
  })
  b(0,13.411,8.033,15.468,9.325,3.081,iron)
  const f=at(0,0,9.821)
  for(let i=-8;i<=8;i++){
    const phi=i*.139
    f.beam([0,9.071,.071],[Math.sin(phi)*7.56,9.071+Math.cos(phi)*7.56,.071],.188,gold,5)
  }
  for(let i=0;i<9;i++){
    b(0,16.656-.622*i,10.296,4.418-.379*i,.429,.423,peach)
  }
  b(0,6.947,12.204,22.476,2.276,6.338,red)
  for(const s of [-1,1]){
    b(0,6.947+s*1.246,12.204,23.491,.367,7.115,cream)
    if(!low)bulbs(k,0,6.947+s*1.223,15.827,22.983,61,gold)
    pair(t=>column(k,t*9.775,12.604+s*2.136,.027,5.723,.309,gold,low))
  }
  plate(k,0,6.971,15.472,11.618,1.709,a.e.name)
  a.steps(9.108,14.328)
  if(!low)row(5,2.687,x=>a.entry(at(0,0,9.344),x,.877,2.403,3.966))
}
export function retroLandmark(place){
  const a=masonry(place),{k,b,at,cy,low,e,block,steps,garden,label}=a
  switch(e.serial){
    case 51:return neonClock(a)
    case 52:return waterTower(a)
    case 53:{
      a.waterbed(0,8.821,27.826,12.187,0x4a7c88)
      for(let x of [-10.449,-3.78,3.064,9.739])b(x,.087,-4.531,.148,.174,15.573,iron)
      crane(a,-6.947,-1.313,.235,1.12,tangerine)
      crane(a,6.481,-2.237,-.084,.874,red)
      row(5,5.233,x=>{
        b(x,.682,2.481,.542,1.292,.518,iron)
        cy(x,1.382,2.481,.452,.421,.219,slate,8)
      })
      if(!low){
        row(14,1.933,x=>{
          b(x,.266,2.575,1.912,.467,.933,coping)
          k.beam([x,.555,3.049],[x,.555,3.191],.165,iron,8)
        })
        row(13,.283,z=>b(0,.515,3.257+z+1.821,5.256,.173,.265,wood))
        pair(s=>row(3,1.586,z=>cy(s*2.172,.497,5.115+z,.156,.177,.923,iron,7)))
      }
      row(4,5.692,(x,j)=>{
        const c=[red,blue,mint,tangerine][j]
        b(x,1.377,-12.739,5.549,2.708,2.955,c)
        if(!low)row(18,.296,u=>b(x+u,1.384,-11.239,.087,2.522,.119,shade(c,.735)))
      })
      break
    }
    case 54:return drumTower(a)
    case 55:return ironGate(a)
    case 56:return theatre(a)
    case 57:{
      block(0,-4.637,40.383,24.282,13.625,11,{c:brick,bays:6})
      a.roofHip(0,13.853,-4.637,41.865,25.727,4.177,slate)
      pair(s=>{
        block(s*16.52,6.181,8.571,10.116,16.367,3,{bays:3,c:rust,door:false,skip:[2]})
        a.roofHip(s*16.52,16.618,6.181,9.322,10.961,4.448,copper)
        row(3,2.741,x=>a.window(at(s*16.52,0,11.453),x,13.73,1.889,2.927,2,bronze))
        cy(17.658*s,16.589,-12.372,.659,.756,7.25,brick,8)
      })
      b(0,.437,8.894,22.133,.88,3.727,plinth)
      portico(k,0,9.897,.891,18.278,6.115,6,stone,low)
      label(7.431,10.764,7.817)
      steps(10.764,19.683)
      b(0,16.403,4.862,8.809,11.536,7.282,brick)
      a.clock(0,18.199,8.587,2.647)
      b(0,22.314,4.862,9.739,.516,8.014,cream)
      crownRoof(k,0,4.862,22.627,5.651,4.782,copper,low,8,true,iron,true)
      cy(0,28.522,4.862,.036,.091,3.414,bronze,7)
      break
    }
    case 58:{
      block(0,-4.985,39.598,23.651,17.772,11,{levels:3,c:0xc79b77,style:'metal'})
      b(0,17.992,-4.985,40.117,.649,24.386,copper)
      cy(0,19.729,-4.985,9.434,9.672,3.258,glass,16)
      crownRoof(k,0,-4.985,21.336,10.222,7.796,sky,low,24,true,copper)
      pair(s=>{
        const x=s*14.37,z=6.852
        cy(x,8.512,z,5.363,5.363,16.953,0xe7c39d,12)
        for(let j=0;j<3;j++){
          cy(x,5.491*j+1.147,z,5.644,5.662,.445,cream,12)
          circle(12,5.166,(dx,dz,t)=>a.window(at(x+dx,0,z+dz,t),0,5.489*j+3.679,2.376,3.773,3,iron,false),Math.PI/12)
        }
        cy(x,17.037,z,5.872,5.872,.728,cream,12)
        crownRoof(k,x,z,17.416,5.799,3.62,green,low,12,true,bronze)
        a.bed(s*15.263,15.996,8.162,2.79)
      })
      b(0,6.016,9.427,20.362,.371,5.467,copper)
      b(0,6.651,11.832,18.986,1.218,.742,iron)
      label(6.665,12.296,8.727)
      row(6,3.343,x=>column(k,x,11.151,.059,5.822,.221,iron,low))
      steps(6.904,14.177)
      break
    }
    case 59:{
      block(0,-5.216,39.914,20.823,9.961,13,{levels:2,c:cream,style:'metal'})
      for(let i=0;i<3;i++){
        const w=32.812-i*7.938,d=14.466-i*2.886,Y=10.071+i*3.449
        b(0,Y+1.697,-6.492,w,3.449,d,cream)
        b(0,Y+1.826,-6.492,w+.132,1.814,d+.118,glass)
        b(0,Y+3.096,-6.492,w+1.383,.379,d+1.467,blue)
        if(!low){
          row(22,w/22,x=>pair(s=>b(x,Y+1.908,-6.492+s*(d/2+.064),.101,1.956,.168,cream)))
          rail(k,0,Y+.141,-6.492+d/2+1.007,w+.46,.995,iron,low)
        }
      }
      pair(s=>{
        const x=12.413*s
        cy(x,14.407,-9.611,1.717,1.827,9.731,red,12)
        cy(x,19.407,-9.611,1.663,1.911,2.276,iron,12)
        row(3,.22,y=>cy(x,18.541+y,-9.611,1.942,1.942,.124,cream,12))
        a.waterbed(18.031*s,11.596,6.561,11.212)
        b(s*12.511,.278,11.724,1.957,.564,12.151,wood)
        row(5,2.632,z=>cy(s*12.522,.719,z+11.591,.188,.212,1.417,iron,8))
      })
      cy(0,26.247,-6.537,.047,.184,12.147,iron,8)
      b(0,27.288,-6.537,5.034,.114,.122,iron)
      b(0,5.194,8.949,22.183,.431,7.599,blue)
      row(8,2.954,x=>column(k,x,12.152,.076,4.994,.162,cream,low))
      label(4.812,12.861,7.431)
      steps(5.167,9.042)
      break
    }
    case 60:{
      block(0,-3.327,41.361,29.966,9.113,13,{levels:1,c:brick,bays:7,style:'metal'})
      row(3,13.594,(x,j)=>{
        const y=j===1?12.768:9.323
        if(j===1)b(0,10.947,-3.327,13.637,3.675,29.939,glass)
        barrel(k,x,-3.327,y,13.587,30.743,5.373,j===1?sky:green,low,iron)
        if(!low)truss(k,[x-6.608,y,12.217],[x+6.608,y,12.217],.263,Math.PI/2,iron,false)
      })
      a.clock(0,12.696,12.428,2.14)
      b(0,5.451,13.536,36.947,.449,4.584,cream)
      row(10,3.97,x=>column(k,x,15.349,.061,5.177,.187,iron,low))
      steps(11.674,13.25)
      label(5.437,15.956,7.922)
    }
  }
}
