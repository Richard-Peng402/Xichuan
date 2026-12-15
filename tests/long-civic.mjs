// Run the actual summer handover save through a generation. Re-open every
// 365 days and exercise the normal approval channel at mandatory pauses.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {day,calendar,sum,money} from '../src/sim/common.mjs'
import {apply,advanceTo,validate} from '../src/sim/engine.mjs'
import {decode,encode} from '../src/sim/archive.mjs'
import {available} from '../src/sim/finance.mjs'
import {totalLines} from '../src/sim/programs.mjs'

let s=decode(readFileSync(new URL('../examples/city.qichuan.json',import.meta.url),'utf8')).s
const start=s.now,t0=performance.now(),years=Number(process.argv[2]||35)
assert.ok(Number.isInteger(years)&&years>0&&years<=200)
let approvals=0,events=0
const report=()=>{
  const data=encode(s),z=Buffer.byteLength(data)
  const copy=decode(data).s
  assert.ok(encode(copy)===data,'annual save changed after load')
  const budget=s.budgets||[]
  console.log(calendar(s.now).stamp,s.population,s.people.length,s.families.length,s.motions.length,
    budget.length,s.firms.filter(f=>!f.closed).length,events,approvals,Math.round(available(s).total),
    Math.round(z/1e3),Math.round(gzipSync(data).byteLength/1e3),Math.round((performance.now()-t0)/100)/10)
  s=copy
}
console.log('date pop people households bills budgets firms events decisions cash kB gz-kB elapsed-s')
report()
for(let i=1;i<=365*years;i++){
  const at=start+i*day
  while(s.now<at){
    if(s.pending.length){
      const d=s.pending[0]
      apply(s,{kind:'decision',id:d.id,index:approvals%2})
      approvals++
    }
    const outcome=advanceTo(s,at)
    assert.ok(outcome.reached||outcome.stopped||outcome.processed)
    events+=outcome.processed
  }
  validate(s)
  if(i%365===0)report()
}
const agreements=s.projects.filter(p=>p.contract&&p.contract.end<=s.now)
for(const p of agreements){
  assert.ok(p.contract.ended&&!p.contract.feeApproved&&!p.contract.operation)
  assert.equal(p.contract.escrow,0)
}
const bills=s.motions.filter(m=>m.type==='annual'&&m.autonomous&&m.votedAt>=start)
assert.ok(new Set(bills.map(m=>m.data.year)).size>=years)
const closed=s.budgets.filter(q=>q.status==='closed'&&q.end>=start)
for(const q of closed)assert.equal(q.amount,money(totalLines(q.spent)+totalLines(q.released)))
if(years>=32){
  assert.ok(agreements.length>=4)
  assert.ok(closed.length>=20&&s.population>0)
  assert.ok(s.council.term>=8)
}
console.log('✓',years*365,'days ·',events,'events ·',years,'reloads after opening the save ·',
  bills.length,'automatic budget votes ·',closed.length,'closed annual budgets ·',
  money(sum(closed,q=>totalLines(q.spent))),'spent including reserve ·',
  money(sum(closed,q=>totalLines(q.released))),'released ·',agreements.length,'concessions returned')
