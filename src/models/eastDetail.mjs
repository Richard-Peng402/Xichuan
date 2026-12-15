// Small joinery, ground surfaces and plantings used by both sets of eastern
// parcels. Shared shaders treat only blue vertical panes as occupied windows.
import {shade,mix,rng} from '../mesh.mjs'
import {pair,row,tau,transform} from './craft.mjs'

const tones=[
  // lime wash, timber, accent, roof, plinth, stud and beam
  [0xd8cbb4,0x703220,0xa3321e,0x555756,0x86827c,0x51433a],
  [0xfff8e7,0x804b2b,0xae7445,0x46494d,0x978e7c,0x4a2b1d],
  [0xfdf7e8,0x653e2c,0x9e5732,0x353b41,0x84857f,0x4c351f],
  [0xffedc9,0xb74422,0xe39f52,0x414e51,0xad9e85,0x683224],
  [0xffedbd,0x3b7660,0xad5544,0x4a6664,0xb6ac91,0x255348],
  [0xf0e8d3,0x935730,0xc69767,0x414441,0xb0a791,0x39342d],
  [0xefe5ca,0x724122,0x293f58,0x464948,0xa39b85,0x442615],
  [0xfffae8,0x423028,0x9e5938,0x41413d,0x76736d,0x292628],
  [0xffefd4,0xb43b1e,0xe1a547,0x474d4a,0xb5aba0,0x4c332a],
  [0xf1dfb8,0x996338,0xc69865,0x634a34,0x9f9987,0x624224],
  [0xd3e7cf,0xfff2d4,0x38665d,0x387569,0xb6ad99,0x265343],
  [0xe5dfd0,0x996534,0xc6985f,0x383836,0xbbb7a9,0x363731]
]
export function studio(k,e,low,upgrade,vacant){
  const {group:g,variant:v,theme}=e,jp=theme===4
  let [wash,wood,accent,roof,stone,post]=tones[g+(jp?6:0)]
  if(!jp&&g===4)wash=[0xffe8ab,0xcde2ce,0xffe9d7,0xe9c28d,0xf6ebcc,0xfff0d6,0xbfdace,0xe8dbad][v]
  if(jp&&g===4)wash=[0xc2e2cd,0xd6e1d1,0xe7dbb6,0xc7dcdc,0xd2d9ac,0xe8d6bc,0xb4d2ca,0xf7e6c8][v]
  const t=1+(v%4-1.5)*.037
  return {k,e,g,v,jp,low,upgrade,vacant,R:rng(35173+e.id*3203),
    wash,wood:shade(wood,t),post,accent,roof:shade(roof,t),stone,
    dark:shade(roof,.66),tile:shade(roof,1.34),granite:shade(stone,.72),plinth:shade(stone,1.12),
    tang:!jp&&g===3,vermilion:jp&&g===2,hui:!jp&&g===2,kura:jp&&g===1,
    stucco:g===4,town:jp&&g===0,tea:jp&&g===3}
}
export function face(f,x,y,z,w,h,c){
  const l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5
  f.quad([l,b,z],[r,b,z],[r,t,z],[l,t,z],c)
}
export function mat(f,x,z,w,d,y,c){
  const l=x-w*.5,r=x+w*.5,b=z+d*.5,t=z-d*.5
  f.quad([l,y,b],[r,y,b],[r,y,t],[l,y,t],c)
}
export function rail(a,f,x,y,z,w,c=a.wood){
  const b=f.box
  b(x,y+.961,z,w+.052,.108,.151,c)
  b(x,y+.213,z,w,.11,.115,c)
  if(a.low){
    b(x,y+.58,z,w,.616,.059,shade(c,.83));return
  }
  b(x,y+.794,z,w,.065,.074,c)
  const n=Math.ceil(w/.328)
  row(n+1,w/n,(u,i)=>{
    const p=i%4===0||i===n
    if(p)b(x+u,y+.544,z,.113,1.03,.115,c)
    else{
      face(f,x+u,y+.544,z+.027,.052,.69,c)
      f.quad([x+u+.026,y+.189,z-.027],[x+u-.026,y+.189,z-.027],[x+u-.026,y+.888,z-.027],[x+u+.026,y+.888,z-.027],c)
    }
    if(p)b(x+u,y+1.085,z,.146,.095,.147,a.vermilion?0x39362e:shade(c,1.18))
  })
}
export function nameboard(a,f,x,y,z,w,h,role='shop',text=a.e.name){
  const b=f.box
  if(a.low){b(x,y,z,w,h,.12,a.post);return}
  b(x,y,z,w+.195,h+.178,.192,0x4e3120)
  b(x,y,z+.071,w+.09,h+.081,.121,0xc39155)
  b(x,y,z+.123,w,h,.072,0x194744)
  f.plaque(x,y,z+.168,w,h,0,role,text)
}
export function lantern(a,f,x,y,z,red=true){
  const c=red?0xd44b24:0xf5d299
  const h=a.jp?.552:.486
  f.cyl(x,y,z,.177,.177,h,c,a.low?6:12)
  if(a.low)return
  pair(t=>{
    f.cyl(x,y+t*(h/2+.048),z,t<0?.189:.116,t>0?.189:.116,.133,c,10)
    f.cyl(x,y+t*(h/2+.113),z,.118,.118,.081,a.post,8)
  })
  if(!a.jp)f.cyl(x,y-h/2-.244,z,.034,.072,.231,0xeab450,6)
  for(let j=-2;j<=2;j++)f.cyl(x,y+j*.093,z,.183,.183,.012,shade(c,.76),12)
  f.light(x,y,z,.035,2.8,1)
}
export function lanternPost(a,x,z,h=1.26){
  const {k,stone,dark,low}=a
  k.cyl(x,h*.365,z,.092,.143,h*.73,stone,6)
  k.cyl(x,h*.71,z,.254,.282,.145,dark,6)
  k.box(x,h*.71+.244,z,.285,.405,.285,0xffdf97)
  k.cyl(x,h*.71+.517,z,.089,.45,.158,dark,6)
  if(low)return
  k.cyl(x,h*.71+.673,z,.025,.092,.193,stone,8)
  k.cyl(x,.111,z,.193,.332,.222,stone,8)
  pair(i=>pair(j=>k.box(x+i*.148,h*.71+.237,z+j*.148,.044,.417,.044,dark)))
  k.light(x,h*.71+.25,z,.03,2.66,1)
}
// Irregular joined rings avoid a faceted sphere on every bough.
function crown(a,x,y,z,r,c,h=1,d=1){
  const {R,k,low}=a
  let last
  const n=low?5:7
  for(const [height,width] of low?[[-.62,0],[0,1],[.72,0]]:[[-.62,0],[-.33,.806],[.113,1],[.55,.622],[.735,0]]){
    const ring=Array.from({length:n},(_,i)=>{
      const theta=i*tau/n+.266*height
      const rad=r*width*(.828+.323*R())
      return [x+rad*Math.sin(theta),y+h*(height*r+rad*(R()-.5)*.217),z+d*rad*Math.cos(theta)]
    })
    if(last)for(let i=0;i<n;i++){
      const j=(i+1)%n
      const tone=shade(c,.844+.146*height+.201*R())
      if(!width)k.tri(last[i],last[j],ring[i],tone)
      else if(last[0][0]===x&&last[1][0]===x)k.tri(last[i],ring[j],ring[i],tone)
      else k.quad(last[i],last[j],ring[j],ring[i],tone)
    }
    last=ring
  }
}
export function pine(a,x,z,size=1,species=0,y=0){
  const {R,k,low}=a,c=[0x568450,0x92aa46,0xe19b9c,0xbb5632,0x78a84b,0x497052][species]
  // radius <= 1.51 size, top <= 4.51 size.
  const P=(dx,h,dz)=>[x+dx*size,y+h*size,z+dz*size]
  if(low){
    k.cyl(x,y+size*1.267,z,.069*size,.134*size,2.534*size,0x765238,5)
    crown(a,x,y+size*2.62,z,1.185*size,c,1.611)
    return
  }
  const bends=[P(0,.019,0),P(.159,1.178,-.068),P(-.094,2.125,.043),P(.125,3.252,.066)]
  for(let i=0;i<3;i++)k.beam(bends[i],bends[i+1],size*[.126,.093,.068][i],0x68402a,6)
  const n=species===0?7:10
  for(let i=0;i<n;i++){
    const h=i/(n-1),theta=i*2.405+R()*.374
    const dx=Math.sin(theta)*(.791-h*.179),dz=Math.cos(theta)*(.791-h*.179)
    const fork=P(dx*.676,1.499+1.679*h,dz*.689),tip=P(dx,1.902+h*1.536,dz)
    k.beam(bends[h>.617?2:1],fork,size*.057,0x664128,5)
    k.beam(fork,tip,size*.039,0x744830,4)
    const hue=mix(c,species===2?0xffe3e6:0xffdb82,R()*.254)
    crown(a,...tip,size*(.504+R()*.174),hue,species===0?.55:1.113)
    for(let j=0;j<2;j++)crown(a,...P(dx+(R()-.5)*.614,2.11+h*1.537,dz+(R()-.5)*.568),size*(.244+R()*.231),shade(hue,1+R()*.226),.85)
  }
  crown(a,...P(.127,3.62,.049),size*.712,mix(c,0xffdf93,.152),.847)
}
export function garden(a,x,z,w,d,tree=false,scale=.89,y=0,gravel=false){
  const {k,stone,R,jp,low}=a
  k.box(x,y+.085,z,w,.154,d,shade(stone,1.07))
  k.box(x,y+.155,z,w-.202,.082,d-.202,gravel?0xe2d9c2:0x899752)
  if(tree!==false)pine(a,x,z,scale,tree,y+.155)
  if(low)return
  const n=Math.min(10,Math.ceil(w*d*.638))
  for(let i=0;i<n;i++){
    const X=x+(R()-.5)*(w-.756),Z=z+(R()-.5)*(d-.767)
    const r=.176+R()*.286
    const rock=gravel?i%2===0:i%4===1
    crown(a,X,y+.205+r*.68,Z,r,rock?shade(stone,.655+R()*.372):shade(jp?0x59854a:0x66813a,.881+R()*.387),rock?.783:1.229)
    if(!rock&&R()>.52)crown(a,X+r*.111,y+.213+r*1.344,Z,r*.269,0xf4b988)
  }
}
export function pave(a,x,z,w,d,style=0,y=0){
  if(d<.05||w<.05)return
  const {k,low,R}=a
  const c=style===0?0xc7c0ae:style===1?0xab9f88:style===2?0x877562:0xd9d0be
  k.box(x,y+.009,z,w,.025,d,shade(c,.773))
  if(low)return
  const n=Math.ceil(w/(style===3?1.515:1.139)),m=Math.ceil(d/(style===3?.94:.713))
  for(let j=0;j<m;j++){
    const offset=style===0&&j%2?.5:0
    for(let i=0;i<n+offset;i++){
      const l=Math.max(i-offset,0),r=Math.min(i+1-offset,n)
      mat(k,x+(l+r-n)*w/(2*n),z+(j+.5-m/2)*d/m,w*(r-l)/n-.022,d/m-.022,y+.026,shade(c,.946+R()*.104))
    }
  }
}
export function steps(a,x,z,w){
  const b=a.k.box
  b(x,.087,z+.347,w,.179,.714,a.stone)
  b(x,.199,z+.16,w-.287,.141,.397,a.plinth)
}
export function shutters(a,f,x,y,z,w,h,colour=a.wood){
  f.box(x,y,z,w,h,.108,colour)
  if(a.low)return
  row(Math.ceil(h/.13),.128,v=>f.box(x,y+v,z+.051,w*.816,.044,.063,shade(colour,.774),0,-.31))
}
export function fence(a,x,z,w,angle=0,height=1.243){
  const f=transform(a.k,x,0,z,angle),b=f.box
  const n=Math.ceil(w/2.59)
  b(0,.139,0,w,.274,.218,a.granite)
  b(0,height-.039,0,w,.095,.123,a.post)
  row(n+1,w/n,u=>b(u,height*.5,0,.145,height,.153,a.post))
  if(a.low)return
  const r=Math.ceil(w/.209)
  row(r,w/r,u=>b(u,height*.52,0,.083,height*.857,.068,a.wood))
}

