import {pair,row} from './craft.mjs'
import {shade} from '../mesh.mjs'
import {pier,pediment,disc} from './westShape.mjs'

// Columnar cypresses, firs and pollarded limes. Crowns are also present in
// the distant mesh, so a street keeps its green edge across the LOD seam.
export function tree(a,x,z,h,kind=0){
  const {cy,low,mode}=a
  const n=low?5:8,r=Math.min(1.23,h*(kind===1?.143:.247))
  const c=kind===1?0x3d683c:kind===2?0x43694a:[0x789d44,0x68883b,0x789447,0x9baf45][(mode+Math.floor(Math.abs(x)))%4]
  cy(x,h*.213,z,.075,.157,h*.426,0x6e5033,n)
  if(kind===2){
    for(let i=0;i<3;i++)cy(x,h*(.384+i*.213),z,.047,r*(1-i*.214),h*.392,shade(c,.886+.095*i),n)
  }else{
    cy(x,h*.4,z,r,r*.62,h*.276,shade(c,.845),n)
    cy(x,h*.681,z,r*.74,r,h*.286,c,n)
    cy(x,h*.912,z,.08,r*.74,h*.176,shade(c,1.109),n)
    if(!low&&kind===0){
      pair(t=>{
        const u=x+t*r*.583,v=z-t*.214
        a.beam([x,h*.245,z],[u,h*.481,v],.083,0x745439,5)
        cy(u,h*.551,v,r*.587,r*.241,h*.247,c,n)
        cy(u,h*.727,v,.172,r*.587,h*.105,shade(c,1.062),n)
      })
    }
  }
}
function gate(a,L,z){
  const {k,b,trim,wood,wallColour,low}=a
  const w=L*.5-2.288
  pair(t=>{
    const x=t*(w*.5+1.962)
    b(x,1.055,z,w,2.11,.336,wallColour)
    b(x,2.166,z,w,.142,.549,wood)
    b(x,.229,z,w,.458,.379,a.stone)
    pier(a,k,1.757*t,3.137,z,.241,trim)
    pier(a,k,(L*.5-.391)*t,2.297,z,.181,trim)
    if(!low)row(Math.floor(w/1.131),1.115,u=>{
      b(x+u,1.362,z+.171,.639,.635,.04,wood)
      b(x+u,1.362,z+.198,.451,.451,.03,trim,0,0,.785)
      disc(k,x+u,1.362,z+.219,.149,.02,wood,8)
    })
  })
  b(0,3.138,z,4.061,.404,.497,trim)
  pediment(k,0,3.439,z+.275,4.279,.794,.55,trim)
  b(0,3.143,z+.273,2.254,.395,.071,wood)
  if(!low)k.plaque(0,3.14,z+.317,2.17,.356,0,'terminal',a.e.name)
}
function play(a,x,z){
  const {b,beam}=a
  a.bed(x,z,6.35,4.04,0xcb935a)
  pair(t=>pair(s=>beam([x+t*1.804,.227,z+s*1.107],[x+t*1.804,2.514,z],.069,0xb84d36,6)))
  b(x,2.537,z,4.09,.151,.181,0xe6ae49)
  pair(t=>{
    pair(s=>b(x+t*.818+s*.357,1.473,z,.039,1.994,.043,0x385455))
    b(x+t*.818,.488,z,.886,.113,.376,0x236563)
  })
}
// The path is always aligned with the central doorway. Flanking wings
// may project into the apron, so plant only beyond the longest bay.
export function garden(a,W,D,front,edge=front){
  const {e,low,b,mode,trim,v,wood}=a
  const {type}=e
  const shop=type==='shop',home=type==='villa',school=type==='school'
  const r=W*.5,d=D*.5,F=d-edge,kind=mode===16?2:[1,4,13,15].includes(mode)?1:0
  const lane=home?2.88:school?5.588:4.168
  const length=d-front-.093
  b(0,.026,d-length*.5-.093,lane,.052,length,0xd2c6af)
  if(!low){
    const n=Math.ceil(length/1.132)
    row(n,length/n,u=>b(0,.055,d-length*.5-.093+u,lane,.009,.041,a.stone))
    pair(t=>b(t*(lane*.5+.06),.046,d-length*.5-.093,.125,.093,length,trim))
  }
  const line=mode===6&&(type==='villa'||type==='residence')
  if(line)gate(a,W,d-.596)
  else if(home){
    pair(t=>{
      const span=r-2.214
      a.fence(t*(1.735+span*.5),d-.448,3,span/3,1.045,0,wood)
      pier(a,a.k,t*1.741,1.334,d-.443,.191,trim)
      a.cy(t*1.741,1.53,d-.443,.08,.206,.194,a.accent,6)
      if(!low)a.fence(t*(r-.472),.02,8,(D-1.129)/8,1.059,Math.PI/2,wood)
    })
  }
  pair(t=>{
    const z=d-(line?2.88:home?2.491:1.972)
    const x=t*(r-(home?2.548:2.207))
    if(home){
      a.bed(t*(r-1.224),.044,1.058,D-2.606,0x7f9d53,.112)
      a.bed(t*(r*.5+1.01),z,r-3.279,Math.min(F-1.368,2.539),0x93aa50,.14)
    }else a.bed(x,z,2.408,2.359,0x8aa351)
    if(!shop||t<0||v%2===0)tree(a,x,z,(kind?4.678:3.837)+.264*v+.37*t,kind)
    else a.shrub(x,z,1.927,1.545)
    if(!shop||t>0){
      const u=home?t*4.265:t*(r-5.516)
      a.shrub(u,z-.189,home?2.609:3.292,.923,!low)
    }
    if(!low&&!home){
      a.lamp(t*(lane*.5+.977),d-1.102,shop?2.58:3.341)
      if(!shop)a.bench(t*(r-5.636),z+.686)
    }
    if(!shop){
      const q=t*(r-1.647)
      a.bed(q,-d+1.646,1.914,1.94,0x7c943f)
      tree(a,q,-d+1.646,home?4.638:6.451,kind===2?2:1)
    }
  })
  if(!low&&shop&&!a.vacant){
    a.board(-4.162,d-1.188,1.114,1.294,wood)
    b(-4.162,.074,d-1.187,1.216,.127,.591,a.base)
  }
  if(!low&&type==='care')play(a,-7.717,d-3.742)
  if(!low&&school){
    a.fountain(-6.57,d-4.387,1.891)
    a.board(6.383,d-2.642,3.355,1.927,wood)
    a.bed(6.437,d-1.946,4.328,.847,0x638039)
    tree(a,9.649,d-3.41,4.742,1)
  }
  if(!low&&type==='clinic'){
    a.board(-5.872,d-1.483,2.355,1.617,0x238276)
    a.bench(5.821,d-1.675)
  }
}

