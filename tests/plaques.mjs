import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {inscribed} from '../src/models/plaques.mjs'
import {district} from '../src/models/cityscape.mjs'
import {serviceStops} from '../src/models/stops.mjs'
import {decode,encode} from '../src/sim/archive.mjs'
import {apply} from '../src/sim/engine.mjs'
import {busMap} from '../src/sim/transit.mjs'

const sample=name=>decode(readFileSync(new URL('../examples/'+name+'.qichuan.json',import.meta.url),'utf8')).s
const signs=(s,low=false)=>inscribed(district(s.projects,low,'city',s))
function check(s){
  const plates=signs(s),stops=serviceStops(s)
  for(const p of plates){
    assert([p.x,p.y,p.z,p.angle,p.w,p.h].every(Number.isFinite))
    assert.equal(typeof p.title,'string')
    if(p.compass){
      assert(['西东','东西','南北','北南'].includes(p.compass))
      const road=s.projects.find(q=>q.name===p.title)
      assert(road?.points)
      assert(road.points.some(q=>Math.hypot(p.x-q[0],p.z-q[1])<13))
    }
  }
  const via=busMap(s).via
  for(const [section,label] of stops)assert.equal(via.get(section).service.label,label)
  assert.deepEqual(plates.filter(p=>p.role==='line').map(p=>p.title).sort(),Array.from(stops.values()).sort())
  assert.deepEqual(plates.filter(p=>p.role==='bus').map(p=>p.title).sort(),Array.from(stops.values(),t=>t.split(' ')[0]).sort())
  assert.deepEqual(signs(s,true),[])
  return plates
}
const s=sample('south'),original=encode(s)
const before=check(s)
assert.equal(encode(s)===original,true)
const shop=s.projects.find(p=>p.name==='农贸市场'),road=s.projects.find(p=>p.name==='南洲大道')
const old=before.filter(p=>p.title===road.name)
assert.deepEqual(new Set(old.map(p=>p.compass)),new Set(['东西','西东']))
const company=s.firms[shop.firm-1],name=company.name
for(const bad of ['\t',null,{},'1234567890'.repeat(2),'标题<测试>','路名\u202e'])assert.throws(()=>apply(s,{kind:'rename',id:shop.id,name:bad}))
assert.equal(encode(s)===original,true)
const visual=s.visualVersion
apply(s,{kind:'rename',id:road.id,name:' 西河滨江大道 '})
apply(s,{kind:'rename',id:shop.id,name:'春华市场'})
assert.equal(company.name,name)
assert.equal(s.visualVersion,visual+2)
const restored=decode(encode(s)).s
const revised=check(restored)
assert(!revised.some(p=>['南洲大道','农贸市场'].includes(p.title)))
assert.deepEqual(revised.filter(p=>p.title==='西河滨江大道'),old.map(p=>({...p,title:'西河滨江大道'})))
assert(revised.some(p=>p.role==='shop'&&p.title==='春华市场'))
const q=sample('city')
const current=check(q)
apply(q,{kind:'trunk',from:12,to:33,via:[44,45,47],out:'peak',back:'shift'})
const proposed=check(q)
assert.notDeepEqual(proposed,current)
apply(q,{kind:'trunk',from:0,to:0})
assert.deepEqual(check(q),current)
console.log('Road names, shop fronts and both directions of bus lines passed',before.length,current.length,proposed.length)

