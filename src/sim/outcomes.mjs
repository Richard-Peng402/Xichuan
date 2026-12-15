// Read-only snapshots used by the city desk. Dates in history point to
// midnight, dates in samples to the actual end-of-day close (23:40).
import {sum,day,dayStart,household,project} from './common.mjs'
import {available,principal,publicDeficit} from './finance.mjs'
import {parties,systems} from './defs.mjs'

const ratio=(x,y)=>y?x/y:null
export function outcomes(s){
  const account=available(s)
  const p=s.projects.find(v=>v.type==='bridge'&&v.status==='open')||
    s.projects.find(v=>v.type==='bridge'&&!['removed','cancelled'].includes(v.status))
  const focus=household(s,s.samples.at(-1)?.home)
  const works=s.firms.find(f=>project(s,f.project)?.type==='factory')
  const seats=s.council.seats
  const lots=s.projects.filter(q=>q.status==='open')
  const homes=lots.filter(a=>a.units&&a.on)
  const present={
    pop:s.population,open:lots.length,underway:s.projects.filter(q=>q.status==='building').length,
    available:account.total,general:account.cash,capital:account.capital,reserve:account.reserve,
    short:publicDeficit(s),debt:principal(s),homes:sum(homes,q=>q.units),
    occupied:sum(homes,q=>q.households.length),hunting:s.families.filter(q=>q.local&&!q.home).length,
    employment:sum(s.firms,f=>f.workers.length),firms:s.firms.filter(f=>f.status==='active'&&!f.service).length,
    contracts:lots.filter(q=>q.contract?.operation&&!q.contract.ended).length,
    pilot:focus?.name,plant:works?.name,
    system:s.council.interim?'临时管理':systems[s.council.system].name,term:s.council.term,
    officer:s.council.head?.name,pending:s.motions.filter(m=>m.status==='queued').length,
    trust:s.council.head?.trust,mood:s.council.mood,
    ...Object.fromEntries(parties.map((_,i)=>['party'+i,seats.filter(v=>v.party===i).length])),
    policy:{...s.policy},
    bridge:p?{name:p.name,status:p.status,on:p.on,progress:p.progress,
      cost:p.finance?.spent||0,charge:p.contract?.feeApproved?p.contract.price:0,operation:!!p.contract?.operation,
      handover:!!p.contract?.ended,owner:p.owner}:null
  }
  const samples=new Map(s.samples.map(q=>[dayStart(q.at),q]))
  const roll=s.history.map(h=>{
    const a=samples.get(h.at)
    return {...h,minutesPerTrip:ratio(h.minutes,h.trips),farePerTrip:ratio(h.travelFees,h.trips),
      punctual:ratio(h.onTime,h.trips),missed:h.late+h.stranded,
      out:a?.out??null,back:a?.back??null,fare:a?.home?a.fare:null,
      debt:a?.debt??null,short:a?.short??null,night:a?.industry?a.night:null,
      voted:0,passed:0,deniedBills:0,gate:a?.bridge??h.viaBridge}
  })
  const days=new Map(roll.map(q=>[q.at,q]))
  for(const m of s.motions){
    if(!Number.isFinite(m.votedAt))continue
    const a=days.get(dayStart(m.votedAt))
    if(!a||!['passed','denied'].includes(m.status))continue
    a.voted++
    if(m.status==='passed')a.passed++
    else a.deniedBills++
  }
  return {name:s.name,now:s.now,map:s.map,roll,present}
}
function period(record,count){
  const days=count?record.roll.slice(-count):[]
  const a={count,first:days[0]?.at,last:days.at(-1)?.at}
  if(count){
    for(const key of ['births','deaths','arrivals','departures','trips','onTime','stranded','late','denied','pickupLate',
      'minutes','travelFees','viaFerry','viaBridge','railPassengers','external','externalLate','localOnSite','voted','passed',
      'deniedBills','imports','exports','output','consulting','railTonnes','delivered'])a[key]=sum(days,q=>q[key]||0)
    a.punctual=ratio(a.onTime,a.trips)
    a.minutesPerTrip=ratio(a.minutes,a.trips)
    a.farePerTrip=ratio(a.travelFees,a.trips)
    a.growth=a.arrivals-a.departures+a.births-a.deaths
    for(const key of ['out','back','fare','night']){
      const known=days.filter(q=>Number.isFinite(q[key]))
      a[key]=ratio(sum(known,q=>q[key]),known.length)
    }
  }
  return {...record,days,period:a}
}
// Equal-length windows, aligned on the last settled day of each branch.
// The current day is never projected forward to fill a missing observation.
export function pairPeriods(current,reference,days){
  const size=Math.min(days,current.roll.length,reference?.roll.length??Infinity)
  return [reference,current].filter(Boolean).map(rec=>period(rec,size))
}
