// Run with DAYS=365, optionally TERMINALS=0. OUTPUT writes only an
// explicitly selected save, never the ordinary opening scenarios.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {largeTown} from '../tools/large-town.mjs'
import {day} from '../src/sim/common.mjs'
import {encode,decode,maxBytes} from '../src/sim/archive.mjs'
import {apply,advanceTo,validate} from '../src/sim/engine.mjs'

const days=Number(process.env.DAYS||30)
const terminals=process.env.TERMINALS!=='0'
assert(Number.isSafeInteger(days)&&days>=1&&days<=3650)
let s=largeTown({terminals})
assert.equal(s.population,10000)
assert.equal(s.families.length,4980)
const start=performance.now()
let events=0,max=0,bursts=0,slow=0
const ms=since=>Math.round(performance.now()-since)
const checkpoints=new Set([1,7,30,60,90,120,180,270,365,days])
for(let year=2;year*365<days;year++)checkpoints.add(year*365)
const samples=[]
console.log(JSON.stringify({start:s.now,terminals,days,population:s.population,households:s.families.length,projects:s.projects.length}))
for(let i=1;i<=days;i++){
  while(s.now<i*day-1||s.queue[0]?.at<=i*day-1){
    const at=performance.now(),tick=s.now
    const r=advanceTo(s,i*day-1,{maxEvents:192})
    if(s.pending.length)apply(s,{kind:'decision',id:s.pending[0].id,index:1})
    else assert(r.processed||r.reached,'simulation stalled')
    const delta=performance.now()-at
    bursts++;events+=r.processed
    if(delta>max){max=delta;slow=tick}
    samples.push(delta)
  }
  if(!checkpoints.has(i))continue
  validate(s)
  const d=s.outbound?.days.at(-1)
  console.log(JSON.stringify({day:i,ms:ms(start),events,bursts,slowestMs:Math.round(max),minute:slow,population:s.population,
    localTrips:s.stats.trips,booked:d?.booked,boarded:d?.boarded,paid:d?.paid,missed:d?.missed,cash:s.funds.cash}))
  if(i<days)continue
  if(process.env.RAW)writeFileSync(process.env.RAW,JSON.stringify(s))
  const t=performance.now()
  const file=encode(s)
  const saved=ms(t),bytes=Buffer.byteLength(file)
  assert(bytes<=maxBytes)
  const read=performance.now()
  const q=decode(file).s
  const loaded=ms(read)
  assert(encode(q)===file,'Save did not reproduce the exact same city')
  if(process.env.OUTPUT)writeFileSync(process.env.OUTPUT,file)
  // Advance two hours independently. Deliberately check after restoring:
  // looking identical at load time does not prove queue order is intact.
  for(const c of [s,q]){
    const target=c.now+120
    while(c.now<target){
      const r=advanceTo(c,target)
      if(c.pending.length)apply(c,{kind:'decision',id:c.pending[0].id,index:1})
      else assert(r.processed||r.reached)
    }
  }
  assert(encode(q)===encode(s),'Outcomes diverged after loading')
  samples.sort((a,b)=>a-b)
  const quantile=p=>Number(samples[Math.floor((samples.length-1)*p)].toFixed(2))
  console.log(JSON.stringify({saved,loaded,bytes,chunkMs:[quantile(.5),quantile(.99),quantile(.999),quantile(1)],peakMB:Math.round(process.resourceUsage().maxRSS/1024)}))
}
