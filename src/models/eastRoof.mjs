// Swept eaves. Roof profiles run from the tile ends up to the ridge.
// The same generating curves feed the fascia, battens and corner spines.
import {shade} from '../mesh.mjs'
import {pair,row,transform} from './craft.mjs'

const half=Math.PI/2

function stepped(a,f,h,d,w,rise){
  const n=w>7?3:2
  for(let i=0;i<=n;i++){
    const H=h+.667+rise*(1-Math.pow(i/(n+1),1.46))
    const l=d/(2*n+1)
    for(const t of i?[-1,1]:[1]){
      const x=t*i*l,b=f.box
      b(x,(H+h)/2-.071,0,l+.003,H-h+.21,.269,a.wash)
      b(x,H,0,l+.264,.15,.383,a.dark)
      b(x,H+.135,0,l+.269,.167,.489,a.roof)
      b(x+t*l*.482,H+.171,0,.232,.561,.378,a.wash)
      b(x+t*l*.49,H+.479,0,.361,.103,.491,a.dark)
      if(a.low)continue
      b(x,H-.153,.141,l+.147,.074,.117,a.stone)
      row(Math.ceil(l/.224),l/Math.ceil(l/.224),u=>b(x+u,H+.249,0,.053,.082,.501,a.dark))
    }
  }
}
// Winding outward from both the tiled and timber faces.
export function roof(a,k,x,y,z,width,depth,rise,style,rot=0){
  if(depth>width&&style!=='flat'&&style!=='parapet')return roof(a,k,x,y,z,depth,width,rise,style,rot+half)
  const f=transform(k,x,y,z,rot),b=f.box
  const {low,dark,tile,wood,post,hui,tang,tea,vermilion}=a
  const w=width/2,d=depth/2
  const big=width>7.4&&depth>3.4
  const hip=style==='hip'||style==='irimoya'
  const step=style==='steps'
  const crown=big&&style==='irimoya'
  const bow=step?.002:Math.min(.8,d*(tang?.156:vermilion?.12:hip&&!a.jp?.091:tea?.011:a.kura?.003:.035))
  const sweep=tang?.59:vermilion?.388:tea?.076:step?.101:.25
  const slope=t=>rise*(t*(1-sweep)+sweep*t*t)
  const neck=hip?Math.min(.856*w,d*(crown?.747:.941)):0
  const tuck=crown?.55:1
  const shrink=t=>neck*Math.min(t,tuck)
  const left=t=>w-shrink(t)
  const X=(u,t)=>left(t)*u
  const lifted=(u,t)=>slope(t)+bow*Math.pow(Math.abs(u),4)*(1-t)
  const P=(u,t,s,q=0)=>[s*X(u,t),lifted(u,t)+q,s*d*(1-t)]
  const Side=(u,t,s,q=0)=>[s*left(t),slope(t)+bow*Math.pow(Math.abs(u),4)*(1-t)+q,-s*u*d*(1-t)]
  const eaves=low?4:8
  const loop=[0]
  const count=low?2:(tang||vermilion?4:3)
  for(let i=1;i<=count;i++)loop.push(i/count)
  if(crown)loop.splice(Math.ceil(tuck*count),0,tuck)
  const panel=(fn,s,isSide)=>{
    // Fascia and soffit, including the return under the curved corner.
    for(let j=0;j<eaves;j++){
      const u=j*2/eaves-1,v=(j+1)*2/eaves-1
      const A=(h)=>fn(u,0,s,h),B=(h)=>fn(v,0,s,h)
      f.quad(A(-.238),B(-.238),B(-.077),A(-.077),post)
      f.quad(A(-.078),B(-.078),B(0),A(0),dark)
      if(!low){
        f.beam(A(-.164),B(-.164),.031,wood,4)
      }
      const run=(u,y)=>{const [x,,z]=fn(u,0,s);return [x*.786,y,z*.786]}
      f.quad(A(-.233),run(u,-.29),run(v,-.29),B(-.233),wood)
    }
    for(let i=1;i<loop.length;i++){
      const q=loop[i-1],t=loop[i]
      if(isSide&&t>tuck)break
      for(let j=0;j<eaves;j++){
        const u=j*2/eaves-1,v=(j+1)*2/eaves-1
        const c=shade(a.roof,.934+.051*t+.046*Math.abs(u))
        const p1=fn(u,q,s),p2=fn(v,q,s),p3=fn(v,t,s),p4=fn(u,t,s)
        if(isSide&&t===1)f.tri(p1,p2,p3,c)
        else f.quad(p1,p2,p3,p4,c)
      }
    }
    if(low)return
    // Individual ribs run parallel to drainage, with a clipped ending at hips.
    const l=isSide?d:w
    const pitch=tea?.42:a.e.type==='school'?.431:width>22?.378:.285
    const n=Math.ceil(2*l/pitch)
    row(n,2*l/n,(pos,j)=>{
      const edge=isSide?tuck:neck?Math.abs(pos)>left(tuck)?(w-Math.abs(pos))/neck:1:1
      const limit=isSide?Math.min(edge,1-Math.abs(pos)/d):edge
      if(limit<=.015)return
      const span=t=>isSide?d*(1-t):left(t)
      const p=(dx,t,h)=>fn(Math.min(1,Math.max(-1,(pos+dx)/span(t))),t,s,h)
      const scale=.877+.092*Math.cos(j*4.02)
      for(let i=1;i<loop.length;i++){
        const q=loop[i-1],t=Math.min(limit-.00001,loop[i])
        if(q>=t)break
        const raised=q===0?.072:.054
        const R=p(0,q,raised),S=p(0,t,.054)
        f.quad(p(-.071,q,-.004),R,S,p(-.068,t,-.004),shade(tile,scale))
        f.quad(R,p(.071,q,-.004),p(.068,t,-.004),S,shade(dark,scale+.11))
      }
      const [xx,yy,zz]=fn(pos/l,0,s)
      if((tang||vermilion||(!tea&&j%2===0))&&a.e.type!=='school'){
        f.box(xx,yy-.073,zz,.097,.133,.115,a.tang?tile:dark)
      }
      if(j%(a.e.type==='school'?3:2)===0){
        const X=isSide?xx-s*.39:xx*.987,Z=isSide?zz*.993:zz-s*.408
        f.box(X,yy-.279,Z,isSide?.82:.096,.103,isSide?.096:.811,shade(wood,.96))
      }
    })
  }
  pair(s=>{
    panel(P,s,false)
    if(hip){
      panel(Side,s,true)
      pair(t=>{
        for(let i=1;i<loop.length;i++){
          const q=loop[i-1],r=loop[i]
          if(r>tuck)break
          f.beam(P(s,q,t,.083),P(s,r,t,.083),big?.102:.073,tile,low?4:6)
        }
        if(low||!big)return
        const tip=P(s,0,t,.123)
        f.beam(tip,[tip[0]+s*t*.151,tip[1]+.196,tip[2]+t*.172],.079,dark,6)
      })
    }
    if(!hip||crown){
      const face=transform(f,s*(left(tuck)-(crown?.028:.223)),0,0,s*half)
      const len=crown?d*(1-tuck):d
      const start=crown?slope(tuck):-.24
      if(!step){
        face.tri([-len,start,.004],[len,start,.004],[0,rise-.06,.004],a.wash)
        if(crown)face.box(0,start-.236,0,len*2,.48,.117,a.wash)
        if(!low){
          face.box(0,start+.048,.049,len*1.951,.138,.168,wood)
          face.box(0,(start+rise)*.5,.067,.153,rise-start-.016,.152,post)
          pair(t=>{
            face.box(t*len*.435,(start+rise)*.5-.33*(rise-start),.043,.094,.41*(rise-start),.124,wood)
            face.beam([t*len*.968,start+.036,.118],[0,rise-.094,.118],.085,post,4)
          })
        }
      }else stepped(a,face,-.124,d*2-.118,width,rise)
      if(!step)for(let i=1;i<loop.length;i++){
        const q=loop[i-1],t=loop[i]
        if(crown&&q<tuck)continue
        pair(u=>{
          const A=P(s*u,q,u),B=P(s*u,t,u)
          f.beam(A,B,.119,post,low?4:6)
          if(!low)f.beam(P(s*u,q,u,.069),P(s*u,t,u,.069),.072,tile,6)
        })
      }
    }
  })
  const ridge=left(1)
  b(0,rise+.064,0,ridge*2+.185,.212,.266,dark)
  if(low)return
  b(0,rise+.183,0,ridge*2+.229,.082,.338,tile)
  if(!big||step||tea)return
  pair(t=>{
    b(t*ridge,rise+.17,0,.323,.377,.37,dark)
    if(tang||vermilion||hui){
      for(let j=0;j<5;j++){
        const u=.125*j
        b(t*(ridge-.163+u-u*u*.82),rise+.289+u,0,.542-u*.72,.164,.31-u*.184,j%2?dark:tile)
      }
    }else{
      f.beam([t*(ridge-.274),rise+.222,0],[t*(ridge+.098),rise+.404,0],.089,dark,6)
    }
  })
}

