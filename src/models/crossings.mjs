import {ferryBow,ferryLane} from './ferry.mjs'
import {kit,shade} from '../mesh.mjs'
import {catalog} from '../sim/defs.mjs'
import {nodeKey} from '../sim/land.mjs'
import {clamp} from '../sim/common.mjs'
import {pose,entry} from './parcels.mjs'
import {localAxis,paving,strip,boulevardLamp} from './streets.mjs'
import {palette,transform,atelier,pair,row,tau} from './craft.mjs'
import {vehicleGeometry} from './vehicles.mjs'

export function bridgeDeck(p,z){
  const [a,b]=p.points,t=clamp((z-7)/(p.length-14),0,1)
  return a[2]+(b[2]-a[2])*t+Math.sin(Math.PI*t)*Math.min(2.63,p.length*.014)
}
export function ferryEnds(p){
  if(p.ramps)return [p.ramps[0],p.length-p.ramps[1]]
  const first=Math.min(p.length*.5-8,p.shore[0]+4)
  const last=Math.max(p.length*.5+8,p.shore[1]-4)
  return [first,last]
}
// Bearing lines and deck joints are measured independently of the arch span.
// A crossing can be anything from a short tidal cut to a long series of bays.
function archBridge(k,p,nodes,low=false,work=false){
  const [a,b]=p.points,{len,r}=localAxis(a,b)
  const g=transform(k,a[0],0,a[1],r),B=g.box,C=palette
  const l=nodes?.get(nodeKey(...a))?.radius||7,u=len-(nodes?.get(nodeKey(...b))?.radius||7)
  const L=u-l
  const h=z=>bridgeDeck(p,z)
  const abutment=z=>{
    const y=h(z)
    B(0,y-2.581,z,13.864,4.481,4.834,C.grey)
    B(0,y-4.897,z,14.237,.68,5.393,C.stone)
    B(0,y-.81,z,14.01,.863,4.13,C.cream)
    pair(t=>{
      // Keep the walking line clear between the parapet and the springer.
      B(t*6.542,y+.436,z,.794,1.666,2.371,C.stone)
      B(t*6.542,y+1.36,z,.956,.25,2.595,C.ivory)
    })
  }
  abutment(l+2.369);abutment(u-2.369)
  const clear=L-9.32
  const count=Math.max(1,Math.round(clear/99))
  const span=clear/count
  const tone=0x237877,edge=0x1c565d,inner=0x749993
  const pier=(z,i)=>{
    const y=h(z),bottom=-16.54
    B(0,bottom+.407,z,11.975,1.03,4.874,C.base)
    pair(t=>{
      const X=4.467*t
      B(X,(y+bottom)*.5-.631,z,2.562,y-bottom-1.173,2.965,C.grey)
      for(const sign of [-1,1])g.cyl(X,(y+bottom)*.5-.637,z+1.334*sign,1.235,1.325,y-bottom-1.287,C.stone,10)
      B(X,y-1.28,z,2.935,.861,4.116,C.stone)
      B(X,y-.818,z,2.541,.226,3.714,edge)
      B(X,-4.56,z,2.816,.61,4.542,C.base)
    })
    B(0,y-1.779,z,12.72,.907,3.427,C.stone)
  }
  for(let i=1;i<count;i++)pier(l+4.66+i*span,i)
  if(work&&p.progress<.254)return
  const cuts=Math.ceil(L/5),inc=L/cuts
  for(let i=0;i<cuts;i++){
    if(work&&p.progress<.75&&i>=cuts*p.progress*.71&&i<cuts*(1-p.progress*.71))continue
    const z0=l+i*inc,z1=z0+inc
    const slab=(x,w,y,d,c,wall=c)=>strip(g,x-w/2,x+w/2,z0,z1,h(z0)+y,h(z1)+y,d,c,wall)
    slab(0,13.778,.055,.635,paving.asphalt,C.cream)
    pair(t=>{
      slab(t*4.151,.894,.226,1.183,edge,tone)
      slab(t*5.733,2.217,.215,.256,C.ground,C.stone)
      slab(t*6.772,.23,.302,.419,C.stone)
      slab(t*3.664,.261,.309,.253,C.ivory)
      slab(t*.113,.083,.072,0,paving.median)
      slab(t*3.279,.162,.073,0,paving.line)
      if(low||work)return
      for(const y of [.667,1.313])g.beam([t*6.751,h(z0)+y,z0],[t*6.751,h(z1)+y,z1],.058,edge,6)
      for(let j=0;j<4;j++){
        const z=z0+j*inc/4
        B(t*6.748,h(z)+.829,z,.087,1.136,.088,edge)
      }
      g.beam([t*3.637,h(z0)+.875,z0],[t*3.637,h(z1)+.875,z1],.088,C.metal,6)
      for(let j=0;j<2;j++){
        const z=z0+j*inc/2
        B(t*3.647,h(z)+.579,z,.124,.643,.128,C.frame)
      }
      if(i%6===(t===1?2:5))boulevardLamp(g,t*6.435,h(z0)+.337,z0,false,h(z0+.5)-h(z0-.5))
    })
    if(!low&&i%2===0)B(0,h(z0)-.563,z0,12.698,.617,.42,inner)
  }
  if(work&&p.progress<.72)return
  for(let i=0;i<count;i++){
    const start=l+4.66+i*span,run=span-1.28,lift=clamp(run*.199,5.3,28)
    const height=u=>h(start+.64+u*run)+.884+4*lift*u*(1-u)
    const X=(t,u)=>t*(4.329-.276*4*u*(1-u))
    const z=u=>start+.64+run*u
    const P=(t,u,y=0)=>[X(t,u),height(u)+y,z(u)]
    const n=low?16:Math.max(18,Math.ceil(run/3.81))
    for(const t of [-1,1]){
      for(let j=0;j<n;j++){
        const f=j/n,e=(j+1)/n
        // Fabricated box ribs and an upper seam run continuously over the arch.
        g.beam(P(t,f),P(t,e),.57,tone,8)
        if(!low)g.beam(P(t,f,.518),P(t,e,.518),.119,0x60a494,6)
      }
      const number=Math.max(5,Math.floor(run/5))
      for(let j=1;j<number;j++){
        const u=j/number
        const Z=z(u),Y=h(Z)
        const tie=(v,o)=>g.beam(P(t,v),[t*4.25,Y+.147,Z+o],low?.09:.066,0x506267,low?4:6)
        tie(u,0)
        if(!low){
          tie((j+(j%2?.63:-.63))/number,.246)
          B(t*4.27,Y+.439,Z,.489,.708,.604,edge)
          B(t*4.27,Y+.873,Z,.535,.128,.723,C.bronze)
          g.light?.(t*4.27,Y+.979,Z,Y+.118,2.47,2)
        }
      }
      for(const u of [0,1]){
        B(t*4.278,h(z(u))+.382,z(u),1.668,1.666,2.271,C.stone)
        B(t*4.278,h(z(u))+1.3,z(u),1.786,.276,2.428,C.cream)
      }
    }
    for(let j=2;j<=8;j++){
      const v=j/10
      if(height(v)-h(z(v))<5.74)continue
      g.beam(P(1,v),P(-1,v),.157,tone,6)
      if(!low&&j<8&&height(v+.1)-h(z(v+.1))>=5.74){
        g.beam(P(1,v),P(-1,v+.1),.109,inner,6)
        g.beam(P(-1,v),P(1,v+.1),.109,inner,6)
      }
    }
  }
}
export function rampHeight(p,side,z){
  const [first,last]=ferryEnds(p),end=side?p.length-last:first
  const start=p.kerbs?.[side]||6
  const t=clamp((z-start)/Math.max(.1,end-5-start),0,1)
  return p.points[side][2]+(-4.14-p.points[side][2])*t
}
// One approach fans out to two berths. The waiting hall sits on the
// level part of the outer apron. The freight lanes stay clear to the bow.
function landings(k,p,nodes,low){
  const [first,last]=ferryEnds(p)
  const C=palette
  for(const side of [0,1]){
    const a=p.points[side],b=p.points[1-side],{r}=localAxis(a,b),g=transform(k,a[0],0,a[1],r)
    const start=p.kerbs?.[side]||nodes?.get(nodeKey(...a))?.radius||6,end=side?p.length-last:first
    const dock=-4.14,run=end-5-start
    const y=z=>rampHeight(p,side,z)
    const point=(x,z,h)=>[x,y(z)+h,z]
    const opening=z=>clamp((z-start)/Math.max(1,run*.77),0,1)
    const at=(x0,x1,z)=>x0+(x1-x0)*opening(z)
    const x0=clamp(start-2.375,3.5,6.54)
    const curb=z=>at(x0,8.393,z)
    const outer=z=>at(start-.107,10.273,z)
    const median=z=>at(.104,2.266,z)
    const n=Math.max(4,Math.ceil(run/3.57))
    const stops=[...Array.from({length:n+1},(_,i)=>start+run*i/n),end]
    for(let j=1;j<stops.length;j++){
      const l=stops[j-1],u=stops[j]
      const slab=(left,right,h,depth,col)=>{
        const P=(f,z,d=0)=>point(f(z),z,h-d)
        const a=P(left,u),b=P(right,u),c=P(right,l),d=P(left,l)
        g.quad(a,b,c,d,col)
        if(depth){
          const A=P(left,u,depth),B=P(right,u,depth),D=P(left,l,depth),E=P(right,l,depth)
          g.quad(A,B,b,a,C.grey);g.quad(B,E,c,b,C.grey);g.quad(E,D,d,c,C.grey)
          g.quad(D,A,a,d,C.grey);g.quad(D,E,B,A,C.base)
        }
      }
      slab(z=>-outer(z),outer,.055,.486,0x686f72)
      slab(z=>-median(z),median,.189,.147,C.stone)
      for(const t of [-1,1]){
        const band=(a,b,h,depth,col)=>slab(z=>t*(t<0?b(z):a(z)),z=>t*(t<0?a(z):b(z)),h,depth,col)
        band(curb,outer,.21,.163,C.ground)
        band(z=>median(z)-.09,z=>median(z)+.088,.22,.18,C.ivory)
        band(z=>curb(z)-.091,z=>curb(z)+.084,.242,.21,C.stone)
        band(z=>median(z)+.23,z=>median(z)+.377,.075,0,C.yellow)
        band(z=>curb(z)-.34,z=>curb(z)-.221,.075,0,C.paint)
        const flank=z=>t*(outer(z)-.108)
        const heights=low?[1.269]:[.681,1.269]
        for(const h of heights)g.beam(point(flank(l),l,h),point(flank(u),u,h),.066,C.eave,6)
        const poles=low?[l]:[l,(l+u)*.5]
        for(const z of poles){
          g.box(flank(z),y(z)+.743,z,.101,1.119,.126,C.eave)
        }
        if(j%2===0||j===n){
          const v=outer(u)-.794
          g.cyl(t*v,y(u)-3.19,u,.272,.342,5.878,C.grey,10)
          g.box(t*v,y(u)-.57,u,1.073,.349,1.162,C.stone)
        }
        if(!low&&j%3===1&&j<n){
          const f=transform(g,t*(outer(l)-.366),y(l)+.208,l)
          atelier(f).lamp(0,0,3.653)
        }
      }
    }
    const z=end-2.703
    const booth=transform(g,0,dock,z),A=atelier(booth,0,low)
    booth.box(0,.037,0,4.431,.465,4.603,C.stone)
    for(const dx of [-1.791,1.791])for(const dz of [-1.88,1.88])booth.cyl(dx,-3.713,dz,.268,.318,7.214,C.grey,10)
    A.shell(0,0,3.071,3.019,3.194,C.ivory,.362)
    A.roofHip(0,3.367,0,4.291,4.224,1.16)
    for(const i of [0,1,2,3]){
      const f=A.wall(0,0,3.071,3.019,i)
      if(i===2)A.entry(f,0,.362,1.717,2.311)
      else A.window(f,0,1.731,2.012,1.57,3,C.pine,false)
    }
    for(const t of [-1,1]){
      const x=t*ferryLane
      g.box(x,dock-.039,end-.558,6.103,.215,1.086,C.base)
      for(const v of [-1,1]){
        const X=x+v*3.481
        g.cyl(X,-6.712,end-.221,.229,.322,6.714,C.iron,10)
        g.cyl(X,-3.411,end-.221,.245,.246,.571,C.yellow,10)
        g.box(X,-2.974,end-.219,.464,.283,.461,C.ivory)
        g.box(X,-2.831,end-.223,.483,.056,.478,C.eave)
      }
      if(low)continue
      g.box(x-2.744*t,dock+1.04,end-6.121,.332,1.747,.419,C.teal)
      g.box(x-2.744*t,dock+2.098,end-6.121,.372,.522,.463,C.iron)
      g.box(x-2.744*t,dock+2.098,end-6.386,.237,.208,.101,C.glow)
      row(7,.808,d=>g.box(x+d,dock+.087,end-1.307,.411,.038,.638,C.paint))
      for(const d of [-1.477,1.477]){
        const z=end-3.944
        g.box(x+d,dock+.083,z,.128,.044,1.353,C.paint)
        g.tri([x+d-.427,dock+.105,z+.515],[x+d,dock+.105,z+1.312],[x+d+.427,dock+.105,z+.515],C.paint)
      }
      for(const u of [end-3.562,end-1.323])g.cyl(t*9.857,dock+.464,u,.223,.184,.492,C.iron,10)
    }
    if(!low){
      const z=start+run*.404
      for(const t of [-1,1]){
        const x=t*(outer(z)-.51)
        g.box(x,y(z)+1.896,z,.115,3.643,.122,C.frame)
        g.box(x,y(z)+3.173,z,1.433,.874,.229,C.pale)
        g.box(x,y(z)+3.187,z,1.292,.731,.267,C.eave)
        row(3,.176,v=>g.box(x,y(z)+3.196+v,z,.81,.06,.273,C.ivory))
      }
    }
  }
}
export function crossingGeometry(p,nodes,low=false,work=false){
  const k=kit(p.name+(p.type==='bridge'?' · Arch viaduct':' · Ferry ramps'))
  if(p.type==='bridge')archBridge(k,p,nodes,low,work)
  else landings(k,p,nodes,low)
  return k.finish()
}
export function appendCrossings(entries,projects,nodes,low=false,zone='city'){
  for(const p of projects){
    if(!['bridge','ferry'].includes(p.type)||p.status!=='open')continue
    entries.push(entry(crossingGeometry(p,nodes,low),'roads',pose(),p.id,zone))
  }
}
export function vesselPose(p,t,lane=-1){
  const [a,b]=p.points,{pt,r}=localAxis(a,b)
  const [first,last]=ferryEnds(p)
  const margin=Math.min(ferryBow,(last-first)*.479)
  const f=clamp(t,0,1),ease=f*f*(3-2*f)
  return pose(...pt(lane*ferryLane,first+margin+(last-first-2*margin)*ease,-4.99),r)
}
