import assert from 'node:assert/strict'
import {editions} from '../src/sim/editions.mjs'
import {catalog} from '../src/sim/defs.mjs'
import {building} from '../src/models/parcels.mjs'
import {kit} from '../src/mesh.mjs'
import {transform} from '../src/models/craft.mjs'
import {westBuilding} from '../src/models/west.mjs'
import {dockX} from '../src/models/loadingDock.mjs'
import {geometryKey} from '../src/bake.mjs'

const list=editions.filter(e=>e.theme>=1&&e.theme<=3&&e.serial<=50)
assert.equal(list.length,150)
const shapes=[new Set(),new Set()],peaks=[0,0]
let total=0
function inspect(e,low,upgrade=false,vacant=false,mesh){
  const g=mesh??building(e.type,0,e.floors,low,upgrade,'',0,vacant,e.id)[0]
  const {p,n,i,plates=[]}=g
  const {w,d}=catalog[e.type]
  const key=geometryKey(g),label=[e.code,e.floors,low,upgrade,vacant].join('/')
  assert.ok(p.length===n.length&&p.length%3===0&&i.length%3===0,label)
  assert.ok(i.length>0&&i.length/3<=(low?5000:40000),label+' triangles '+i.length/3)
  peaks[+low]=Math.max(peaks[+low],i.length/3)
  let top=0
  for(let j=0;j<p.length;j+=3){
    if(!(Math.abs(p[j])<=w*.5&&Math.abs(p[j+2])<=d*.5&&p[j+1]>=.194&&Number.isFinite(p[j+1])))assert.fail(label+' outside plot at '+p.slice(j,j+3))
    if(!Number.isFinite(n[j]+n[j+1]+n[j+2]))assert.fail(label+' invalid normal')
    top=Math.max(top,p[j+1])
  }
  for(let j=0;j<i.length;j++)if(i[j]*3>=p.length)assert.fail(label+' index '+i[j])
  assert.ok(top>=e.floors*3,label+' height '+top)
  if(e.group===5){
    const roof=.195+4.682+(e.floors-1)*(e.type==='office'?3.876:3.384)
    const crown=e.theme===1?2.731:e.theme===2?10.97:11.012
    assert.ok(top>=roof+crown,label+' incomplete tower '+top)
  }
  if(!low&&e.type==='shop'){
    if(vacant)assert.ok(plates.some(p=>p.text==='招 租'&&p.role==='terminal'),label)
    else assert.equal(plates.filter(p=>p.role==='shop').length,1,label)
  }
  if(!low&&e.type==='depot'){
    const bays=plates.filter(p=>p.role==='loading')
    assert.deepEqual(bays.map(p=>p.text),['1','2','3','4'],label)
    for(const p of bays){
      assert.ok(Math.abs(p.x-dockX(+p.text)-.676)<.001,label)
      assert.ok(Math.abs(p.z-5.0145)<.001,label)
    }
    assert.equal(plates.filter(p=>p.role==='departures').length,+upgrade,label)
  }
  total++
  return {top,key}
}
for(const e of list){
  const check=(up,empty)=>{
    const near=inspect(e,false,up,empty),far=inspect(e,true,up,empty)
    assert.ok(Math.abs(near.top-far.top)<=1.68,e.code+' LOD heights '+near.top+' '+far.top)
    return [near.key,far.key]
  }
  const base=check(false,false)
  for(let i=0;i<2;i++){
    assert.ok(!shapes[i].has(base[i]),e.code+' duplicate mesh')
    shapes[i].add(base[i])
  }
  const shop=e.type==='shop'
  if(shop||catalog[e.type].public){
    const changed=check(!shop,shop)
    for(let i=0;i<2;i++)assert.notEqual(changed[i],base[i],e.code+' missing state change')
  }
}
console.log('欧式、复古、哥特',list.length,'款，共',total,'张网格，近景和远景三角面上限',...peaks)


// Existing cities may have heights absent from the build catalogue. Exercise
// the actual generator independently of parcel caching and edition matching.
const adapted=[
  [28,[3]],[37,[5]],[42,[9]],[44,[11]],[45,[13]],
  [46,[9]],[48,[11,13,14]],[50,[16,17,19,20,21,22,23,24]]
]
function draw(e,low,vacant){
  const k=kit('Restyled '+e.code+(low?' distance':''))
  westBuilding(transform(k,0,.195,0),e,low,false,vacant)
  return k.finish()
}
const variants=total
for(const theme of [1,2,3])for(const [serial,heights] of adapted){
  const source=list.find(e=>e.theme===theme&&e.serial===serial)
  const pitch=source.group===5?(source.type==='office'?3.876:3.384):3.312
  for(const low of [false,true]){
    const original=draw(source,low,false)
    const before=geometryKey(original)
    let top=0
    for(let i=1;i<original.p.length;i+=3)top=Math.max(top,original.p[i])
    for(const floors of heights){
      const e={...source,floors}
      const state=inspect(e,low,false,false,draw(e,low,false))
      assert.notEqual(state.key,before,e.code+' missing variant')
      const expected=top+(floors-source.floors)*pitch
      assert.ok(Math.abs(state.top-expected)<.005,e.code+' height '+state.top+' expected '+expected)
      if(e.type==='shop'){
        const empty=inspect(e,low,false,true,draw(e,low,true))
        assert.notEqual(empty.key,state.key,e.code+' missing vacancy')
      }
    }
    assert.equal(geometryKey(draw(source,low,false)),before,source.code+' modified original')
  }
}
console.log('旧城换装增加',total-variants,'张网格，原层数与标准几何均已核对')

