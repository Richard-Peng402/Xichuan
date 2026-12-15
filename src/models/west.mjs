// Continental, vintage and Gothic editions share courses and porch geometry,
// with separate massing, details and working yards for the eighteen lineages.
import {westHouse} from './westHouse.mjs'
import {westServices} from './westServices.mjs'
import {westTower} from './westTower.mjs'
import {workshop} from './westShape.mjs'

export function westBuilding(k,e,low=false,upgrade=false,vacant=false){
  const a=workshop(k,e,low,upgrade,vacant)
  if(e.group===5)westTower(a)
  else if(e.variant===7)westServices(a)
  else westHouse(a)
}
