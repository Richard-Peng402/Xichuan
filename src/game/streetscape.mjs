import {dockX} from '../models/loadingDock.mjs'
import {serviceStops} from '../models/stops.mjs'
import {landscaping} from '../models/parcels.mjs'
import {pavements,streetObjects} from '../models/streets.mjs'
// A paused, read-only street inspection. The paths share street junctions,
// apron widths, slope profiles and the bridge camber with the rendered mesh.
import {clamp} from '../sim/common.mjs'
import {nodeKey,street,junctions,streetHeight,frontage} from '../sim/land.mjs'
import {bridgeDeck} from '../models/crossings.mjs'
export const eyeLevel=1.66
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const heading=(dx,dz)=>Math.atan2(dx,-dz)
const direction=e=>heading(e.dx,e.dz)
const delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b))
const mix=(a,b,v)=>a+(b-a)*v
const smooth=t=>t*t*(3-2*t)
const lerp=(a,b,t)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),z:mix(a.z,b.z,t)})
const turn=(a,b)=>Math.sign(a.dx*b.dz-a.dz*b.dx)
export function walkGraph(s){
  const complete=s.projects.filter(p=>p.points&&p.status==='open')
  const nodes=junctions(complete)
  for(const n of nodes.values())n.paths=[]
  const edges=[]
  for(const p of complete){
    if(!(street(p)||p.type==='bridge')||p.closedUntil>s.now||p.broken||p.embargo)continue
    for(let j=1;j<p.points.length;j++){
      const a=p.points[j-1],b=p.points[j]
      const from=nodes.get(nodeKey(...a)),to=nodes.get(nodeKey(...b))
      const length=Math.hypot(a[0]-b[0],a[1]-b[1])
      if(length<=from.radius+to.radius+.1)continue
      const dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length
      const e={p,from,to,dx,dz,length,start:from.radius,end:length-to.radius,reverse:false}
      const back={p,from:to,to:from,dx:-dx,dz:-dz,length,start:to.radius,end:length-from.radius,reverse:true,back:e}
      e.back=back
      edges.push(e)
      from.paths.push(e);to.paths.push(back)
    }
  }
  const objects=streetObjects(complete,nodes,pavements(s.projects),serviceStops(s))
  // S-bends around pits, departure boards and lamp shafts. Attach only
  // the objects on this section so every frame stays O(1) per walker.
  const bySection=new Map()
  for(const q of objects){
    if(!bySection.has(q.segment))bySection.set(q.segment,[])
    bySection.get(q.segment).push(q)
  }
  for(const e of edges)e.props=e.back.props=bySection.get(e.from.key+'>'+e.to.key)||[]
  return {nodes,edges,objects,places:s.projects.filter(p=>p.status==='open'&&p.walk)}
}
function offsetAt(e,t,side){
  if(e.p.type==='bridge')return 5.72
  const edge=e.p.type==='avenue'?6.61:3.63
  const a=e.start?clamp((e.start+2.65-t)/2.65,0,1):0
  const b=e.end<e.length?clamp((t-e.end+2.65)/2.65,0,1):0
  // Pass inside the planting strip, behind the signal post at the corners.
  let inwards=0,outwards=0
  const station=e.reverse?e.length-t:t
  const shoulder=e.reverse?-side:side
  for(const q of e.props){
    if(q.side!==shoulder)continue
    const distance=Math.abs(q.u-station)
    const ease=smooth(clamp((3.1-distance)/2.35,0,1))
    if(q.kind==='lamp')outwards=Math.max(outwards,.23*ease)
    else inwards=Math.max(inwards,(q.kind==='tree'?.531:.419)*ease)
  }
  const envelope=smooth(clamp(Math.min(t-e.start,e.end-t)/2.5,0,1))
  return edge+1.055+.72*smooth(Math.max(a,b))+(outwards-inwards)*envelope
}
export function pavement(e,t,side){
  const a=e.from.a,b=e.to.a,d=side*offsetAt(e,t,side)
  const y=e.p.type==='bridge'?bridgeDeck(e.p,e.reverse?e.length-t:t)+.215:streetHeight(a,b,e.start,e.end,t)+.198
  return {x:a[0]+e.dx*t-e.dz*d,y:y+eyeLevel,z:a[1]+e.dz*t+e.dx*d}
}
function crossing(a,b,side){
  const p=pavement(a,a.end,side),q=pavement(b,b.start,side)
  const out=[p]
  if(turn(a,b)*side<0){
    const corner={x:a.dx?q.x:p.x,y:p.y,z:a.dx?p.z:q.z}
    // Round the outside corner with a short quadratic fillet.
    const d=Math.min(1.15,dist(p,corner)*.42,dist(q,corner)*.42)
    const first=lerp(corner,p,d/Math.max(.001,dist(p,corner)))
    const last=lerp(corner,q,d/Math.max(.001,dist(q,corner)))
    for(let i=0;i<=5;i++){
      const t=i/5
      out.push(lerp(lerp(first,corner,t),lerp(corner,last,t),t))
    }
  }
  out.push(q)
  const marks=[0]
  for(let j=1;j<out.length;j++)marks.push(marks.at(-1)+dist(out[j-1],out[j]))
  return {a,b,out,marks,length:marks.at(-1),t:0}
}
function across(c){
  let j=1
  while(j<c.out.length-1&&c.marks[j]<c.t)j++
  return lerp(c.out[j-1],c.out[j],clamp((c.t-c.marks[j-1])/Math.max(.001,c.marks[j]-c.marks[j-1]),0,1))
}
function along(e,x,z){
  return clamp((x-e.from.a[0])*e.dx+(z-e.from.a[1])*e.dz,e.start,e.end)
}
function nearest(edges,x,z){
  let cost=Infinity,best
  for(const e of edges){
    const t=along(e,x,z)
    const error=Math.hypot(e.from.a[0]+e.dx*t-x,e.from.a[1]+e.dz*t-z)
    if(error<cost){cost=error;best={e,t}}
  }
  return best
}
function surveyFacade(graph,site,e,side,reach){
  const [x,z]=site.walk
  const centre={x:site.x,z:site.z}
  const door={x:site.door[0],z:site.door[1]}
  const aim={x:mix(door.x,centre.x,.56),z:mix(door.z,centre.z,.56)}
  const lots=[]
  landscaping(lots,site)
  const objects=graph.objects.filter(q=>Math.hypot(q.x-x,q.z-z)<reach+43)
  for(const e of lots)for(const t of e.poses)objects.push({x:t.x,z:t.z,r:.25,kind:'tree',s:t.s})
  function screen(v,q,target){
    const x=target.x-v.x,z=target.z-v.z,length=Math.hypot(x,z)
    const dx=q.x-v.x,dz=q.z-v.z
    const d=(dx*x+dz*z)/length
    if(d<=0||d>length)return 0
    const off=Math.abs(dx*z-dz*x)/length
    const width=q.r+(q.kind==='tree'?2.76*(q.s||1):q.kind==='shelter' ? .92 : .42)
    return Math.max(0,1-off/(width+d*.08))**2
  }
  let best=null,cost=Infinity
  for(const segment of graph.edges){
    if(segment.p!==e.p||segment.dx!==e.dx||segment.dz!==e.dz)continue
    const start=along(segment,x,z)
    if(dist(pavement(segment,start,side),{x,z})>reach+26)continue
    const n=Math.ceil((segment.end-segment.start)/.75)
    for(let i=0;i<=n;i++){
      const t=mix(segment.start,segment.end,i/n)
      const v=pavement(segment,t,side)
      const xOffset=Math.abs((x-v.x)*segment.dx+(z-v.z)*segment.dz)
      // Include a near-normal frontage and a three-quarter view. The entrance,
      // centre of the plan and actual lens axis are distinct sight lines.
      let score=Math.min(Math.abs(xOffset-reach),Math.abs(xOffset-2.7)*.74+4.8)
      if(score>cost)continue
      if((segment.start&&t<=segment.start+1)||(segment.length-segment.end&&t>=segment.end-1))score+=7
      for(const q of objects){
        const gap=dist(v,q)-q.r
        if(gap<3.28)score+=(3.28-gap)**2*5.8
        score+=screen(v,q,door)*28+screen(v,q,centre)*35+screen(v,q,aim)*80
        if(score>cost)break
      }
      if(score<cost){cost=score;best={e:segment,t}}
    }
  }
  return best
}
export function walkStart(graph,site,target=[0,0,0],bay=0){
  const [x,z]=site?.walk||[site?.x??target[0],site?.z??target[2]]
  const matching=site?.points?graph.edges.filter(e=>e.p.id===site.id):[]
  let pos
  // A layover yard faces the street from the right of the freight sheds.
  // Start at the actual kerb opposite its gate, with the public clock centred.
  if(site?.walk&&site.type==='depot'&&(site.upgrade||bay)){
    const offset=bay?dockX(bay):17.541,reach=bay?5.6:14.65
    const [dx,dz]=frontage(site.turn)
    const u=x+dz*offset,v=z-dx*offset
    const place=nearest(graph.edges.filter(e=>Math.abs(e.dx*dx+e.dz*dz)<.04),u,v)
    if(place){
      const {e,t}=place,side=(-e.dz*(site.x-e.from.a[0])+e.dx*(site.z-e.from.a[1]))>0?1:-1
      const eye=pavement(e,t,side)
      const aim={x:site.x+offset*dz+reach*dx,z:site.z-offset*dx+reach*dz}
      const distance=dist(eye,aim)
      if(distance>4&&distance<27){
        return {graph,e,t,side,link:null,yaw:heading(aim.x-eye.x,aim.z-eye.z),
          pitch:Math.atan2(site.y+3.683-eye.y,distance),bend:0,odometer:0,finished:false,site:site.id,gate:!bay,bay}
      }
    }
  }
  if(matching.length){
    const e=matching[Math.floor((matching.length-1)*.5)]
    pos={e,t:site.type==='bridge'?e.start+(e.end-e.start)*.25:(e.start+e.end)*.5}
  }else pos=nearest(graph.edges,x,z)
  if(!pos)return null
  let {e,t}=pos,side=1,yaw=direction(e),pitch=.015
  if(site?.walk){
    const origin=e.from.a
    const sign=(site.x-origin[0])*(-e.dz)+(site.z-origin[1])*e.dx
    side=sign>0?-1:1
    const reach=site.type==='hall'||site.type==='factory'?29:site.floors>6?23:13
    // Select an oblique view across the road, looking at the actual facade.
    pos=surveyFacade(graph,site,e,side,reach)||pos
    e=pos.e;t=pos.t
    const v=pavement(e,t,side)
    if((site.x-v.x)*e.dx+(site.z-v.z)*e.dz<0){
      e=e.back;side=-side;t=e.length-t
    }
    yaw=heading(mix(site.door[0],site.x,.56)-v.x,mix(site.door[1],site.z,.56)-v.z)
    const aim=site.type==='hall'?10.8:site.type==='factory'?6:2.3+(site.floors||2)*1.35
    pitch=clamp(Math.atan2((site.y||0)+aim-v.y,dist(v,site)),-.24,.64)
  }
  return {graph,e,t,side,link:null,yaw,pitch,bend:0,odometer:0,finished:false,site:site?.id||0}
}
function onward(e){
  return e.to.paths.filter(q=>q!==e.back).sort((a,b)=>Number(b.p===e.p)-Number(a.p===e.p)||Math.abs(turn(e,a))-Math.abs(turn(e,b))||a.p.id-b.p.id)
}
export function upcoming(w){
  let e=w.link?w.link.b:w.e
  let left=w.link?w.link.length-w.link.t+e.end-e.start:e.end-w.t
  for(let i=0;i<64;i++){
    const next=onward(e)
    if(next.length!==1||turn(e,next[0])||next[0].p!==e.p){
      const choices=next.map(q=>({bend:turn(e,q),name:q.p.name,id:q.p.id}))
      return {left,choices,selected:choices.find(q=>q.bend===w.bend)||choices[0]}
    }
    e=next[0];left+=e.end-e.start
  }
  return {left,choices:[],selected:null}
}
export function walkingPose(w){
  const v=w.link?across(w.link):pavement(w.e,w.t,w.side)
  const x=Math.sin(w.yaw)*Math.cos(w.pitch),z=-Math.cos(w.yaw)*Math.cos(w.pitch)
  return {eye:[v.x,v.y,v.z],target:[v.x+x*15,v.y+Math.sin(w.pitch)*15,v.z+z*15]}
}
function bearing(w){
  if(!w.link)return direction(w.e)
  const c=w.link
  return direction(c.a)+smooth(c.t/Math.max(.001,c.length))*delta(direction(c.b),direction(c.a))
}
export function alignWalk(w){
  w.yaw=bearing(w)
  w.pitch=.02
}
function invert(w){
  if(w.link){
    const c=w.link
    w.link=crossing(c.b.back,c.a.back,-w.side)
    w.link.t=Math.max(0,w.link.length-c.t)
    w.e=w.link.a;w.t=w.e.end
  }else{
    w.e=w.e.back;w.t=w.e.length-w.t
  }
  w.side=-w.side
}
export function turnAround(w){
  invert(w);w.bend=0;w.finished=false
  alignWalk(w)
}
export function advanceWalk(w,distance){
  if(!distance)return 0
  const reverse=distance<0,old=bearing(w)
  if(reverse)invert(w)
  let left=Math.abs(distance)
  w.finished=false
  for(let j=0;j<1024&&left>1e-6;j++){
    if(w.link){
      const c=w.link,d=Math.min(left,Math.max(0,c.length-c.t))
      left-=d;c.t+=d
      if(c.t+1e-6>=c.length){w.e=c.b;w.t=w.e.start;w.link=null}
    }else{
      const e=w.e,d=Math.min(left,Math.max(0,e.end-w.t))
      left-=d;w.t+=d
      if(w.t+1e-6<e.end)break
      const options=onward(e)
      if(!options.length){w.finished=true;break}
      const next=options.find(q=>turn(e,q)===w.bend)||options[0]
      if(options.length>1||turn(e,next)||e.p!==next.p)w.bend=0
      w.link=crossing(e,next,w.side)
    }
  }
  if(reverse)invert(w)
  w.yaw+=delta(bearing(w),old)
  const moved=Math.abs(distance)-left
  w.odometer+=moved
  return moved
}
export function closestDoor(w){
  const [x,,z]=walkingPose(w).eye
  let near=36,best
  for(const p of w.graph.places){
    const d=Math.hypot(x-p.walk[0],z-p.walk[1])
    if(d<near){near=d;best=p}
  }
  return best
}
