// Masonry, tracery and timber details in a facade-local plane, +Z out.
// Thin overlays use single faces. Structural openings have an intrados,
// jambs and back profile so they also read looking up from the pavement.
import {mix,shade,rng} from '../mesh.mjs'
import {palette,atelier,pair,row,transform,tau} from './craft.mjs'

// Render families: masonry, dressings, main roof, joinery, accent, contrast.
const paints=[
  [0xe5cfac,0xfff1cf,0x40515e,0x294d4c,0x946544,0xc0a084],
  [0xe4a362,0xfbe1b8,0xb95b36,0x326850,0x994431,0xdd8057],
  [0xa25540,0xf6dfba,0x643f35,0x24484d,0x9b693e,0x63413a],
  [0xab5741,0xeeebd3,0x514e48,0x193f36,0xaa7b46,0x954739],
  [0xe7ba76,0xfcf1cc,0x44877a,0x644933,0xc79342,0xcf8561],
  [0xe3d0b7,0xf5e4ce,0x777b74,0x664b38,0xaf7850,0xc49770],
  [0x914b3a,0xe3ccac,0x594e45,0x553426,0xb7432f,0xa69279],
  [0xefd3a7,0xf8eed1,0x467263,0x16524b,0xd2a34e,0xb38156],
  [0xf5ebca,0xfff7de,0x43887d,0x176562,0xde4e3f,0x83b7a3],
  [0xab4c32,0xd49f71,0x464d50,0x353e3b,0xe8bd74,0x803e32],
  [0xefc781,0xfff5d7,0x9b5242,0x2f756b,0xb15b4c,0x8bc1a2],
  [0xa75137,0xeac098,0x66402e,0x533834,0xd59b55,0xb97750],
  [0xc3b395,0xf3dfb7,0x34475c,0x3d4247,0xd8ab52,0x938875],
  [0xc9a373,0xf3d8ab,0x515251,0x67442c,0x8c5941,0xb07d4d],
  [0xb65439,0xe9d2ab,0x6b4431,0x622f27,0x7a342a,0x893e2e],
  [0xe0a788,0xffedd2,0xaf5136,0x365f58,0xa95332,0xc8775d],
  [0xa08e77,0xe2c89f,0x435260,0x54372d,0x833a38,0x795c4a],
  [0xd9c8b3,0xf0dbbe,0x343b3e,0x252e32,0xb58449,0x7e715f]
]
export function workshop(k,e,low,upgrade,vacant){
  const mode=(e.theme-1)*6+e.group
  let [wallColour,trim,roof,wood,accent,other]=paints[mode]
  const v=e.variant
  if(mode===10)wallColour=[0xf2c494,0x80b49a,0xe9a28b,0x9ac2bf,0xe8ba65,0xe2a697,0x97c7b0,0xf4c99b][v]
  else wallColour=mix(wallColour,other,[0,.27,.12,.04,.19,.15,.32,.07,.18,.25][v])
  const A=atelier(k,mode*11+e.serial,low)
  return {...A,e,mode,v,upgrade,vacant,wallColour,trim,lime:palette.ivory,roof,wood,accent,other,
    ink:shade(wood,.71),base:shade(wallColour,.68),stone:mix(trim,0x7e7164,.31),
    withHip:(k,w,d,y,h,c)=>atelier(k,e.serial,low).roofHip(0,y+.122,0,w+.785,d+.747,h,c,.729),
    next:rng(e.serial*533+e.theme*109),goth:e.theme===3,retro:e.theme===2}
}

