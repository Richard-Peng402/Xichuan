// Same local datum, ramp and rostrum as the live parcel mesh.
import {clamp} from '../sim/common.mjs'
import {atLot} from '../models/parcels.mjs'
import {front,east} from '../models/forum.mjs'

export const pointNames=['入口','过道','旁听席','讲台']
const entrance=9.55,stop=-1.54
export function forumStart(hall){
  const w={e:{p:hall},site:hall.id,odometer:0}
  forumPoint(w,0)
  return w
}
export function forumPoint(w,point){
  w.point=(point+4)%4
  w.fixed=w.point>=2
  w.z=[entrance,4.62,2.474,-3.597][w.point]
  w.direction=w.point===3?-1:1
  w.finished=false
  alignForum(w)
}
export function alignForum(w){
  w.yaw=-w.e.p.turn*Math.PI/2+(w.direction<0?Math.PI:0)+(w.point===2?.254:0)
  w.pitch=w.point===3?-.161:w.point===2?.109:w.point===0?.214:w.direction===1?-.025:0
}
export function reverseForum(w){
  w.direction=-w.direction
  w.finished=false
  alignForum(w)
}
export function walkAisle(w,distance){
  if(w.fixed)forumPoint(w,1)
  const prior=w.z
  w.z=clamp(w.z-w.direction*distance,stop,entrance)
  w.odometer+=Math.abs(prior-w.z)
  w.point=w.z>5.45?0:1
  w.finished=w.direction===1?w.z<=stop:w.z>=entrance
}
export function forumPose(w){
  const z=w.z
  const ground=w.point===3?.297:.11*clamp((6.757-z)/1.651,0,1)
  const height=w.point===2?1.245:1.66
  const v=atLot(w.e.p,east+(w.point===2?-1.47:0),.195+ground+height,front+z)
  const x=Math.sin(w.yaw)*Math.cos(w.pitch),dz=-Math.cos(w.yaw)*Math.cos(w.pitch)
  return {eye:[v.x,v.y,v.z],target:[v.x+15*x,v.y+15*Math.sin(w.pitch),v.z+15*dz]}
}
