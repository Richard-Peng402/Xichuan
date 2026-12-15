import {studio} from './eastDetail.mjs'
import {residenceLot,shopLot,flats} from './eastStreet.mjs'
import {eastPublic} from './eastPublic.mjs'
import {eastUtility} from './eastUtility.mjs'
import {eastModern} from './eastModern.mjs'

// Both East Asian catalogues share the same schedule of uses. Their
// serial number fixes the parcel plan and the local construction details.
export function eastBuilding(k,e,low=false,upgrade=false,vacant=false){
  const a=studio(k,e,low,upgrade,vacant)
  if(e.group===5)return eastModern(a)
  if(e.type==='villa')return residenceLot(a)
  if(e.type==='shop')return shopLot(a)
  if(e.type==='residence')return flats(a)
  if(['school','clinic','care'].includes(e.type))return eastPublic(a)
  return eastUtility(a)
}
