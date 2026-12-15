// Crew movements inside the yard are visual interpolation only. The
// external leg starts at the real manifest's departure and ends at its due
// minute. No second route, payroll, fare or load is added by the renderer.
import {dayStart,clamp} from '../sim/common.mjs'
import {returnMinutes} from '../sim/outbound.mjs'

export function platformOf(hub,run){
  return hub.runs.indexOf(run)%2+1
}
export function bayPose(p,bay,progress=0){
  const ry=p.turn*Math.PI*.5,cos=Math.cos(ry),sin=Math.sin(ry)
  const setback=p.walk?Math.hypot(p.walk[0]-p.door[0],p.walk[1]-p.door[1]):7
  // Keep the front axle and bumper inside the driveway at the boundary.
  const x=bay===1?12.782:22.329,z=7.974+progress*(4.58+setback)
  const foot=clamp((z-13.16)/5.59,0,1)
  return {x:p.x+x*cos+z*sin,y:p.y+.258-.063*foot,z:p.z-x*sin+z*cos,ry,s:1}
}
const ease=t=>{const u=clamp(t,0,1);return u*u*(3-2*u)}
export function yardVehicles(s,p,time,show){
  if(!p.upgrade||!p.on||p.closedUntil>s.now)return
  const d=s.outbound?.days.at(-1)
  if(!d?.work||d.at!==dayStart(s.now))return
  const hub=s.outbound.hubs.find(h=>h.id===p.id)
  if(!hub)return
  let first=0,occupancy=0
  for(const [i,r] of hub.runs.entries()){
    if(!r.booked)continue
    const lane=i%2,mask=1<<lane
    const early=(first&mask)===0
    first|=mask
    if(occupancy&mask)continue
    const t=time-r.at
    let progress=0
    if(!r.departed){
      if(!early&&t< -5.8)continue
      if(!early)progress=1-ease((t+5.8)/1.45)
    }else if(t<1.35)progress=ease(t/1.35)
    else{
      const arriving=t-returnMinutes
      if(!r.boarded||arriving< -1.35||arriving>=3.75)continue
      if(arriving<0)progress=1-ease((arriving+1.35)/1.35)
      else if(arriving>2.4)progress=ease((arriving-2.4)/1.35)
    }
    show(bayPose(p,lane+1,progress),r,lane+1)
    occupancy|=mask
  }
}
