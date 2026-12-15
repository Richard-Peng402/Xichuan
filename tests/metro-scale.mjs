// Usage: node --expose-gc --max-old-space-size=6000 tests/metro-scale.mjs 300000 /tmp/test-city
// Exercise the current engine, archive checks and daily queues on one connected map.
// Temporary output is opt-in. A generated fixture never replaces an actual player's city.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {writeFile,readFile} from 'node:fs/promises'
import {gzipSync,gunzipSync} from 'node:zlib'
import {advanceChunks,apply,validate} from '../src/sim/engine.mjs'
import {snapshot,readArchive} from '../src/sim/archive.mjs'
import {completeServices} from '../src/sim/current.mjs'
import {day} from '../src/sim/common.mjs'
import {metroScale} from '../tools/metro-scale.mjs'

const count=Number(process.argv[2]||300000),prefix=process.argv[3],days=Number(process.env.DAYS||1)
const ms=x=>Math.round(x*10)/10
const report=(stage,data={})=>console.log(JSON.stringify({stage,...data,rssMiB:Math.round(process.memoryUsage.rss()/1048576)}))
const noPause=async()=>{}
async function save(s,label){
  const start=performance.now()
  const data=await snapshot(s,null,()=>true,noPause)
  const bytes=typeof data==='string'?Buffer.from(data):Buffer.from(await data.arrayBuffer())
  const elapsed=performance.now()-start
  const digest=createHash('sha256').update(bytes).digest('hex')
  const zipped=gzipSync(bytes,{level:1})
  report(label,{ms:ms(elapsed),bytes:bytes.length,compressed:zipped.length,digest})
  if(prefix&&label!=='reference')await writeFile(prefix+'-'+label+'.qichuan.json.gz',zipped)
  return zipped
}
async function reload(data){
  global.gc?.()
  const start=performance.now()
  const {s}=await readArchive(gunzipSync(data).toString(),()=>{},noPause)
  report('reload',{ms:ms(performance.now()-start),population:s.population,now:s.now})
  return s
}
function sample(s){
  return {now:s.now,population:s.population,people:s.people.length,families:s.families.length,
    homes:s.projects.filter(p=>p.type==='residence'&&p.status==='open').length,projects:s.projects.length,
    firms:s.firms.length,jobs:s.people.reduce((n,p)=>n+!!p.job,0),pupils:s.people.reduce((n,p)=>n+!!p.school,0),
    trips:s.traffic.counter,queue:s.queue.length,complete:completeServices(s),seed:s.seed,serial:s.serial}
}
async function seed(){
  const start=performance.now()
  const s=await metroScale(count)
  report('generate',{ms:ms(performance.now()-start),...sample(s)})
  assert.equal(s.population,count)
  assert.equal(s.people.length,count)
  assert(completeServices(s))
  assert(s.families.every(h=>h.home))
  const before=sample(s)
  const data=await save(s,'start')
  return {before,data}
}
function run(s,minutes){
  const start=performance.now(),from=s.now,until=from+minutes
  let processed=0,decisions=0,longest=0,yields=0,slowestAt=from
  while(s.now<until||s.queue[0]?.at<=until){
    const step=advanceChunks(s,until,{maxEvents:192})
    let next
    do{
      const a=performance.now()
      next=step.next()
      const elapsed=performance.now()-a
      if(elapsed>longest){longest=elapsed;slowestAt=s.now}
      if(elapsed>500)report('slow',{at:s.now,ms:ms(elapsed)})
      if(!next.done)yields++
    }while(!next.done)
    processed+=next.value.processed
    if(s.pending.length){apply(s,{kind:'decision',id:s.pending[0].id,index:1});decisions++}
    else assert(next.value.processed||next.value.reached)
  }
  const elapsed=performance.now()-start
  report('simulate',{from,minutes,ms:ms(elapsed),processed,decisions,yields,longest:ms(longest),slowestAt,...sample(s)})
  assert(s.population<=300000)
  validate(s)
}
const init=process.env.FROM?{data:await readFile(process.env.FROM)}:await seed()
let city=await reload(init.data)
if(init.before)assert.deepEqual(sample(city),init.before)
for(let d=0;d<days;d++)run(city,day)
if(days){
  const final=sample(city),data=await save(city,'end')
  city=null
  const after=await reload(data)
  assert.deepEqual(sample(after),final)
  if(process.env.REFERENCE){
    const reference=await reload(await readFile(process.env.REFERENCE))
    assert.ok(data.equals(await save(reference,'reference')),'Simulation changed the canonical city')
    report('identical',{population:final.population,minutes:day*days})
  }
}
report('passed',{maxRSSMiB:Math.round(process.resourceUsage().maxRSS/1024)})
