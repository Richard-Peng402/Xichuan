// Synthetic pressure test. The grid, inherited facilities and starting
// applicants are given. From 07:00 on Jan 1 all votes, work orders, journeys,
// migration, production and accounts go through the game simulation.
import assert from 'node:assert/strict'
import {newCity} from '../src/sim/world.mjs'
import {quote,nodeKey,intersects,skeleton,setbackFor} from '../src/sim/land.mjs'
import {planProject} from '../src/sim/projects.mjs'
import {commission} from '../src/sim/economy.mjs'
import {distribute,graph} from '../src/sim/network.mjs'
import {registerUnits} from '../src/sim/housing.mjs'
import {mark} from '../src/sim/common.mjs'
import {admit,newApplicant,rentAt} from '../src/sim/population.mjs'
import {catalog} from '../src/sim/defs.mjs'
import {apply,validate} from '../src/sim/engine.mjs'

const roads=[
  [-20,-14,-20,9,'avenue'],
  [-7,-18,-7,-8],
  [14,6,14,20,'avenue'],
  [2,8,2,20],
  [-12,-14,-12,-6],
  [20,-10,20,12],
  [-10,-22,16,-22],
  [-20,-18,15,-18],
  [-19,-14,4,-14],
  [-22,-10,-2,-10],
  [-24,-6,-13,-6],
  [-23,-2,-14,-2],
  [-23,2,-16,2],
  [-23,6,-18,6],
  [0,8,23,8],
  [1,12,21,12,'road'],
  [-7,16,19,16],
  [-14,20,12,20],
  [-17,24,6,24],
  [10,-22,10,-17],
  [-3,-22,-3,-14],
  [-4,14,-4,24],
  [17,4,23,4],
  [18,0,23,0],
  [17,-4,23,-4],
  [18,-8,23,-8],
  [-2,-10,-2,-1,'bridge'],
  [-7,-1,3,-1],
  [-2,-1,-2,16,'bridge']]
export function largeTown({count=10000,terminals=true}={}){
  assert(Number.isInteger(count)&&count>0&&count<=10000)
  const s=newCity({name:'澄浦',map:'delta',background:'public'})
  function inherit(spec){
    const p=planProject(s,spec,{silent:true})
    const share=catalog[p.type].public?1:0
    p.fund=share?'city':'private';p.owner=share?'市政府':'澄浦发展'
    Object.assign(p,{status:'open',delivered:s.now,operator:p.owner,planned:s.now,
        materialUsed:p.tonnes,totalSupply:p.tonnes,progress:1,nextPhase:4,
        finance:{share,publicCost:p.cost*share,privateCost:p.cost*(1-share),privateSpent:p.cost*(1-share),spent:p.cost*share,leftCapital:0,leftCash:0,leftLoan:0,loan:0}})
    p.history=[{at:s.now,text:'接收已建成项目 · 规模测试'}]
    if(p.units)registerUnits(p)
    mark(s,true)
    return p
  }
  const line=(a,b,c,d,type='road')=>({type,x:a*20,z:b*20,endX:c*20,endZ:d*20})
  for(const road of roads){
    const spec=line(...road),test=quote(s,spec)
    assert(test.ok,test.error)
    inherit(spec)
  }
  const g=graph(s)
  assert.equal(new Set(s.projects.map(p=>g.nodes.get(nodeKey(...p.points[0])).component)).size,1)
  const anchors=[]
  for(const road of s.projects.filter(p=>p.type!=='bridge')){
    const hor=road.z===road.endZ
    for(const [x,z] of road.points){
      for(const side of [-1,1]){
        const shift=type=>side*(catalog[road.type].w/2+catalog[type].d*.5+setbackFor(type))
        const spec=(type,opts={})=>({type,x:hor?x:x+shift(type),z:hor?z+shift(type):z,turn:hor?(side<0?0:2):(side<0?1:3),...opts})
        anchors.push({x,z,hor,up:side,spec,fit:(hor?x:z)%40===0})
      }
    }
  }
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
  const chosen=[]
  function make(type,n,opts={}){
    const sk=skeleton(s),prev=chosen.filter(e=>e.type===type)
    const same=prev.length
    const fallback=[{x:0,z:0}]
    for(let i=0;i<n;i++){
      const ranked=anchors.map((q,j)=>{
        const group=prev.length?prev:fallback
        const d=group.reduce((d,p)=>Math.min(d,distance(p,q)),Infinity)
        let score=d+(q.fit?18:-7)+(q.hor?8:0)+(Math.sin(j*32+i*12+37)*18)
        if(type==='hall')score=-distance(q,{x:-230,z:-186})
        return {q,score}
      }).sort((p,q)=>q.score-p.score)
      let made=0
      for(const {q} of ranked){
        const spec=q.spec(type,{...opts,...(catalog[type].levels?{style:i%3,skin:Math.floor(i/3)%3}:{})})
        if(q.blocked?.has(type))continue
        const test=quote(s,spec,{sk})
        // This historical benchmark deliberately uses only the central km².
        // Letting outer parcels in changes the ranked packing of the 192 lots.
        if(!test.ok||test.site.rect.some(x=>Math.abs(x)>500)){(q.blocked??=new Set()).add(type);continue}
        const p=inherit(spec);chosen.push(p);prev.push(p);sk.lots.push(p);made=p;break
      }
      if(!made)break
    }
    assert.equal(prev.length-same,n,'Could not place '+type)
  }
  for(const sector of ['farm','food','steel'])make('factory',1,{sector})
  make('hall',1)
  make('school',7)
  make('depot',3)
  make('recycle',2)
  make('station',2)
  make('care',6)
  make('clinic',5)
  make('safety',3)
  make('office',14,{floors:16})
  make('residence',74,{floors:14})
  make('shop',14,{floors:4})
  make('power',9)
  make('water',7)
  make('shop',6,{floors:5})
  make('park',3)
  make('basin',3)
  make('safety',8)
  make('park',9)
  make('care',7)
  make('clinic',6)
  distribute(s)
  for(const p of chosen)commission(s,p)
  assert.equal(chosen.length,192)
  assert(chosen.every(p=>p.on&&p.connected))
  for(const p of chosen)for(const q of chosen)if(q.id<p.id)assert(!intersects(p.rect,q.rect))
  const apartments=chosen.filter(p=>p.units&&p.on)
  assert.equal(apartments.reduce((n,p)=>n+p.units,0),5180)
  let i=0
  while(s.population<count){
    const c=newApplicant(s)
    if(c.group.length>count-s.population)continue
    const p=apartments[(i++)%apartments.length]
    const h=admit(s,c,{home:p.id,after:1600,rent:rentAt(s,p),care:true})
    // A control population is assigned a home. Do not show an invented
    // real-world job offer when an exported test fixture is inspected.
    h.offer=null
    h.discussion[0].text='规模测试初始住户，随整区移交入住。'
  }
  if(terminals)for(const p of chosen.filter(p=>p.type==='depot'))apply(s,{kind:'upgrade',id:p.id})
  validate(s)
  return s

}
