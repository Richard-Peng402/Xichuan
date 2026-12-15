import {throughTime,regionalFare} from './outbound.mjs'
import {liveability} from './environment.mjs'
import {day,dayIndex,dayStart,calendar,clamp,money,person,household,firm,project,sum,avg,pushTail,chance} from './common.mjs'
import {findRoute,serviceable} from './network.mjs'
import {chooseTrip,commuteSurvey} from './traffic.mjs'
import {workHours,returnTrip} from './shifts.mjs'

// The monthly housing meeting has one network and timetable. Do not cache
// a worker's choice or a household's vote. The available unit can change
// through a move, including two consecutive moves that leave the same count.
export function housingSurvey(s,quote){
  const prices=[],walks=new Map(),providers={}
  function rent(world,p){
    const before=prices[p.id]
    if(before&&before.households===p.households&&before.count===p.households.length)return before.rent
    const rent=quote(world,p)
    prices[p.id]={households:p.households,count:p.households.length,rent}
    return rent
  }
  function minutes(home,prior,kind){
    const key=home.id*(s.projects.length+1)+(prior?.on?prior.id:0)
    let value=walks.get(key)
    if(value===undefined){
      value=prior?.on?(findRoute(s,home,prior,'walk')?.minutes??Infinity):Infinity
      walks.set(key,value)
    }
    if(value<=35)return {minutes:value*2,accessible:true}
    const group=providers[kind]??={list:s.projects.filter(q=>q.type===kind&&q.on&&!(q.capacity<=q.enrolled)),at:[]}
    if(group.at[home.id]===undefined){
      let best=100
      for(const q of group.list){
        const r=findRoute(s,home,q,'walk')
        if(r)best=Math.min(best,r.minutes*2)
      }
      group.at[home.id]=best
    }
    return {minutes:group.at[home.id],accessible:false}
  }
  return {travel:commuteSurvey(s),rent,minutes}
}
function commute(s,a,p,travel=chooseTrip){
  if(a.regional){
    const j=a.regional,hub=project(s,j.hub)
    const out=hub.on&&travel(s,p,hub,a,j.depart-25),back=hub.on&&travel(s,hub,p,a,j.due)
    return out&&back?{minutes:out.minutes+back.minutes+2*throughTime,cost:money(out.cost+back.cost+regionalFare)}:{minutes:240,cost:55}
  }
  const dest=project(s,firm(s,a.job?.firm)?.project)
  if(!dest)return {minutes:0,cost:0}
  const f=firm(s,a.job.firm),[start,end]=workHours(f,a.job.shift)
  const out=travel(s,p,dest,a,dayStart(s.now)+start-32)
  const back=returnTrip(s,f,p,a,a.job.shift,dayStart(s.now)+end,travel)
  return out&&back?{minutes:out.minutes+back.minutes,cost:money(out.cost+back.cost)}:{minutes:240,cost:55}
}
function burden(s,a,h,p,rent,survey){
  const impact=liveability(p)*(a.age<18||a.age>=65?21:13)
  if(a.age<18){
    const kind=a.age<6?'care':'school'
    const prior=project(s,a[kind])
    const {minutes,accessible}=survey.minutes(p,prior,kind)
    const cost=prior&&p.id!==h.home&&!accessible?940:0
    return {minutes,score:cost+minutes*9+impact}
  }
  const {minutes,cost}=commute(s,a,p,survey.travel)
  const home=a.temper==='顾家'||a.temper==='稳健'
  const move=h.home!==p.id?(home?435:190):0
  return {minutes,score:Math.round(minutes*a.value*22+cost*22+rent+move+impact)}
}

