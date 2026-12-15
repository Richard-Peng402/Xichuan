import {appendStreets} from './streets.mjs'
import {nodeKey} from '../sim/land.mjs'
import {catalog} from '../sim/defs.mjs'

// A small flat site at the game's normal 20 m survey pitch. This goes
// through the real junction, signal, shelter and planting code.
export function roadStudy(type,priority=false,low=false){
  const out=[]
  function street(id,type,span,cross,busPriority){
    const points=[]
    for(let i=-span;i<=span;i++)points.push(cross?[0,i*20,0]:[i*20,0,0])
    return {id,type,name:catalog[type].name,status:'open',busPriority,points,
      x:points[0][0],z:points[0][1],endX:points.at(-1)[0],endZ:points.at(-1)[1]}
  }
  const stops=new Set([-1,1].map(t=>nodeKey(t*20,0)+'>'+nodeKey(t*40,0)))
  appendStreets(out,[street(1,type,3,false,priority),street(2,'road',2,true,false)],low,'city',stops)
  return out
}
