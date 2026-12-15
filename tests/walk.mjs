import assert from 'node:assert/strict'
import fs from 'node:fs'
import {encode,decode} from '../src/sim/archive.mjs'
import {advanceWalk,alignWalk,turnAround,upcoming,walkGraph,walkStart,walkingPose,pavement,eyeLevel} from '../src/game/streetscape.mjs'
import {bridgeDeck} from '../src/models/crossings.mjs'

const read=name=>decode(fs.readFileSync(new URL('../examples/'+name+'.qichuan.json',import.meta.url),'utf8')).s
const difference=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
let count=0,turns=0,bridges=0,trips=0,peak=0,rotationShift=0
const options=new Set()
for(const name of ['city','south','parliament','commute','ferry','steel','rain','vote','budget','bridge','night','election']){
  const s=read(name),before=encode(s)
  const graph=walkGraph(s)
  assert.equal(walkStart({...graph,edges:[]},null),null)
  for(const e of graph.edges){
    assert(e.end>e.start)
    for(const side of [-1,1]){
      for(let j=0;j<=30;j++){
        const t=e.start+(e.end-e.start)*j/30
        const a=pavement(e,t,side),b=pavement(e.back,e.length-t,-side)
        assert(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<1e-7)
        if(e.p.type==='bridge'){
          assert(Math.abs(a.y-bridgeDeck(e.p,t)-.215-eyeLevel)<1e-7)
          bridges++
        }
      }
    }
  }
  if(!graph.edges.length)continue
  for(const p of s.projects.filter(p=>p.status==='open')){
    const w=walkStart(graph,p)
    trips++
    assert.equal(w.site,p.id)
    const {eye,target}=walkingPose(w)
    assert(Math.abs(difference(eye,target)-15)<1e-6)
    const q=upcoming(w)
    assert(Number.isFinite(q.left)&&q.left>=0)
    for(const a of q.choices)options.add(a.bend)
    if(q.choices.length)w.bend=q.choices[p.id%q.choices.length].bend
    alignWalk(w)
    for(let j=0;j<425;j++){
      const start=walkingPose(w).eye
      const step=j>=285&&j<380?-.53:.53
      const moved=advanceWalk(w,step)
      const end=walkingPose(w).eye
      const d=difference(start,end)
      peak=Math.max(peak,d)
      assert(moved>=0&&moved<=Math.abs(step)+1e-6)
      assert(d<.73,name+' '+p.name+' step '+d)
      assert(Math.abs(end[1]-start[1])<.13)
      if(w.link||j%9===0){
        if(w.link)turns++
        turnAround(w)
        rotationShift=Math.max(rotationShift,difference(end,walkingPose(w).eye))
        turnAround(w)
        assert(rotationShift<1e-7)
        assert(difference(end,walkingPose(w).eye)<1e-7)
      }
      count++
      if(w.finished)break
    }
  }
  assert.equal(encode(s),before,'Pausing for a walk changed the city')
}
assert(bridges>0&&turns>500&&options.size===3)
const s=read('south'),g=walkGraph(s)
const p=s.projects.find(p=>p.name==='南洲市政厅')
const w=walkStart(g,p)
assert.equal(w.e.p.name,'南洲大道')
assert(Math.abs(walkingPose(w).eye[0]-p.x)<4)
const road=w.e.p
for(const key of ['closedUntil','broken','embargo']){
  road[key]=key==='closedUntil'?s.now+72:true
  const blocked=walkGraph(s)
  assert(!blocked.edges.some(e=>e.p.id===road.id))
  delete road[key]
}
console.log('Street paths, grades, closures & returns passed',{trips,count,turns,bridges,peak,rotationShift})

