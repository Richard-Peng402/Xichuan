// Synthetic load fixture, not a self-sufficient mature city. The same built
// district is inherited at every population size. No wages, jobs, attendance
// or journeys are assigned here. The game computes these after the handover.
import assert from 'node:assert/strict'
import {newCity} from '../src/sim/world.mjs'
import {connectServices} from '../src/sim/current.mjs'
import {catalog,limit,step} from '../src/sim/defs.mjs'
import {chance,mark} from '../src/sim/common.mjs'
import {quote,skeleton,setbackFor} from '../src/sim/land.mjs'
import {planProject} from '../src/sim/projects.mjs'
import {commission} from '../src/sim/economy.mjs'
import {distribute,graph,serviceable} from '../src/sim/network.mjs'
import {registerUnits} from '../src/sim/housing.mjs'
import {admit,newApplicant,rentAt} from '../src/sim/population.mjs'
import {validate} from '../src/sim/engine.mjs'

// Coordinates in 20 m cells. Stop at the banks and steep slopes on delta.
// Each link and parcel still goes through the ordinary engineering survey.
const streets=[
  [-74,-72,60],[-74,-44,47],[-74,-8,-2],[16,0,74],[-47,40,74],[-57,64,74],
  [-74,20,-30],[18,-8,74],[-2,8,30],[-74,32,-51],[-54,56,74]
]
const crossStreets=[
  [-68,-74,44],[-64,-74,14],[-60,-74,-15],[-56,-74,-14],[-52,-74,-15],[-48,-74,6],[-44,-74,27],[-40,-43,19],
  [-36,36,74],[-32,37,74],[-28,36,64],[-24,36,64],[-20,31,74],[-16,31,63],
  [-12,-74,-40],[-8,-74,-37],[-4,-74,-40],[0,-74,-41],[4,-74,-39],[8,-74,-14],[12,-74,-13],[16,-74,-18],
  [16,-7,21],[20,-14,20],[24,-18,13],[28,-22,14],[36,-27,20],[40,1,74],[44,-27,74],[48,-28,74],
  [56,-43,22],[60,-46,26],[64,-51,55],[68,-54,55],[72,-57,39],
  [32,-74,-39],[40,-74,-33],[44,-74,-33],[48,-74,-40],[8,37,74],[36,40,74],[56,23,74],[60,27,74]
]

function inherit(s,spec){
  const p=planProject(s,spec,{silent:true})
  const share=catalog[p.type].public?1:0
  p.fund=share?'city':'private'
  p.owner=share?'市政府':'澄浦发展'
  Object.assign(p,{status:'open',delivered:s.now,operator:p.owner,
    materialUsed:p.tonnes,totalSupply:p.tonnes,progress:1,nextPhase:4,
    finance:{share,publicCost:p.cost*share,privateCost:p.cost*(1-share),privateSpent:p.cost*(1-share),
      spent:p.cost*share,leftCapital:0,leftCash:0,leftLoan:0,loan:0}})
  p.history=[{at:s.now,text:'规模测试预置的已建成项目，随整区移交。'}]
  if(p.units)registerUnits(p)
  mark(s,true)
  return p
}

function district(s){
  const line=(x,z,u,v,type='road')=>inherit(s,{type,x:x*step,z:z*step,endX:u*step,endZ:v*step})
  for(const [x,z,u] of streets)line(x,z,u,z)
  line(-2,-8,18,-8,'bridge')
  line(-2,-8,-2,8,'bridge')
  for(const [x,z,v] of crossStreets)line(x,z,x,v)
  assert.equal(new Set(graph(s).index.map(n=>n.component)).size,1)

  const sk=skeleton(s),anchors=[]
  for(const road of s.projects){
    if(road.type!=='road')continue
    const horizontal=road.z===road.endZ
    for(const [x,z] of road.points){
      if((horizontal?x:z)%(2*step))continue
      for(const side of [-1,1])anchors.push({x,z,side,horizontal,rank:chance(anchors.length+17)})
    }
  }
  // Spread services across both banks without advancing the simulation RNG.
  anchors.sort((a,b)=>a.rank-b.rank)
  function build(type,count,options={}){
    const c=catalog[type],gap=catalog.road.w/2+c.d/2+setbackFor(type)
    const made=[]
    for(const q of anchors){
      if(q.used)continue
      const {x,z,horizontal,side}=q,shift=gap*side
      const spec={type,x:horizontal?x:x+shift,z:horizontal?z+shift:z,turn:horizontal?(side<0?0:2):(side<0?1:3),
        ...(c.levels?{skin:Math.floor(made.length/3)%6,style:made.length%3}:{}),...options}
      if(!quote(s,spec,{sk}).ok)continue
      const p=inherit(s,spec)
      sk.lots.push(p)
      made.push(p)
      q.used=true
      if(made.length===count)break
    }
    assert.equal(made.length,count,'Insufficient lots for '+type)
    return made
  }
  for(const sector of ['farm','food','steel'])build('factory',1,{sector})
  build('hall',1)
  build('school',12)
  build('depot',4)
  build('station',8)
  build('care',8)
  build('clinic',8)
  build('safety',6)
  build('recycle',3)
  build('basin',3)
  build('park',12)
  build('office',24,{floors:24})
  build('shop',18,{floors:5})
  build('power',42)
  build('water',42)
  const homes=build('residence',1600,{floors:14})
  distribute(s)
  for(const p of sk.lots){
    assert(serviceable(p),p.name+' '+p.issue)
    commission(s,p)
  }
  assert.equal(homes.reduce((n,p)=>n+p.units,0),112000)
  return homes
}

export function metroScale(count=300000){
  assert(Number.isSafeInteger(count)&&count>0&&count<=limit)
  const s=newCity({name:'澄浦·规模测试',map:'delta',background:'public'})
  const homes=district(s)
  // The ordinary applicant pool ranges from one to three people. Choose
  // eight triples, one pair and one single per ten admissions (27 residents)
  // so 300,000 people fit within 112,000 legal tenancies. Never split a family.
  if(count<3)s.candidates.push(newApplicant(s)) // keep the three-person pilot waiting
  while(s.population<count){
    const i=s.families.length
    const target=Math.min(count-s.population,[3,3,3,2,3,3,3,3,1,3][i%10])
    const c=newApplicant(s)
    if(c.group.length!==target)continue
    const p=homes[i%homes.length]
    const h=admit(s,c,{home:p.id,after:0,rent:rentAt(s,p),care:true})
    h.offer=null
    h.discussion[0].text='规模测试初始住户，随整区移交入住。'
  }
  connectServices(s)
  assert.equal(s.people.length,count)
  assert.equal(s.census.local,count)
  validate(s)
  return s
}
