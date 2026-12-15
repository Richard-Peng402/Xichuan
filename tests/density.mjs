import assert from 'node:assert/strict'
import * as T from '../vendor/three.mjs'
import {district} from '../src/models/cityscape.mjs'
import {denseLots,installDense} from '../src/models/density.mjs'
import {inscribed} from '../src/models/plaques.mjs'

const projects=Array.from({length:1600},(_,i)=>({
  id:i+1,type:'residence',status:'open',x:(i%40-20)*40,z:(Math.floor(i/40)-20)*40,
  y:0,turn:i%4,skin:Math.floor(i/3)%6,style:i%3,floors:14
}))
Object.assign(projects[820],{type:'safety',response:'fire',floors:1,style:0,name:'栖川消防站'})
assert.equal(denseLots(projects.slice(0,400)),null)
assert.equal(denseLots(projects.slice(0,400).concat({status:'open',points:[]},{status:'building'})),null)
assert.ok(denseLots(projects.slice(0,401)))
const cells=denseLots(projects)
const entries=district(projects,false,'city',null,true)
assert.ok(entries.filter(e=>e.layer==='buildings').every(e=>e.lod===-1))
assert.equal(district(projects.slice(0,1))[0].lod,1)
const camera=new T.PerspectiveCamera(45,1.6,.5,6000),target=new T.Vector3()
const meshes=new Set(),labels=new Map()
const view={camera,controls:{target},placeMatrix:(mat,p)=>mat.makeRotationY(p.ry).setPosition(p.x,p.y,p.z),
  append(entries){
    return entries.map(e=>{
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.BufferAttribute(e.g.p,3))
      geo.setIndex(new T.BufferAttribute(e.g.i,1))
      const single=e.poses.length===1&&e.layer!=='buildings'
      const m=single?new T.Mesh(geo):new T.InstancedMesh(geo,undefined,e.poses.length)
      e.poses.forEach((p,i)=>{
        const mat=this.placeMatrix(new T.Matrix4(),p)
        if(single)m.applyMatrix4(mat)
        else m.setMatrixAt(i,mat)
      })
      m.updateMatrixWorld()
      m.userData={zone:e.zone,lod:e.lod,layer:e.layer,poses:e.poses,ids:e.ids||[]}
      if(e.g.plates)labels.set(m,inscribed([e]))
      meshes.add(m)
      return m
    })
  },
  removeZone(zone){
    for(const m of meshes)if(m.userData.zone===zone){meshes.delete(m);labels.delete(m)}
  }
}
const update=installDense(T,view,cells,entries)
function frame(x,z,d){
  target.set(x,0,z);camera.position.set(x,d,z+d*.33);camera.lookAt(target)
  const far=d>800
  assert.ok(update(far))
  assert.equal(update(far),false)
  const ids=new Map()
  let high=0,triangles=0
  for(const m of meshes){
    if(!m.visible)continue
    const q=m.userData
    if(q.layer!=='buildings')continue
    assert.equal(q.ids.length,m.count)
    assert.equal(q.poses.length,m.count)
    if(q.lod===1)high+=m.count
    triangles+=m.count*m.geometry.index.count/3
    for(let j=0;j<m.count;j++){
      const id=q.ids[j],p=projects[id-1],mat=new T.Matrix4()
      assert.ok(!ids.has(id),'duplicate LOD for '+id)
      ids.set(id,q.lod)
      m.getMatrixAt(j,mat)
      assert.deepEqual(mat.elements.slice(12,15),[p.x,p.y,p.z])
      assert.equal(p.x,q.poses[j].x)
      assert.equal(p.z,q.poses[j].z)
    }
  }
  assert.ok(high<100)
  if(far)assert.equal(high,0)
  const p=projects.find(p=>p.x===x&&p.z===z)
  assert.equal(ids.get(p.id),far?-1:1)
  const ray=new T.Raycaster(new T.Vector3(x,200,z),new T.Vector3(0,-1,0))
  const hit=ray.intersectObjects([...meshes].filter(m=>m.visible&&m.userData.layer==='buildings'),false)[0]
  assert.equal(hit.object.userData.ids[hit.instanceId],p.id)
  assert.equal([...labels.values()].flat().some(p=>p.title==='栖川消防站'),ids.get(821)===1)
  return {high,triangles}
}
const start=frame(0,0,90)
assert.ok(start.high>0)
camera.position.x+=.2
assert.equal(update(false),false)
frame(480,-440,75)
frame(600,-320,130)
frame(0,0,2200)
assert.deepEqual(frame(0,0,90),start)
console.log('✓ 1,600 lots, per-cell LOD, project picking, lamp poses, signs, pan and zoom',start)
