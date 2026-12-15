import {distribute} from '../sim/network.mjs'
import {apply} from '../sim/engine.mjs'
import {newCity} from '../sim/world.mjs'
import {layouts,areas} from '../sim/plans.mjs'

// Build an isolated reference layout. Never modify a running game.
export function surveyed(map='delta'){
  const s=newCity({map}),plan=layouts[map]
  for(const spec of [...plan.lines,...plan.lots,plan.bridge,...plan.future,plan.rail,...areas(map).flatMap(a=>a.sites)]){
    if(!spec||spec.type==='zone')continue
    const p=apply(s,{kind:'plan',spec})
    p.status='open';p.progress=1
  }
  distribute(s)
  return s
}
