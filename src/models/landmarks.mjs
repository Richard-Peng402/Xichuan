import {grounds} from './landmarkSite.mjs'
import {easternLandmark} from './landmarkEast.mjs'
import {europeanLandmark} from './landmarkEurope.mjs'
import {retroLandmark} from './landmarkRetro.mjs'
import {gothicLandmark} from './landmarkGothic.mjs'

const build=[easternLandmark,europeanLandmark,retroLandmark,gothicLandmark,easternLandmark]
// Groundwork, hall gardens and the optional forum belong to the parcel.
// A change of occupancy never removes the landmark's architectural fabric.
export function landmarkBuilding(k,e,low,upgrade,vacant){
  if(!build[e.theme]||!Number.isInteger(e.serial)||e.serial<51||e.serial>60)throw Error('无效的地标编号')
  build[e.theme](grounds(k,e,low))
}
