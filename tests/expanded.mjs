import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {newCity} from '../src/sim/world.mjs'
import {apply} from '../src/sim/engine.mjs'
import {quote} from '../src/sim/land.mjs'
import {findRoute,graph} from '../src/sim/network.mjs'
import {routingStats} from '../src/native/paths.mjs'
import {decode,encode,snapshot,readArchive} from '../src/sim/archive.mjs'
import {storeTables,restoreTables} from '../src/sim/tables.mjs'
for(const map of ['delta','bay','fjord']){
  const s=newCity({map})
  let count=0
  for(const x of [-1400,-1080,980,1300])for(const z of [-1240,-900,920,1280]){
    const spec={type:'road',x,z,endX:x+100,endZ:z}
    if(!quote(s,spec).ok)continue
    apply(s,{kind:'plan',spec})
    count++
  }
  assert(count>=2,map)
  const file=encode(s,{eye:[1350,2640,1545],target:[1400,0,1400]})
  assert.equal(decode(file).s.projects.length,count)
  assert.throws(()=>apply(s,{kind:'plan',spec:{type:'road',x:1520,z:0,endX:1560,endZ:0}}))
  console.log(map,count,'outer roads')
}
const source=decode(readFileSync('examples/south.qichuan.json','utf8')).s
// Add a connected stretch of unpriced road to exercise the large solver.
const start=source.projects.find(p=>p.type==='road'&&p.on).points[0]
source.projects.push({type:'road',id:source.projects.length+1,status:'open',condition:100,
  points:[start,...Array.from({length:150},(_,j)=>[start[0]+.01+6*j,start[1]+.01,1])]})
source.networkVersion++
const nodes=graph(source).index
const before=performance.now()
const times=[]
for(const avoid of ['',-999]){
  const s=structuredClone(source),start=performance.now(),results=[]
  for(const mode of ['car','walk','bus','truck','taxi'])for(let j=0;j<460;j++){
    const from=nodes[j%nodes.length],to=nodes[(j*121+31)%nodes.length]
    results.push(findRoute(s,from.key,to.key,mode,{avoid,value:.27+j%6}))
  }
  times.push(Math.round(performance.now()-start))
  if(!avoid)globalThis.reference=results
  else assert.deepEqual(results,globalThis.reference)
}
assert(routingStats.available&&routingStats.queries>0)
console.log('2300 native vs JS route checks',routingStats,times,Math.floor(performance.now()-before))
const city={people:Array.from({length:12000},(_,id)=>({name:'陈'+id,id,local:true,age:id%100,life:[{at:id,text:'入住'}]})),families:[]}
const stored=storeTables(city),bad=structuredClone(stored)
bad.tables.main[0][1]='__proto__'
assert.throws(()=>restoreTables(bad.city,bad.tables))
restoreTables(stored.city,stored.tables)
assert.deepEqual(stored.city,city)
if(process.env.HISTORIC){
  const hash=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex')
  const input=readFileSync(process.env.HISTORIC,'utf8'),old=decode(input)
  const key=hash(old.s)
  const file=await snapshot(old.s,old.camera,()=>true,async()=>{})
  const encoded=await file.text()
  assert.equal(hash(encoded),hash(encode(old.s,old.camera)))
  const replay=await readArchive(encoded,()=>{},async()=>{})
  assert.equal(hash(replay.s),key)
  console.log('same state',key,'bytes',Buffer.byteLength(input),'→',file.size,'residents',replay.s.population)
  if(process.env.COPY)writeFileSync(process.env.COPY,encoded)
}
