import {busMap} from '../sim/transit.mjs'
import {graph} from '../sim/network.mjs'
import {stopSites} from './streets.mjs'

// The keys are actual directed road sections. Signs appear on the boarding
// side, independently of whether a vehicle happens to be present this minute.
export function serviceStops(s){
  const at=new Map(),table=busMap(s),g=graph(s)
  if(!table.lines.length)return at
  const clear=stopSites(s.projects)
  for(const {directions} of table.lines)for(const service of directions){
    const candidate=[],space=[]
    let length=0
    for(let i=0;i<service.keys.length;i++){
      const key=service.nodes[i],node=g.nodes.get(key),link=g.links.get(service.keys[i])
      const sites=table.sites.get(key)||[]
      const dock=node.next.some(e=>e.type==='ferry'||e.type==='rail')
      const weight=sites.reduce((n,j)=>Math.max(n,({care:3,residence:6,school:5,clinic:5,station:2,depot:2,factory:5,shop:3,hall:4})[s.projects[j-1].type]||1),dock?5:node.junction?3:!i?.5:0)
      if(clear.has(link.key))space.push({key:link.key,length})
      if(weight&&link.type!=='bridge')candidate.push({key:link.key,length,weight})
      length+=link.length
    }
    const chosen=[]
    for(const c of candidate.sort((a,b)=>b.weight-a.weight)){
      // A depot may take an entire kerb. Stay on this directed line and
      // look one or two survey sections ahead/behind for a clear boarding bay.
      let best,delta=41
      for(const slot of space){
        const d=Math.abs(slot.length-c.length)
        if(d<delta){best=slot;delta=d}
      }
      if(!best||chosen.some(pos=>Math.abs(best.length-pos)<55))continue
      chosen.push(best.length);at.set(best.key,service.label)
    }
  }
  return at
}
