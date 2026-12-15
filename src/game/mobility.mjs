import {tickSignals} from './signalDisplay.mjs'
import {roadSpace} from '../models/trafficSpace.mjs'
import {dockVehicle} from '../models/loadingDock.mjs'
import {yardVehicles} from '../models/coachYard.mjs'
import {makeWakes} from './wakes.mjs'
import {deckPlaces,ferryBow} from '../models/ferry.mjs'
import {trainPose} from '../models/railway.mjs'
import {railway} from '../sim/rail.mjs'
import {nodeKey,junctions,streetHeight} from '../sim/land.mjs'
import {catalog} from '../sim/defs.mjs'
import {clamp,project} from '../sim/common.mjs'
import {vehicleGeometry} from '../models/vehicles.mjs'
import {entry,pose} from '../models/parcels.mjs'
import {bridgeDeck,ferryEnds,vesselPose} from '../models/crossings.mjs'
import {localAxis} from '../models/streets.mjs'

// The renderer interpolates the route already reserved by the simulation.
// It has no pathfinding, random draws, or effects on queues or fare collection.
// Clearance at curves is determined by lane offsets, not by a change of
// heading at a single point. Hermite tangents meet the straight approaches.
const paths=new WeakMap(),physical=new WeakMap()
function shape(s,v){
  let path=paths.get(v)
  if(path)return path
  let data=physical.get(s)
  if(!data||data.id!==s.visualVersion){
    data={id:s.visualVersion,nodes:junctions(s.projects.filter(p=>p.points&&p.status==='open'))}
    physical.set(s,data)
  }
  const radius=p=>data.nodes.get(nodeKey(...p))?.radius||0
  path=[]
  for(let i=1;i<v.points.length;i++){
    const a=v.points[i-1],b=v.points[i],p=project(s,v.links[i-1])
    const axis=localAxis(a,b),{len}=axis
    const lane=v.mode==='walk'?(p?.type==='avenue'?-8.05:-5.07):p?.type==='avenue'&&['bus','truck','coach'].includes(v.mode)?-4.927:-1.765
    const l=radius(a),u=len-radius(b)
    const forward=a[0]===p?.x&&a[1]===p?.z
    const height=p?.type==='bridge'?d=>bridgeDeck(p,forward?d:len-d):d=>streetHeight(a,b,l,u,d)
    const at=d=>axis.pt(lane,d,height(d)+.061)
    path.push({...axis,a,b,l,u,at,lane,height})
  }
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i]
    if(Math.abs(a.r-b.r)<.001&&a.lane===b.lane)continue
    const l=Math.min(a.len*.466,9.23),r=Math.min(b.len*.466,9.23)
    const p=a.at(a.len-l),q=b.at(r)
    const d=Math.hypot(q[0]-p[0],q[2]-p[2])
    const h=Math.min(.553*d,(l+r)*.56)
    const turn={l,r,p,q,u:[a.sin*h,a.cos*h],v:[b.sin*h,b.cos*h]}
    a.after=turn;b.before=turn
  }
  paths.set(v,path)
  return path
}
function turnPose(turn,t){
  const {p,q,u,v}=turn
  const x=(i,j)=>{
    const a=p[i]+u[j],b=q[i]-v[j],f=1-t
    const pos=p[i]*f**3+3*a*f*f*t+3*b*f*t*t+q[i]*t**3
    return [pos,3*(f*f*u[j]+2*f*t*(b-a)+t*t*v[j])]
  }
  const [a,dx]=x(0,0),[c,dz]=x(2,1)
  const y=p[1]+(q[1]-p[1])*t
  const spot=pose(a,y,c,Math.atan2(dx,dz))
  spot.rx=-Math.atan2(q[1]-p[1],Math.hypot(dx,dz))
  return spot
}
export function locateVehicle(s,v,t){
  if(v.mode==='ferry'||railway(v.mode)){
    const p=project(s,v.links[0])
    if(!p)return
    const f=clamp((t-v.start)/(v.end-v.start),0,1)
    const forward=p.x===v.points[0][0]&&p.z===v.points[0][1]
    return railway(v.mode)?trainPose(p,f,forward):vesselPose(p,forward?f:1-f,v.lane||(forward?-1:1))
  }
  return alongRoad(s,v,t)
}
function alongRoad(s,v,t,behind=0){
  let i=1
  while(i<v.points.length-1&&v.points[i][3]<t)i++
  const path=shape(s,v)
  let e=path[--i]
  if(!e)return
  const hold=v.holds?.[i]
  let f=(t-e.a[3])/Math.max(.0001,e.b[3]-e.a[3])
  if(hold){
    const [start,end,stop]=hold
    f=t<=start?stop*(t-e.a[3])/Math.max(.0001,start-e.a[3]):
      t<=end?stop:stop+(1-stop)*(t-end)/Math.max(.0001,e.b[3]-end)
  }
  let d=clamp(f,0,1)*e.len-behind
  while(d<0&&i>0){e=path[--i];d+=e.len}
  if(d<0)return
  const {len,at,r,before,after}=e
  if(before&&d<before.r)return turnPose(before,(before.l+d)/(before.l+before.r))
  if(after&&d>len-after.l)return turnPose(after,(after.l+d-len)/(after.l+after.r))
  const spot=pose(...at(d),r)
  const l=clamp(d-1,0,len),u=clamp(d+1,0,len)
  spot.rx=-Math.atan2(e.height(u)-e.height(l),u-l)
  return spot
}

