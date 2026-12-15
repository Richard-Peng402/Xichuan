// Read-only tracking. The selected person and camera are intentionally not
// city state. Position comes from the actual assigned run or directed street
// sections. Looking at a stop must never create a passenger or reserve a seat.
import {clamp,clock,person,project,household} from '../sim/common.mjs'
import {usedSections,modeNames} from '../sim/traffic.mjs'
import {ferryEnds,rampHeight} from '../models/crossings.mjs'
import {localAxis} from '../models/streets.mjs'
import {graph} from '../sim/network.mjs'
import {displayVehicle,locateVehicle} from './mobility.mjs'

const directed=new WeakMap()
function along(s,step,time){
  let track=directed.get(step)
  if(!track){
    const paths=usedSections(s,step),points=[],links=[]
    let length=0
    for(const p of paths){
      for(let i=1;i<p.points.length;i++){
        const a=p.points[i-1],b=p.points[i]
        if(!points.length)points.push([...a,0])
        length+=Math.hypot(b[0]-a[0],b[1]-a[1])
        points.push([...b,length]);links.push(p.id)
      }
    }
    if(points.length<2)return null
    for(const p of points)p[3]=step.at+(step.arrive-step.at)*p[3]/Math.max(.001,length)
    track={points,links,mode:step.mode,start:step.at,end:step.arrive}
    directed.set(step,track)
  }
  return locateVehicle(s,track,time)
}

function building(s,a){
  const p=a.outsideUntil?project(s,a.regional.hub):project(s,a.location)||project(s,household(s,a.family)?.home)
  if(!p)return null
  const height=p.points?1:p.type==='hall'?28:p.type==='factory'?14:Math.max(6,(p.floors||1)*(p.type==='office'?3.8:3.15)+2.8)
  return {x:p.x,y:p.y+height,z:p.z,aim:p.y+height*.36,label:p.name}
}

function waitPosition(s,run,t,time,stop){
  const g=graph(s),e=g.links.get(run.part.keys[t.ride.from])
  if(!e)return stop
  const a=g.nodes.get(e.from).pos,b=e.pos
  const {pt,len,height}=localAxis(a,b)
  let side,dist,y
  if(e.type==='rail'){
    const p=project(s,e.pid)
    if(p.underground){
      const [x,z,y]=p.portals[e.first]
      return {x,z,y:y+2}
    }
    const u=clamp((time-t.waiting)/Math.max(1,t.ride.ready-t.waiting),0,1)
    side=-5.444;dist=10+u*18;y=a[2]+.44+Math.min(1,u*2)*(p.deck+1.41-a[2])
  }else if(e.type==='ferry'){
    const p=project(s,e.pid),ends=ferryEnds(p)
    const end=e.first?p.length-ends[1]:ends[0]
    const u=clamp((time-t.waiting)/Math.max(1,t.ride.ready-t.waiting),0,1)
    side=-4.8-4.379*clamp(u*1.15,0,1);dist=Math.max(1,end-3.8)*u;y=rampHeight(p,e.first,dist)+.36
  }else{
    side=e.type==='avenue'?-7.7:-4.9;dist=Math.min(len*.52,10.1);y=height(dist)+.42
  }
  const [x,,z]=pt(side,dist,y)
  return {x,y,z}
}

export function followPosition(s,id,time=s.now){
  const a=person(s,id)
  if(!a?.alive||!a.local)return null
  const ticket=s.traffic.trips[a.trip],base=building(s,a)
  const t=ticket?.convoy?s.traffic.trips[ticket.convoy]:ticket
  if(!t)return base&&{...base,caption:a.outsideUntil?'市外工作 · 返程站 '+base.label:base.label,moving:false}
  const label=ticket.convoy?'企业班车':''
  const run=s.traffic.runs[t.run]
  const dest=project(s,t.to)?.name||'目的地'
  const step=t.steps.at(-1)
  const boarding=run?.label||modeNames[t.mode]
  const pos=graph(s).nodes.get(t.node)?.pos
  const stop=pos?{x:pos[0],y:pos[2]+.35,z:pos[1]}:base
  if(run&&stop){
    const schedule=run.times?.[t.ride?.from]??run.at
    return {...(t.ride?waitPosition(s,run,t,time,stop):stop),caption:(t.denied?'满载改候 · ':'等候 ')+boarding+' '+clock(schedule),moving:false,trip:ticket.id,waiting:true}
  }
  if(step?.arrive&&step.arrive>time&&!step.denied){
    const v=s.traffic.vehicles.findLast(v=>v.end>time&&v.start<=time&&
      (step.run?v.run===step.run:!v.run&&v.passenger===t.id))
    const loc=v?displayVehicle(s,v,time):along(s,step,time)
    if(loc&&step.mode==='rail'){
      const p=project(s,step.via?.[0])
      if(p?.underground)loc.y=Math.max(...p.points.map(a=>a[2]))+.7
    }
    if(loc)return {...loc,caption:(step.line||label||modeNames[step.mode]||'在途')+' → '+dest,moving:true,trip:ticket.id}
  }
  return stop&&{...stop,caption:(step?'接驳':'出发')+' → '+dest,trip:ticket.id,moving:false}
}
