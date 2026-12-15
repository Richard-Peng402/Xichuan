import {building} from '../models/parcels.mjs'
import {nextTask} from '../sim/archive.mjs'
import {refreshBoards} from '../models/departureBoard.mjs'
import {skyAt,seasonAt} from './sky.mjs'
import {rainField} from './rain.mjs'
import {tickClocks} from './clocks.mjs'
import {storageSnapshot,storedGoods} from '../models/stockyard.mjs'
import {riparian} from '../models/banks.mjs'
import {createStage} from '../stage.mjs'
import {city} from '../city.mjs'
import {preset,presetHeight} from '../presets.mjs'
import {regions} from '../mapPicker.mjs'
import {layouts} from '../sim/plans.mjs'
import {catalog,border} from '../sim/defs.mjs'
import {snap,nodeKey,inside,distance,frontage,street,quote,suggestSite,skeleton} from '../sim/land.mjs'
import {day,clamp,alive,project} from '../sim/common.mjs'
import {preparedLandscape,sampleGrid,occupied} from '../models/earth.mjs'
import {district,districtChunks} from '../models/cityscape.mjs'
import {denseLots,installDense} from '../models/density.mjs'
import {makeOverlays} from './overlays.mjs'
import {makeGroves} from './groves.mjs'
import {makeNight} from './night.mjs'
import {makeTraffic,locateVehicle} from './mobility.mjs'

