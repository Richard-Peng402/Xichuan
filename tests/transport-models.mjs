// World-space tolerances are metres. The passenger and freight journeys
// that trigger these models are exercised separately in sim/rail & transit.
import assert from 'node:assert/strict'
import {newCity} from '../src/sim/world.mjs'
import {layouts} from '../src/sim/plans.mjs'
import {apply} from '../src/sim/engine.mjs'
import {distribute} from '../src/sim/network.mjs'
import {junctions} from '../src/sim/land.mjs'
import {preset} from '../src/presets.mjs'
import {preparedLandscape,sampleGrid} from '../src/models/earth.mjs'
import {localAxis} from '../src/models/streets.mjs'
import {railGeometry,trainPose} from '../src/models/railway.mjs'
import {deckPlaces,ferryBow,ferryLane,workingDeck} from '../src/models/ferry.mjs'
import {crossingGeometry,ferryEnds,rampHeight,vesselPose} from '../src/models/crossings.mjs'
import {vehicleGeometry} from '../src/models/vehicles.mjs'

function bounds(g){
  assert.ok(g.i.length&&g.p.length===g.n.length&&g.p.length/3===g.c.length/4,g.name)
  assert.ok(g.p.every(Number.isFinite)&&g.n.every(Number.isFinite),g.name)
  assert.ok(g.i.every(v=>v>=0&&v*3<g.p.length),g.name)
  const low=[Infinity,Infinity,Infinity],high=low.map(x=>-x)
  for(let i=0;i<g.p.length;i++){
    low[i%3]=Math.min(low[i%3],g.p[i]);high[i%3]=Math.max(high[i%3],g.p[i])
  }
  return {low,high,size:low.map((v,i)=>high[i]-v),triangles:g.i.length/3}
}
const hull=bounds(vehicleGeometry('ferry'))
assert.ok(hull.size[0]<2*ferryLane-1&&hull.size[2]<2*ferryBow+.025)
assert.ok(hull.low[1]>-1.405)
const boxes=Object.fromEntries(['car','taxi','coach','truck'].map(v=>[v,bounds(vehicleGeometry(v))]))
let manifests=0
for(let trucks=0;trucks<=4;trucks++)for(let cars=0;cars<=8-2*trucks;cars++){
  const deck=deckPlaces([...Array.from({length:cars},(_,i)=>['coach','car','taxi'][i%3]),...Array(trucks).fill('truck')])
  assert.equal(deck.length,trucks+cars)
  for(const [i,a] of deck.entries()){
    const {high,low,size}=boxes[a.kind]
    assert.ok(Math.abs(a.x)+size[0]/2<3.055)
    assert.ok(a.z+high[2]<11.34&&a.z+low[2]>-11.34)
    assert.ok(a.y+high[1]<4.72&&a.y+low[1]>=workingDeck)
    for(const b of deck.slice(0,i)){
      const other=boxes[b.kind]
      assert.ok(Math.abs(a.x-b.x)>(size[0]+other.size[0])/2+.1||
        Math.abs(a.z-b.z)>(size[2]+other.size[2])/2+.1,'deck vehicles overlap')
    }
  }
  manifests++
}
const trains=[bounds(vehicleGeometry('rail')),...[1,2,3].map(n=>bounds(vehicleGeometry('railCargo',n)))]
for(const b of trains){
  assert.ok(b.low[1]===0&&b.high[1]+.381<=5.891)
  assert.ok(b.low[0]>-1.589&&b.high[0]<1.589)
  assert.ok(b.low[2]>-17&&b.high[2]<17)
}
console.log('✓',manifests,'vehicle load combinations, padded bays, headroom, gauge and overhead wire')
for(const [map,layout] of Object.entries(layouts)){
  const s=newCity({map})
  for(const spec of [...layout.lines,...layout.lots,...layout.future,layout.bridge,layout.rail]){
    const p=apply(s,{kind:'plan',spec})
    p.status='open';p.progress=1
  }
  distribute(s)
  const land=preparedLandscape(preset(map),s.projects).find(e=>e.layer==='terrain').g
  const node=junctions(s.projects.filter(p=>p.points))
  for(const p of s.projects.filter(p=>['rail','bridge','ferry'].includes(p.type))){
    const {pt,len}=localAxis(...p.points)
    const model=(low,work)=>p.type==='rail'?railGeometry(p,low,work):crossingGeometry(p,node,low,work)
    const fine=bounds(model(false,false)),far=bounds(model(true,false))
    assert.ok(far.triangles<fine.triangles)
    if(p.type==='rail'){
      for(const progress of [.01,.25,.5,.75,.85]){
        p.progress=progress
        bounds(model(false,true));bounds(model(true,true))
      }
      p.progress=1
      assert.equal(p.piers[0][0],13)
      assert.equal(p.piers.at(-1)[0],len-13)
      for(const [i,[z,y]] of p.piers.entries()){
        if(i)assert.ok(z-p.piers[i-1][0]<=30.001)
        assert.ok(y<p.deck-1)
      }
      for(let i=0;i<=40;i++){
        const f=i/40,a=trainPose(p,f,true),b=trainPose(p,1-f,false)
        assert.ok(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)-4.36)<.00001)
        assert.ok(Math.cos(a.ry-b.ry)<-.9999)
        assert.equal(a.y,p.deck+.381)
        const [x,,z]=pt(0,35+(len-70)*f,0)
        assert.ok(sampleGrid(land,x,z)<p.deck-1.24)
      }
      console.log('✓',p.name,fine.triangles,'triangles near,',far.triangles,'far,',p.piers.length,'piers')
    }
    if(p.type!=='ferry')continue
    const [l,r]=ferryEnds(p)
    assert.ok(r-l>=33&&p.grade<=.19001)
    let excess=-Infinity,draft=Infinity
    for(const side of [0,1]){
      const end=side?len-r:l,at=vesselPose(p,side)
      assert.ok(Math.abs(rampHeight(p,side,end)+.055-at.y-workingDeck)<.025)
      for(let u=p.kerbs[side];u<=end;u+=.34){
        for(const a of [-7.62,-4.41,0,4.41,7.62]){
          const [x,,z]=pt(a,side?len-u:u,0)
          excess=Math.max(excess,sampleGrid(land,x,z)-rampHeight(p,side,u)-.055)
        }
      }
    }
    for(let i=0;i<=48;i++){
      const a=vesselPose(p,i/48,1),b=vesselPose(p,i/48,-1)
      assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>hull.size[0]+1)
      for(const lane of [-1,1])for(const x of [-3.96,0,3.96]){
        const [u,,v]=pt(x+lane*ferryLane,l+2.34+(r-l-4.68)*i/48,0)
        draft=Math.min(draft,-4.99+hull.low[1]-sampleGrid(land,u,v))
      }
    }
    console.log('✓',p.name,'highest ramp intrusion',excess.toFixed(3),'minimum keel gap',draft.toFixed(3))
    assert.ok(excess<.024)
    assert.ok(draft>=0)
  }
}