// A household evaluates housing cost, late transport, school continuity and
// disruption to each member. An objection remains visible even if outvoted.
export function deliberate(s,h,home,members,offers,rentAt,survey=housingSurvey(s,rentAt)){
  const emergency=!serviceable(home)
  if(!emergency&&s.now-(h.debate?.at??h.leaseAt??h.at)<90*day)return null
  if(!members.length||members.some(a=>a.trip))return null
  if(typeof offers==='function')offers=offers()
  if(!offers.length)return null
  const current=h.owner?(h.mortgage?.instalment||0)+30.44*home.upkeep/home.units:h.rent
  const previous=members.map(a=>burden(s,a,h,home,current,survey))
  let best=null
  for(const p of offers){
    if(p.id===home.id||p.purchase)continue
    const rent=rentAt(s,p)
    if(rent>Math.max(2600,h.cash*.18)&&!emergency)continue
    const voters=members.map((a,i)=>{
      const q=burden(s,a,h,p,rent,survey),old=previous[i],savings=Math.round(old.score-q.score)
      return {id:a.id,minutes:old.minutes,next:q.minutes,environment:Math.round((liveability(home)-liveability(p))*10)/10,savings,yes:savings>60,no:savings< -220}
    })
    const score=sum(voters,v=>v.savings)
    if(!best||score>best.score)best={at:s.now,project:p.id,before:Math.round(current),rent,voters,score}
  }
  if(!best)return null
  const support=best.voters.filter(x=>x.yes).length,opposed=best.voters.filter(x=>x.no).length
  const serviceLoss=best.voters.some(x=>x.minutes<100&&x.next>=100)
  const choice=emergency||support>opposed&&!serviceLoss&&best.score>(h.owner?1100:210)
  best.agree=choice;best.emergency=emergency
  const name=project(s,best.project).name
  const opposing=best.voters.find(x=>x.no)
  if(choice)best.reason=(emergency?'优先恢复住所供应，':'家庭同意，')+'迁往'+name+'。'
  else if(serviceLoss)best.reason='迁往'+name+'可能影响通学或工作，暂时保留现住处。'
  else if(opposing)best.reason=person(s,opposing.id).name+'认为搬到'+name+'负担更大，一家人暂缓搬迁。'
  else best.reason='迁往'+name+'的收益还不够抵消搬家成本。'
  h.debate=best
  if(support&&opposed)h.cohesion=clamp(h.cohesion-2,0,100)
  pushTail(h.discussion,{at:s.now,text:best.reason},26)
  return choice?project(s,best.project):null
}

export function independentHome(s,h,members,offers,rentAt,travel=chooseTrip){
  if(members.length<2||h.stress>55||h.expected||h.cash<24000)return
  for(const a of members){
    if(!a.job&&!a.regional||a.partner||a.age<20||a.workDays<100||a.trip||a.payDue||a.children.length||!a.parentIds.some(id=>h.memberIds.includes(id)))continue
    if(chance(dayIndex(s.now)*71+s.initialSeed+a.id*337)>(a.temper==='独立'?.28:.08))continue
    const old=commute(s,a,project(s,h.home),travel)
    let best=null
    for(const p of offers()){
      const rent=rentAt(s,p)
      const route=commute(s,a,p,travel)
      const monthly=(a.job||a.regional).wage*(1-s.policy.incomeTax*.01)
      if(rent>monthly*.39||route.minutes>Math.max(old.minutes+20,70)||monthly-22*route.cost-rent<1700)continue
      const value=rent+route.minutes*17+route.cost*22
      if(!best||value<best.value)best={id:a.id,home:p.id,rent,value,minutes:route.minutes}
    }
    if(best)return best
  }
}

export function censusMonth(s){
  const records=s.census.records??=[]
  const prev=records.at(-1)
  const c=s.census,net=c.immigrated-c.emigrated+c.born-c.died
  pushTail(records,{
    at:s.now,local:s.population,growth:net-(prev?.local||0),immigrated:c.immigrated,emigrated:c.emigrated,
    born:c.born,died:c.died,arrivals:c.immigrated-(prev?.immigrated||0),exits:c.emigrated-(prev?.emigrated||0),
    births:c.born-(prev?.born||0),deaths:c.died-(prev?.died||0)
  },240)
}
