// Landmarks share the existing metre scale, foundation, powered lights and clock hands.
// All fronts face local +Z. A section is a facade, seen from the street looking in.
import {atelier,pair,row,tau} from './craft.mjs'
import {mix,shade,rng} from '../mesh.mjs'
export const stone=0xd9cbb1
export const cream=0xf5e8cb
export const coping=0xab9c86
export const plinth=0x817c71
export const iron=0x334654
export const bronze=0xa66b32
export const gold=0xe3ac52
export const glass=0x446470
export const sky=0x7097a0
export const ink=0x26353b
export const green=0x276b5f
export const slate=0x465560
export const red=0xad452e
export const brick=0xa25137
export const water=0x428e9c
export const grass=0x7da055
export const wood=0x824228
export const light=0xffdf94
export function circle(n,r,draw,angle=0){
  for(let i=0;i<n;i++){
    const t=angle+i*tau/n
    draw(Math.sin(t)*r,Math.cos(t)*r,t,i)
  }
}
export function crown(k,x,y,z,r,h,color,n=12){
  k.cyl(x,y+h*.14,z,r*.96,r,h*.28,color,n)
  k.cyl(x,y+h*.53,z,r*.71,r*.96,h*.5,color,n)
  k.cyl(x,y+h*.89,z,r*.09,r*.71,h*.22,color,n)
}
export function orb(k,x,y,z,w,h,color,n=12){
  const m=n<10?4:7
  for(let i=0;i<m;i++){
    const a=i*Math.PI/m,b=(i+1)*Math.PI/m
    k.cyl(x,y-h*(Math.cos(a)+Math.cos(b))/2,z,i===m-1?0:w*Math.sin(b),w*Math.sin(a),h*(Math.cos(a)-Math.cos(b)),color,n)
  }
}
// A circular rim in the plane of a facade. An open centre lets glass or masonry show.
export function rim(k,x,y,z,r,width,color,n=24){
  const v=(i,r)=>[x+r*Math.cos(i*tau/n),y+r*Math.sin(i*tau/n),z]
  for(let i=0;i<n;i++)k.quad(v(i,r),v(i,r+width),v(i+1,r+width),v(i+1,r),color)
}
export function plate(k,x,y,z,w,h,text,wooden=false){
  const base=wooden?0x622c21:iron
  k.box(x,y,z,w+.22,h+.22,.14,gold)
  k.box(x,y,z+.083,w,h,.088,base)
  k.plaque(x,y,z+.135,w-.02,h-.02,0,'terminal',text)
}
// A shallow carved rail. Posts darken the profile when seen from below.
export function rail(k,x,y,z,len,h,c,low){
  k.box(x,y+h,z,len+.14,.107,.144,c)
  if(!low)k.box(x,y+.172,z,len,.094,.108,c)
  const n=low?Math.ceil(len/3.2):Math.ceil(len/.61)
  row(n+1,len/n,(u,i)=>{
    const d=i%5&&i<n&&!low?.068:.134
    k.box(x+u,y+h/2,z,d,h,d,c)
    if(!low&&d>.1)k.box(x+u,y+h+.088,z,.182,.125,.182,shade(c,1.13))
  })
}
// Arch voussoirs have a real intrados, so a gate remains open from both sides.
export function arch(k,x,y,z,r,rise,thick,depth,color,low,pointed=false){
  const half=low?4:10
  const v=(i,t,d)=>{
    const a=Math.PI*.5*(i/half-1),c=Math.cos(a)
    const dx=pointed?Math.sin(a)*(.66+.34*Math.abs(Math.sin(a))):Math.sin(a)
    const dy=pointed?c*(1-.34*Math.abs(Math.sin(a))):c
    return [x+dx*(r+t),y+dy*(rise+t),z+d*depth*.5]
  }
  for(let i=0;i<2*half;i++){
    const c=low?color:shade(color,i%2?.958:1.02)
    const a=v(i,0,1),b=v(i+1,0,1),d=v(i,thick,1),e=v(i+1,thick,1)
    const f=v(i,0,-1),g=v(i+1,0,-1),p=v(i,thick,-1),q=v(i+1,thick,-1)
    k.quad(a,b,e,d,c);k.quad(f,p,q,g,c)
    k.quad(a,f,g,b,shade(c,.74));k.quad(d,e,q,p,c)
    if(!low&&depth>.52)k.beam(a,d,.018,shade(c,.61),4)
  }
}
function knoll(k,x,z,y,r,h,c,n,salt){
  const rr=rng(salt),a=[],b=[]
  circle(n,r,(dx,dz)=>{
    const scale=.82+.19*rr()
    a.push([x+dx*scale,y,z+dz*scale])
    b.push([x+dx*scale*.77,y+h*(.49+.37*rr()),z+dz*scale*.79])
  })
  for(let i=0;i<n;i++){
    const j=(i+1)%n
    k.quad(a[i],a[j],b[j],b[i],shade(c,.78+.24*rr()))
    k.tri(b[i],b[j],[x,y+h,z],shade(c,.94+.16*rr()))
  }
}
export function grounds(k,e,low){
  const a=atelier(k,e.theme,low),{at,b,cy}=a
  const small=e.type==='monument',w=small?19:26,d=small?18:22
  const seed=e.theme*91+e.serial
  const rock=(x,z,y,r,h,c=plinth)=>knoll(k,x,z,y,r,h,c,low?6:12,seed+Math.floor(15*x+17*z))
  function tree(x,z,h=4.5,tone=0x477a45,y=.16,spread=1){
    const R=rng(Math.trunc(760*x+199*z)+seed)
    cy(x,y+h*.31,z,.072,.15,h*.62,wood,low?4:7)
    if(low){
      knoll(k,x,z,y+h*.31,1.52*spread,h*.67,tone,6,seed)
      return
    }
    for(let i=0;i<7;i++){
      const r=(i===6?0:.68+R()*.35)*spread,dx=r*Math.sin(i*2.4),dz=r*Math.cos(i*2.4)
      const py=y+h*(i===6?.67:.37+.23*R())
      k.beam([x,y+h*.31,z],[x+dx,py+.16,z+dz],.071,wood,5)
      knoll(k,x+dx,z+dz,py-.29,(.76+.43*R())*spread,h*.36,shade(tone,.74+i*.076),9,seed+i)
    }
  }
  function waterbed(x,z,w,d,c=water){
    b(x,.125,z,w,.245,d,coping);b(x,.253,z,w-.36,.046,d-.36,c)
    pair(s=>{
      b(x,.306,z+s*(d/2-.124),w,.16,.248,stone)
      b(x+s*(w/2-.124),.306,z,.248,.16,d-.5,stone)
    })
    if(!low){
      const R=rng(seed),n=Math.floor(w*d*.34)
      for(let j=0;j<n;j++)b(x+(R()-.5)*(w-1.8),.28,z+(R()-.5)*(d-.8),.21+R()*.92,.006,.032,mix(c,cream,R()*.29))
    }
  }
  function walk(x,z,w,d,c=stone){
    if(w<=0||d<=0)return
    b(x,.037,z,w,.074,d,c)
    if(low)return
    const n=Math.floor(d/.95)
    for(let i=1;i<n;i++)b(x,.077,z+d*(i/n-.5),w-.07,.009,.021,shade(c,.71))
    pair(t=>b(x+t*(w*.5-.16),.081,z,.119,.016,d,shade(c,.73)))
  }
  function yard(){
    if(e.type==='hall')return
    const asian=e.theme===0||e.theme===4
    const paving=[0xb9b4a7,0xd0bb9e,0xbdb6a7,0xb5aca1,0xc3bbac][e.theme]
    b(0,.009,0,2*w-.31,.018,2*d-.31,paving)
    if(!low){
      for(let j=-d+2;j<d-1;j+=2)b(0,.021,j,w*2-1.62,.007,.019,shade(paving,.87))
      for(let j=-w+2;j<w-1;j+=2)b(j,.022,0,.019,.007,d*2-1.62,shade(paving,.85))
    }
    const color=asian?0x517b48:e.theme===3?0x36685b:0x608242
    pair(s=>{
      b(s*(w-.51),.062,0,.448,.124,d*2-.61,coping)
      b(s*(w*.5+1.86),.067,d-.487,w-5,.134,.319,coping)
      const x=s*(w-2.77)
      a.bed(x,d-3.52,3.89,5.16,grass)
      a.bed(x,-d+3.03,4.05,4.31,grass)
      tree(x,d-3.83,small?4.31:5.66,color,.2,.88)
      tree(x,-d+3.28,small?5.52:6.63,shade(color,.88),.2,.91)
      if(!low){
        a.shrub(x,d-1.53,3.39,.86)
        a.bench(s*(w-6.19),d-2.87,-s*Math.PI/2)
        a.lamp(s*(w-7.12),d-1.26,3.12)
      }
    })
    b(0,.063,-d+.51,2*w-1.2,.126,.437,coping)
    if(!low){
      const v=at(-6.28,0,d-1.35)
      pair(s=>v.box(s*1.24,.598,0,.126,1.148,.138,iron))
      plate(v,0,1.18,0,3.97,.86,e.name,asian)
    }
  }
  yard()
  return {...a,w,d,e,rock,tree,waterbed,walk}
}
