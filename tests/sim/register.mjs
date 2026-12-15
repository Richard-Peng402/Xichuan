import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decode,encode} from '../../src/sim/archive.mjs'
import {apply,validate} from '../../src/sim/engine.mjs'
import {day,project} from '../../src/sim/common.mjs'
import {names,watchOf,search,snapshot,recordOf} from '../../src/sim/register.mjs'
import {go} from '../../tools/rail-diversion.mjs'

let s=decode(readFileSync(new URL('../../examples/city.qichuan.json',import.meta.url),'utf8')).s
const baseline=decode(encode(s)).s
const t=s.now
const results=search(s,'汀兰 夜班','person')
assert.ok(results.length>0)
for(const r of results){
  const a=recordOf(s,r.kind,r.id)
  assert.equal(a.job.shift,'night')
  assert.ok(project(s,s.families[a.family-1].home).name.includes('汀兰'))
}
assert.equal(search(s,'市长','person')[0].id,s.council.head.resident)
assert.equal(search(s,'#1','all').length,5)
assert.equal(search(s,'<script>','all').length,0)
const act=(record,id,mode)=>apply(s,{kind:'watch',record,id,mode})
assert.throws(()=>act('constructor',1,'add'))
for(const kind of Object.keys(names)){
  const items=search(s,'',kind)
  for(const item of items){
    const w=act(kind,item.id,'add')
    assert.deepEqual(w.state,snapshot(s,kind,item.id))
    assert.equal(w.at,t)
    assert.throws(()=>act(kind,item.id,'add'))
  }
}
const count=s.watchlist.length
s=decode(encode(s)).s
const stored=structuredClone(watchOf(s,'project',17))
for(const city of [s,baseline])go(city,t+46*day)
const w=watchOf(s,'project',17)
assert.deepEqual(w,stored)
assert.notDeepEqual(w.state,snapshot(s,'project',17))
assert.equal(s.watchlist.length,count)
console.log('✓',count,'references persist through load and city evolution')
act('project',17,'reset')
assert.equal(w.at,s.now)
act('project',17,'remove')
assert.ok(!watchOf(s,'project',17))
const wrong=decode(encode(s)).s
wrong.watchlist.push(wrong.watchlist[0])
assert.throws(()=>validate(wrong),/关注/)
delete s.watchlist
assert.equal(s.revision,baseline.revision+count+2)
s.revision=baseline.revision
assert.ok(encode(s)===encode(baseline))
console.log('✓ duplicate detection, no impact on event queue, election, economy or household outcomes')
