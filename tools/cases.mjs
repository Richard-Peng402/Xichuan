import {southCity} from './south.mjs'
import {floodSite} from '../src/sim/drainage.mjs'
// Generate real, independently playable starting positions. All decisions
// before the hand-off use the same commands as a new city, including the
// steel supply quote and the alternative financing in rail-diversion.mjs.
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {day,calendar,toMinute} from '../src/sim/common.mjs'
import {newCity} from '../src/sim/world.mjs'
import {layouts,initialPlan,areaPlan} from '../src/sim/plans.mjs'
import {apply,advanceTo,validate} from '../src/sim/engine.mjs'
import {encode,decode} from '../src/sim/archive.mjs'
import {go,logisticsCity,dispatchSteel} from './rail-diversion.mjs'
import assert from 'node:assert/strict'

export const folder=fileURLToPath(new URL('../examples/',import.meta.url))
function emit(s,key,eye,target,extra={}){
  if(s.interrupt&&!s.pending.length)apply(s,{kind:'alert'})
  const casefile={key,start:s.now,...extra}
  const camera={eye,target},state={...s,casefile}
  const packed=encode(state,camera)
  assert.equal(encode(decode(packed).s,camera),packed,'scenario roundtrip')
  writeFileSync(folder+key+'.qichuan.json',packed)
  console.log(key,calendar(s.now).stamp,s.population,'residents,',s.projects.filter(p=>p.status==='open').length,'open')
}
// The three paths for the bridge start at exactly the same proposal.
function firstTown(){
  const s=newCity()
  apply(s,{kind:'blueprint'})
  go(s,138*day+980)
  const q=structuredClone(s)
  const span=apply(q,{kind:'plan',spec:layouts.delta.bridge})
  emit(q,'bridge',[-89,108,163],[-239,2,-35],{project:span.id})
  const basin=apply(q,{kind:'place',spec:floodSite(q,75),mode:'city'})
  go(q,214*day+1035)
  const wet=structuredClone(q),out=structuredClone(q)
  const rainAt=215*day
  apply(out,{kind:'close',id:9,minutes:480})
  go(wet,rainAt);go(out,rainAt)
  const dry=wet.services.storms.at(-1),flood=out.services.storms.at(-1)
  assert.ok(dry.at===rainAt&&dry.held>0&&dry.protected.includes(3)&&flood.road===3&&flood.mm===dry.mm)
  emit(q,'rain',[-86,37,-3],[-118,2.8,-47],{project:basin.id,power:9,street:3,rainAt,rain:dry.mm})
  go(s,138*day+1062)
  const trip=s.traffic.trips[s.people[0].trip]
  assert.ok(trip&&trip.purpose==='pickup')
  emit(s,'ferry',[-178,38,11],[-230,0,-60],{journey:trip.id})
  go(s,160*day+1392)
  const f=s.firms.find(v=>v.transport?.charter)
  const r=f.transport.history.at(-1)
  const rider=r.ids[0],other=f.workers.find(i=>s.people[i-1].lastCharterMiss===r.at)
  const ticket=s.traffic.trips[s.people[rider-1].trip]
  assert.ok(ticket?.convoy&&other&&r.boarded===10)
  emit(s,'night',[-200,19,4],[-244,-2,-58],{firm:f.id,rider,other,number:r.number,journey:ticket.id,independent:s.people[other-1].trip})
}
function railTown(){
  const s=logisticsCity()
  const first=dispatchSteel(s)
  go(s,s.now+222)
  assert.ok(s.logistics.cargo[first]&&s.projects[16].on)
  emit(s,'steel',[-121,69,-198],[-223,7,-47],{first,project:17})
}
function budgetTown(){
  const s=newCity({name:'岬湾',map:'fjord'})
  apply(s,{kind:'blueprint'})
  go(s,toMinute(2028,12,2,10))
  const original=apply(s,{kind:'annual',year:2029,lines:{rent:0,care:0,transit:0,reserve:400000}})
  go(s,toMinute(2028,12,12,10))
  assert.equal(original.status,'denied')
  assert.equal(s.funds.holdSocial||0,0)
  emit(s,'budget',[148,78,237],[47,5,176],{original:original.id,year:2029})
}
function hearingTown(){
  const s=newCity({name:'梧桐'})
  apply(s,{kind:'blueprint'})
  go(s,toMinute(2028,9,1,8,10))
  apply(s,{kind:'blueprint',selection:areaPlan(s,0)})
  const end=toMinute(2030,4,1)
  while(!s.pending.length&&s.now<end)advanceTo(s,end,{maxEvents:4096})
  assert.ok(s.pending.length,'a live final review is required')
  emit(s,'vote',[-299,58,90],[-363,5,-25],{review:s.pending[0].id})
}
// Five years of decisions in the river basin. The first industrial
// buildings are tendered to private firms. Public debt is only for the
// hall, school and recycling works. Rent, taxes, arrears, turnover and
// election outcomes all flow from the simulation.
function riverCity(){
  const s=newCity({name:'青麓'})
  const plan=layouts.delta
  const submit=selection=>apply(s,{kind:'blueprint',selection})
  const meet=()=>{
    for(const m of s.motions)if(m.status==='queued'&&m.type==='appropriation'&&!m.hearing)
      apply(s,{kind:'hearing',id:m.id})
  }
  const negotiate=()=>{
    for(const p of s.projects)if(p.status==='terms'){
      const terms=p.type==='bridge'?{price:9,years:30,discount:17}:p.type==='rail'?{price:4,years:30,discount:10}:{}
      apply(s,{kind:'terms',id:p.id,terms})
    }
  }
  const at=d=>go(s,d*day+555)
  submit(initialPlan(s).map(spec=>({spec,mode:['factory','shop','residence'].includes(spec.type)?'private':'city'})))
  at(168);submit([plan.bridge,plan.rail].map(spec=>({spec,mode:'private'})))
  at(174);negotiate()
  at(221);submit(plan.future.map(spec=>({spec,mode:spec.type==='residence'?'private':'city',
    loan:spec.type==='hall'?3600000:spec.type==='school'?2700000:0})))
  at(228);negotiate()
  at(338);submit(areaPlan(s,0));meet()
  at(492);submit(areaPlan(s,2))
  at(732);submit(areaPlan(s,1).map(a=>({...a,mode:['water','power'].includes(a.spec.type)?'private':a.mode,
    loan:a.spec.type==='recycle'?1700000:0})))
  at(738);negotiate();meet()
  at(921);submit(areaPlan(s,3));meet()
  go(s,toMinute(2032,5,17,9,15))
  assert.equal(s.council.campaign?.term,2)
  emit(structuredClone(s),'election',[-32,88,-153],[-226,16,-303],{term:s.council.campaign.term})
  at(1661)
  validate(s)
  assert.ok(s.projects.length>=50&&s.population>275)
  emit(s,'city',[-136,89,124],[-287,6,-58])
  makeForum(s)
}
export function makeForum(s=decode(readFileSync(folder+'city.qichuan.json','utf8')).s){
  const hall=s.projects.find(p=>p.type==='hall'&&p.on)
  const m=apply(s,{kind:'upgrade',id:hall.id})
  go(s,m.due+13*day)
  assert(m.status==='passed'&&hall.forum&&!hall.forum.history.length)
  emit(s,'forum',[-306,38,12],[-359,10,-49],{hall:hall.id,organiser:272,issue:s.community.cases.at(-1).id})
}
export function makeParliament(){
  mkdirSync(folder,{recursive:true})
  const s=newCity({name:'云汀',map:'bay',system:'council'})
  apply(s,{kind:'blueprint'})
  go(s,200*day+550)
  const g=s.council.investitures[0]
  assert.ok(g.seats===5&&g.clauses[0].stage==='enacted'&&s.policy.scrubber===20)
  emit(s,'parliament',[174,51,-258],[79,4,-137],{government:g.id})
}
export function makeCommute(){
  mkdirSync(folder,{recursive:true})
  const s=newCity({name:'观澜',map:'fjord'})
  const selection=initialPlan(s).filter(spec=>spec.type!=='factory').map(spec=>({spec,mode:'city'}))
  apply(s,{kind:'blueprint',selection})
  go(s,120*day+600)
  const hub=s.projects.find(p=>p.type==='depot').id,ferry=s.projects.find(p=>p.type==='ferry').id
  const vote=apply(s,{kind:'upgrade',id:hub})
  go(s,361*day+405)
  const a=s.people.find(a=>a.regional),depart=a.regional.depart
  assert.ok(vote.status==='passed'&&s.outbound.days.at(-1).work&&depart>s.now&&a.regional.leave>s.now)
  emit(s,'commute',[243,200,442],[86,0,107],{hub,ferry,rider:a.id,depart})
}
export function makePension(){
  mkdirSync(folder,{recursive:true})
  const s=newCity({name:'常青',map:'bay'})
  apply(s,{kind:'blueprint'})
  go(s,toMinute(2042,10,12,9,20))
  const retiree=s.people.find(a=>a.name==='梅珂'&&a.pension?.paidMonths)
  const worker=s.people.find(a=>a.name==='张安澜'&&a.age===64)
  assert.ok(retiree&&worker&&s.retirements.months.at(-1).count===5)
  emit(s,'pension',[-195,32,-204],[-236,11,-113],{retiree:retiree.id,worker:worker.id,year:2043})
}
export function moveTown(){
  const s=newCity({name:'汀州'})
  apply(s,{kind:'blueprint',selection:initialPlan(s).map(spec=>({spec,mode:'city'}))})
  go(s,59*day)
  apply(s,{kind:'place',mode:'city',spec:layouts.delta.future[1]})
  go(s,168*day)
  apply(s,{kind:'sales',id:12,allow:true})
  go(s,300*day+650)
  const b=apply(s,{kind:'place',mode:'city',spec:{type:'residence',x:-380,z:-40,turn:0,floors:4,style:1,skin:3,label:'西浦新居'}})
  go(s,340*day+650)
  apply(s,{kind:'inquire',id:12})
  const m=apply(s,{kind:'acquire',id:12,purpose:'公共工程'})
  assert.ok(m.land.vacant===2&&m.data.tenants===12&&m.data.affected===16&&m.land.claims.length&&b.status==='building')
  return {s,info:{motion:m.id,building:b.id}}
}
export function makeMove(){
  mkdirSync(folder,{recursive:true})
  const {s,info}=moveTown()
  emit(s,'move',[-33,74,-131],[-130,6,-12],info)
}
export function makeSouth(){
  mkdirSync(folder,{recursive:true})
  const s=southCity()
  assert.ok(s.projects.length===72&&s.population>580)
  emit(s,'south',[268,116,-85],[105,13,201])
}
export function makeCases(includeSouth=true){
  mkdirSync(folder,{recursive:true})
  firstTown();railTown();hearingTown();budgetTown();riverCity();makeParliament();makeCommute();makePension();makeMove()
  if(includeSouth)makeSouth()
}
if(process.argv[1]===fileURLToPath(import.meta.url))makeCases()
