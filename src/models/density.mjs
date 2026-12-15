import {appendLot} from './parcels.mjs'

// Browser-only. The low-detail lot instances remain allocated during a pan.
// Only nearby 96 m cells acquire full buildings. Keep the road meshes,
// fixtures, project IDs, plant geometry and offline district export intact.
const pitch=96
export function denseLots(projects){
  if(projects.length<=400)return null
  const lots=projects.filter(p=>p.status==='open'&&!p.points&&p.type!=='rail')
  if(lots.length<=400)return null
  const cells=new Map()
  for(const p of lots){
    const x=(Math.floor(p.x/pitch)+.5)*pitch,z=(Math.floor(p.z/pitch)+.5)*pitch
    const key=x+'/'+z
    if(!cells.has(key))cells.set(key,{x,z,lots:[]})
    cells.get(key).lots.push(p)
  }
  return cells
}

// Compact visible matrices in place. IDs and lighting poses must always have
// the same order as the GPU instances, including after a cell is unloaded.
function batch(T,view,e){
  const plants=e.layer==='plants',ids=e.ids?.slice()||[],poses=e.poses.slice()
  const objects=view.append([{...e,poses,ids}])
  const indices=[],mat=new T.Matrix4()
  const main=objects[0]
  main.geometry.computeBoundingSphere()
  const {center,radius}=main.geometry.boundingSphere
  const extent=radius+center.length()
  return (detail,visible)=>{
    let n=0,changed=false
    for(let i=0;i<e.poses.length;i++){
      const p=e.poses[i]
      if((!plants&&detail.has(e.ids[i]))||!visible(p,extent,plants))continue
      if(indices[n]!==i){
        changed=true
        indices[n]=i
        poses[n]=p
        if(!plants)ids[n]=e.ids[i]
        view.placeMatrix(mat,p)
        for(const m of objects)if(m.isInstancedMesh)m.setMatrixAt(n,mat)
      }
      n++
    }
    if(!changed&&n===indices.length&&main.visible===!!n)return false
    indices.length=poses.length=n
    if(!plants)ids.length=n
    for(const m of objects){
      m.visible=!!n
      if(!m.isInstancedMesh)continue
      m.count=n
      m.instanceMatrix.needsUpdate=true
      m.boundingSphere=null
    }
    return true
  }
}

export function installDense(T,view,cells,entries){
  const fixed=[],batches=[],detail=new Set(),active=new Map()
  for(const e of entries){
    if(e.lod!==-1&&e.layer!=='plants'){fixed.push(e);continue}
    // A label atlas cannot be reordered like a matrix buffer.
    if(e.g.plates&&e.poses.length>1){
      e.poses.forEach((p,i)=>batches.push(batch(T,view,{...e,poses:[p],ids:[e.ids[i]],names:[e.names?.[i]]})))
    }else batches.push(batch(T,view,e))
  }
  view.append(fixed)
  const {camera,controls}=view,eye=camera.position,focus=controls.target
  const last=new T.Vector3(),target=new T.Vector3(),rotation=new T.Quaternion()
  const frustum=new T.Frustum(),clip=new T.Matrix4(),projection=new T.Matrix4()
  const sphere=new T.Sphere(),retiring=Symbol('old lots')
  let distant=null
  function visible(p,extent,tree){
    const d=eye.distanceToSquared(p)
    // Keep nearby shadows even when their casters are just off screen.
    if(d<115**2)return true
    if(tree&&d>650**2&&focus.distanceToSquared(p)>310**2)return false
    sphere.center.set(p.x,p.y,p.z)
    sphere.radius=extent*p.s+24+Math.sqrt(d)*.052
    if(frustum.intersectsSphere(sphere))return true
    // Water reflects across y=-5 in stage.mjs.
    sphere.center.y=-10-p.y
    return frustum.intersectsSphere(sphere)
  }
  return far=>{
    if(far===distant&&last.distanceToSquared(eye)<12**2&&target.distanceToSquared(focus)<12**2&&
      rotation.angleTo(camera.quaternion)<.04&&projection.equals(camera.projectionMatrix))return false
    last.copy(eye);target.copy(focus);rotation.copy(camera.quaternion)
    projection.copy(camera.projectionMatrix)
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(projection,camera.matrixWorldInverse))
    distant=far
    let changed=false,retired=false
    for(const cell of cells.values()){
      // Separate entry/exit radii prevent camera jitter at a block boundary.
      const current=active.get(cell),r=current?176:143
      const near=!far&&((cell.x-focus.x)**2+(cell.z-focus.z)**2<r*r||
        (cell.x-eye.x)**2+(cell.z-eye.z)**2+eye.y**2<r*r*.64)
      if(near===!!current)continue
      changed=true
      if(near){
        const local=[]
        for(const p of cell.lots){appendLot(local,p);detail.add(p.id)}
        // Existing trees stay planted at both levels of detail.
        active.set(cell,view.append(local.filter(e=>e.layer!=='plants')))
      }else{
        for(const p of cell.lots)detail.delete(p.id)
        // Use stage.removeZone's normal GPU and label disposal for this
        // batch only. Live pages stay in 'city' for lights and picking.
        for(const m of current)m.userData.zone=retiring
        active.delete(cell);retired=true
      }
    }
    if(retired)view.removeZone(retiring)
    for(const refresh of batches)if(refresh(detail,visible))changed=true
    return changed
  }
}
