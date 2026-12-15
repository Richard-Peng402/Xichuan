// Exact historical choices and a planner-sponsored petition use the same
// council process as a normal policy. Relocation cannot rewrite testimony.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {apply,validate} from '../../src/sim/engine.mjs'
import {circumstance} from '../../src/sim/participation.mjs'
import {reconsideration} from '../../src/sim/civic.mjs'
import {encode,decode} from '../../src/sim/archive.mjs'
import {day} from '../../src/sim/common.mjs'
import {go} from '../../tools/rail-diversion.mjs'

const city=()=>decode(readFileSync(new URL('../../examples/city.qichuan.json',import.meta.url),'utf8')).s
const s=city(),c=s.community.cases.find(q=>q.id===44)
assert.deepEqual([c.id,c.topic,c.members,c.voices,c.recognised,c.reviewPath.route],[44,'medical',4,2,19,'limited'])
assert.deepEqual(c.signers,[272,275])
assert.deepEqual(c.roll.map(x=>x[1]),[28,28,25,25])
const first=circumstance(c.roll[0])
assert(!first.signed&&first.odds===78.62&&first.id===194)
const filing=structuredClone(c.roll)
const bill={kind:'presentPetition',id:44}
assert.throws(()=>apply(s,{kind:'presentPetition',id:26}),/没有可补提/)
const m=apply(s,bill)
assert.equal(s.policy.health,100)
assert.equal(m.sponsor,'规划者')
assert.equal(m.status,'queued')
assert.equal(c.motion,m.id)
assert.equal(m.data.case,c.id)
assert.throws(()=>apply(s,bill),/没有可补提/)
const q=decode(encode(s)).s,end=s.now+21*day
go(s,end);go(q,end)
assert(encode(s)===encode(q))
assert(m.status==='passed'&&m.yes===9&&s.policy.health===110)
assert.equal(s.projects[20].capacity,100)
assert.deepEqual(filing,c.roll)
const other=city()
const conflict=apply(other,{kind:'policy',key:'health',value:115})
assert(reconsideration(other,other.community.cases.at(-1)).reason)
assert.throws(()=>apply(other,bill),/已有提案/)
go(other,conflict.due)
assert.throws(()=>apply(other,bill),/不同/)
const bad=city()
bad.community.cases.at(-1).roll[0][0]*=-1
assert.throws(()=>validate(bad),/社会诉求/)
const full=decode(gunzipSync(readFileSync(new URL('../../examples/chengpu.qichuan.json.gz',import.meta.url))).toString()).s
const {hub,lastRun}=full.casefile
apply(full,{kind:'close',id:hub,minutes:480})
go(full,lastRun)
const event=full.community.cases.findLast(r=>r.topic==='suspension')
assert.deepEqual([event.members,event.voices,event.signers.length],[912,595,595])
assert.equal(event.roll.length,event.members)
assert.deepEqual(event.roll.filter(t=>t[0]>0).map(t=>t[0]),event.signers)
assert(event.signers.slice(60).every(id=>full.people[id-1].lastPetition.issue===event.id))
assert.throws(()=>apply(full,{kind:'presentPetition',id:event.id}),/没有可补提/)
console.log('✓ All signatures, unvoiced losses, actual dwelling at filing, agenda, forecast and refile protection')

