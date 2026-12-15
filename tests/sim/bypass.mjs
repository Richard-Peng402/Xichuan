import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {newCity} from '../../src/sim/world.mjs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {day} from '../../src/sim/common.mjs'
import {graph,findRoute} from '../../src/sim/network.mjs'
import {quote,skeleton,junctions,verifyBypass} from '../../src/sim/land.mjs'
import {streetSections} from '../../src/sim/fronts.mjs'
import {appendStreets,roadFrame,localAxis} from '../../src/models/streets.mjs'
import {appendWorks} from '../../src/models/worksites.mjs'
import {walkGraph,walkStart,advanceWalk,walkingPose} from '../../src/game/streetscape.mjs'
import {encode,decode} from '../../src/sim/archive.mjs'
import {go} from '../../tools/rail-diversion.mjs'

const s=newCity({name:'云桥'})
const put=spec=>apply(s,{kind:'place',mode:'city',spec})
const upper={type:'avenue',shape:'flyover',x:-340,z:-320,endX:-60,endZ:-320,label:'云桥高架'}
const lower={type:'road',x:-200,z:-440,endX:-200,endZ:-200,label:'青麓路'}
assert.match(quote(s,upper).error,/铺设桥下/)
assert.match(quote(s,{...upper,endZ:-220}).error,/直线/)
assert.match(quote(s,{...upper,shape:'curve',endZ:-300}).error,/60 米/)
put(lower)
const deck=put(upper)
verifyBypass(deck)
assert.ok(deck.clearance>=9&&deck.grade<=.125&&deck.supports.length>=5)
assert.throws(()=>verifyBypass({...deck,supports:[[0,-1]]}),/桥墩/)
assert.ok(!quote(s,{...lower,x:-160,endX:-160}).ok)
assert.ok(!quote(s,{...upper,x:-360}).ok)
go(s,160*day)
assert.ok(deck.on&&s.projects[0].on)
const west='-340,-320',east='-60,-320',north='-200,-440'
assert.equal(graph(s).nodes.get('-200,-320').next.length,2)
assert.equal(findRoute(s,west,north,'car'),null)
assert.equal(findRoute(s,west,east,'truck').length,280)
const copy=decode(encode(s)).s
assert.equal(findRoute(copy,west,north,'walk'),null)
assert.equal(findRoute(copy,west,east,'walk').length,280)
for(const x of [-340,-60])for(const endZ of [-440,-200]){
  const label=(endZ===-440?'北':'南')+(x===-340?'西':'东')+'匝道'
  const p=put({type:'road',x,z:-320,endX:-200,endZ,shape:'curve',bend:true,label})
  assert.equal(p.radius,100)
  assert.ok(p.length<230&&p.length>210)
}
go(s,218*day+720)
assert(s.projects.every(p=>p.on))
assert.equal(streetSections(s).length,1)
const sk=skeleton(s),nodes=junctions(s.projects)
assert.equal(sk.nodes.size,15)
const bend=s.projects[2]
assert.ok(!sk.nodes.has('-340,-340'))
assert.equal(nodes.get('-340,-340').radius,0)
assert.ok(!quote(s,{type:'road',x:-340,z:-340,endX:-420,endZ:-340}).ok)
assert.ok(quote(s,{type:'road',x:-340,z:-320,endX:-420,endZ:-320}).ok)
assert.ok(Math.abs(findRoute(s,west,north,'car').length-bend.length)<.05)
const archive=decode(encode(s)).s
for(const low of [true,false]){
  const entries=[]
  appendStreets(entries,archive.projects,low)
  for(const p of archive.projects)appendWorks(entries,p,low)
  assert.equal(entries.filter(e=>e.layer==='roads').length,12)
  assert(entries.every(e=>e.g.p.length&&e.g.p.every(Number.isFinite)))
}
for(const p of archive.projects.filter(p=>p.shape==='curve')){
  verifyBypass(p)
  // Both kerbs must meet at the same world coordinates at every seam.
  let tail
  for(let j=1;j<p.points.length;j++){
    const {r,len}=localAxis(p.points[j-1],p.points[j])
    const view=roadFrame({quad:(...args)=>args},p,j,r,len)
    const [a,b,c,d]=view.quad([-6,0,0],[6,0,0],[-6,0,len],[6,0,len],0)
    if(tail)for(const i of [0,2]){
      assert.ok(Math.abs(tail[0][i]-a[i])<1e-7)
      assert.ok(Math.abs(tail[1][i]-b[i])<1e-7)
    }
    tail=[c,d]
  }
}
const path=walkGraph(archive)
const walk=walkStart(path,archive.projects[1])
assert.ok(walkingPose(walk).eye[1]>10)
assert.equal(advanceWalk(walk,90),90)
assert.ok(walkingPose(walk).eye.every(Number.isFinite))
if(process.env.BYPASS_SAVE)writeFileSync(process.env.BYPASS_SAVE,encode(s,{eye:[-108,164,-106],target:[-200,5,-320]}))
apply(s,{kind:'close',id:bend.id,minutes:60})
assert.ok(findRoute(s,west,north,'car').length>400)
go(s,s.now+61)
assert.ok(findRoute(s,west,north,'car').length<230)
validate(s)
console.log('✓ elevated lanes stay separate, four curved connections, exact seams, walk, works, diversion and archive')
