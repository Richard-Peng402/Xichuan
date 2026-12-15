import {pair,row,transform,atelier} from './craft.mjs'
import {tree} from './westGarden.mjs'
import {pane,arch,pier} from './westShape.mjs'
import {spire,roofline} from './westRoof.mjs'
import {face} from './westFacade.mjs'
import {block,oriel} from './westHouse.mjs'
import {vehicle} from './vehicles.mjs'
import {dockX,landing} from './loadingDock.mjs'
import {terminal} from './terminal.mjs'

// Keep the yard grid, lane centre lines and stop lines in local metres.
// Freight dispatch and scheduled passenger vehicles use these positions.
function transit(a){
  const {b,C,k,low,upgrade,trim,wood,mode,goth,at}=a
  b(0,.058,.196,35.607,.116,22.697,0x686e6b)
  b(-8.924,.129,-.104,16.369,.176,18.261,C.ground)
  block(a,-8.414,3.41,13.664,12.867,2,{entry:true,service:true})
  const clock=at(-8.414,7.713,3.631)
  clock.box(0,0,-.151,3.644,2.923,.892,a.wallColour)
  clock.box(0,1.453,-.069,4.059,.223,1.154,trim)
  a.clock(-8.414,7.711,3.992,1.167)
  b(-8.414,4.01,4.802,12.991,.207,3.516,wood)
  b(-8.414,4.219,4.82,13.224,.153,3.611,trim)
  row(4,3.94,u=>pier(a,k,-8.414+u,3.931,6.344,.163,trim))
  row(2,8.648,(x,i)=>{
    const u=x+8.5
    b(u,.126,-.284,5.842,.031,20.541,0x4d5859)
    pair(t=>b(u+2.554*t,.15,-.284,.082,.021,20.248,C.paint))
    b(u,.151,6.279,4.776,.04,.27,C.paint)
    if(!low&&(upgrade||i===1))vehicle(at(u,.173,-.482),'bus')
    if(upgrade){
      b(u,4.367,-1.138,.138,.156,13.254,C.yellow)
      row(3,5.154,z=>b(u,4.802,z-1.14,.117,.817,.107,C.iron))
    }
    if(!low)row(6,.618,q=>b(u+q,.146,9.663,.293,.03,1.574,C.paint))
    const deck=at(u,0,-.827)
    const r=4.267,head=goth?4.733:mode===6?1.844:2.583
    const top=5.494
    const pt=(j,z)=>[r*j,top+head*Math.sqrt(Math.max(0,goth?1-(2*Math.abs(j)+j*j)/3:1-j*j)),z]
    const n=low?8:16
    for(let j=0;j<n;j++){
      const l=-Math.cos(Math.PI*j/n),m=-Math.cos(Math.PI*(j+1)/n)
      const col=Math.abs(j-n*.5+.5)<n*.19?0x638c98:upgrade?0x284d62:a.roof
      deck.quad(pt(l,8.443),pt(m,8.443),pt(m,-8.443),pt(l,-8.443),col)
      if(!low){
        deck.beam(pt(l,8.478),pt(l,-8.478),.053,trim,6)
        row(5,4.241,z=>deck.beam(pt(l,z),pt(m,z),.12,wood,6))
      }
    }
    pair(t=>{
      const f=transform(deck,0,0,t*8.536,t===1?0:Math.PI)
      arch(f,0,top,.064,r*2,head,.208,.232,goth?'point':'round',trim,null,n)
      f.box(0,top,0,r*2,.212,.247,wood)
      if(!low)row(7,.937,x=>f.beam([x,top,0],pt(x/r,0),.058,trim,6))
    })
  })
  for(const x of [-.112,8.52,17.061]){
    b(x,.21,-.708,1.418,.268,19.823,C.grey)
    row(5,4.168,z=>pier(a,k,x,5.491,z-.827,.204,trim))
    b(x,5.442,-.852,.436,.321,17.423,wood)
    if(goth)spire(a,k,x,5.537,7.68,1.452)
  }
  if(!low){
    a.board(-4.19,9.836,2.826,1.889,wood)
    a.shrub(-14.396,9.326,4.476,2.591)
    tree(a,-14.427,9.494,4.52)
    a.lamp(-11.625,9.713);a.lamp(-1.641,9.718)
    a.bench(8.486,2.539,-Math.PI/2)
    k.plaque(-8.411,3.84,6.793,4.701,.671,0,'terminal',a.e.name)
    b(-8.411,3.848,6.615,4.839,.786,.22,wood)
  }
}

