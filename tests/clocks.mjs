import assert from 'node:assert/strict'
import {building} from '../src/models/parcels.mjs'
import {railGeometry} from '../src/models/railway.mjs'
import {newCity} from '../src/sim/world.mjs'
import {layouts} from '../src/sim/plans.mjs'
import {apply} from '../src/sim/engine.mjs'
import {tickClocks} from '../src/game/clocks.mjs'
import {BufferAttribute} from '../vendor/three.mjs'

const s=newCity(),layout=layouts.delta
for(const spec of [...layout.lines,layout.rail])apply(s,{kind:'plan',spec})
const rail=s.projects.at(-1)
const sources=[
  [building('hall')[0],8],
  [building('office',2,13,false,false,'',1)[0],8],
  [building('school')[0],2],
  [building('station')[0],2],
  [building('depot',0,1,false,true)[0],2],
  [railGeometry(rail,false,false),4]
]
const minutes=[720,900,555,1438,0,1440*756+345,555]
let total=0
for(const [g,hands] of sources){
  assert.equal(g.dials?.length,hands,g.name)
  const position=new BufferAttribute(g.p.slice(),3)
  const normal=new BufferAttribute(g.n.slice(),3)
  const backup=g.p.slice(),savedNormals=g.n.slice()
  const view={meshes:[{userData:{zone:'city',clock:g},geometry:{attributes:{position,normal}}}]}
  let previous
  for(const now of minutes){
    assert.equal(tickClocks(view,now),true)
    assert.equal(tickClocks(view,now),false)
    assert.equal(normal.updateRanges.length,hands)
    assert.equal(position.updateRanges.length,hands)
    let last=0
    for(const d of g.dials){
      const {origin:[ox,oy,oz],first,end,c,s,period}=d
      assert.ok(first>=last&&end>first&&end<=g.p.length&&[60,720].includes(period))
      assert.deepEqual(position.array.subarray(last,first),backup.subarray(last,first))
      assert.deepEqual(normal.array.subarray(last,first),savedNormals.subarray(last,first))
      let u=0,v=0
      const p=position.array,n=normal.array
      // Every cylinder has the same number of vertices at the hub and
      // the tip. Their projected centroid measures the hand's true angle.
      for(let i=first;i<end;i+=3){
        u+=(p[i]-ox)*c-(p[i+2]-oz)*s
        v+=p[i+1]-oy
        const outward=(p[i]-g.p[i])*s+(p[i+2]-g.p[i+2])*c
        assert.ok(Math.abs(outward)<.00003)
        assert.ok(Math.abs(Math.hypot(n[i],n[i+1],n[i+2])-1)<.00002)
      }
      const target=(now%period)*Math.PI*2/period
      assert.ok(Math.cos(Math.atan2(u,v)-target)>.9999999,[g.name,now,period,u,v])
      last=end
      total++
    }
    assert.deepEqual(position.array.subarray(last),backup.subarray(last))
    if(now===555){
      if(previous)assert.deepEqual(previous,position.array)
      previous=position.array.slice()
    }
  }
  assert.deepEqual(g.p,backup)
  assert.deepEqual(g.n,savedNormals)
}
console.log('✓',total,'clock hands across times, four directions, pause, rewind, GPU updates and immutable source geometry')
