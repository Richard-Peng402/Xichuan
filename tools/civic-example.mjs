// Start from the published city, buy the actual upgrades and wait for
// delivery. No budget, political decision or trip is fabricated.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {day,calendar,dayStart} from '../src/sim/common.mjs'
import {apply,validate} from '../src/sim/engine.mjs'
import {connectServices} from '../src/sim/current.mjs'
import {encode,decode} from '../src/sim/archive.mjs'
import {go} from './rail-diversion.mjs'
const s=connectServices(decode(readFileSync('examples/city.qichuan.json','utf8')).s)
const target=process.argv[2]
assert(target)
apply(s,{kind:'campus',id:20,mode:'academy'})
for(const id of [21,31])apply(s,{kind:'response',op:'equip',id})
const precinct=apply(s,{kind:'place',mode:'city',spec:{type:'safety',label:'河西警务站',x:-135,z:-60,turn:3}})
apply(s,{kind:'hearing',id:precinct.motions.at(-1)})
go(s,dayStart(s.now)+105*day+650)
for(const p of [precinct,s.projects[20],s.projects[30]])console.log(p.name,p.status,p.on,p.response,p.issue)
assert(precinct.on&&s.projects[20].response==='hospital'&&s.projects[30].response==='fire')
for(const [id,name] of [[20,'洲上综合学园'],[21,'北门综合医院'],[31,'北门消防站']])apply(s,{kind:'rename',id,name})
s.name='青麓新政'
s.casefile={key:'civic',start:s.now}
validate(s)
const camera={eye:[-78,115,-55],target:[-214,8,-220]}
const file=encode(s,camera)
assert.equal(encode(decode(file).s,camera)===file,true)
writeFileSync(target,file)
console.log(s.name,calendar(s.now).stamp,s.population,'居民',s.services.response.count,'警情与救护',s.council.press.length,'报道',s.society.history.at(-1)?.spent,'上月消费')
