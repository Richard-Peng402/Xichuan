import assert from 'node:assert/strict'
import {editions} from '../src/sim/editions.mjs'
import {catalog} from '../src/sim/defs.mjs'
import {building,parcelModel} from '../src/models/parcels.mjs'
import {geometryKey} from '../src/bake.mjs'

// Exercise the same model cache, transformation and street-view entry as play.
// Keys depend on shape only, so recolouring an existing mesh cannot fill a slot.
const list=editions.filter(e=>e.serial>=51)
assert.equal(list.length,50)
const keys=[new Set(),new Set()],ranges=[[Infinity,0],[Infinity,0]]
let hands=0
for(let theme=0;theme<5;theme++){
  const set=list.filter(e=>e.theme===theme)
  assert.equal(set.length,10)
  assert.equal(set.filter(e=>e.type==='monument').length,5)
  assert.equal(set.filter(e=>e.type==='hall').length,theme===2?0:1)
  for(const e of set){
    const {w,d}=catalog[e.type]
    const view=parcelModel(e.type,0,e.floors,false,'',0,false,e.id)
    const heights=[]
    for(let level=0;level<2;level++){
      const [g]=building(e.type,0,e.floors,!!level,false,'',0,false,e.id)
      if(!level)assert.ok(view.some(item=>item.g===g&&item.layer==='buildings'),e.name)
      const key=geometryKey(g),tri=g.i.length/3
      assert(!keys[level].has(key),e.name+' 重复造型')
      keys[level].add(key)
      assert.equal(g.p.length,g.n.length)
      assert.equal(g.c.length*3,g.p.length*4)
      assert(g.i.every(i=>i*3<g.p.length)&&g.p.every(Number.isFinite)&&g.n.every(Number.isFinite),e.name)
      let height=0
      for(let i=0;i<g.p.length;i+=3){
        const x=g.p[i],y=g.p[i+1],z=g.p[i+2]
        if(Math.abs(x)>w/2+.004||Math.abs(z)>d/2+.004||y<.17)assert.fail([e.name,x,y,z].join(' '))
        if(e.type==='hall'&&(Math.abs(x)>23.01||z>6.01||z< -21.01))assert.fail(e.name+' 主楼进入前庭或绿化带')
        height=Math.max(height,y)
      }
      heights.push(height)
      for(const h of g.dials||[]){
        assert(h.end<=g.p.length&&h.first<h.end&&[60,720].includes(h.period),e.name)
        if(!level)hands++
      }
      ranges[level][0]=Math.min(ranges[level][0],tri)
      ranges[level][1]=Math.max(ranges[level][1],tri)
      assert(tri>0&&tri<(level?6500:80000),e.name+' '+tri)
    }
    assert(Math.abs(heights[0]-heights[1])<.8,e.name+' 远景轮廓高度不符')
    if(e.type==='hall'){
      const withForum=parcelModel(e.type,0,e.floors,true,'',0,false,e.id)
      assert.notEqual(withForum[0].g.i.length,view[0].g.i.length,e.name+' 议事廊丢失')
    }
  }
}
assert(hands>=24&&hands%2===0)
console.log('✓ 50 landmarks, both detail levels, 4 forum upgrades, '+hands+' clock hands, triangle ranges',ranges)
