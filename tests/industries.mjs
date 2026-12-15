import assert from 'node:assert/strict'
import {building} from '../src/models/parcels.mjs'
import {rackLayout,storageSnapshot,storedGoods,displayed} from '../src/models/stockyard.mjs'
import {newCity} from '../src/sim/world.mjs'
import {initialPlan} from '../src/sim/plans.mjs'
import {day,project,firm} from '../src/sim/common.mjs'
import {stock,trade} from '../src/sim/logistics.mjs'
import {apply,advanceTo,validate} from '../src/sim/engine.mjs'
import {encode} from '../src/sim/archive.mjs'

const faces=new Set()
for(const [sector,spec] of Object.entries(rackLayout)){
  const hi=building('factory',2,1,false,false,sector),lo=building('factory',2,1,true,false,sector)
  const counts=[]
  for(const [level,models] of [hi,lo].entries()){
    const p={id:1,type:'factory',sector,turn:0,x:0,z:0,y:0}
    const goods=storedGoods([[p,spec.count]],!!level)
    assert.equal(goods.reduce((a,t)=>a+t.poses.length,0),spec.count)
    let triangles=0
    for(const {g,poses} of [...models.map(g=>({g,poses:[{x:0,y:0,z:0}]})),...goods]){
      assert.ok(g.i.every(i=>i*3<g.p.length)&&g.n.every(Number.isFinite))
      for(const pos of poses)for(let i=0;i<g.p.length;i+=3){
        assert.ok(Math.abs(g.p[i]+pos.x)<=38.01&&Math.abs(g.p[i+2]+pos.z)<=30.01,sector+' extends beyond site')
      }
      triangles+=g.i.length/3*poses.length
    }
    counts.push(triangles)
  }
  assert.ok(counts[1]<counts[0]*.55)
  assert.equal(hi.length,sector==='farm'?3:2)
  assert.ok(!faces.has(hi[0]))
  faces.add(hi[0])
  assert.equal(displayed(sector,0),0)
  assert.equal(displayed(sector,spec.unit*700),spec.count)
  console.log('✓',sector,'triangles near/far including full stockyard',counts.join('/'))
}

const s=newCity()
apply(s,{kind:'blueprint'})
advanceTo(s,138*day+980)
const mill=s.projects.find(p=>p.type==='factory'),f=firm(s,mill.firm)
const depot=s.projects.find(p=>p.type==='depot')
stock(f,'machinery',10.4)
const snapshot=()=>storedGoods(storageSnapshot(s)).reduce((a,e)=>a+e.poses.length,0)
assert.equal(snapshot(),8)
const before=encode(s)
snapshot();snapshot()
assert.equal(encode(s)===before,true,'render should not write inventory')
const moved=trade(s,'export','machinery',f.stock.machinery,f.price,mill.id,depot.id)
assert.ok(moved>10)
assert.equal(snapshot(),0)
assert.equal(f.stock.machinery,0)
assert.ok(f.receivable>0)
validate(s)
console.log('✓ a dispatched order immediately clears available yard stock, leaves receivable in transit')

