import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {sequenceBuffer,sequencePattern,packSequence,unpackSequence} from '../src/sim/sequence.mjs'
import {restoreTables,storeTables} from '../src/sim/tables.mjs'
import {encode,decode,snapshot,readArchive} from '../src/sim/archive.mjs'
import {vault} from '../src/game/vault.mjs'
import {apply} from '../src/sim/engine.mjs'

const buffer=sequenceBuffer()
const patterns=[['at','value','balance','optional'],['id','[]steps'],['@start','@end','via','sections','cost']].map(sequencePattern)
const pack=r=>packSequence(r,patterns,buffer)
function checkRows(rows){
  const text=pack(rows)
  assert.equal(typeof text,'string')
  assert.match(text,/^[\w-]+$/)
  const copy=unpackSequence(text,patterns)
  assert.deepEqual(copy,rows)
  assert.equal(pack(copy),text)
  return text
}
const limit=2**50-1
const boundary=checkRows([[0,-limit,-0.01,412.13,true],[0,limit,0,-14.02,null],[0,-limit,476.14,0,false],[0,limit,4.72,-1.01,0]])
const single=checkRows([[1,45,[[2,14,78,[0,1,2,4],[13,22],16.33],[2,78,14,[4,2,1,0],[],0]]]])
const rows=[]
for(let i=0;i<99;i++)rows.push([0,2350000+21*i,Math.round(Math.cos(i)*1393185)/100,i*.25,i%3===0?null:i%4===0])
checkRows(rows)
for(let i=0;i<single.length;i++)assert.throws(()=>unpackSequence(single.slice(0,i),patterns))
for(const broken of ['__','gA','A.A','荟','AAAAAAAAAAAAAAAA?',single+'-','A'+boundary.slice(2,5),'A'.repeat(12001)]){
  assert.throws(()=>unpackSequence(broken,patterns),/数列/)
}
for(const odd of [[[0,limit+1,0,0,true]],[[0,2,1.003,3,false]],[[0,2,0,0,'未入字典']],Array(3800).fill([0,0,0,0,true])]){
  assert.equal(pack(odd),odd)
}
// Absolute amounts, deltas (also negative), identity 0, nulls and truth
// values may coexist. Unsupported values stay in literal JSON tuples.
const draft={people:Array.from({length:6500},(_,i)=>({name:'市民'+i,life:[{at:i,text:'搬家'}],
    pastVotes:[{at:0,term:1,participated:false,party:null},{at:2000,term:2,participated:true,party:0}],
    journeys:[{id:i,person:i,start:17,kind:'person',why:'',steps:[
      {start:'2,4',end:'8,2',sections:[31,32,33],via:[4,1],wait:null},{start:'8,2',run:0,cost:0}]}]})),
  families:[{id:1,ledger:[{at:34,value:17.00012,balance:194.03,reason:'工资'}],accounts:[{at:37,cash:24.78}]}]}
const test=storeTables(draft)
assert.equal(test.tables.format,3)
assert.equal(typeof test.city.people[0].journeys,'string')
assert.equal(typeof test.city.people[0].pastVotes,'string')
assert(Array.isArray(test.city.families[0].ledger))
for(const damage of [
  p=>p.city.people[0].life+='.',
  p=>p.city.people[0].journeys='-',
  p=>p.city.people[0].pastVotes='',
  p=>p.tables.headers[0][0]='__proto__',
  p=>p.tables.strings.length=0,
  p=>p.tables.sequences=0
]){
  const part={city:{people:[structuredClone(test.city.people[0])],families:[]},tables:structuredClone(test.tables)}
  damage(part)
  assert.throws(()=>restoreTables(part.city,part.tables),/明细表/)
}
restoreTables(test.city,test.tables)
assert(JSON.stringify(test.city)===JSON.stringify(draft))
console.log('✓ lossless signed deltas, monetary precision, nested trips and ballots, rejected altered and truncated streams')

