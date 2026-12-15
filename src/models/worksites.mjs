import {appendRail} from './railway.mjs'
import {gardenWorks,pumpWorks} from './civilWorks.mjs'
import {kit} from '../mesh.mjs'
import {catalog} from '../sim/defs.mjs'
import {pose,atLot,entry} from './parcels.mjs'
import {atelier,transform,row,pair,palette} from './craft.mjs'
import {strip,localAxis,roadFrame,flyoverPiers} from './streets.mjs'
import {crossingGeometry} from './crossings.mjs'

const orange=0xda7232,brass=0xe4a53d,graphite=0x475256
function crane(k,x,z,height,radius){
  const {b,beam,C}=atelier(transform(k,x,0,z))
  const d=.718
  b(0,.372,0,3.61,.744,3.61,C.grey)
  const n=Math.floor(height/2.3),pitch=height/n
  pair(t=>pair(s=>{
    b(t*d,height/2,s*d,.117,height,.118,brass)
    for(let j=0;j<n;j++){
      const y=pitch*j
      if(s>0)beam([-d,y,t*d],[d,y+pitch,t*d],.078,brass,5)
      else beam([t*d,y,-d],[t*d,y+pitch,d],.073,brass,5)
      if(s>0)b(0,y+pitch,t*d,d*2,.096,.094,brass)
      else b(t*d,y+pitch,0,.096,.096,d*2,brass)
    }
  }))
  b(0,height+.245,0,2.683,.601,2.697,orange)
  b(0,height+1.11,0,radius*1.46,.126,1.259,brass)
  b(0,height+1.96,0,radius*1.46,.116,.853,brass)
  const count=Math.max(3,Math.round(radius*.67)),step=radius*1.46/count
  row(count,step,(u,i)=>pair(t=>beam([u-step/2,height+(i%2?1.11:1.96),t*.488],[u+step/2,height+(i%2?1.96:1.11),t*.488],.062,brass,5)))
  b(-radius*.573,height+1.342,0,radius*.203,1.94,1.778,C.grey)
  b(-.112,height+1.433,1.399,1.541,1.796,1.292,C.blue)
  b(-.112,height+2.384,1.399,1.67,.172,1.451,brass)
  b(0,height+3.46,0,.227,4.635,.225,brass)
  pair(t=>beam([0,height+5.728,0],[t*radius*.588,height+1.974,0],.058,C.frame,5))
  const drop=radius*.481
  beam([drop,height+1.061,0],[drop,height-4.925,0],.047,C.navy,5)
  b(drop,height-5.084,0,.536,.427,.363,orange)
}
function barricade(g,x,y,z){
  const C=palette
  g.box(x,y+.712,z,1.944,.393,.096,C.paint)
  for(const i of [-1,1])g.box(x+i*.687,y+.46,z,.081,.92,.116,graphite)
  row(6,.311,u=>g.box(x+u,y+.718,z,.144,.364,.113,orange,0,0,.33))
}
function skeletal(k,p,low){
  const C=palette,{w,d}=catalog[p.type],b=k.box
  b(0,-.135,0,w,.433,d,0xb09670)
  const phase=Math.floor(p.progress*4)
  const W=w*.681,D=d*.562,x0=-W/2
  if(p.type==='park')gardenWorks(k,low,phase)
  else if(p.type==='basin')pumpWorks(k,low,phase)
  else{
    b(0,.199,-1.3,W,.288,D,C.grey)
    const levels=p.floors>1?p.floors:p.type==='hall'?4:p.type==='school'?3:2
    const floors=Math.max(1,Math.ceil(levels*(phase+.3)/4))
    const height=floors*3.06
    if(phase>0){
      for(let j=0;j<floors;j++){
        const y=.359+3.06*j
        b(.01,y,-1.3,W,.261,D,C.stone)
        if(j<floors-1)b(0,y+1.53,-1.3,W*.62,3.06,D*.53,0xb0795e)
        pair(t=>{
          row(6,W/5.5,u=>b(u,y+1.53,-1.3+t*D*.467,.294,3.06,.289,C.grey))
          if(!low){
            row(4,D/4.1,u=>b(t*W*.478,y+1.53,u-1.3,.294,3.06,.287,C.grey))
            b(0,y+1.012,-1.3+t*D*.496,W,.069,.099,brass)
          }
        })
      }
      b(0,height+.389,-1.3,W,.24,D,C.stone)
      if(phase>=2){
        b(0,height*.59,-1.36,W-.23,height*.872,D-.145,0x609b8c)
        pair(t=>row(12,W/12.1,u=>b(u,height/2,t*(D*.501+.07)-1.3,.072,height+.29,.074,C.metal)))
      }
    }
    if((w>25||levels>2)&&!low)crane(k,w*.179,-d*.39,Math.max(height+6.12,13.91),w*.376)
  }
  pair(t=>{
    b(t*(w*.5-.169),1.076,0,.178,2.098,d,C.eave)
    b(t*w*.287,1.076,d/2-.175,w*.415,2.098,.179,C.eave)
    b(t*w*.287,2.169,d/2-.175,w*.415,.095,.189,C.ivory)
    if(!low)row(7,w*.055,u=>b(t*w*.287+u,1.087,d/2-.059,.097,2.236,.113,C.cream))
  })
  b(0,1.072,-d/2+.168,w,2.098,.189,C.eave)
  if(p.type!=='park'||phase<3)row(4,.447,u=>b(x0+W*.151,.456,d*.327+u,W*.244,.812,.361,C.wood))
  barricade(k,0,.013,d*.456)
}
export function appendWorks(entries,p,low,zone='city'){
  if(p.progress<=0)return
  if(p.type==='rail')return appendRail(entries,p,low,zone,true)
  if(!p.points){
    const k=kit(p.name+' · Site')
    skeletal(k,p,low)
    entries.push(entry(k.finish(),'buildings',atLot(p),p.id,zone))
    return
  }
  if(p.type==='bridge'||p.type==='ferry'){
    entries.push(entry(crossingGeometry(p,null,low,true),'roads',pose(),p.id,zone))
    return
  }
  const k=kit(p.name+' · Road works')
  if(p.shape==='flyover')flyoverPiers(k,p,true)
  for(let i=1;i<p.points.length;i++){
    const a=p.points[i-1],b=p.points[i],{r,len}=localAxis(a,b)
    const g=roadFrame(k,p,i,r,len),w=catalog[p.type].w/2
    strip(g,-w,w,0,len,a[2]+.032,b[2]+.032,.243,p.progress>.62?0x767a7c:0xb7a484)
    if(i===1||i===p.points.length-1)barricade(g,0,a[2]+.039,.16)
    const count=Math.max(1,Math.round(len/4))
    for(let j=0;j<count;j++){
      const z=(j+.48)*len/count,y=a[2]+(b[2]-a[2])*z/len
      g.cyl(w-.733,y+.392,z,.087,.242,.679,orange,6)
      g.cyl(w-.733,y+.396,z,.139,.184,.124,0xffecd6,6)
    }
  }
  entries.push(entry(k.finish(),'roads',pose(),p.id,zone))
}
