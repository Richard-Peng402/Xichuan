// Only recolour the Blender-profiled lens vertices. No new objects, timers,
// light sources or full road rebuilds at an amber or red phase.
import {phaseAt,phasePlan} from '../sim/phase.mjs'
const lamps=[[255,22,6],[255,134,3],[8,221,89],[6,12,14]]
export function tickSignals(view,s,time){
  if(!s.traffic.streets)return
  for(const obj of view.layers.roads?.children||[]){
    const data=obj.userData
    if(!data.signals||data.zone!=='city')continue
    const color=obj.geometry.attributes.color
    let first=Infinity,last=0
    for(const arm of data.signals){
      const aspect=phaseAt(phasePlan(s,arm.key),arm.east,time*60).aspect
      if(aspect===arm.last)continue
      arm.last=aspect
      for(let i=0;i<arm.ranges.length;i++){
        const [start,end]=arm.ranges[i],rgb=lamps[aspect===i?i:3]
        for(let q=start;q<end;q+=4)color.array.set(rgb,q)
        first=Math.min(first,start);last=Math.max(last,end)
      }
    }
    if(last){
      // Out-of-view junctions can change many times before a GPU upload.
      for(const r of color.updateRanges){first=Math.min(first,r.start);last=Math.max(last,r.start+r.count)}
      color.clearUpdateRanges()
      color.addUpdateRange(first,last-first)
      color.needsUpdate=true
    }
  }
}