// The household array comes first in a normal save. More unique wages than
// the dictionary can hold must not force every later journey into plain JSON.
function checkLongHistory(){
  const raw={
    families:Array.from({length:3300},(_,id)=>({
      id:id+1,
      discussion:Array.from({length:25},(_,j)=>({at:j,text:'住户 '+id+' · 区域岗位月薪 '+(id*25+j)+' 元。'})),
      accounts:[{at:11,rentPaid:1905.88,seniorGap:133.37}],
      ledger:[{at:5,benefit:'rent',eligibleAmount:.5,balance:15.8}]
    })),
    people:Array.from({length:6500},(_,id)=>({
      name:'住户 '+id,
      life:[{at:1,text:'编号 00007，1234567890234567890 元，-0.07。 🍵'}],
      journeys:[{at:2,steps:[{mode:'bus',run:'B1tkjqj1/'+(17243036+id),line:'1 路'}]}]
    }))
  }
  const dense=storeTables(raw)
  assert(dense.tables.strings.length<64)
  for(const list of ['accounts','ledger','discussion'])assert.equal(typeof dense.city.families[0][list],'string')
  assert(dense.city.people.every(p=>typeof p.journeys==='string'))
  restoreTables(dense.city,dense.tables)
  assert(JSON.stringify(raw)===JSON.stringify(dense.city))
  // Before the additional cent columns, an exact whole-yuan entry was legal.
  const header=['at','rentPaid','seniorGap','eligibleAmount']
  const old={people:[],families:[{accounts:packSequence([[0,100,2350,42,3]],[sequencePattern(header)],buffer)}]}
  restoreTables(old,{format:3,sequences:1,headers:[header],strings:[]})
  assert.deepEqual(old.families[0].accounts,[{at:100,rentPaid:2350,seniorGap:42,eligibleAmount:3}])
  for(const [token,value] of [['~text',[]],['~text',[2]],['~text',[-1]],['~text',[0,0]],['~run',[1.25]],['~money',[1]],['#at',1]]){
    const broken={families:[],people:[{life:[[0,value]]}]}
    assert.throws(()=>restoreTables(broken,{format:3,sequences:1,headers:[[token]],strings:['a'.repeat(65)]}),/明细表/)
  }
  console.log('✓ 82,500 distinct pay messages, bus runs, leading zeroes, exact cents and legacy whole-yuan columns')
}
checkLongHistory()

const key=process.env.SEQUENCE_SAMPLE||new URL('../examples/chengpu.qichuan.json.gz',import.meta.url)
const bytes=readFileSync(key),raw=gunzipSync(bytes).toString()
const hash=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex')
const {s,camera}=decode(raw),before=hash(s)
const value=encode(s,camera)
assert(value.includes('"tables":{"format":3,"sequences":1,'))
const compact=gzipSync(value,{level:6})
console.log('✓ dense archive, raw',Buffer.byteLength(raw),'→',Buffer.byteLength(value),'gzip',bytes.length,'→',compact.length)
const blob=await snapshot(s,camera,()=>true,async()=>{})
assert((await blob.text())===value,'cooperative and ordinary exports must be byte-identical')
assert(hash(s)===before,'snapshot mutated the simulation')
const restored=await readArchive(value,()=>{},async()=>{})
assert.equal(hash(restored.s),before)
assert.deepEqual(restored.camera,camera)
assert(encode(restored.s,camera)===value)
const db=vault()
const prev=await db.save(s,camera,'出发前','keep')
let active=true,finished=false
const pending=db.save(s,camera,'中途取消','keep',false,{active:()=>active,resume:()=>{finished=true}})
active=false
assert.equal(await pending,null)
assert(finished)
assert.equal((await db.list())[0].updated,prev.updated)
assert.equal(hash((await db.load('keep')).s),before)
const mixed=await snapshot(s,camera,()=>true,async()=>apply(s,{kind:'alert'}))
assert.equal(mixed,null)
console.log('✓ cooperative and synchronous snapshots, reload, previous slot intact on cancellation and concurrent changes')

