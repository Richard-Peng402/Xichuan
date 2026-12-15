import {kit,rng} from '../mesh.mjs'
import {entry,pose} from './parcels.mjs'
import {transform,row,pair} from './craft.mjs'
import {localAxis} from './streets.mjs'
import {street,streetHeight,nodeKey} from '../sim/land.mjs'

// Stop bars stand after the kerb returns so perpendicular lanes stay usable.
function barricade(k,x,y,z,width,low){
  const g=transform(k,x,y+.062,z)
  const orange=0xef6532,silver=0xfff7d7
  g.box(0,.814,0,width,.376,.102,orange)
  const n=Math.floor(width/.64)
  row(n,width/(n+.3),a=>g.box(a,.812,0,.262,.325,.132,silver,0,0,.472))
  for(const t of [-1,1]){
    const u=(width*.5-.363)*t
    g.box(u,.073,0,.281,.151,.823,0x333f42)
    g.box(u,.617,0,.099,1.112,.115,0x636971)
    g.shine(0xff8726,()=>g.cyl(u,1.223,0,.101,.115,.264,0xffbf32,10))
    if(!low)g.cyl(u,1.365,0,.059,.118,.074,0xbf5b2b,8)
  }
}
function puddle(g,x0,x1,a,b,y,random,low){
  // Clip the surface to the elevation of the waterline. The near-kerb band
  // has a small meniscus. Lane markings still show through at the edge.
  const face=(x0,x1,z0,z1,color)=>g.quad([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],color)
  face(x0+.089,x1-.089,a,b,0x587f82)
  face(x0,x0+.089,a,b,0x84a3a3)
  face(x1-.089,x1,a,b,0x729394)
  if(low)return
  for(let j=0;j<Math.ceil((b-a)*1.6);j++){
    const u=(random()-.5)*(x1-x0-.373),v=a+random()*(b-a)
    const r=.033+.123*random(),s=2.34*random()
    const point=(t,f)=>[u+Math.sin(t+s)*r*f,y+.002,v+Math.cos(t+s)*r*f]
    for(let h=0;h<7;h++)g.quad(point(h*.38,1),point((h+1)*.38,1),point((h+1)*.38,.92),point(h*.38,.92),0xadd6cc)
  }
}
export function streetClosure(entries,p,nodes,low,zone){
  if(!street(p)||!p.closedUntil)return
  const barrier=kit('停运围挡 · '+p.name,true),skin=kit('路面积水 · '+p.name)
  const wide=p.type==='avenue',half=wide?6.38:3.42
  const water=p.closureReason==='低洼路段积水'&&p.waterline!=null
  const r=rng(4217+p.id)
  let wet=false,marked=false
  for(let i=1;i<p.points.length;i++){
    const a=p.points[i-1],b=p.points[i]
    const first=nodes.get(nodeKey(...a)),last=nodes.get(nodeKey(...b))
    const {r:angle,len}=localAxis(a,b)
    const from=first.radius,to=len-last.radius
    if(to-from<.024)continue
    const h=t=>streetHeight(a,b,from,to,t)
    const g=transform(barrier,a[0],0,a[1],angle)
    for(const start of [true,false]){
      if(start?i!==1&&first.arms.length<3:i!==p.points.length-1&&last.arms.length<3)continue
      const at=start?Math.min(from+1.074,to-.115):Math.max(to-1.074,from+.115)
      pair(t=>barricade(g,t*half*.49,h(at),at,half*.901,low))
      marked=true
    }
    if(!water)continue
    const y=p.waterline,limit=y-.062,dy=b[2]-a[2]
    if(Math.min(a[2],b[2])>=limit)continue
    let l=from,u=to
    if(Math.max(a[2],b[2])>limit){
      const end=from+(limit-a[2])/dy*(to-from)
      if(dy>0)u=end
      else l=end
    }
    if(u-l<.05)continue
    wet=true
    puddle(transform(skin,a[0],0,a[1],angle),-half,half,l,u,y,r,low)
    if(!low){
      const n=Math.ceil((u-l)/6.621)
      row(n,(u-l)/n,v=>pair(t=>{
        const z=v+(u+l)/2,x=t*(half-.202)
        g.cyl(x,h(z)+.451,z,.057,.247,.766,0xd86026,7)
        g.cyl(x,h(z)+.503,z,.125,.175,.163,0xffe0a3,7)
      }))
    }
  }
  if(wet)entries.push(entry(skin.finish(),'pond',pose(),p.id,zone))
  if(marked)entries.push(entry(barrier.finish(),'roads',pose(),p.id,zone))
}
