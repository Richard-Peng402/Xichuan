// A dense, inherited district for the morning peak. Only the opening
// distribution of residents and land is synthetic. Let their actual routes,
// votes, businesses, household choices and attendance run for 90 days.
import {largeTown} from './large-town.mjs'
import {go} from './rail-diversion.mjs'
import {day,calendar} from '../src/sim/common.mjs'
import {encode,decode} from '../src/sim/archive.mjs'
import {apply,validate} from '../src/sim/engine.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {gzipSync,gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'

export const samplePath=fileURLToPath(new URL('../examples/chengpu.qichuan.json.gz',import.meta.url))
export function makeChengpu(){
  const s=largeTown()
  go(s,90*day+450)
  if(s.interrupt&&!s.pending.length)apply(s,{kind:'alert'})
  const d=s.outbound.days.at(-1)
  const hub=s.outbound.hubs.find(h=>h.id===43),lastRun=hub.runs.at(-1).at
  assert.ok(!s.pending.length&&hub&&d.work&&d.booked===4320&&d.boarded>0&&lastRun>s.now)
  const rider=s.people.find(a=>a.regional?.hub===hub.id&&a.regional.leave>s.now&&a.regional.depart<90*day+483)
  assert(rider)
  s.casefile={key:'chengpu',start:s.now,hub:hub.id,rider:rider.id,depart:rider.regional.depart,lastRun}
  validate(s)
  const camera={eye:[168,142,160],target:[-172,14,-136]}
  const raw=encode(s,camera)
  const packed=gzipSync(raw,{level:6})
  const record=decode(gunzipSync(packed).toString('utf8'))
  assert.equal(encode(record.s,record.camera),raw,'dense city roundtrip')
  mkdirSync(new URL('../examples/',import.meta.url),{recursive:true})
  writeFileSync(samplePath,packed)
  console.log('chengpu',calendar(s.now).stamp,s.population,'residents,',s.projects.filter(p=>p.status==='open').length,'open,',d.booked,'reserved,',rider.name,packed.length,'bytes')
}
if(process.argv[1]===fileURLToPath(import.meta.url))makeChengpu()
