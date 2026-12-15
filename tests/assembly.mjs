import assert from 'node:assert/strict'
import {Box3,Ray,Triangle,Vector3} from '../vendor/three.mjs'
import {sample} from '../tools/assetSets.mjs'
import {day,dayStart,person,project} from '../src/sim/common.mjs'
import {inspectMeshes} from '../src/mesh.mjs'
import {bakedMesh} from '../src/bake.mjs'
import {building,atLot} from '../src/models/parcels.mjs'
import {east,front} from '../src/models/forum.mjs'
import {forumCard} from '../src/models/forumCards.mjs'
import {forumStart,forumPoint,walkAisle,reverseForum,forumPose} from '../src/game/forumWalk.mjs'

const s=sample('forumAfter'),hall=project(s,s.casefile.hall),record=hall.forum.history.at(-1)
const near=(x,y,tolerance=.00001)=>assert(Math.abs(x-y)<tolerance,'Expected '+x+' near '+y)
const poses=[]
for(let turn=0;turn<4;turn++){
  const p={...hall,turn},w=forumStart(p)
  const position=()=>{const a=forumPose(w)
    near(Math.hypot(...a.target.map((t,i)=>t-a.eye[i])),15)
    const v=atLot(p,east+(w.point===2?-1.47:0),0,w.z+front)
    near(a.eye[0],v.x);near(a.eye[2],v.z)
    return a.eye[1]-p.y
  }
  for(const i of [0,1,2,3]){
    forumPoint(w,i);assert.equal(w.fixed,i>1)
    near(position(),[1.855,1.965,1.55,2.152][i])
  }
  forumPoint(w,0)
  const initial=forumPose(w)
  for(let j=0;j<114&&!w.finished;j++){
    if(turn===0)poses.push({z:front+w.z,floor:position()-1.66})
    else position()
    walkAisle(w,.1)
  }
  assert(w.finished);near(w.z,-1.54)
  if(!turn)poses.push({z:front+w.z,floor:position()-1.66})
  near(w.odometer,11.09);reverseForum(w);assert(!w.finished)
  walkAisle(w,50);assert(w.finished)
  near(w.odometer,22.18)
  near(position(),1.855)
  reverseForum(w);assert.deepEqual(forumPose(w),initial)
}

function clearance(meshes){
  const space=new Box3(new Vector3(east-.65,.38,front-1.54),new Vector3(east+.65,2.33,front+9.55))
  const tri=new Triangle(),bounds=new Box3(),faces=[]
  for(const {p,i,name} of meshes)for(let k=0;k<i.length;k+=3){
    tri.a.fromArray(p,i[k]*3);tri.b.fromArray(p,i[k+1]*3);tri.c.fromArray(p,i[k+2]*3)
    bounds.setFromPoints([tri.a,tri.b,tri.c])
    if(bounds.max.x<space.min.x||bounds.min.x>space.max.x||bounds.max.z<space.min.z||bounds.min.z>space.max.z)continue
    assert(!space.intersectsTriangle(tri),name+' blocks aisle near '+tri.a.toArray())
    if(bounds.min.y<.38)faces.push(tri.clone())
  }
  const ray=new Ray(new Vector3(),new Vector3(0,-1,0)),hit=new Vector3()
  for(const x of [east-.59,east,east+.59]){
    let prev
    for(const {z,floor} of poses){
      ray.origin.set(x,.38,z)
      let height=-Infinity
      for(const f of faces)if(ray.intersectTriangle(f.a,f.b,f.c,false,hit))height=Math.max(height,hit.y)
      near(height,floor,.05)
      if(prev!==undefined)near(height,prev,.04)
      prev=height
    }
  }
}

inspectMeshes(()=>{})
const original=building('hall',0,1,false,true)
clearance(original)
const meshes=original.map(g=>bakedMesh(structuredClone(g)))
assert(meshes.some((g,i)=>g.i.length<original[i].i.length))
clearance(meshes)
const plates=meshes.flatMap(g=>g.plates||[])
assert.equal(plates.filter(q=>q.text==='市民议事廊').length,1)
assert.equal(plates.filter(q=>q.text==='desk').length,1)
assert.equal(plates.length,50)
const tags={}
for(const [index,q] of record.guests.entries()){
  const code=String(index+1).padStart(2,'0')
  const pair=plates.filter(p=>p.text===code)
  assert.equal(pair.length,2);near(Math.abs(pair[0].heading-pair[1].heading),Math.PI)
  const a=forumCard(s,hall.id,code)
  assert.equal(a.name,person(s,q.id).name)
  assert.equal(a.tag,q.vote===true?'赞成':q.vote===false?'反对':'缺席')
  tags[a.tag]=(tags[a.tag]||0)+1
}
assert.deepEqual(tags,{赞成:19,反对:1,缺席:4})
assert.deepEqual(forumCard(s,hall.id,'desk'),{head:'就医困难',sub:'赞成 19　反对 1'})
for(const now of [record.opened-1,dayStart(s.now)+day]){
  const other={...s,now}
  for(const p of plates.filter(q=>q.role==='forum'&&q.text!=='desk')){
    assert.deepEqual(forumCard(other,hall.id,p.text),{seat:p.text,name:'',tag:''})
  }
  assert.equal(forumCard(other,hall.id,'desk').head,'市民议事廊')
}
console.log('✓ 市政厅与议事廊 · 四种朝向，入口至讲台',poses.length*6,'处地面采样，24 对座牌、议题和跨日清场')