// Multiple travellers can be dispatched at the very same minute. Build
// short visual queues on their real routes. Never move a car onto the
// opposite carriageway or past either end of its trip. Frame caches are
// outside the simulation and shared by live traffic and the follow camera.
const roadFrames=new WeakMap()
function roadFrame(s,time){
  const list=s.traffic.vehicles,prior=roadFrames.get(s)
  if(prior&&prior.time===time&&prior.tick===s.now&&prior.version===s.visualVersion&&
    prior.list===list&&prior.count===list.length&&prior.serial===s.traffic.vehicle)return prior.placements
  const placements=new Map(),place=roadSpace()
  for(let pass=0;pass<2;pass++)for(const v of list){
    if(v.end<=time||v.start>time||v.mode==='ferry'||railway(v.mode))continue
    if(Number(v.mode==='car'||v.mode==='taxi')!==pass)continue
    const limit=Math.min(20,(v.end-time)*120)
    for(let gap=0;gap<=limit;gap+=1.25){
      const point=alongRoad(s,v,time,gap)
      if(!point)break
      if(place(v.mode,point)){placements.set(v,point);break}
    }
  }
  roadFrames.set(s,{time,tick:s.now,version:s.visualVersion,list,count:list.length,serial:s.traffic.vehicle,placements})
  return placements
}
export function displayVehicle(s,v,time){
  return roadFrame(s,time).get(v)||locateVehicle(s,v,time)
}

export function visitTraffic(s,time,show,wakes=null){
  const boats=new Map(),parked=new Map()
  for(const [v,at] of roadFrame(s,time))show(v.mode,v.mode==='car'?v.id%6:0,at,0,v)
  for(const v of s.traffic.vehicles){
    if(v.mode!=='ferry'&&!railway(v.mode)||project(s,v.links[0])?.underground)continue
    if(v.end<=time||v.start>time){
      if(v.end<=time)parked.set(v.links[0],v)
      continue
    }
    const position=locateVehicle(s,v,time)
    const span=v.links[0]
    if(!boats.has(span))boats.set(span,[])
    boats.get(span).push(v)
    if(v.mode==='ferry'&&position&&v.deck?.length){
      const sin=Math.sin(position.ry),cos=Math.cos(position.ry)
      const reverse=!!(v.points[0][0]!==project(s,v.links[0]).x||v.points[0][1]!==project(s,v.links[0]).z)
      for(const {kind,x,y,z} of deckPlaces(v.deck)){
        show(kind,kind==='car'?((v.id+Math.floor(z)+12)%6):0,
          pose(position.x+x*cos+z*sin,position.y+y,position.z-x*sin+z*cos,position.ry+(reverse?Math.PI:0)),v.links[0])
      }
    }
    show(v.mode,v.mode==='railCargo'?v.load:0,position,span,v)
  }
  for(const p of s.projects){
    if(p.status!=='open')continue
    if(p.type==='depot'){
      show('truck',0,dockVehicle(s,p,time),p.id)
      yardVehicles(s,p,time,where=>show('liner',0,where,p.id))
      continue
    }
    const active=boats.get(p.id)
    if(p.type==='rail'){
      if(p.underground||active)continue
      const last=parked.get(p.id)
      const f=!last||last.points[0][0]!==p.x||last.points[0][1]!==p.z
      if(p.on||last)show('rail',0,trainPose(p,0,f),p.id)
      continue
    }
    if(p.type!=='ferry')continue
    if(active){
      const [a,b]=ferryEnds(p),length=b-a-2*ferryBow
      for(const v of active){
        const f=(time-v.start)/(v.end-v.start)
        wakes?.add(locateVehicle(s,v,time),f,length,p.x===v.points[0][0]&&p.z===v.points[0][1])
      }
    }
    if(active?.length===1){
      const v=active[0],f=clamp((time-v.start)/(v.end-v.start),0,1)
      const forward=p.x===v.points[0][0]&&p.z===v.points[0][1]
      const loc=vesselPose(p,forward?1-f:f,-(v.lane||(forward?-1:1)))
      show('ferry',0,loc,p.id)
      const [a,b]=ferryEnds(p)
      wakes?.add(loc,f,b-a-2*ferryBow,!forward)
    }else if(!active){
      const last=p.sailing?.lane||1
      show('ferry',0,vesselPose(p,0,-last),p.id)
      show('ferry',0,vesselPose(p,1,last),p.id)
    }
  }
}

export function makeTraffic(T,view){
  const groups=new Map(),wakes=makeWakes(T,view)
  const rotation=new T.Euler(0,0,0,'YXZ'),matrix=new T.Matrix4()
  function clear(){
    view.removeZone('moving');groups.clear();wakes.begin()
  }
  function fleet(key,kind,skin,max){
    if(!groups.has(key)){
      const base=entry(vehicleGeometry(kind,skin),'cars',pose(),0,'moving')
      base.poses=Array.from({length:max},()=>pose())
      const [obj]=view.append([base])
      obj.userData.moving=true;obj.frustumCulled=false;obj.castShadow=false
      obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
      obj.count=0
      groups.set(key,obj)
    }
    return groups.get(key)
  }
  function show(kind,skin,loc,id){
    if(!loc)return
    const limit=kind==='ferry'?60:130
    const obj=fleet(kind+skin,kind,skin,limit)
    if(obj.count>=limit)return
    rotation.set(loc.rx||0,loc.ry,0,'YXZ')
    matrix.makeRotationFromEuler(rotation)
    matrix.setPosition(loc.x,loc.y,loc.z)
    obj.userData.ids[obj.count]=id
    obj.setMatrixAt(obj.count++,matrix)
  }
  function render(s,time){
    tickSignals(view,s,time)
    wakes.begin()
    for(const obj of groups.values())obj.count=0
    visitTraffic(s,time,show,wakes)
    wakes.flush()
    for(const obj of groups.values()){
      obj.visible=obj.count>0
      if(!obj.visible)continue
      obj.instanceMatrix.needsUpdate=true
      obj.boundingSphere=null
    }
  }
  return {clear,render}
}
