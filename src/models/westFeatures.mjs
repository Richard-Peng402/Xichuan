import {row,pair,transform,tau} from './craft.mjs'
import {pier,rail,planter,disc,pane,rim,pediment} from './westShape.mjs'
import {lite} from './westFacade.mjs'
import {towerCap,spire} from './westRoof.mjs'

function portico(a,f,w,d,h){
  const {trim,wood}=a
  pair(t=>pier(a,f,t*(w*.5-.288),h,d-.162,.189,trim))
  f.box(0,h,d*.5,w,.159,d,wood)
  f.box(0,h+.125,d*.5,w+.25,.121,d+.226,trim)
}
function pergola(a,f,w,d){
  const {low,wood,trim}=a
  pair(t=>pair(s=>f.box(t*(w*.5-.27),1.321,s*(d*.5-.212),.226,2.71,.214,trim)))
  pair(s=>f.box(0,2.679,s*(d*.5-.227),w,.174,.217,wood))
  const n=low?6:Math.round(w/.379)
  row(n,w/n,x=>f.box(x,2.851,0,.14,.186,d+.219,wood))
  if(!low){
    pair(t=>{
      planter(a,f,t*(w*.5-1.217),.278,d*.5,1.844,wood)
      f.box(t*(w*.5-.321),2.914,0,.757,.231,d-.721,0x60783d)
    })
    f.box(0,2.786,0,w*.448,.056,d-.51,trim)
  }
}
function windmill(a,f){
  const {trim,wood,low}=a
  f.cyl(0,2.434,0,1.392,2.592,5.717,trim,8)
  f.cyl(0,6.123,0,.108,1.854,1.873,a.roof,8)
  f.cyl(0,5.173,0,1.875,1.875,.237,wood,8)
  f.beam([0,4.761,0],[0,4.761,3.181],.224,wood,8)
  disc(f,0,4.761,3.317,.352,.513,a.accent,12)
  for(let j=0;j<4;j++){
    const r=.579+j*tau/4
    const p=(x,y,z=.0)=>[x*Math.cos(r)-y*Math.sin(r),4.761+x*Math.sin(r)+y*Math.cos(r),2.876+z]
    f.beam(p(0,0),p(4.404,0),.107,wood,6)
    f.beam(p(1.331,-.831),p(4.413,-.831),.064,wood,6)
    f.quad(p(1.358,-.807),p(4.411,-.807),p(4.411,0),p(1.358,0),trim)
    if(!low)row(7,.481,x=>f.beam(p(2.886+x,0,.033),p(2.886+x,-.81,.033),.036,a.base,4))
  }
}
function bays(a,f,p,h,H){
  const {wood,low,trim,wallColour}=a
  const w=2.996
  pair(s=>{
    const g=transform(f,p*s,0,0)
    g.box(0,h*.5,.473,w,h,1.148,wallColour)
    g.box(0,h,.479,w+.309,.271,1.432,trim)
    g.box(0,.253,.47,w+.113,.477,1.261,a.stone)
    for(let i=0;i<2;i++){
      const y=i===0?2.142:h-H*.484
      lite(g,0,y,1.072,2.477,2.283,0x355661,low?0:3,trim)
      if(!low){
        g.box(0,y-1.221,1.102,2.75,.177,.225,trim)
        pair(t=>{
          const side=transform(g,t*w*.5,0,.566,t*Math.PI/2)
          lite(side,0,y,.041,.641,2.283,0x355661,1,trim)
          g.box(1.374*t,y,1.034,.162,2.389,.184,trim)
        })
      }
    }
    if(!low)planter(a,g,0,h-H*.484-1.116,1.287,1.99,wood)
    pediment(g,0,h+.213,1.148,w+.185,.532,1.159,trim)
  })
}
function sail(a,f,x,y,z,s){
  const {wood,trim}=a
  const g=transform(f,x,y,z)
  g.box(0,0,-.283,s*2.129,s*2.121,.584,trim)
  disc(g,0,0,.062,s,.066,wood,18)
  disc(g,0,0,.103,s*.827,.081,a.wallColour,18)
  if(a.low)return
  rim(g,0,0,.124,s*.724,.044,trim,16)
  for(let j=0;j<11;j++){
    const u=(j*.929/10-.481)*Math.PI
    g.beam([.632*s*Math.sin(u),-.633*s*Math.cos(u),.135],[.773*s*Math.sin(u),-.769*s*Math.cos(u),.135],.035,wood,4)
  }
  g.beam([0,.107,0],[-.412,-.554,.637],.061,wood,6)
}

