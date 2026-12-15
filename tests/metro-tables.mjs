import assert from 'node:assert/strict'
import {largeTown} from '../tools/large-town.mjs'
import {go} from '../tools/rail-diversion.mjs'
import {tableWriter,restoreTableChunks,restoreTables} from '../src/sim/tables.mjs'

// Exercise the size selector on a small corpus, without generating a second
// metropolis in CI. Families precede people in the streaming archive.
function write(source,threshold){
  const writer=tableWriter({people:{length:threshold}})
  const city={}
  for(const key of Object.keys(source))city[key]=source[key].map(a=>writer.record(key,a))
  return {city,tables:writer.finish()}
}
function restore(saved){
  const {city,tables}=structuredClone(saved)
  let progress=0
  for(const value of restoreTableChunks(city,tables)){
    assert(value>progress&&value<=1)
    progress=value
  }
  return city
}
const town=largeTown({count:1500})
go(town,town.now+1440)
const source={families:town.families,people:town.people}
// Eight realistic shift comparisons per applicant, including rejected ones.
for(const a of source.people)if(a.search?.applications.length){
  const rows=a.search.applications
  a.search.applications=Array.from({length:8},(_,i)=>({
    ...rows[i%rows.length],firm:11+i,score:8888-i*322,applied:77163-i*377
  }))
  a.jobReason='本轮 8 个申请均未进入录用名单'
}
const original=JSON.stringify(source)
const old=write(source,99999),dense=write(source,100000)
assert.equal(old.tables.columns,undefined)
assert.equal(dense.tables.columns,1)
assert.equal(JSON.stringify(restore(old)),original)
assert.equal(JSON.stringify(restore(dense)),original)
assert.equal(JSON.stringify(source),original)
assert.equal(JSON.stringify(write(restore(dense),100000)),JSON.stringify(dense))
const bytes=s=>Buffer.byteLength(JSON.stringify(s))
assert(bytes(dense)<bytes(old)*.8)
console.log('✓ 1500-person table sample with eight applications per search',bytes(old),'→',bytes(dense),'bytes')

// Keep the ordinary tuple for a nonrepresentable number, without discarding
// the rest of the applicant or rounding the interview score.
const compact={name:'李青',id:7,age:31,temper:'稳健',search:{at:34,applications:[{firm:1,score:2551}]}}
const exact=structuredClone(compact)
exact.health=81.99991
exact.search.applications[0].score=2551.007
const sample={people:[compact,exact],families:[]}
const saved=write(sample,100000)
const [short,long]=saved.city.people
assert(short.$[0]<0&&typeof short.$[1]==='string'&&typeof short.$[2]==='string')
assert(long.$[0]>=0&&Array.isArray(long.$.at(-2)))
assert.deepEqual(restore(saved),sample)
for(const damage of [
  (o,t)=>delete t.columns,
  (o,t)=>t.columns=2,
  (o,t)=>t.main[0][2]='constructor',
  (o,t)=>t.main[0][2]=t.main[0][1],
  (o,t)=>t.strings.length=0,
  o=>o.$[0]=-9000,
  o=>o.$.push(0),
  o=>o.$[1]=o.$[1].slice(0,-1),
  o=>o.$[1]+=o.$[1],
  o=>o.$[2]+=o.$[2],
  o=>o.$[2]=o.$[2].slice(0,-1)
]){
  const {city,tables}=structuredClone(saved)
  damage(city.people[0],tables)
  assert.throws(()=>restoreTables(city,tables),/明细表/)
}
console.log('✓ old main tuples, lossless fallback, single-record bounds and malformed streams')