export function pane(f,x,y,z,w,h,c){
  const u=x-w*.5,v=x+w*.5,i=y-h*.5,j=y+h*.5
  f.quad([u,i,z],[v,i,z],[v,j,z],[u,j,z],c)
}
// A fine face strip between two points in XY. Used for leaded glazing.
export function line(f,x,y,u,v,z,r,c){
  const t=.5*r/Math.max(1e-6,Math.hypot(x-u,y-v)),dx=(y-v)*t,dy=(u-x)*t
  f.quad([x-dx,y-dy,z],[u-dx,v-dy,z],[u+dx,v+dy,z],[x+dx,y+dy,z],c)
}
// u in [-1,1]. The angular Gothic arch is made of two circular arcs,
// while the Venetian head turns up into a short ogee.
function spring(u,kind){
  const p=Math.abs(u)
  if(kind==='ogee')return 1-p*(1.8+p*(-3.2+2.4*p))
  if(kind==='point')return Math.sqrt(Math.max(0,(4-(p+1)**2)/3))
  return Math.sqrt(Math.max(0,1-u*u))
}
// Fanlight, inner lining and a ring of voussoirs. With "through", fill
// the upper spandrel only, leaving physical clearance under the arch.
export function arch(f,x,y,z,width,rise,thick,depth,kind,col,fill,segments=10,through=0){
  const r=width*.5
  const pos=(u,h,d)=>[x+(r+h)*u,y+(rise+h)*spring(u,kind),z+d]
  const dark=shade(col,.69),alt=shade(col,.93)
  for(let i=0;i<segments;i++){
    const s=-Math.cos(Math.PI*i/segments),t=-Math.cos(Math.PI*(i+1)/segments)
    const a=pos(s,0,0),b=pos(t,0,0),p=pos(s,thick,0),q=pos(t,thick,0)
    const c=pos(s,0,-depth),d=pos(t,0,-depth)
    if(fill)f.tri([x,y,z-depth*.86],pos(t,0,-depth*.86),pos(s,0,-depth*.86),fill)
    if(thick){
      f.quad(a,b,q,p,i%2?col:alt)
      f.quad(pos(s,thick,-Math.min(.1,depth)),p,q,pos(t,thick,-Math.min(.1,depth)),col)
    }
    if(depth)f.quad(a,c,d,b,dark)
    if(through){
      const g=pos(s,0,-.044),h=pos(t,0,-.044)
      f.quad(g,h,[h[0],y+through,h[2]],[g[0],y+through,g[2]],col)
      f.quad(d,c,[c[0],y+through,c[2]],[d[0],y+through,d[2]],alt)
    }
  }
}
// Flat or raised discs in a vertical plane. Every radius is in metres.
export function disc(f,x,y,z,r,t,c,n=18){
  if(t)f.beam([x,y,z-t],[x,y,z],r,c,n)
  else for(let j=0;j<n;j++){
    const A=tau*j/n,B=tau*(j+1)/n
    f.tri([x,y,z],[x+r*Math.cos(A),y+r*Math.sin(A),z],[x+r*Math.cos(B),y+r*Math.sin(B),z],c)
  }
}
export function rim(f,x,y,z,r,width,c,n=18){
  const p=(i,b)=>[x+Math.cos(i*tau/n)*b,y+Math.sin(i*tau/n)*b,z]
  for(let i=0;i<n;i++)f.quad(p(i,r),p(i,r+width),p(i+1,r+width),p(i+1,r),c)
}
export function rose(a,f,x,y,z,r,n=8){
  const {trim,stone,wood,low}=a
  disc(f,x,y,z,r*1.14,.122,stone,low?10:24)
  disc(f,x,y,z+.047,r,.047,0x223f51,low?10:24)
  if(low)return
  rim(f,x,y,z+.012,r*1.027,.052*r,trim,24)
  const palette=[0x408998,0xb04642,0xf2bd58,0x5b80af]
  const p=(i,l)=>[x+Math.cos(i*tau/n)*l*r,y+Math.sin(i*tau/n)*l*r,z+.062]
  for(let i=0;i<n;i++){
    const tip=p(i,.948),u=p(i-.362,.593),v=p(i+.362,.593),root=p(i,.192)
    f.quad(root,u,tip,v,palette[i%4])
    const [X,Y]=p(i,.688)
    rim(f,X,Y,z+.069,r*.161,r*.043,stone,10)
    for(const r of [u,v]){
      line(f,...tip.slice(0,2),...r.slice(0,2),z+.079,.065,trim)
      line(f,...root.slice(0,2),...r.slice(0,2),z+.083,.054,trim)
    }
    if(i%2===0)disc(f,X,Y,z+.087,.047,0,trim,8)
  }
  disc(f,x,y,z+.095,r*.254,.049,wood,16)
  rim(f,x,y,z+.1,r*.176,r*.065,trim,16)
  disc(f,x,y,z+.105,r*.119,0,0xe8b856,12)
}
export function pier(a,f,x,h,z,r,c,round=false){
  const b=f.box
  if(round)f.cyl(x,h*.5,z,r*.72,r*.874,h,c,a.low?6:12)
  else b(x,h*.5,z,2*r,h,1.82*r,c)
  if(a.low)return
  for(const [y,w,dy] of [[.12,1.26,.24],[.31,1.09,.14],[h-.328,1,.116],[h-.133,1.322,.242]]){
    if(round&&w<1.18)f.cyl(x,y,z,r*w,r*w,dy,c,12)
    else b(x,y,z,2.02*w*r,dy,2.02*w*r,w>1.2?a.stone:c)
  }
}
export function colonnade(a,f,width,height,count,depth=1.627){
  const {trim,stone,mode,low,goth}=a
  const pitch=width/count,r=Math.min(.252,pitch*.085),light=mode===15||mode===10
  const h=Math.min(height-.153,(pitch*.5-r)*(mode===15?1.22:goth?1.28:.89))
  const spring=height-h-.275
  f.box(0,height-.06,depth*.5,width+.286,.19,depth+.38,stone)
  f.box(0,height+.059,depth*.5,width+.377,.079,depth+.446,trim)
  row(count+1,pitch,u=>pier(a,f,u,spring+.01,depth,r,trim,light||mode===1))
  row(count,pitch,u=>{
    arch(f,u,spring,depth+r,pitch-r*1.49,h,.153,r*2,goth?(mode===15?'ogee':'point'):'round',trim,null,low?6:12,h+.19)
    if(!low){
      if(!goth)f.box(u,height-.29,depth+r+.035,.209,.38,.165,stone)
      f.box(u,spring+h+.032,depth*.5,pitch,.115,depth,a.base)
    }
  })
  row(count+1,pitch,u=>f.box(u,spring+h*.5,depth,r*1.53,h*1.018,r*1.762,trim))
}
export function rail(a,f,x,y,z,w,d,color,solid=false){
  f.box(x,y,z+d*.5,w,.204,d+.13,a.trim)
  if(a.low||solid)f.box(x,y+.51,z+d,w,.75,.092,color)
  if(a.low)return
  f.box(x,y+1.062,z+d,w+.048,.084,.117,color)
  f.box(x,y+.257,z+d,w,.072,.088,color)
  if(!solid){
    const n=Math.ceil(w/.234)
    row(n,w/n,u=>pane(f,x+u,y+.66,z+d+.012,.035,.809,color))
  }
  pair(t=>{
    for(const j of [.305,.659,1.024])f.box(x+w*.493*t,y+j,z+d*.5,.056,.061,d,color)
    f.box(x+w*.493*t,y+.545,z+d,.084,1.08,.08,color)
  })
}
export function planter(a,f,x,y,z,w,col){
  f.box(x,y,z,w,.239,.281,col)
  f.box(x,y+.146,z,w+.079,.076,.345,a.trim)
  f.box(x,y+.27,z,w-.064,.22,.368,0x5b753a)
  if(a.low)return
  row(Math.ceil(w/.271),.246,(u,i)=>f.cyl(x+u,y+.424+a.next()*.076,z,.107,.082,.171,[0xe87054,0xf2b245,a.lime][i%3],4))
}
export function pediment(f,x,y,z,w,h,depth,col){
  const tri=(q,s)=>[[x-s*w*.5,y,q],[x+s*w*.5,y,q],[x,y+h,q]]
  const [p,t,v]=tri(z,1),[b,d,u]=tri(z-depth,-1)
  f.tri(p,t,v,col)
  f.tri(b,d,u,col)
  f.quad(p,v,u,d,col)
  f.quad(t,b,u,v,col)
  f.quad(p,d,b,t,shade(col,.72))
  f.box(x,y-.076,z-depth*.5,w+.124,.16,depth+.106,col)
  const tilt=Math.atan2(h,w*.5)
  pair(s=>f.box(x+w*.252*s,y+h*.5,z-depth*.5,Math.hypot(h,w*.5)+.18,.127,depth+.132,col,0,0,-s*tilt))
}