// Distinct roof furniture, loggias and bay structures give the smaller
// houses an individual profile at ordinary camera heights.
export function frontage(a,B){
  const {k,w,d,h,H,y,n}=B
  const {mode,v,trim,wood,wallColour,low,accent}=a
  const f=transform(k,0,0,d*.5)
  if(mode===1){
    if(v===0)pergola(a,transform(f,-w*.277,h+.079,.94),w*.389,1.951)
    if(v===4)sail(a,f,0,y+.539,.432,1.243)
  }else if(mode===2&&v===6){
    windmill(a,transform(f,0,y,-1.256))
  }else if(mode===3){
    if(v===0){
      portico(a,f,4.663,1.415,3.861)
      pediment(f,0,4.076,1.541,5.296,.932,1.684,trim)
    }
    if(v===2||v===3)bays(a,f,w*.365,h+H,H)
  }else if(mode===4&&v===1){
    pair(t=>{
      const x=w*.389*t
      f.box(x,y*.5,-.418,3.241,y,2.369,wallColour)
      for(let i=0;i<n;i++){
        const level=i?h+(i-.5)*H:h*.523
        lite(f,x,level,.812,1.632,2.316,0x36555f,low?0:2,trim)
        f.box(x,level-1.287,.806,2.201,.123,.317,trim)
        if(!low)pediment(f,x,level+1.23,.88,1.986,.319,.273,trim)
      }
      f.box(x,y,-.481,3.479,.261,2.838,trim)
      towerCap(a,f,x,y+.246,-.496,1.717,2.446,a.roof,true)
    })
  }else if(mode===6&&v===2){
    pair(t=>{
      portico(a,transform(f,t*w*.288,0,0),3.799,1.687,3.618)
      pediment(f,t*w*.288,3.824,1.832,4.271,.717,.563,trim)
    })
  }else if(mode===7&&v===1){
    pair(t=>{
      const x=t*w*.393
      f.box(x,y*.5,-.565,1.914,y,2.671,wood)
      f.box(x,y+.272,-.565,2.13,.581,2.881,accent)
      f.box(x,y+1.474,-.565,1.443,1.965,1.883,wood)
      row(3,.443,u=>f.box(x+u,y*.5+1.431,.804,.114,y+2.437,.25,accent))
      rail(a,f,x*.537,h,.027,2.457,.951,wood)
    })
  }else if((mode===8||mode===10)&&v===1){
    pergola(a,transform(k,-w*.189,y+.214,d*.063),w*.463,d*.421)
    if(mode===10)rail(a,f,0,h+.087,.171,w*.815,1.981,wood)
  }else if(mode===12&&v===4){
    pair(t=>{
      const g=transform(f,w*.48*t,0,.162)
      g.box(0,y*.411,.938,.777,y*.813,.958,a.stone)
      g.box(0,y*.184,1.487,.974,y*.354,.885,trim)
      g.box(0,y*.818,.958,.937,.289,1.175,trim)
      spire(a,g,0,y*.832,.937,1.727)
    })
  }else if(mode===14&&v===1){
    const x=w*.38
    f.box(x,y*.5+1.351,-.549,2.899,y+2.693,2.813,wallColour)
    f.box(x,y+2.817,-.556,3.117,.318,3.119,a.base)
    f.cyl(x,y+5.542,-.552,.041,2.227,5.196,a.roof,4,Math.PI/4)
    for(let i=0;i<n+1;i++){
      const Y=i===0?2.142:h+H*(i-.5)
      pair(t=>lite(f,x+t*.507,Y,.927,.587,1.746,0x314d56,low?0:1,trim))
      f.box(x,Y-1.031,.906,2.151,.189,.186,trim)
    }
  }else if(mode===15&&v===2){
    pair(t=>{
      const x=t*w*.353,g=transform(f,x,y+.129,-.774)
      g.box(0,.718,0,2.891,1.433,2.861,trim)
      g.box(0,1.476,0,3.057,.14,3.024,wood)
      row(3,.762,u=>pane(g,u,.826,1.467,.493,.808,a.base))
      g.cyl(0,2.934,0,.064,2.236,2.944,a.roof,4,Math.PI/4)
    })
  }
}
