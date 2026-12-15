// Exercise an exported, pre-expansion city in memory without touching the source save.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {calendar,day} from '../src/sim/common.mjs'
import {completeServices,connectServices} from '../src/sim/current.mjs'
import {encode,decode} from '../src/sim/archive.mjs'
import {validate} from '../src/sim/engine.mjs'
import {go} from '../tools/rail-diversion.mjs'
const filename=process.env.HISTORIC||'examples/city.qichuan.json'
const file=readFileSync(filename)
const {s,camera}=decode((filename.endsWith('.gz')?gunzipSync(file):file).toString())
const t=s.now,original=s.population,journeys=s.traffic.counter
assert.ok(!s.pending.length,'Use an old city with no pending mandatory decisions')
const funds=structuredClone(s.funds)
connectServices(s)
assert.deepEqual(s.funds,funds)
assert.equal(s.now,t)
assert.equal(s.population,original)
assert.ok(completeServices(s))
validate(s)
const until=calendar(t).end+day*2
console.log('✓ activated',s.name,calendar(t).stamp,original,'people, heading to',calendar(until).stamp)
go(s,until)
assert(s.market.credit.history.length&&s.society.history.length)
assert(s.traffic.counter>journeys)
const data=encode(s,camera),copy=decode(data)
assert.ok(encode(copy.s,copy.camera)===data)
assert.ok(completeServices(copy.s))
console.log('✓',calendar(until).stamp,s.population,'people',s.traffic.counter-journeys,'trips',s.services.response.count,'calls',Buffer.byteLength(data),'bytes')
