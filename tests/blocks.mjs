import assert from 'node:assert/strict'
import {catalog,designs} from '../src/sim/defs.mjs'
import {newCity} from '../src/sim/world.mjs'
import {apply} from '../src/sim/engine.mjs'
import {layouts} from '../src/sim/plans.mjs'
import {encode,decode} from '../src/sim/archive.mjs'
import {roofHeight} from '../src/game/viewport.mjs'
import {building} from '../src/models/parcels.mjs'

let count=0
for(const [type,options] of Object.entries(designs)){
  const def=catalog[type],[a,b]=def.levels
  const contours=new Set()
  for(let style=0;style<options.length;style++){
    let maxTriangles=0,ratio=0
    const heights=[]
    for(let n=a;n<=b;n++){
      const skin=n%6
      const near=building(type,skin,n,false,false,'',style)
      const far=building(type,skin,n,true,false,'',style)
      const cubes=[]
      for(const pieces of [near,far]){
        const box=[0,-Infinity,0,0]
        for(const g of pieces){
          assert.ok(g.p.every(Number.isFinite)&&g.n.every(Number.isFinite)&&g.i.every(i=>i*3<g.p.length))
          assert.equal(g.p.length,g.n.length)
          for(let v=0;v<g.p.length;v+=3){
            box[0]=Math.max(box[0],Math.abs(g.p[v]))
            box[1]=Math.max(box[1],g.p[v+1])
            box[2]=Math.max(box[2],Math.abs(g.p[v+2]))
          }
          box[3]+=g.i.length/3
        }
        assert.ok(box[0]<=def.w/2+.012&&box[2]<=def.d/2+.012,type+'/'+style+' '+box)
        cubes.push(box)
      }
      if(n===a)contours.add(near[0].i.length)
      heights.push(cubes[0][1])
      const fit=roofHeight({type,floors:n,style})
      assert.ok(fit+.07>=cubes[0][1]&&fit<=cubes[0][1]+3.6,[type,n,style,fit,cubes[0][1]])
      maxTriangles=Math.max(maxTriangles,cubes[0][3])
      ratio=Math.max(ratio,cubes[1][3]/cubes[0][3])
      if(style)assert.ok(Math.abs(cubes[0][1]-cubes[1][1])<.75,'lost roof silhouette '+[type,style,n,cubes[0][1],cubes[1][1]])
      count++
    }
    if(style)assert.ok(heights.every((v,i)=>!i||v>heights[i-1]+2.5),type+': '+heights)
    console.log(type,options[style],maxTriangles,'max triangles',ratio.toFixed(2),'far / near')
    assert.ok(maxTriangles<65000&&ratio<.70)
  }
  assert.equal(contours.size,options.length)
}
for(const i of [0,1,2])assert.notEqual(building('shop',3,2,false,false,'',i,true)[0].i.length,building('shop',3,2,false,false,'',i,false)[0].i.length)
const s=newCity()
apply(s,{kind:'plan',spec:layouts.delta.lines[2]})
const spec=layouts.delta.lots.find(p=>p.type==='residence')
const before=encode(s)
for(const style of [-1,3,'2',1.5,NaN])assert.throws(()=>apply(s,{kind:'plan',spec:{...spec,style}}))
assert.equal(encode(s),before)
apply(s,{kind:'plan',spec:{...spec,style:2}})
assert.equal(decode(encode(s)).s.projects[1].style,2)
console.log('✓',count,'floor and facade combinations, vacancy shutters and exact style save/reload')
