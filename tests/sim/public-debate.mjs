import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {decode,encode} from '../../src/sim/archive.mjs'
import {foundCity,connectServices,completeServices} from '../../src/sim/current.mjs'
import {forecast} from '../../src/sim/council.mjs'
import {reviewDesk} from '../../src/sim/mandates.mjs'
import {day} from '../../src/sim/common.mjs'
import {go} from '../../tools/rail-diversion.mjs'

const old=decode(readFileSync('examples/city.qichuan.json','utf8')).s
const authorization=structuredClone(old.council.departments)
assert(!completeServices(old));connectServices(old)
for(const [k,d] of Object.entries(authorization))assert.deepEqual(old.council.departments[k],d)
assert.equal(Object.keys(old.council.departments).length,12)
assert(completeServices(old))
const before=encode(old)
connectServices(old);assert.equal(before===encode(old),true)
assert.throws(()=>apply(old,{kind:'appoint',key:'mayor',choice:1}))
assert.equal(old.council.press.at(-1).key,'health')
apply(old,{kind:'appoint',key:'health',choice:-1})
assert.equal(reviewDesk(old,'health').proposal,undefined)
apply(old,{kind:'appoint',key:'health',choice:2})
apply(old,{kind:'delegate',key:'health',rank:2})
const m=apply(old,{kind:'policy',key:'health',value:110})
assert(m.consulted.publicSide>0&&m.consulted.co==='treasury'&&m.consulted.chief)
const votes=forecast(old,m).votes
assert(votes.some(v=>v.brief>0))
const restored=decode(encode(old)).s
for(const s of [old,restored]){
  go(s,s.now+35*day)
  validate(s)
  assert(s.council.press.length>=4)
  assert(s.motions.some(m=>m.department==='health'&&m.autonomous))
}
assert.equal(encode(old)===encode(restored),true)
const bad=structuredClone(old)
bad.council.departments.health.rank=4
assert.throws(()=>validate(bad),/行政部门/)
for(const key of ['junction','subway','civic']){
  const s=decode(readFileSync('examples/'+key+'.qichuan.json','utf8')).s
  assert(completeServices(s))
  go(s,s.now+day*35)
  validate(s)
  if(key==='civic'){
    assert(s.motions.some(m=>m.type==='annual'&&m.data.envelope))
    assert(s.services.response.count>16&&s.market.credit.history.length>0)
    assert(s.people.some(a=>a.degree))
  }
  console.log(key,s.population,s.council.press.length,'reports',s.services.response.count,'emergencies')
}
for(const map of ['delta','bay','fjord']){
  const v=foundCity({map})
  apply(v,{kind:'blueprint'})
  go(v,365*day)
  validate(v)
  assert(v.population>0)
  assert.equal(encode(v)===encode(decode(encode(v)).s),true)
  console.log(map,v.population,'residents after 365 days')
}