// Allow for stepped roofs, lanterns and parapets when fitting parcels in
// portrait views. Survey previews use the same bounds as the finished lot.
const heights=new Map()
export function roofHeight(p){
  if(p.edition||p.response){
    const key=p.response&&!p.edition?p.response+Number(!!p.upgrade):(p.edition*32+p.floors)*2+Number(!!p.upgrade)
    if(!heights.has(key)){
      const [g]=building(p.type,0,p.floors,true,!!p.upgrade,'',0,false,p.edition,p.response)
      let height=0
      for(let j=1;j<g.p.length;j+=3)height=Math.max(height,g.p[j])
      heights.set(key,height+1)
    }
    return heights.get(key)
  }
  const n=p.floors||catalog[p.type]?.levels?.[2]||1,i=p.style||0
  if(p.type==='office')return [n*3.7+8.25,n*3.687+11.45,n*3.728+5.4][i]
  if(p.type==='residence')return [n*3.08+3.32,n*3.15+5.31,n*3.16+4.87][i]
  if(p.type==='villa')return n*3.15+[3.67,4.59,5.72][i]
  if(p.type==='shop')return i===2?n*3.31+2.06:n*3.15+(i?4.04:3.25)
  return ({hall:31,factory:25,clinic:p.upgrade?17.5:14,school:20.2,care:11,station:14.3,safety:16,water:15,park:6})[p.type]||13
}
export function viewport(T,OrbitControls,handler,quality='standard'){
  let mode='start',s=null,current='',base=null,land=null,version=-1,earthKey='',far=false
  const terrain=(x,z)=>land?sampleGrid(land,x,z):0
  const view=createStage(T,OrbitControls,{
    ratio:quality==='high'?1.65:quality==='low'?1:1.33,shadows:quality==='low'?2048:4096,samples:quality==='low'?0:4,
    terrainAt:(_,x,z)=>terrain(x,z)
  })
  const {V,ren,scene,camera,controls,canvas}=view
  camera.layers.enable(2)
  const overlays=makeOverlays(T,view,terrain),traffic=makeTraffic(T,view),night=makeNight(T,view),groves=makeGroves(T,view,quality)
  const weather=rainField(T,view,quality)
  const caster=new T.Raycaster(),cursor=new T.Vector2(),temp=V()
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let waveAt=0,pending=true,flight=null,active=false,click=null,tool=null,anchor=null,locked=false,type='',design={},lastSpec=null,sk=null
  let analysis='',rainTest=46,selected=0,scheme=null,itinerary=null,hidden=new Set(),sun='day',lightMode='day',viewportOffset=0,seenAt=-1
  let lightToken='',seasonToken=-1,brightness=0,rollover=false,viewportHeight=0,stockKey='',stockAt=-1
  let inspection=null,updateLots=null
  const redraw=()=>{pending=true}
  const dist=()=>camera.position.distanceTo(controls.target)
  canvas.setAttribute('aria-label','三维城市地图')
  canvas.setAttribute('tabindex','0')
  canvas.dataset.role='map'
  controls.minDistance=7;controls.maxDistance=1900;controls.maxPolarAngle=Math.PI*.466
  controls.zoomToCursor=true
  controls.addEventListener('start',()=>{active=true;flight=null;redraw()})
  controls.addEventListener('end',()=>{active=false;redraw()})
  controls.addEventListener('change',redraw)
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();handler({kind:'contextLost'})})
  canvas.addEventListener('webglcontextrestored',()=>{view.updateShadow();redraw();handler({kind:'restored'})})
  function framing(offset=0,top=0){
    if(!offset&&!top)camera.clearViewOffset()
    else camera.setViewOffset(innerWidth,innerHeight,offset,top,innerWidth,innerHeight)
    camera.updateProjectionMatrix();redraw()
  }
  // Inspection never overwrites the normal orbital camera in a save.
  function surveyCamera(pose,fov){
    if(!pose){
      if(!inspection)return
      const previous=inspection;inspection=null
      controls.enabled=true
      camera.userData.street=false
      camera.near=previous.near;camera.fov=previous.fov
      offset(viewportOffset,viewportHeight)
      fly(previous.orbit.eye,previous.orbit.target,true)
      overlays.display(true)
      view.updateShadow()
      redraw();return
    }
    if(!inspection){
      inspection={orbit:cameraInfo(),near:camera.near,fov:camera.fov}
      controls.enabled=false
      flight=null;active=false;click=null
      camera.userData.street=true;camera.near=.09
      framing()
    }
    camera.fov=fov
    camera.position.fromArray(pose.eye);controls.target.fromArray(pose.target)
    camera.lookAt(controls.target);camera.updateProjectionMatrix()
    overlays.display(false)
    redraw()
  }
  function cameraInfo(){
    if(inspection)return inspection.orbit
    return {eye:camera.position.toArray(),target:controls.target.toArray()}
  }
  function fly(eye,target,instant=false){
    const end=V(...eye),at=V(...target)
    if(instant||reduced.matches){
      flight=null;camera.position.copy(end);controls.target.copy(at);controls.update()
    }else{
      const start=camera.position.clone(),old=controls.target.clone()
      flight={start,old,end,at,time:performance.now(),duration:660,lift:Math.min(116,start.distanceTo(end)*.19)}
    }
    redraw()
  }
  function viewportBox(){
    const sheet=viewportOffset&&innerHeight>530&&(innerWidth<=739||innerWidth/innerHeight<=.8)
    const left=innerWidth<740?22:75,right=innerWidth>=1110?82:18
    const bottom=sheet?Math.min(innerHeight*.67,viewportHeight)+18:innerWidth<740?126:91
    const side=sheet?0:viewportOffset
    return {left,right:innerWidth-side-right,top:innerHeight<540?36:82,bottom:innerHeight-bottom,
      dx:!side?0:side*.5+(right-left)*.5,
      dy:sheet?Math.round((bottom-82)*.5):0}
  }
  function offset(width,height=viewportHeight){
    viewportOffset=width;viewportHeight=height
    if(inspection){framing();return}
    if(mode==='game'){
      const area=viewportBox()
      framing(area.dx,area.dy)
    }
  }
  function resize(){
    view.resize()
    if(mode==='start')titleFrame()
    else if(mode==='region')regionFrame()
    else offset(viewportOffset,viewportHeight)
    redraw()
  }
  function aspectFit(minimum=1.55){
    return clamp(minimum/camera.aspect,1,2.1)
  }
  function titleFrame(){
    const portrait=camera.aspect<1.09
    if(portrait){
      framing(0,Math.round(innerHeight*.134))
      fly([-20,36,76],[-49.5,13,-19],true)
    }else{
      framing(Math.round(innerWidth*-.147),0)
      fly([-12,30.8,50],[-49.5,11.08,-18.91],true)
    }
  }
  function regionFrame(){
    const {eye,target}=regions[current]
    framing(innerWidth>=970?Math.round(innerWidth*.152):0,innerWidth>=970?0:Math.round(innerHeight*.21))
    fly(V(...eye).sub(V(...target)).multiplyScalar(aspectFit(1.7)).add(V(...target)).toArray(),target,true)
  }
  function resetScene(){
    updateLots=null
    overlays.clear();traffic.clear();night.clear();groves.clear()
    view.clear()
    base=null;land=null;s=null;current='';earthKey='';version=-1;far=false;flight=null;seenAt=-1
    tool=null;type='';anchor=null;lastSpec=null;locked=false;selected=0;analysis='';scheme=null;itinerary=null
    canvas.style.cursor='';hidden=new Set();controls.enabled=true
    stockKey='';stockAt=-1
    seasonToken=-1;view.setSeason();lightToken='';brightness=0;weather(false);view.illumination('day');sun='day';redraw()
  }
  function start(){
    if(mode==='start'&&view.meshes.length){titleFrame();return}
    resetScene();mode='start';controls.enabled=false
    view.install(city(),'city')
    titleFrame()
  }
  function region(map){
    if(current!==map||mode!=='region'){
      resetScene();mode='region';current=map
      base=preset(map);view.install(base,map)
      land=base.find(e=>e.layer==='terrain').g
    }
    regionFrame()
  }
  function installLand(force,projects,ready){
    const key=projects.filter(occupied).map(p=>p.id+(p.walk&&p.status==='building'?'w':p.type==='depot'&&p.upgrade?'g':'')).join(',')
    if(!force&&key===earthKey)return
    earthKey=key
    const rendered=ready?.rendered||preparedLandscape(base,projects)
    land=rendered.find(e=>e.layer==='terrain').g
    if(force)view.install(rendered,current)
    else{
      view.removeZone('base')
      view.append(rendered)
    }
    groves.attach(rendered)
    redraw()
  }
  function refreshYards(s,low,changed){
    if(!changed&&s.now===stockAt)return
    stockAt=s.now
    const rows=storageSnapshot(s)
    const key=rows.map(([p,n])=>p.id+'-'+n+'-'+low).join('/')
    if(key===stockKey)return
    stockKey=key
    view.removeZone('stock')
    if(rows.length)view.append(storedGoods(rows,low))
    view.updateShadow();redraw()
  }
  function structures(force=false,ready=null){
    if(!s)return
    const range=dist()
    const distant=range>(far?670:795)
    const changed=force||version!==s.visualVersion
    if(!changed&&(distant===far||updateLots)){
      const switched=distant!==far
      far=distant
      if(updateLots?.(far)){
        night.clear()
        view.updateShadow();redraw()
      }
      refreshYards(s,far,switched)
      return
    }
    far=distant
    const projects=scheme?scheme.projects:s.projects
    if(changed){
      installLand(force,projects,ready)
      version=s.visualVersion
      sk=skeleton(s)
    }
    view.removeZone('city')
    const cells=ready?ready.cells:denseLots(projects)
    if(cells){
      // Keep road markings and signals installed across zoom levels.
      const parts=ready?.parts||district(projects,false,'city',s,true)
      updateLots=installDense(T,view,cells,parts)
      updateLots(far)
    }else{
      updateLots=null
      view.append(ready?.far===far?ready.parts:district(projects,far,'city',s))
    }
    if(force)stockKey=''
    refreshYards(s,far,true)
    overlays.planning(s)
    if(analysis)overlays.network(s,analysis,rainTest)
    if(selected)overlays.focus(project(s,selected))
    for(const key of hidden)if(view.layers[key])view.layers[key].visible=false
    view.updateShadow()
    redraw()
  }
  // Proposed buildings are a rendering-only copy. Only the existing world
  // drives utilities, clocks, stock, traffic, approvals and the save file.
  function blueprint(items,complete=false){
    const additions=complete?items.filter(q=>q.site?.type!=='zone'):[]
    const next=additions.length?JSON.stringify(additions.map(q=>q.spec)):''
    if(next!==(scheme?.key||'')){
      scheme=next?{key:next,projects:s.projects.concat(additions.map((q,i)=>({
        ...q.site,id:s.projects.length+i+1,status:'open',name:q.spec.label,progress:1,
        condition:100,households:[],on:false,projected:true
      })))}:null
      version=-1;earthKey='changed';night.clear()
    }
    overlays.proposed(complete?items.filter(q=>q.site?.type==='zone'):items)
    redraw()
  }
  function facades(rows){
    const picks=new Map(rows.filter(r=>r.next).map(r=>[r.p.id,r.next]))
    const key=picks.size?'paint'+JSON.stringify([...picks]):''
    if((scheme?.key||'')===key)return
    scheme=key?{key,projects:s.projects.map(p=>picks.has(p.id)?{...p,edition:picks.get(p.id)}:p)}:null
    version=-1;night.clear();redraw()
  }
  function clear(key){
    if(key==='blueprint'&&scheme){scheme=null;version=-1;earthKey='changed';night.clear()}
    overlays.reset(key);redraw()
  }
  // Build off-scene while the old city is still visible. Cancelling here
  // cannot drop the active camera, clear the overlays or change the clock.
  async function prepare(world,c,report){
    const step=async(label,ratio)=>{
      report(label,ratio)
      await nextTask()
      report(label,ratio)
    }
    const plan=layouts[world.map]
    const distance=c?V(...c.eye).distanceTo(V(...c.target)):V(...plan.eye).distanceTo(V(...plan.focus))*aspectFit(1.7)
    const low=distance>795
    await step('铺设自然地貌',.01)
    const land=preset(world.map)
    await step('布置岸线植被',.17)
    const entries=riparian(land,world.map)
    const rendered=preparedLandscape(entries,world.projects)
    await step('衔接路口与桥梁',.31)
    const cells=denseLots(world.projects)
    const work=districtChunks(world.projects,cells?false:low,'city',world,!!cells||low)
    let at=performance.now()
    for(;;){
      const part=work.next()
      if(part.done){
        await step('安装建筑与标牌',.98)
        return {base:entries,rendered,parts:part.value,far:low,cells}
      }
      if(performance.now()-at>=9){
        await step(part.value<=.3?'衔接路口与桥梁':'布置建筑和街道',.31+.65*part.value)
        at=performance.now()
      }
    }
  }
  function use(world,c=null,ready=null){
    const same=mode==='region'&&current===world.map?base:null
    resetScene();mode='game';s=world;current=s.map
    controls.enabled=true;controls.minDistance=6;controls.maxDistance=4500
    base=ready?.base||riparian(same||preset(s.map),s.map)
    offset(0)
    if(c)fly(c.eye,c.target,true)
    else home(true)
    structures(true,ready)
    traffic.render(s,s.now)
  }
  function home(instant=false){
    if(!s)return
    const a=layouts[s.map],look=V(...a.focus),dir=V(...a.eye).sub(look)
    dir.multiplyScalar(aspectFit(1.7))
    fly(look.clone().add(dir).toArray(),look.toArray(),instant)
  }
  function north(flat=false){
    if(!s)return
    const d=dist(),to=controls.target
    const v=V(0,flat?.9999:.678,flat?.011:.724).normalize().multiplyScalar(d)
    fly(to.clone().add(v).toArray(),to.toArray())
  }
  function zoom(amount){
    const pos=controls.target,d=camera.position.clone().sub(pos)
    flight=null;camera.position.copy(pos).addScaledVector(d,amount);controls.update();redraw()
  }
  // Fit all road ends and parcel corners in the usable map rectangle, taking
  // perspective and inspector offsets into account, without changing the grade.
  function fitSites(items,instant=true,dir=null,target=null,minimum=32){
    const lots=items.map(obj=>obj.site||obj)
    if(!lots.length)return home(instant)
    const area=viewportBox(),cx=innerWidth/2-area.dx,cy=innerHeight/2-area.dy
    const focal=innerHeight/(2*Math.tan(camera.fov*Math.PI/360))
    const normal=(dir||V(.448,.742,.962)).normalize()
    const right=V(normal.z,0,-normal.x).normalize(),up=normal.clone().cross(right)
    const points=[]
    for(const p of lots){
      if(p.points){
        const r=catalog[p.type].w*.53
        for(const [x,z,y] of p.points)for(const a of [-r,r])for(const b of [-r,r])points.push(V(x+a,y+.5,z+b))
        if(p.type==='rail'&&!p.underground)for(const [x,z] of p.points)points.push(V(x,p.deck+7,z))
        if(p.type==='bridge')points.push(V((p.x+p.endX)/2,p.y+Math.min(p.length*.15,34),(p.z+p.endZ)/2))
      }else if(p.rect){
        const [x0,z0,x1,z1]=p.rect
        for(const x of [x0,x1])for(const z of [z0,z1])points.push(V(x,p.y,z))
        const ht=roofHeight(p)
        for(const a of [-.34,.34])for(const b of [-.34,.34])points.push(V(p.x+a*(x1-x0),p.y+ht,p.z+b*(z1-z0)))
      }
    }
    if(!points.length)return home(instant)
    const at=target||new T.Box3().setFromPoints(points).getCenter(V())
    let range=minimum
    for(const point of points){
      const delta=point.clone().sub(at),x=delta.dot(right),y=delta.dot(up),z=delta.dot(normal)
      const sx=x<0?cx-area.left:area.right-cx,sy=y>0?cy-area.top:area.bottom-cy
      range=Math.max(range,z+focal*1.05*Math.max(Math.abs(x)/Math.max(42,sx),Math.abs(y)/Math.max(48,sy)))
    }
    const end=at.clone().addScaledVector(normal,Math.min(4400,range))
    end.y=Math.max(end.y,terrain(end.x,end.z)+10)
    fly(end.toArray(),at.toArray(),instant)
  }
  function locate(p,instant=false){
    if(!s||!p)return
    let target,dir,scale
    const fit=clamp((innerWidth<930?1.28:1.59)/camera.aspect,1,1.85)
    if(p.points){
      if(p.closureReason==='低洼路段积水'&&p.waterline!=null){
        const q=p.points.reduce((v,n)=>n[2]<v[2]?n:v)
        const dir=V(.74,.572,.83).normalize()
        target=V(q[0],p.waterline,q[1])
        fly(target.clone().addScaledVector(dir,46*fit).toArray(),target.toArray(),instant)
        return
      }
      const a=p.points[0],b=p.points.at(-1)
      const river=p.type==='ferry'||p.type==='bridge'||p.type==='rail'
      target=V((a[0]+b[0])*.5,p.type==='rail'&&!p.underground?p.deck-.61:river&&p.type==='bridge'?4:(a[2]+b[2])*.5,(a[1]+b[1])*.5)
      dir=river?(a[1]===b[1]?V(-.47,.354,.924):V(.896,.44,.398)):V(.387,.857,.731)
      if(p.type==='rail'&&!p.underground&&s.projects.some(q=>q.type==='bridge'&&q.on&&Math.hypot(q.x-p.x,q.z-p.z)<82)){
        if(a[1]===b[1])dir.set(.39,.45,-.891)
        else dir.set(-.92,.45,.37)
      }
      scale=(river?1.08:.87)*Math.max(Math.hypot(a[0]-b[0],a[1]-b[1]),45)
      return fitSites([p],instant,dir,target,scale)
    }else{
      const def=catalog[p.type]
      const [x,z]=frontage(p.turn)
      const ht=roofHeight(p)
      dir=p.type==='basin'?V(x*.82+z*.645,.936,z*.82-x*.645):V(x*.987+z*.438,.57,z*.987-x*.438)
      target=V(p.x,p.y+ht*.362,p.z)
      scale=Math.max(def.w*1.11,def.d*1.08,ht*1.537)
    }
    if(p.rect)return fitSites([p],instant,dir,target,Math.max(18,scale*1.1))
    const end=target.clone().addScaledVector(dir,scale*fit)
    end.y=Math.max(end.y,terrain(end.x,end.z)+11)
    fly(end.toArray(),target.toArray(),instant)
  }
  function position(x,z,top=false,range=0){
    const y=Math.max(-4.7,terrain(x,z))
    const aim=V(x,y,z),d=range||clamp(dist(),54,314)
    const dir=top?V(.004,.99,.05):camera.position.clone().sub(controls.target).normalize()
    fly(aim.clone().addScaledVector(dir,d).toArray(),aim.toArray())
  }
  function lockOn(pos,first,seconds){
    if(active)return
    const point=V(pos.x,pos.aim??pos.y+1.1,pos.z)
    flight=null
    if(first){
      const d=clamp(1.25/camera.aspect,1,1.6)
      controls.target.copy(point)
      camera.position.copy(point).add(V(55,69,88).multiplyScalar(d))
    }else{
      const delta=point.clone().sub(controls.target)
      if(delta.length()<.015)return
      if(!reduced.matches&&delta.length()<50)delta.multiplyScalar(1-Math.exp(-Math.max(.008,seconds)*24))
      camera.position.add(delta);controls.target.add(delta)
    }
    camera.position.y=Math.max(camera.position.y,terrain(camera.position.x,camera.position.z)+7)
    controls.update();redraw()
  }
  function pointAt(x,z,y){
    temp.set(x,y??terrain(x,z),z).project(camera)
    return [innerWidth*(temp.x+1)*.5,innerHeight*(1-temp.y)*.5,temp.z]
  }
  function setRay(x,y){
    cursor.set(x/innerWidth*2-1,1-y/innerHeight*2)
    camera.updateMatrixWorld()
    caster.setFromCamera(cursor,camera)
  }
  function ground(x,y){
    setRay(x,y)
    const {origin:a,direction:d}=caster.ray
    if(d.y>.08)return null
    const height=t=>a.y+t*d.y-Math.max(-5,terrain(a.x+t*d.x,a.z+t*d.z))
    // March only the visible elevation interval, then refine the first hit.
    let u=d.y<-.05?Math.max(0,(a.y-600)/-d.y):0
    const cap=d.y<-.05?Math.min((a.y+6)/-d.y,6200):4400
    while(u<cap){
      const v=Math.min(cap,u+Math.max(3.4,Math.min(12,Math.max(.1,height(u))*.36)))
      if(height(v)<=0){
        let l=u,r=v
        for(let i=0;i<12;i++){
          const t=(l+r)/2
          if(height(t)>0)l=t;else r=t
        }
        return {x:a.x+r*d.x,z:a.z+r*d.z,y:a.y+r*d.y}
      }
      u=v
    }
    return null
  }
  function pick(x,y){
    if(!s)return
    setRay(x,y)
    const choices=view.meshes.filter(m=>m.visible&&m.parent?.visible&&['city','stock'].includes(m.userData.zone)&&m.userData.ids?.length)
    const hit=caster.intersectObjects(choices,false).find(q=>q.object.userData.ids[q.instanceId||0])
    if(hit)return project(scheme||s,hit.object.userData.ids[hit.instanceId||0])
    const point=ground(x,y)
    if(!point)return
    for(let i=s.projects.length-1;i>=0;i--){
      const p=s.projects[i]
      if(!alive(p))continue
      if(p.rect&&inside(p.rect,point.x,point.z,1))return p
      if(p.underground){
        if(p.portals.some(([x,z])=>Math.hypot(x-point.x,z-point.z)<3))return p
        continue
      }
      if(p.points){
        for(let j=1;j<p.points.length;j++){
          const a=p.points[j-1],b=p.points[j]
          const dx=b[0]-a[0],dz=b[1]-a[1]
          const t=clamp(((point.x-a[0])*dx+(point.z-a[1])*dz)/(dx*dx+dz*dz||1),0,1)
          const x=a[0]+dx*t,z=a[1]+dz*t
          if(Math.hypot(x-point.x,z-point.z)<catalog[p.type].w*.57)return p
        }
      }
    }
  }
  function configure(t,values={},restart=true){
    type=t||'';design={...values}
    tool=catalog[type]||null
    if(restart){
      anchor=null;lastSpec=null;locked=false
      overlays.clearTool()
    }
    if(tool){
      if(!sk)sk=skeleton(s)
      overlays.grid(controls.target.x,controls.target.z)
    }
    canvas.style.cursor=tool?'crosshair':'grab'
    redraw()
  }
  function refresh(options,manual){
    const previous=lastSpec
    design={...design,...options}
    if(!previous||!tool)return
    const {raw}=previous
    preview(raw,!!manual)
  }
  function preview(raw,confirm){
    if(!tool||!raw)return
    const {x,z}=raw
    const X=snap(x),Z=snap(z)
    overlays.grid(x,z)
    if(tool.linear&&!anchor){
      const error=Math.max(Math.abs(X),Math.abs(Z))>border?'超出当前城市边界':type!=='road'&&type!=='avenue'&&!sk.nodes.get(nodeKey(X,Z))?.streets.length?'请选择已有街道上的端点':''
      overlays.point(X,Z,'pointer',!!error)
      handler({kind:'site',raw,spec:{type,x:X,z:Z},q:{ok:!error,error},first:true})
      if(confirm&&!error){
        anchor={x:X,z:Z}
        overlays.reset('pointer');overlays.point(X,Z)
        handler({kind:'anchor',anchor})
      }else if(confirm&&error)handler({kind:'invalid',error})
      redraw();return
    }
    const at=tool.linear?{...anchor,endX:X,endZ:Z}:suggestSite(s,type,x,z,{turn:design.turn,sk})
    const spec={type,...design,...at}
    const q=quote(s,spec,{sk})
    if(tool.linear&&anchor.x===X&&anchor.z===Z)overlays.reset('ghost')
    else overlays.preview(q,spec)
    lastSpec={raw,spec,q}
    handler({kind:'site',...lastSpec,first:false})
    if(confirm){
      if(!q.ok)handler({kind:'invalid',error:q.error})
      else{locked=true;handler({kind:'confirmSite',...lastSpec})}
    }
    redraw()
  }
  function unlock(full=false){
    locked=false
    if(full){
      lastSpec=null;anchor=null;overlays.clearTool()
      if(tool)overlays.grid(controls.target.x,controls.target.z)
    }
    redraw()
  }
  function select(id,show=false){
    selected=id||0
    const p=s&&selected?project(s,selected):null
    overlays.focus(p)
    if(show&&p)locate(p)
    redraw()
  }
  function visible(layer,on){
    for(const key of layer.split(',')){
      if(on)hidden.delete(key);else hidden.add(key)
      if(view.layers[key])view.layers[key].visible=on
    }
    view.updateShadow();redraw()
  }
  function toggleAnalysis(key,rain=46){
    rainTest=rain
    analysis=key||''
    overlays.network(s,analysis,rainTest)
    redraw()
  }
  function setTime(value){lightMode=value;lightToken='';redraw()}
  function lighting(speed){
    if(seasonToken!==Math.floor(s.now/day)){
      view.setSeason(seasonAt(s))
      seasonToken=Math.floor(s.now/day)
      redraw()
    }
    const a=skyAt(s,lightMode,speed)
    if(a.key===lightToken)return
    lightToken=a.key;sun=a.name
    brightness=view.illumination(a.from,a.to,a.blend,a.position,a.storm)
    weather(a.storm,sun==='night')
    redraw()
  }
  // During an in-progress city update, OrbitControls can still change the
  // camera. Draw only the last committed meshes, without querying the city.
  function reproject(){
    if(!pending||rollover)return
    pending=false
    view.draw()
  }
  function tick(now,fraction=0,speed=0){
    const animate=!!speed
    if(animate&&waveAt&&!reduced.matches)view.waveTime.value+=clamp(now-waveAt,0,146)*.001
    waveAt=now
    if(rollover)return false
    if(flight){
      const v=flight,u=clamp((now-v.time)/v.duration,0,1),t=u*u*(3-2*u)
      camera.position.lerpVectors(v.start,v.end,t);camera.position.y+=4*t*(1-t)*v.lift
      controls.target.lerpVectors(v.old,v.at,t);controls.update();redraw()
      if(u>=1)flight=null
    }
    if(s){
      if(!inspection&&!flight&&!active){
        const a=controls.target,x=clamp(a.x,-border-50,border+50),z=clamp(a.z,-border-50,border+50)
        if(x!==a.x||z!==a.z){camera.position.x+=x-a.x;camera.position.z+=z-a.z;a.x=x;a.z=z;controls.update()}
      }
      structures()
      lighting(speed)
      night.apply(s,sun,far,brightness)
      if(pending)groves.tick(!hidden.has('wild'))
      if(s.now!==seenAt||animate||pending){
        if(analysis&&Math.floor(s.now/90)!==Math.floor(seenAt/90))overlays.network(s,analysis,rainTest)
        if(tickClocks(view,s.now))redraw()
        if(refreshBoards(view,s))redraw()
        seenAt=s.now
        traffic.render(s,s.now+fraction)
        for(const key of hidden)if(view.layers[key])view.layers[key].visible=false
        if(animate||s.traffic.vehicles.some(v=>v.end>=s.now-1))redraw()
      }
    }
    if(!pending)return false
    if(inspection)overlays.display(false)
    pending=false
    view.draw()
    return true
  }
  function move(e){
    if(inspection||!tool||!s||active||locked||e.buttons||flight)return
    const raw=ground(e.clientX,e.clientY)
    if(raw)preview(raw,false)
  }
  canvas.addEventListener('pointermove',move)
  canvas.addEventListener('pointerdown',e=>{
    if(!s||inspection)return
    click={x:e.clientX,y:e.clientY,button:e.button,time:performance.now()}
  })
  canvas.addEventListener('pointerup',e=>{
    if(inspection||!s||!click)return
    const c=click;click=null
    if(Math.hypot(e.clientX-c.x,e.clientY-c.y)>5)return
    if(c.button===2){handler({kind:'back'});return}
    if(c.button!==0)return
    if(tool){
      if(locked)locked=false
      const raw=ground(e.clientX,e.clientY)
      if(!raw)handler({kind:'invalid',error:'请在可见地面上选址'})
      else preview(raw,true)
    }else{
      const p=pick(e.clientX,e.clientY)
      handler({kind:'pick',id:p?.id||0,projected:p?.projected,point:ground(e.clientX,e.clientY)})
    }
  })
  canvas.addEventListener('dblclick',e=>{
    if(inspection||!s||tool)return
    const p=pick(e.clientX,e.clientY)
    if(p){locate(p);return}
    const xyz=ground(e.clientX,e.clientY)
    if(xyz)position(xyz.x,xyz.z)
  })
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  function saveImage(name){
    view.draw()
    canvas.toBlob(blob=>{
      if(!blob)return
      const url=URL.createObjectURL(blob),a=document.createElement('a')
      a.href=url;a.download=name+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
    })
  }
  resize()
  return {surveyCamera,tick,reproject,redraw,resize,home,north,zoom,start,region,prepare,use,locate,position,lockOn,pointAt,ground,pick,select,visible,cameraInfo,
    offset,fitSites,configure,unlock,refresh,toggleAnalysis,setTime,saveImage,
    study:(items,pick,ids)=>{overlays.study(s,items,pick,ids);redraw()},
    polls:boxes=>{overlays.polls(s,boxes);redraw()},
    blueprint,facades,route:steps=>{overlays.itinerary(s,steps);redraw()},
    clear,get terrain(){return terrain},get selected(){return selected},
    get anchor(){return anchor},get locked(){return locked},get moving(){return !!flight||active},get sun(){return sun},
    get far(){return far},get stage(){return view},get lightMode(){return lightMode}}
}
