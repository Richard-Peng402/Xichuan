// Shared elements for the river towns, metres, front faces +Z. Materials are
// vertex colours so the same buildings survive GLB and Blender round trips.
import {rng,shade,mix} from '../mesh.mjs'
export const palette={
  ivory:0xf3ead3,cream:0xe8ddc4,pale:0xf3ecdb,stone:0xc9bda5,grey:0x9d9a8c,base:0x797b72,
  eave:0x235754,roof:0x3d837b,blue:0x396373,navy:0x293f48,frame:0x3a5055,bronze:0xb68650,
  brass:0xd5a251,brick:0xb56e51,clay:0xa1533c,rust:0x8b4736,metal:0xa7b7b3,slate:0x54646b,
  copper:0xb06539,pine:0x24605a,glow:0xffe3a4,water:0x419ea7,wood:0x975b35,hedge:0x62844a,
  grass:0x93af63,ground:0xd0c7b3,teal:0x147d77,paint:0xf4e8c5,yellow:0xedad39,post:0x53666a,
  iron:0x3b4b50,court:0xbe7953,glass:0x537989
}
export const pair=f=>{f(-1);f(1)}
export function row(n,pitch,fn,offset=0){
  for(let i=0;i<n;i++)fn((i-(n-1)/2)*pitch+offset,i)
}
export const tau=Math.PI*2
export function transform(k,x=0,y=0,z=0,r=0){
  const a=Math.cos(r),b=Math.sin(r)
  const pos=([u,v,w])=>[x+a*u+b*w,y+v,z+a*w-b*u]
  return {
    box:(u,v,w,l,h,d,c,r1=0,rx=0,rz=0)=>k.box(...pos([u,v,w]),l,h,d,c,r+r1,rx,rz),
    cyl:(u,v,w,t,b,h,c,n,r1=0)=>k.cyl(...pos([u,v,w]),t,b,h,c,n,r+r1),
    shine:k.shine||((c,draw)=>draw()),
    light:(u,v,w,ground,radius,style,sx=0,sz=0)=>k.light?.(...pos([u,v,w]),ground+y,radius,style,a*sx+b*sz,a*sz-b*sx),
    plaque:(u,v,w,l,h,angle,role,text)=>k.plaque?.(...pos([u,v,w]),l,h,r+angle,role,text),
    hand:(p,q,size,c,n,orientation,period)=>k.hand?k.hand(pos(p),pos(q),size,c,n,r+orientation,period):k.beam(pos(p),pos(q),size,c,n),
    beam:(p,q,...a)=>k.beam(pos(p),pos(q),...a),
    tri:(p,q,s,c)=>k.tri(pos(p),pos(q),pos(s),c),
    quad:(p,q,s,d,c)=>k.quad(pos(p),pos(q),pos(s),pos(d),c)
  }
}
export function atelier(k,seed=0,low=false){
  const C=palette,b=k.box,beam=k.beam,cy=k.cyl,Q=k.quad,T=k.tri,R=rng(1793+seed*593)
  const roof=[C.roof,0x35726f,0x437e78,0x486771,0x437375,0x507f77][seed%6]
  const ivory=[C.cream,0xeed9b9,0xe3ddcd,0xebd2b5,0xeddcc5,0xd8d1bf][seed%6]
  const glass=()=>[0x446776,0x557b84,0x395861,0x536e7e,0x718c93,0x466470][Math.floor(R()*6)]
  const round=(x,y,z,r,h,c,n=16)=>cy(x,y,z,r,r,h,c,n)
  const at=(x,y,z,ry=0)=>transform(k,x,y,z,ry)
  function ring(x,y,z,rad,t,c,n=20){
    const P=i=>[x+rad*Math.sin(tau*i/n),y,z+rad*Math.cos(tau*i/n)]
    for(let j=0;j<n;j++)beam(P(j),P(j+1),t,c,low?4:6)
  }
  function roofHip(x,y,z,w,d,rise,color=roof,space=.61){
    if(d>w){
      const t=transform(k,x,0,z,Math.PI/2)
      return atelier(t,seed,low).roofHip(0,y,0,d,w,rise,color,space)
    }
    const a=w/2,h=d/2,l=Math.max(.08,a-h*.92)
    const cap=t=>[x+l*t,y+rise,z],corner=(t,s)=>[x+t*a,y,z+s*h]
    const edge=shade(color,.64)
    b(x,y-.134,z,w,.264,d,edge)
    if(!low)b(x,y-.284,z,w-.24,.074,d-.24,C.bronze)
    pair(s=>{
      Q(corner(-s,s),corner(s,s),cap(s),cap(-s),color)
      T(corner(s,s),corner(s,-s),cap(s),shade(color,.975))
      if(low)return
      pair(t=>beam(corner(s,t),cap(s),.081,edge,6))
      for(let i=1;i<w/space;i++){
        const u=i*space-a,t=Math.min(1,(a-Math.abs(u))/(a-l))
        if(t>.03)beam([x+u,y,z+s*h],[x+u,y+t*rise,z+s*h*(1-t)],.024,edge,4)
      }
      for(let i=1;i<d/space;i++){
        const u=i*space-h,t=1-Math.abs(u)/h
        if(t>.03)beam([x+s*a,y,z+u],[x+s*(a-t*(a-l)),y+t*rise,z+u],.023,edge,4)
      }
      b(x,y-.113,z+s*h,w+.071,.102,.084,edge)
    })
    beam(cap(1),cap(-1),.109,edge,8)
  }
  function flat(x,y,z,w,d,color=C.stone){
    b(x,y,z,w+.62,.29,d+.62,color)
    if(low)return
    b(x,y+.16,z,w+.14,.07,d+.14,C.slate)
    pair(t=>{
      b(x+t*w/2,y+.306,z,.15,.38,d+.13,color)
      b(x,y+.306,z+t*d/2,w-.08,.38,.15,color)
      b(x+t*w/2,y+.54,z,.25,.099,d+.26,C.ivory)
      b(x,y+.54,z+t*d/2,w+.1,.099,.25,C.ivory)
    })
  }
  function vent(x,y,z,n=1){
    b(x,y+.55,z,n*1.14,.96,1.12,C.metal)
    b(x,y+1.036,z,n*1.14+.09,.09,1.21,C.pale)
    if(low)return
    row(n,1.12,u=>{
      round(x+u,y+1.08,z,.439,.06,C.frame)
      round(x+u,y+1.124,z,.093,.066,C.metal)
      for(let j=0;j<5;j++)b(x+u,y+1.13,z,.055,.031,.82,C.base,j*Math.PI/5)
    })
    row(6,.112,h=>b(x,y+.55+h,z+.575,n*1.14-.25,.051,.054,C.slate))
  }
  function shell(x,z,w,d,h,color=ivory,base=.38){
    b(x,base/2,z,w+.29,base,d+.29,C.base)
    b(x,(h+base)/2,z,w,h-base,d,color)
    b(x,h-.18,z,w+.4,.26,d+.4,C.stone)
    if(!low){
      b(x,base+.071,z,w+.36,.142,d+.36,C.stone)
      b(x,h-.39,z,w+.2,.12,d+.2,C.ivory)
      pair(s=>pair(t=>{
        b(x+s*(w*.5-.26),(h+base)*.5,z+t*(d*.5-.26),.67,h-base-.03,.67,shade(color,1.037))
        const px=x+s*(w*.5-.82),pz=z+t*(d*.5+.114)
        beam([px,.22,pz],[px,h-.33,pz],.059,C.base,6)
        b(px,.32,pz,.226,.22,.22,C.grey)
      }))
    }
  }
  function wall(x,z,w,d,side){
    const r=side*Math.PI*.5,o=(side%2?w:d)*.5
    const f=at(x+Math.sin(r)*o,0,z+Math.cos(r)*o,r)
    f.span=side%2?d:w
    return f
  }
  function window(f,x,y,w=1.62,h=2.16,n=2,frame=C.bronze,cornice=true){
    const B=f.box
    B(x,y,.025,w,h,.077,low?glass():C.navy)
    if(low)return
    B(x,y,.078,w-.154,h-.14,.067,glass())
    for(let j=1;j<n;j++)B(x+w*(j/n-.5),y,.144,.062,h-.12,.073,frame)
    B(x,y+h*.191,.134,w-.128,.068,.078,frame)
    B(x,y-h/2-.063,.129,w+.24,.137,.31,C.stone)
    if(cornice){
      B(x,y+h/2+.086,.072,w+.21,.173,.21,C.ivory)
      pair(t=>B(x+t*(w/2+.052),y,.074,.112,h+.1,.169,C.stone))
    }
    if(n>=3&&R()<.28)B(x,y+h*.354,.122,w-.15,h*.247,.041,0x9aafac)
  }
  function arched(f,x,y,w,h,col=C.stone){
    const r=w*.5,base=y+h-r
    window(f,x,(base+y)/2,w,base-y,3,C.bronze,false)
    if(low)return
    const arc=(i,t,z)=>[x+Math.cos(i*Math.PI/12)*t,base+Math.sin(i*Math.PI/12)*t,z]
    for(let i=0;i<12;i++){
      f.tri([x,base,.071],arc(i,r,.071),arc(i+1,r,.071),C.blue)
      f.quad(arc(i,r,.144),arc(i,r+.2,.144),arc(i+1,r+.2,.144),arc(i+1,r,.144),shade(col,i%2?1:.945))
      if(i%3===0)f.beam([x,base,.142],arc(i,r,.142),.039,C.bronze,5)
    }
    pair(t=>f.box(x+t*(r+.094),(base+y)/2,.076,.19,base-y,.14,col))
    f.box(x,base+r+.093,.118,.32,.37,.198,C.ivory)
  }
  function entry(f,x,y,w=3.2,h=2.65){
    const B=f.box
    B(x,y+h*.5,.033,w+.24,h,.14,C.frame)
    B(x,y+h*.49,.12,w-.12,h-.25,.076,glass())
    if(low)return
    B(x,y+h*.505,.191,.081,h-.07,.075,C.bronze)
    B(x,y+h*.83,.183,w-.08,.085,.066,C.bronze)
    pair(t=>{
      B(x+t*(w/2-.06),y+h/2,.17,.132,h,.152,C.bronze)
      B(x+t*.16,y+1.14,.29,.046,.67,.09,C.brass)
      B(x+t*(w*.5+.29),y+h*.75,.23,.255,.43,.22,C.frame)
      B(x+t*(w*.5+.29),y+h*.75,.34,.178,.33,.08,C.glow)
    })
    B(x,y+.08,.193,w,.16,.09,C.bronze)
  }
  function arcade(x,z,width,top,h=3.4,n=4){
    const base=top-h
    row(n,width/(n-1),u=>{
      b(x+u,base+.21,z,.57,.42,.57,C.grey)
      cy(x+u,base+h*.5,z,.171,.222,h-.47,C.ivory,low?6:12)
      b(x+u,top-.154,z,.59,.34,.59,C.stone)
      if(!low)for(const y of [base+.444,top-.4])round(x+u,y,z,.254,.127,C.cream,12)
    })
    b(x,top+.06,z,width+.88,.278,.57,C.ivory)
    b(x,top+.259,z,width+1.13,.154,.82,C.stone)
  }
  function stairs(x,z,w,h=.48,n=3){
    const run=.39
    for(let j=0;j<n;j++){
      const y=h*(n-j)/n
      b(x,y*.5,z+(j+.5)*run,w,y,run+.002,C.stone)
      if(!low)b(x,y-.026,z+(j+.56)*run,w+.025,.059,run+.041,C.pale)
    }
  }
  function canopy(x,y,z,w,d,color=roof){
    b(x,y,z,w,.17,d,C.ivory)
    b(x,y+.092,z,w+.23,.15,d+.19,color)
    if(!low){
      b(x,y-.117,z+d*.499,w,.093,.095,C.bronze)
      row(Math.floor(w/.67),.67,u=>b(x+u,y+.181,z,.036,.036,d+.16,shade(color,.72)))
    }
  }
  function clock(x,y,z,r=1){
    const P=(a,l,t)=>[x+Math.sin(a)*l,y+Math.cos(a)*l,z+t]
    beam(P(0,0,0),P(0,0,.15),r+.11,C.eave,28)
    beam(P(0,0,.135),P(0,0,.192),r,C.ivory,28)
    if(!low)for(let i=0;i<12;i++)beam(P(i*tau/12,r*.81,.21),P(i*tau/12,r*.93,.21),.033,C.navy,5)
    const hand=k.hand||beam
    hand(P(0,0,.228),P(-1.01,r*.54,.228),.047,C.navy,6,0,720)
    hand(P(0,0,.256),P(.78,r*.75,.256),.038,C.navy,6,0,60)
    beam(P(0,0,.218),P(0,0,.26),.08,C.brass,8)
  }
  function fence(x,z,n,pitch,h=1.32,angle=0,color=C.frame){
    const f=at(x,0,z,angle),len=n*pitch
    row(n+1,pitch,u=>{f.box(u,h/2,0,.145,h,.145,C.base);if(!low)f.box(u,h+.047,0,.203,.11,.203,C.stone)})
    for(const y of [.23,h-.12])f.box(0,y,0,len,.079,.085,color)
    if(!low){
      const count=Math.ceil(len/.26)
      row(count,len/count,u=>f.box(u,h/2+.052,0,.037,h-.24,.036,color))
    }
  }
  function bench(x,z,angle=0){
    const B=at(x,0,z,angle).box
    pair(t=>{B(t*.716,.23,0,.079,.46,.48,C.iron);B(t*.716,.675,-.176,.064,.64,.07,C.iron)})
    if(low){B(0,.48,0,1.95,.12,.51,C.wood);return}
    row(4,.117,u=>B(0,.486,u,1.956,.068,.105,C.wood))
    row(3,.115,v=>B(0,.804+v,-.19,1.956,.10,.067,C.copper))
  }
  function bed(x,z,w,d,color=C.grass,h=.17){
    b(x,h/2,z,w,h,d,C.stone)
    b(x,h+.026,z,w-.22,.052,d-.22,color)
  }
  function shrub(x,z,w,d,flowers=true){
    bed(x,z,w,d,C.hedge,.226)
    b(x,.51,z,w-.27,.47,d-.27,C.hedge)
    if(low||!flowers)return
    const n=Math.ceil(w/.31)
    row(n,w/(n+1),u=>{
      const Z=z+(R()-.5)*d*.65
      cy(x+u,.731+R()*.107,Z,.099,.06,.19,[C.ivory,0xe78a58,0xf5cc6b,0xc36251][Math.floor(R()*4)],6)
    })
  }
  function lamp(x,z,h=3.15){
    round(x,.27,z,.145,.54,C.frame,8)
    cy(x,h*.5,z,.049,.086,h,C.iron,8)
    b(x,h,z,.29,.115,.29,C.frame)
    b(x,h+.261,z,.24,.417,.24,C.glow)
    k.light?.(x,h+.258,z,.039,4.18,1)
    cy(x,h+.562,z,.041,.267,.219,C.frame,4,Math.PI/4)
  }
  function board(x,z,w,h,color=C.pine){
    b(x,h/2,z,w,h,.28,C.ivory)
    b(x,h*.555,z+.155,w-.2,h*.66,.1,color)
    if(!low){
      row(3,.146,v=>b(x-.1,h*.55+v,z+.221,w*.55,.047,.025,C.ivory))
      b(x,h+.032,z,w+.094,.077,.374,C.bronze)
    }
  }
  function fountain(x,z,r){
    round(x,.12,z,r+.21,.24,C.grey,36);round(x,.262,z,r,.31,C.ivory,36)
    round(x,.428,z,r-.23,.063,C.water,36)
    cy(x,.67,z,.215*r,.274*r,.65,C.stone,16)
    round(x,1.04,z,r*.21,.115,C.eave,16)
    row(9,.28,(u,i)=>{
      const a=i*tau/9
      beam([x+Math.cos(a)*.35,1,z+Math.sin(a)*.35],[x+Math.cos(a)*r*.34,2.7+Math.cos(a)*.79,z+Math.sin(a)*r*.34],.124,i%2?C.bronze:C.copper,6)
    })
  }
  return {C,k,low,R,b,Q,T,beam,cy,round,ring,at,roof,ivory,glass,roofHip,flat,vent,shell,wall,window,arched,entry,
    arcade,stairs,canopy,clock,fence,bench,bed,shrub,lamp,board,fountain}
}
