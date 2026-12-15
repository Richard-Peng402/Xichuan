// Optional generation-length test. Pass the file exported by large-town.mjs
// as argv[2]. No exports are touched unless CHECKPOINT_DIR names a new file.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {day,calendar} from '../src/sim/common.mjs'
import {decode,snapshot,readArchive} from '../src/sim/archive.mjs'
import {apply,advanceTo,validate} from '../src/sim/engine.mjs'

const years=Number(process.argv[3]||20),directory=process.env.CHECKPOINT_DIR
assert(process.argv[2]&&Number.isInteger(years)&&years>0&&years<=80)
const input=readFileSync(process.argv[2])
let s=decode((process.argv[2].endsWith('.gz')?gunzipSync(input):input).toString()).s
const began=s.now,t0=performance.now(),hash=world=>createHash('sha256').update(JSON.stringify(world)).digest('hex')
let events=0,decisions=0
for(let year=1;year<=years;year++){
  for(let i=1;i<=365;i++){
    const at=began+((year-1)*365+i)*day
    while(s.now<at||s.queue[0]?.at<=at){
      const r=advanceTo(s,at,{maxEvents:8192})
      events+=r.processed
      if(s.pending.length){
        apply(s,{kind:'decision',id:s.pending[0].id,index:1})
        decisions++
      }else assert(r.reached||r.processed)
    }
  }
  validate(s)
  const date=calendar(s.now).stamp
  console.log(date,s.population,s.people.length,s.families.length,s.council.term,events,decisions,'elapsed',Math.round((performance.now()-t0)/1000))
  if(year%5&&year!==years)continue
  // Preserve one uncompressed reference in the optional scratch directory
  // even if an archive size or replay check fails.
  if(directory)writeFileSync(join(directory,date+'-raw.json'),JSON.stringify(s),{flag:'wx'})
  const before=hash(s)
  const blob=await snapshot(s,null,()=>true,async()=>{})
  const body=typeof blob==='string'?blob:await blob.text()
  const restored=(await readArchive(body,()=>{},async()=>{})).s
  assert.equal(before,hash(restored))
  if(directory)writeFileSync(join(directory,date+'.qichuan.json'),body,{flag:'wx'})
  console.log('✓ reload',date,Buffer.byteLength(body),'bytes · max RSS',Math.round(process.resourceUsage().maxRSS/1024),'MiB',before)
  s=restored
}
