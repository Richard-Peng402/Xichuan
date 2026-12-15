// Geometric invariants are checked without a camera. Cost/approval/delivery are
// covered by tests/sim/core.mjs and the browser test. Here all surveyed sites
// are made visible together so an isolated utility can be inspected too.
import assert from 'node:assert/strict'
import {newCity} from '../src/sim/world.mjs'
import {catalog} from '../src/sim/defs.mjs'
import {apply} from '../src/sim/engine.mjs'
import {layouts,areas} from '../src/sim/plans.mjs'
import {junctions,nodeKey,quote,approaches,frontage,streetHeight,street} from '../src/sim/land.mjs'
import {distribute,findRoute,graph} from '../src/sim/network.mjs'
import {locateVehicle} from '../src/game/mobility.mjs'
import {roadSampling,localAxis,pavements,curbCuts,lipAt} from '../src/models/streets.mjs'
import {bridgeDeck} from '../src/models/crossings.mjs'
import {preparedLandscape,sampleGrid} from '../src/models/earth.mjs'
import {riparian} from '../src/models/banks.mjs'
import {district} from '../src/models/cityscape.mjs'
import {preset} from '../src/presets.mjs'

function geometry(entries){
  let triangles=0
  for(const e of entries){
    const {p,i,n,c,name}=e.g
    assert.ok(i.length&&p.length===n.length&&p.length/3===c.length/4,name)
    assert.ok(p.every(Number.isFinite)&&n.every(Number.isFinite),name)
    assert.ok(i.every(v=>v>=0&&v*3<p.length),name)
    assert.ok(e.poses.every(v=>[v.x,v.y,v.z,v.ry,v.s].every(Number.isFinite)))
    triangles+=i.length/3*e.poses.length
  }
  return triangles
}
for(const [map,plan] of Object.entries(layouts)){
  const s=newCity({map})
  const full=process.env.BASE!=='1'
  const extensions=full?[plan.rail,...areas(map).flatMap(a=>a.sites)]:[]
  for(const spec of [...plan.lines,...plan.lots,plan.bridge,...plan.future,...extensions]){
    // Test the maximum permitted plot envelope too. Developer conversions
    // use the same driveway alignment with a smaller footprint.
    if(spec.type==='zone')continue
    const p=apply(s,{kind:'plan',spec})
    p.status='open';p.progress=1
  }
  distribute(s)
  const base=riparian(preset(map),map)
  const world=preparedLandscape(base,s.projects),top=world.find(e=>e.layer==='terrain').g
  const land=(x,z)=>sampleGrid(top,x,z)
  const roads=s.projects.filter(p=>p.points),joints=junctions(roads),run=roadSampling(roads,joints)
  const access=pavements(s.projects)
  const near=district(s.projects,false,'city',s),far=district(s.projects,true,'city',s)
  const high=geometry(near),low=geometry(far)
  assert.ok(low<high*.71)
  assert.ok(base.find(e=>e.layer==='terrain').g!==top)
  const issues=[]
  let steep=0,ramp=0,sites=0,clipped=0,checked=0
  for(const {a,b,l,r,w,len} of run){
    const {pt}=localAxis(a,b)
    steep=Math.max(steep,Math.abs(a[2]-b[2])/(r-l))
    for(let t=0;t<=len;t+=.68){
      const y=streetHeight(a,b,l,r,t)
      for(const x of [-w+.13,-3.11,0,3.11,w-.13]){
        const [u,_,v]=pt(x,t,0)
        const over=land(u,v)-y-(Math.abs(x)>w-2?.198:.055)
        checked++
        if(over>.021){
          if(clipped++<3)issues.push([u,v,over.toFixed(3)])
        }
      }
    }
    for(const side of [-1,1]){
      const cuts=curbCuts(access,a,b,w,side,l,r)
      for(const group of near.filter(e=>e.layer==='plants'))for(const tree of group.poses){
        const {cos,sin}=localAxis(a,b)
        const t=(tree.x-a[0])*sin+(tree.z-a[1])*cos
        const offset=((tree.x-a[0])*cos-(tree.z-a[1])*sin)*side
        if(t<l||t>r||offset<w-2||offset>w)continue
        assert.ok(!cuts.some(c=>t>c.l&&t<c.r),'tree blocks driveway at '+[tree.x,tree.z])
      }
    }
  }
  for(const p of s.projects.filter(p=>p.walk)){
    const [dx,dz]=frontage(p.turn)
    const distance=Math.hypot(p.walk[0]-p.door[0],p.walk[1]-p.door[1])
    for(const [offset,width,drive] of approaches(p)){
      for(let j=-4;j<=4;j++){
        const x=offset+j*width/8
        const lip=lipAt(run,p,x)
        const rate=Math.abs(lip.height+.198-p.y-(p.type==='factory'?0:.195))/Math.max(.1,distance+lip.z)
        ramp=Math.max(rate,ramp)
        if(rate>.12501)issues.push([p.name,'ramp',rate.toFixed(3),x])
      }
      sites++
    }
  }
  const g=graph(s),shop=s.projects.find(p=>p.type==='residence'),mill=s.projects.find(p=>p.type==='factory')
  const route=findRoute(s,shop,mill,'truck',{avoid:'ferry'})
  const leg=route.parts[0],links=leg.keys.map(k=>g.links.get(k))
  const nodes=[g.nodes.get(leg.start),...links.map(e=>g.nodes.get(e.to))]
  const v={mode:'truck',start:0,end:links.length,points:nodes.map((q,i)=>[...q.pos,i]),links:links.map(e=>e.pid)}
  for(let i=1;i<links.length;i++){
    const u=locateVehicle(s,v,i-.000001),w=locateVehicle(s,v,i+.000001)
    assert.ok(Math.hypot(w.x-u.x,w.z-u.z,w.y-u.y)<.002,'vehicle teleports between lanes')
    assert.ok(Math.cos(w.ry-u.ry)>.9999,'vehicle heading snaps')
  }
  console.log(map,{high,low,steep,ramp,sites,checked,clipped,issues:issues.slice(0,7)})
  assert.ok(steep<.12501)
  assert.ok(ramp<.12501)
  assert.equal(clipped,0)
  assert.deepEqual(issues,[])
}

