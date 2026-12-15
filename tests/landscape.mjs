import assert from 'node:assert/strict'
import {city} from '../src/city.mjs'
import {preset} from '../src/presets.mjs'
import {heightAt} from '../src/heightfield.mjs'
import {floorSurvey} from '../src/bathymetry.mjs'
import {clearance,roots} from '../src/models/contact.mjs'
import {riparian} from '../src/models/banks.mjs'
import {preparedLandscape} from '../src/models/earth.mjs'
import {sample,surveyed} from '../tools/assetSets.mjs'
import {sprayData,leafPixels,crownFor,streetSpecies,treeCore} from '../src/botany.mjs'
let placements=0,triangles=0,banks=0,slopes=0
function check(entries,label){
  const land=entries.find(e=>e.layer==='terrain').g
  const map=land.name==='Hills'?{p:land.p,columns:441}:land
  const water=entries.find(e=>e.layer==='water').g
  const survey=floorSurvey(land),uv=survey.uv(water)
  for(let i=0;i<water.i.length;i+=3){
    const a=water.i[i],b=water.i[i+1],c=water.i[i+2]
    const mid=(p,m,k)=>(p[m*a+k]+p[m*b+k]+p[m*c+k])/3
    const x=mid(water.p,3,0),z=mid(water.p,3,2)
    if(Math.max(Math.abs(x),Math.abs(z))>(land.name==='Hills'?251:402))continue
    const u=mid(uv,2,0),v=mid(uv,2,1),j=4*(Math.floor(v)*survey.width+Math.floor(u))
    const q=u%1,r=v%1,h=survey.heights
    const y=h[j]+(q>=r?q*(h[j+1]-h[j])+r*(h[j+3]-h[j+1]):q*(h[j+3]-h[j+2])+r*(h[j+2]-h[j]))
    assert(Math.abs(y-heightAt(map,x,z))<.00052,label+' riverbed '+x+' '+z)
    triangles++
  }
  for(const e of entries.filter(e=>e.layer==='wild')){
    const contact=roots(e.g)
    assert(contact.length,e.g.name)
    for(const p of e.poses){
      placements++
      if(e.g.name.startsWith('Water margin'))banks++
      if(p.qw!==undefined){
        assert(Math.abs(Math.hypot(p.qx,p.qy,p.qz,p.qw)-1)<.0000001)
        slopes++
      }
      const gap=clearance(map,contact,p)
      if(gap>1e-5)assert.fail([label,e.g.name,'gap',gap,'at',p.x,p.z].join(' '))
    }
  }
}
for(const k of [0,1,2]){
  const data=leafPixels(k)
  assert.equal(data.length,4*256**2)
  const n=data.filter((t,i)=>i%4===3&&t>=128).length
  assert(n>256**2*.20&&n<256**2*.53)
}
for(let k=0;k<25;k++){
  if(k>=10&&k<streetSpecies){
    assert.equal(crownFor('Species '+k,true),null)
    continue
  }
  assert.equal(crownFor('Species '+k,true),k)
  assert.equal(crownFor('Species '+k),k<6||k>=streetSpecies?k:null)
  const {p,n,uv,i,kind}=sprayData(k)
  if(k>=streetSpecies){
    let trunk
    treeCore({component:g=>trunk=g},k)
    assert(!trunk.uv)
    for(let j=1;j<p.length;j+=3)assert(p[j]*.713>2.34)
    for(let j=1;j<trunk.p.length;j+=3){
      if(Math.hypot(trunk.p[j-1],trunk.p[j+1])>.56)assert(trunk.p[j]*.713>2.34)
    }
  }
  assert.equal(uv.length*3,p.length*2);assert.equal(n.length,p.length)
  assert([0,1,2].includes(kind)&&Math.max(...i)<p.length/3)
  for(let i=0;i<n.length;i+=3)assert(Math.abs(1-Math.hypot(n[i],n[i+1],n[i+2]))<.00001)
}
check(city(),'gallery')
for(const map of ['delta','bay','fjord']){
  const base=riparian(preset(map),map)
  check(base,map)
  check(preparedLandscape(base,surveyed(map).projects),map+' grades')
  if(map==='delta')check(preparedLandscape(base,sample('city').projects),'qinglu')
}
console.log('Ground contact and water survey passed',{placements,banks,slopes,triangles})
