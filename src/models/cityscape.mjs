import {dockVehicle} from './loadingDock.mjs'
import {yardVehicles} from './coachYard.mjs'
import {streetClosure} from './closures.mjs'
import {appendRail,trainPose} from './railway.mjs'
import {storageSnapshot,storedGoods} from './stockyard.mjs'
import {serviceStops} from './stops.mjs'
import {riparian} from './banks.mjs'
import {kit} from '../mesh.mjs'
import {preset} from '../presets.mjs'
import {appendLot,entry,pose} from './parcels.mjs'
import {streetChunks,footway,roadSampling} from './streets.mjs'
import {appendCrossings,vesselPose} from './crossings.mjs'
import {vehicleGeometry} from './vehicles.mjs'
import {appendWorks} from './worksites.mjs'
import {preparedLandscape,occupied} from './earth.mjs'
import {catalog} from '../sim/defs.mjs'

export function district(...args){
  const work=districtChunks(...args)
  let step
  do step=work.next();while(!step.done)
  return step.value
}
// Browser loading can yield between road sections and distinct buildings.
// Offline model generation drains the very same sequence without yielding.
export function* districtChunks(projects,low=false,zone='city',world=null,lowLots=low){
  const entries=[]
  const nodes=yield* streetChunks(entries,projects,low,zone,world?serviceStops(world):null)
  appendCrossings(entries,projects,nodes,low,zone)
  for(const p of projects)if(p.status==='open'&&p.closedUntil)streetClosure(entries,p,nodes,low,zone)
  let walks=0,i=0
  const links=kit('Doorways and driveways'),sections=roadSampling(projects,nodes)
  for(const p of projects){
    if(p.status==='building'){
      appendWorks(entries,p,low,zone)
      if(p.walk&&p.progress>0&&footway(links,p,sections))walks++
    }
    else if(p.status==='open'&&p.type==='rail')appendRail(entries,p,low,zone)
    else if(p.status==='open'&&!p.points){
      appendLot(entries,p,lowLots,zone)
      if(p.walk&&footway(links,p,sections))walks++
    }
    yield .3+.7*++i/projects.length
  }
  if(walks)entries.push(entry(links.finish(),'public',pose(),0,zone))
  return entries
}
export function fullCity(s,low=false,traffic=null){
  const scene=preparedLandscape(riparian(preset(s.map),s.map),s.projects)
  scene.push(...district(s.projects,low,'city',s),...storedGoods(storageSnapshot(s),low))
  if(traffic)return scene.concat(traffic)
  for(const p of s.projects)if(p.type==='ferry'&&p.status==='open'){
    for(const lane of [-1,1])scene.push(entry(vehicleGeometry('ferry'),'cars',vesselPose(p,lane<0?.37:.63,lane),p.id))
  }
  for(const p of s.projects)if(p.type==='depot'&&p.status==='open'){
    yardVehicles(s,p,s.now,where=>scene.push(entry(vehicleGeometry('liner'),'cars',where,p.id)))
    const loc=dockVehicle(s,p,s.now)
    if(loc)scene.push(entry(vehicleGeometry('truck'),'cars',loc,p.id))
  }
  for(const p of s.projects)if(p.type==='rail'&&!p.underground&&p.status==='open')scene.push(entry(vehicleGeometry('rail'),'cars',trainPose(p,.41),p.id))
  return scene
}