function machineApron(a,width){
  const {low,b,wood,C}=a
  b(0,.026,.017,width-.948,.052,22.898,0xafa798)
  b(0,.07,9.133,5.317,.068,5.531,C.ground)
  if(low)return
  pair(t=>{
    const x=t*(width*.5-.521)
    a.fence(x,0,7,3.118,1.916,Math.PI/2,wood)
    a.fence((x+t*2.924)*.5,10.948,4,(Math.abs(x)-2.924)*.25,1.574,0,wood)
    a.lamp(t*2.92,10.977)
    a.shrub(t*7.726,9.746,7.836,1.047)
  })
  tree(a,-width*.5+2.131,8.387,4.329,1)
  a.board(-5.828,8.536,3.615,1.487,wood)
}
function water(a){
  const {k,b,low,C,wood,trim,round,cy,upgrade}=a
  machineApron(a,30)
  block(a,-5.829,5.656,13.946,14.623,2,{entry:true,service:true})
  // Settling basins with radial skimmer arms and a shared pipe gantry.
  pair(t=>{
    const x=7.554,z=-1.531+t*4.407,s=low?12:28
    round(x,.96,z,3.996,1.841,a.base,s)
    round(x,1.653,z,4.081,.695,trim,s)
    round(x,2.018,z,3.666,.14,C.water,s)
    round(x,2.279,z,.586,.578,C.iron,8)
    b(x,2.587,z,7.993,.164,.407,C.slate)
    round(x,2.831,z,.247,.429,wood,8)
    if(!low){
      a.ring(x,2.941,z,3.871,.047,C.metal,24)
      a.ring(x,2.443,z,3.871,.039,C.metal,24)
      for(let j=0;j<18;j++){
        const v=j*Math.PI/9
        round(x+3.871*Math.cos(v),2.478,z+3.871*Math.sin(v),.048,.996,C.metal,6)
      }
      for(const h of [2.699,2.872])b(x,h,z,7.754,.044,.061,wood)
    }
  })
  for(const x of [2.261,12.591]){
    b(x,1.697,-1.645,.364,.364,10.213,wood)
    pair(t=>b(x,.916,-1.647+t*5.108,.355,1.694,.368,wood))
  }
  if(upgrade){
    const x=-8.554,z=-4.652
    cy(x,10.792,z,1.193,1.747,6.067,a.wallColour,10)
    cy(x,14.338,z,2.128,1.393,1.333,trim,12)
    round(x,16.197,z,2.113,2.425,wood,12)
    for(const y of [15.119,16.229,17.389])round(x,y,z,2.216,.179,trim,12)
    cy(x,18.122,z,.095,2.333,1.366,a.roof,12)
    if(!low)row(4,1.005,u=>pane(k,x+u,16.22,z+Math.sqrt(4.552-u*u),.132,1.922,trim))
  }
}
function power(a){
  const {b,k,wood,trim,C,low,upgrade,cy}=a
  machineApron(a,28)
  block(a,-5.377,5.878,13.616,14.664,2,{entry:true,service:true})
  const x=7.258
  for(const z of [-7.69,4.908]){
    pair(t=>pier(a,k,x+4.299*t,6.924,z,.209,C.iron))
    for(const h of [6.344,6.907])b(x,h,z,9.424,.198,.397,C.slate)
    row(3,2.458,u=>{
      cy(x+u,7.478,z,.054,.064,1.202,C.iron,6)
      row(low?1:5,.154,h=>cy(x+u,7.465+h,z,.149,.276,.118,C.ivory,6))
    })
    if(!low)row(8,1.081,(u,i)=>b(x+u,6.624,z,1.199,.097,.292,C.metal,0,0,i%2?.426:-.426))
  }
  if(!low)row(3,2.458,u=>pair(t=>a.beam([x+u,8.084,-1.391+6.29*t],[x+u,7.475,-1.391],.037,C.iron,5)))
  row(upgrade?2:1,5.249,dz=>{
    const z=dz-1.432
    b(x,.215,z,6.842,.387,4.057,C.stone)
    b(x,1.671,z,5.916,2.782,2.839,wood)
    b(x,3.13,z,6.187,.188,3.188,trim)
    if(!low)pair(t=>row(18,.278,u=>b(x+u,1.638,z+t*1.453,.145,2.157,.437,C.metal)))
    row(3,1.877,u=>{
      cy(x+u,3.887,z,.133,.223,1.516,C.iron,8)
      row(low?2:6,.207,h=>cy(x+u,3.945+h,z,.183,.347,.132,C.stone,8))
    })
  })
}
function crate(a,x,z,h,col){
  const {b,low,C}=a
  b(x,1.291+h,z,2.452,2.521,5.984,col)
  if(low)return
  pair(t=>{
    row(13,.428,u=>b(x+t*1.208,1.284+h,z+u,.094,2.194,.083,C.frame))
    for(const y of [.113,2.479])b(x+t*1.217,y+h,z,.146,.133,6.109,C.iron)
    b(x+t*.459,1.317+h,z+3.034,.063,2.14,.075,C.metal)
  })
}
function recycle(a){
  const {b,wood,trim,C,low,upgrade}=a
  const hall=block(a,-6.92,.968,27.237,16.236,2,{entry:true,service:true})
  if(a.mode===8){
    oriel(a,-18.372,-.524,hall,2.696)
    row(3,3.494,u=>{
      const x=u-8.546
      b(x,hall.y+.606,-6.936,2.461,.99,10.941,wood)
      b(x,hall.y+1.114,-6.936,2.231,.187,10.649,0x628a9a)
      if(!low)row(7,1.522,v=>b(x,hall.y+1.226,-6.936+v,2.526,.129,.153,trim))
    })
  }
  block({...a,wallColour:a.other},12.986,-1.632,11.112,13.518,1,{entry:true,service:true,main:false})
  b(0,.043,8.437,48.424,.086,19.94,0x7e827d)
  // Gantry crane, trolley, lifting frame and colour-coded collection bays.
  for(const x of [-18.871,2.344]){
    b(x,.142,8.781,.243,.169,13.773,C.iron)
    pair(t=>b(x+t*.918,3.771,8.623,.265,7.26,.293,wood,0,0,t*.211))
    b(x,.478,8.597,3.769,.546,.592,C.slate)
  }
  for(const h of [7.11,8.164])b(-8.269,h,8.619,24.968,.31,1.262,wood)
  row(low?6:14,low?3.926:1.72,(u,j)=>b(-8.269+u,7.644,8.617,low?4.018:1.971,.223,.827,trim,0,0,j%2?.493:-.493))
  b(-12.118,8.611,8.646,3.447,.677,1.832,C.yellow)
  pair(t=>b(-12.118+t*.716,6.221,8.694,.071,4.126,.071,C.iron))
  b(-12.118,4.128,8.678,2.891,.237,1.137,wood)
  for(let i=0;i<(upgrade?5:3);i++){
    const x=-15.515+i*3.683
    if(i===1)continue
    crate(a,x,8.281,.111,[C.pine,C.slate,C.yellow,C.clay,C.blue][i])
  }
  row(upgrade?3:2,4.327,(u,i)=>{
    const x=13.94+u
    b(x,1.214,6.026,3.187,2.227,5.139,C.iron)
    b(x,2.433,6.126,3.611,.238,5.61,[C.pine,C.copper,C.blue][i])
    b(x,2.631,6.147,3.146,.147,4.719,0x2f393d)
    if(!low)row(8,.57,t=>b(x,2.667,6.14+t,2.628,.428,.443,i?C.stone:C.base,.034,0,t*.05))
  })
  if(!low){
    a.lamp(-21.436,15.113,5.017);a.lamp(20.819,15.414,5.313)
    pair(t=>a.fence(23.918*t,0,11,3.122,1.838,Math.PI/2,wood))
    a.shrub(14.687,15.762,14.189,1.774)
    for(const x of [9,14,19])tree(a,x,15.716,4.039)
    a.board(14.061,14.226,4.812,1.818)
  }
}
function depot(a){
  const {b,k,low,stone,wood,trim,wallColour,upgrade,C}=a
  const x=-5.626,z=-6.542,w=31.117,d=16.657,y=8.451
  b(x,y*.5,z,w,y,d,wallColour)
  for(const side of [1,2,3]){
    const f=a.wall(x,z,w,d,side)
    face(a,f,f.span,2,4.52,y-4.52)
  }
  roofline(a,a.at(x,0,z),w,d,y)
  for(let j=1;j<=4;j++){
    const u=dockX(j)
    b(u,2.647,1.864,4.977,4.917,.194,wood)
    b(u,2.59,1.973,4.523,4.61,.089,0xaab4aa)
    b(u,.641,3.119,6.823,1.254,2.504,stone)
    b(u,1.283,3.12,6.872,.091,2.629,trim)
    pair(t=>{
      b(u+t*1.603,.924,4.463,.48,.73,.173,C.iron)
      pier(a,k,u+t*3.541,8.297,1.929,.224,trim)
    })
    landing(a,u,4.8385,j)
    b(u,7.366,1.837,4.871,1.382,.231,wood)
    if(!low){
      row(16,.217,v=>pane(k,u,2.948+v,2.023,4.471,.042,C.grey))
      row(4,1.124,v=>pane(k,u+v,7.356,1.962,.977,1.078,C.glass))
      row(4,1.007,v=>pane(k,u+v,3.556,2.031,.845,.568,C.blue))
    }
  }
  a.canopy(x,6.38,3.367,w+.483,3.056,wood)
  block(a,15.678,-2.241,10.812,12.651,2,{entry:true,service:true,main:false})
  b(0,.035,10.582,49.92,.071,13.81,0x848986)
  row(5,7.697,u=>b(-5.63+u,.083,10.621,.09,.022,11.691,C.paint))
  row(4,7.697,u=>b(-5.63+u,.098,13.471,5.567,.024,.093,C.paint))
  crate(a,-22.81,10.82,.087,C.teal)
  // Recess the approach ramp slightly into the paving without crossing the lot base.
  if(upgrade)terminal(atelier(a.at(0,.006,0),0,low))
  else{
    for(let i=0;i<3;i++)crate(a,14.637+2.744*i,4.984,.074,[C.copper,C.pine,C.yellow][i])
    crate(a,17.381,4.984,2.651,C.brick)
    a.shrub(18.623,15.938,8.523,1.079)
    a.board(19.45,14.57,5.513,2.064)
    a.lamp(22.811,15.693,5.976)
  }
  a.lamp(-20.547,15.69,5.978)
  if(!low)a.fence(-24.731,-4.69,7,3.139,1.931,Math.PI/2,wood)
}
export function westServices(a){
  const build={station:transit,water,power,recycle,depot}
  build[a.e.type](a)
}
