// Masonry, iron and glazed roofs. Wall transforms keep the inner face, trim,
// lintel and glazing on separate planes without duplicating facade meshes.
import {pair,row,tau,transform} from './craft.mjs'
import {shade} from '../mesh.mjs'
import {stone,cream,coping,plinth,iron,bronze,gold,ink,wood,circle,orb,plate,rim} from './landmarkSite.mjs'

export const copper=0x31766b
export const gothicStone=0xb5ae9e
export const nightBlue=0x324e61
export function column(k,x,z,y,h,r,color,low){
  k.cyl(x,y+h*.5,z,r*.843,r,h,color,low?6:12)
  if(low)return
  k.box(x,y+.196,z,r*2.88,.392,r*2.88,coping)
  k.box(x,y+h-.126,z,r*2.737,.273,r*2.737,shade(color,1.051))
  for(const [a,b] of [[.45,1.32],[.614,1.145],[h-.386,1.222],[h-.596,1.01]])k.cyl(x,y+a,z,r*b,r*b,.133,color,12)
  if(h>5.8)circle(8,r*.903,(dx,dz)=>k.cyl(x+dx,y+h*.5,z+dz,.05,.067,h-1.51,shade(color,.93),4))
}
export function crownRoof(k,x,z,y,r,h,color,low,n=16,dome=true,frame=bronze,oct=false){
  const m=low?3:7
  const band=oct?8:low?12:n
  const P=(i,j)=>{
    const t=tau*(i+.5)/band,p=j*Math.PI*.5/m
    const R=r*(dome?.18+.82*Math.cos(p):1-.904*j/m)
    return [x+R*Math.sin(t),y+h*(dome?Math.sin(p):j/m),z+R*Math.cos(t)]
  }
  for(let i=0;i<band;i++){
    for(let j=0;j<m;j++){
      const p=P(i,j),q=P(i,j+1),tone=shade(color,.865+j*.023+(i%2)*.056)
      k.quad(p,P(i+1,j),P(i+1,j+1),q,tone)
      if(!low){
        k.beam(p,q,.086,frame,5)
        if(j%3===1)k.beam(q,P(i+1,j+1),.054,shade(frame,.88),4)
      }
    }
  }
  k.cyl(x,y-.116,z,r*1.026,r*1.029,.303,frame,band,Math.PI/band)
  k.cyl(x,y+h+.093,z,r*(dome?.213:.111),r*(dome?.235:.126),.302,frame,band)
}
export function pediment(k,x,y,z,w,h,c,low,pointed=false,depth=.47){
  const by=pointed?gothicStone:cream,v=transform(k,x,y,z)
  v.tri([-w*.5,0,0],[w*.5,0,0],[0,h,0],c)
  v.tri([w*.5,0,-depth],[-w*.5,0,-depth],[0,h,-depth],c)
  pair(s=>{
    const a=[0,h,0],b=[w*.5*s,0,0],p=[w*.5*s,0,-depth],q=[0,h,-depth]
    if(s===1)v.quad(a,b,p,q,shade(c,.695))
    else v.quad(a,q,p,b,shade(c,.695))
    v.beam(a,b,.214,by,6)
    if(low)return
    v.beam([0,h-.416,.12],[w*.426*s,.116,.12],.111,by,5)
    const n=Math.round(w/1.14)
    for(let i=0;i<n;i++){
      const t=(i+.5)/n
      v.box(w*.47*s*t,h*(1-.94*t)-.238,.125,.188,.219,.316,by,0,0,-s*Math.atan2(2*h,w))
    }
  })
  v.box(0,0,0,w+.246,.329,.61,by)
  if(!low&&!pointed){
    rim(v,0,h*.39,.139,h*.19,.099,gold,24)
    circle(18,h*.257,(u,t,r)=>v.box(u,h*.39+t,.133,.063,.147,.101,bronze,0,0,-r))
    pair(s=>row(4,w*.051,(u,j)=>{
      const len=h*(.286-.051*j)
      v.box(s*(w*.216+u),h*.172,.086,.359,len,.192,shade(c,1.106),0,0,-s*.313)
    }))
  }
}
// Pointed windows taper to a cusp. The infill uses a copper and cobalt palette.
export function lancet(k,x,y,w,h,low,door=false,seed=0){
  const r=w*.5,top=y+h-r*1.41,H=top-y
  const colors=[0x365b75,0x315365,0x635581,0x5f7b91,0x328579,0x823950]
  const color=door?wood:colors[seed%colors.length]
  const point=(s,t,f)=>[x+s*r*(1-t*t),top+r*1.41*(1.336*t-.336*t*t),f]
  k.box(x,y+H*.5,.061,w,H,.126,low?color:ink)
  if(!low){
    const count=w>2.41?4:3
    row(count,w/count,(u,j)=>{
      k.box(x+u,y+H*.5,.136,w/count-.081,H-.122,.061,door?wood:colors[(seed+j)%6])
      if(door)for(let i=1;i<4;i++)k.box(x+u,y+H*i/4,.174,w/count,.116,.095,iron)
      else row(3,H*.26,v=>k.box(x+u,y+H*.5+v,.197,w/count,.053,.057,shade(stone,.83)))
    })
  }
  const m=low?2:5
  for(let i=0;i<m;i++){
    const a=i/m,b=(i+1)/m
    if(i===m-1)k.tri(point(-1,a,.148),point(1,a,.148),point(1,b,.148),color)
    else k.quad(point(-1,a,.148),point(1,a,.148),point(1,b,.148),point(-1,b,.148),color)
    if(!low)pair(s=>{
      k.beam(point(s,a,.173),point(s,b,.173),.111,stone,5)
      if(i%2===0)k.beam([x,top,.184],point(s,a,.184),.036,coping,4)
    })
  }
  if(low)return
  pair(s=>k.box(x+s*(r+.051),y+H*.5,.118,.136,H,.294,stone))
  k.box(x,y-.061,.139,w+.361,.151,.416,cream)
  if(w>=1.53)rim(k,x,top+r*.514,.201,r*.274,.063,stone,12)
}
export function rose(k,x,y,z,r,low,n=12){
  const v=transform(k,x,y,z)
  const colors=[0x577997,0x3d858e,0xb04e50,0x976386,0x345476,0xe5a94b]
  const P=(i,a,d)=>[r*a*Math.sin(i*tau/n),r*a*Math.cos(i*tau/n),d]
  v.beam([0,0,-.169],[0,0,.083],r*1.113,ink,low?16:32)
  for(let i=0;i<n;i++){
    v.tri([0,0,.089],P(i+1,1,.089),P(i,1,.089),colors[i%colors.length])
    if(low)continue
    v.beam(P(i,.19,.164),P(i,1,.164),.092,stone,6)
    for(let j=0;j<3;j++){
      const a=.22+j*.241
      v.quad(P(i,a,.112),P(i+1,a,.112),P(i+1,a+.212,.112),P(i,a+.212,.112),colors[(i+j*2)%6])
    }
    const [u,h]=P(i+.5,.731,0)
    rim(v,u,h,.207,r*.135,.077,cream,14)
    const [dx,dy]=P(i+.5,1.127,0)
    v.box(dx,dy,.124,.209,.427,.363,cream,0,0,-(i+.5)*tau/n)
  }
  for(const j of [.214,.492,1,1.11])rim(v,0,0,.223,r*j,j>.9?.192:.082,stone,low?12:36)
  if(!low)orb(v,0,0,.203,.116*r,.116*r,gold,8)
}
export function barrel(k,x,z,y,w,depth,h,c,low,trim=iron){
  const n=low?8:24,m=low?1:Math.ceil(depth/2.511)
  const point=(i,j,t=0)=>{
    const a=Math.PI*i/n
    return [x-w*.5*Math.cos(a),y+h*Math.sin(a),z+depth*(.5-j/m)+t]
  }
  for(let i=0;i<n;i++){
    const A=point(i,0),B=point(i+1,0),D=point(i,m),C=point(i+1,m)
    k.quad(A,B,C,D,shade(c,.883+i%2*.142))
    k.tri([x,y,z+depth*.5],B,A,shade(c,.87))
    k.tri([x,y,z-depth*.5],D,C,shade(c,.73))
    if(!low){
      k.beam(A,D,.074,trim,5)
      for(let j=0;j<=m;j++)k.beam(point(i,j),point(i+1,j),.116,trim,6)
      if(i%2===0)pair(s=>k.beam([x,y,z+s*depth*.5],point(i,s===1?0:m),.094,trim,5))
    }
  }
}
export function portico(k,x,z,y,w,h,n,color,low){
  row(n,w/(n-1),u=>column(k,x+u,z,y,h,Math.min(.526,h*.053),color,low))
  k.box(x,y+h+.25,z-1.192,w+1.63,.669,3.421,stone)
  if(!low){
    k.box(x,y+h+.683,z-1.116,w+1.96,.231,3.674,color)
    row(Math.floor(w/.53),.53,u=>k.box(x+u,y+h+.148,z+.536,.3,.397,.311,color))
  }
}
export function masonry(a){
  const {k,b,cy,at,e,wall,low,walk}=a
  const gothic=e.theme===3
  function block(x,z,w,d,h,n,options={}){
    const {c=gothic?gothicStone:stone,levels=2,base=.728,trim=gothic?stone:cream,
      door=true,style=gothic?'lancet':'round',bays=Math.max(2,Math.round(n*d/w)),skip=[],plinthHeight=.884}=options
    b(x,base+(h-base)/2,z,w,h-base,d,c)
    b(x,base*.5,z,w+.547,base,d+.547,plinth)
    const pitch=(h-base-.558)/levels
    for(let l=0;l<=levels;l++){
      const v=base+l*pitch
      b(x,v,z,w+.615,.328,d+.615,trim)
      if(!low)b(x,v+.237,z,w+.363,.138,d+.36,coping)
    }
    b(x,h-.125,z,w+.927,.295,d+.927,trim)
    for(let side=0;side<4;side++){
      if(skip.includes(side))continue
      const f=wall(x,z,w,d,side),count=side%2?bays:n,gap=f.span/count
      row(count,gap,(u,j)=>{
        const q=u-gap*.5
        if(!low){
          f.box(q,(h+base)*.5,.135,.394,h-base,.279,trim)
          f.box(q,h-.839,.228,.681,.446,.47,trim)
          f.box(q,base+.219,.23,.567,plinthHeight,.481,coping)
          if(gothic)f.box(q,h*.346,.434,.547,h*.667,.853,coping)
        }
        for(let l=0;l<levels;l++){
          const main=door&&!side&&j===(n-1)/2&&!l
          const ww=Math.min(gap*(main?.816:.642),pitch*.677)
          const y=base+pitch*l+(main?.094:pitch*.164),ht=pitch*(main?.82:.703)
          if(style==='lancet')lancet(f,u,y,ww,ht,low,main,(j+l*2+side)%5)
          else if(main)a.entry(f,u,y,ww,Math.min(4.252,ht))
          else if(style==='round'&&!l)a.arched(f,u,y,ww,ht,trim)
          else a.window(f,u,y+ht*.5,ww,ht,style==='metal'?4:2,style==='metal'?iron:bronze,style!=='metal')
        }
      })
      if(!low){
        const N=Math.ceil(f.span/.783)
        row(N,f.span/N,u=>f.box(u,h-.464,.341,.24,.317,.224,trim))
      }
    }
  }
  function steps(z,w,h=.853){
    const n=Math.ceil(h/.182)
    a.stairs(0,z,w,h,n)
    const start=z+n*.39
    if(start<a.d-.28&&e.type!=='hall')walk(0,(start+a.d-.28)*.5,w-.36,a.d-.28-start)
  }
  function label(y,z,w=5.046,x=0){
    if(!low)plate(k,x,y,z,w,.929,e.name)
  }
  function garden(x,z,w,d){
    pair(s=>{
      a.bed(s*x,z,w,d)
      a.shrub(s*x,z+d/2-.765,w-.663,1.06,false)
      a.tree(s*x,z-.929,4.236,gothic?0x315f45:0x4a703b)
      if(!low)a.bench(s*(x-w*.5-.732),z,-s*Math.PI/2)
    })
  }
  function turret(x,z,y,r,h,capH,c=gothic?nightBlue:copper,n=8){
    const tone=gothic?gothicStone:stone
    cy(x,y+h/2,z,r,r,h,tone,n,Math.PI/n)
    for(const t of [y+.228,y+h*.63,y+h-.247])cy(x,t,z,r+.224,r+.198,.417,cream,n,Math.PI/n)
    circle(n,r*Math.cos(Math.PI/n),(dx,dz,v,j)=>{
      if(low&&j%2)return
      const f=at(x+dx,0,z+dz,v)
      const w=Math.min(1.04,Math.PI*r/n*1.12)
      if(gothic)lancet(f,0,y+h*.71,w,h*.221,low,false,j%3)
      else a.window(f,0,y+h*.813,w,h*.207,2,bronze,false)
      if(!low)f.box(0,y+h*.407,.088,w*.413,h*.204,.181,ink)
    })
    cy(x,y+h+capH*.5,z,.14,r+.498,capH,c,n,Math.PI/n)
    if(!low)circle(n,r+.498,(dx,dz,t)=>k.beam([x+dx,y+h,z+dz],[x,y+h+capH,z],.066,shade(c,1.369),5),Math.PI/n)
    cy(x,y+h+capH+.516,z,.015,.143,1.239,gold,6)
  }
  return {...a,block,steps,label,garden,turret}
}
