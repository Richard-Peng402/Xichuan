import assert from 'node:assert/strict'
import {largeTown} from '../tools/large-town.mjs'
import {apply} from '../src/sim/engine.mjs'
import {go} from '../tools/rail-diversion.mjs'
import {encode,decode,snapshot,digest} from '../src/sim/archive.mjs'
import {storeTables,restoreTables} from '../src/sim/tables.mjs'
import {day} from '../src/sim/common.mjs'
import {compact,unpackSave} from '../src/game/storageCodec.mjs'
import {vault} from '../src/game/vault.mjs'

const source=largeTown({count:2700})
go(source,9*day+610)
const input=JSON.stringify(source)
const camera={eye:[17,88,195],target:[30,25,50]}
const packed=encode(source,camera)
const q=decode(packed)
assert.deepEqual(q.camera,camera)
assert(JSON.stringify(q.s)===input)
assert.equal(JSON.stringify(source)===input,true,'table writer mutated live history')
assert.equal(encode(q.s,camera)===packed,true)
assert(Buffer.byteLength(packed)<Buffer.byteLength(input)*.8)
let pulses=0
const body=await snapshot(source,camera,()=>true,async()=>{pulses++})
assert(body instanceof Blob&&pulses>0)
assert.equal((await body.text())===packed,true)
for(const mode of ['memory','indexed']){
  const file=await compact(body,mode)
  assert((await unpackSave(file.body))===packed)
}
const during=await snapshot(source,camera,()=>true,async()=>apply(source,{kind:'alert'}))
assert.equal(during,null,'must cancel a mixed-revision snapshot')
const db=vault()
const prior=await db.save(q.s,camera,'先前版本','demo')
let resumed=false
const skipped=await db.save(source,camera,'取消','demo',false,{active:()=>false,resume:()=>{resumed=true}})
assert(resumed&&!skipped)
assert.equal((await db.list())[0].updated,prior.updated)
assert(encode((await db.load('demo')).s,camera)===packed)
const envelope=JSON.parse(packed)
for(const breakRow of [
  p=>p.tables.headers[0][0]='__proto__',
  p=>p.tables.headers[0][0]='constructor',
  p=>p.tables.headers[0][0]='@prototype',
  p=>p.tables.headers[0][1]=p.tables.headers[0][0],
  p=>p.tables.strings.length=0,
  p=>p.city.people[0].life[0][0]=-1,
  p=>p.city.families[0].ledger[0].pop(),
  p=>p.tables.format=3,
  p=>p.tables.headers[0][0]='[]arbitrary',
  p=>p.city.people[0].search=[-99],
  p=>p.city.families[0].benefits=[[0]]
]){
  const p=structuredClone(envelope.payload)
  breakRow(p)
  const value=JSON.stringify({check:digest(JSON.stringify(p)),payload:p})
  assert.throws(()=>decode(value),/明细表/)
}
// Format 1 never encoded ordinary objects, benefits or job applications.
const legacy={people:[{name:'华',life:[[0,1000,0]],search:{at:25,applications:[{firm:1}]}}],
  families:[{benefits:[{key:'rent',value:76}],accounts:[]}]}
restoreTables(legacy,{format:1,headers:[['at','@text']],strings:['入学']})
assert.deepEqual(legacy.people[0].life,[{at:1000,text:'入学'}])
assert.deepEqual(legacy.people[0].search.applications,[{firm:1}])
assert.deepEqual(legacy.families[0].benefits,[{key:'rent',value:76}])
const sample={people:[{life:[{at:12,text:'事迹'}],journeys:[{start:17,kind:'person',leave:undefined,why:'',steps:[
  {start:'2,4',end:'8,2',run:'该班',via:[4,1],wait:null},{start:'8,2',run:0,cost:0}]}]}],families:[{accounts:[],discussion:[],ledger:[{reason:'@会费',value:-42}]}]}
const small=storeTables(sample)
restoreTables(small.city,small.tables)
assert.deepEqual(small.city,JSON.parse(JSON.stringify(sample)))
console.log('✓ Saved',Buffer.byteLength(packed),'from',Buffer.byteLength(input),'bytes in',pulses,'slices, deterministic restore and cancellation')

