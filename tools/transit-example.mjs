// Build and fund this line through the normal command queue. Keep a real
// commuter queue in the save so the player can observe the next departure.
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {newCity} from '../src/sim/world.mjs'
import {apply} from '../src/sim/engine.mjs'
import {day,clock,calendar} from '../src/sim/common.mjs'
import {layouts} from '../src/sim/plans.mjs'
import {encode,decode} from '../src/sim/archive.mjs'
import {go} from './rail-diversion.mjs'

const file=process.argv[2]
assert.ok(file,'node tools/transit-example.mjs <path.qichuan.json>')
const s=newCity({name:'双岸地铁'})
apply(s,{kind:'blueprint'})
go(s,138*day+980)
const line=apply(s,{kind:'place',mode:'city',spec:{...layouts.delta.rail,underground:true,label:'西汀地铁线'}})
apply(s,{kind:'hearing',id:line.motions.at(-1)})
go(s,410*day+485)
assert.ok(line.on&&line.powered&&line.passengers>0&&line.loads===0)
const run=Object.values(s.traffic.runs).find(r=>r.project===line.id&&r.part.underground&&r.at>s.now&&r.ids.some(id=>s.traffic.trips[id]?.person))
assert.ok(run,'no residents at the platform')
const [x,z,y]=line.portals[run.part.start===line.x+','+line.z?0:1]
const camera={eye:[x+14,y+6,z+8],target:[x,y+1.8,z]}
const save=encode(s,camera)
const copy=decode(save)
assert.ok(encode(copy.s,copy.camera)===save)
go(copy.s,run.at)
assert.ok(copy.s.traffic.services.some(q=>q.key===run.key&&q.passengers>0))
writeFileSync(file,save)
console.log(file,calendar(s.now).stamp,clock(s.now),s.population+' 人',line.name,line.passengers+' 人次',clock(run.at)+' 发车',run.ids.length+' 人候车')
