// One free public session per staffed venue and day. Invitations reserve
// seats. Attendance and fares depend on the result of a real journey.
import {check,person,household,firm,project,dayStart,day,mixSeed,pushTail,schedule} from './common.mjs'
import {edition,programs} from './editions.mjs'
import {connected} from './network.mjs'

const historySize=20
const capacityFor=(seats,staff,jobs)=>Math.floor(seats*Math.min(1,staff/jobs))
const departAt=(at,id)=>at-28+id%16

export function openVenues(s){
  const venues=s.projects.filter(p=>p.type==='venue'&&p.status==='open')
  if(!venues.length)return
  const base=dayStart(s.now)
  const busy=new Set(s.queue.filter(e=>e.kind==='personDepart'||e.kind==='forumDepart').map(e=>e.data.person))
  const available=[]
  for(const a of s.people){
    if(!a.alive||!a.local||a.age<18||a.schedule||a.trip||a.outsideUntil||a.regional?.stage==='waiting'||busy.has(a.id))continue
    const h=household(s,a.family)
    if(h?.home&&a.location===h.home&&h.caregiver!==a.id&&project(s,h.home)?.on)available.push(a)
  }
  const seed=mixSeed(s.initialSeed+Math.floor(base/day))>>>0
  const capacity=Math.ceil(available.length/6)
  let chosen=0
  for(let i=0;i<venues.length;i++){
    const p=venues[(i+seed)%venues.length],use=edition(p.edition).use
    const [,hour,minutes,seats]=programs[use],f=firm(s,p.firm)
    const staff=p.on&&f?.status==='active'?f.day.day.effective||0:0
    const limit=capacityFor(seats,staff,p.jobs),at=base+hour*60
    const event=p.session={at,minutes,staff,limit,booked:0,arrived:0}
    if(!limit||!available.length||chosen>=capacity)continue
    const quota=Math.min(limit,Math.ceil((capacity-chosen)/(venues.length-i)))
    for(let j=0;j<available.length&&event.booked<quota;j++){
      const a=available[(j+seed+p.id*11)%available.length]
      if(busy.has(a.id)||!connected(s,project(s,a.location),p))continue
      busy.add(a.id);chosen++;event.booked++
      schedule(s,departAt(at,a.id),'personDepart',{person:a.id,purpose:'visit',to:p.id,from:a.location,deadline:at,session:at},5)
    }
  }
}
export function venueArrival(s,d,r){
  const p=project(s,d.to),a=person(s,d.person),home=a&&household(s,a.family)?.home
  if(!r.ok||!a?.alive||!a.local||a.location!==d.to)return
  const event=p?.session
  let leave=s.now+3
  if(p?.on&&p.status==='open'&&event&&event.at===d.session&&event.arrived<event.limit&&s.now<event.at+event.minutes){
    event.arrived++;p.dailyUsers++;p.lifetimeUsers++
    if(!p.visits)p.visits=[]
    pushTail(p.visits,{at:s.now,trip:r.id,person:a.id},historySize)
    leave=event.at+event.minutes+a.id%8
  }
  if(home)schedule(s,leave,'personDepart',{person:a.id,purpose:'return',from:p.id,to:home,deadline:0,afterVisit:true},5)
}

const count=n=>Number.isSafeInteger(n)&&n>=0
const sessionError='场馆场次或名额异常',logError='场馆访客记录异常',ticketError='场馆出行凭据异常'

// The venue keeps the last session until the next attendance roll, including
// overnight and after demolition. A former resident can still be in its log.
function verifySession(s,p,trips){
  const t=p.session,rows=p.visits===undefined?[]:p.visits,today=dayStart(s.now)
  check(count(p.lifetimeUsers)&&count(p.dailyUsers)&&p.dailyUsers<=p.lifetimeUsers&&
    Array.isArray(rows)&&rows.length===Math.min(historySize,p.lifetimeUsers),logError)
  if(t===undefined){
    check(!p.lifetimeUsers&&(p.status!=='open'||p.delivered>=today&&s.now<=today+510),sessionError)
    return
  }
  const [,hour,minutes,seats]=programs[edition(p.edition).use]
  const date=dayStart(t?.at)
  check(t&&count(t.at)&&t.at===date+hour*60&&t.minutes===minutes&&
    p.delivered<=date+510&&date+510<=s.now&&
    (p.status==='removed'?date+510<=p.removedAt:p.status==='open'&&s.now<=date+day+510)&&
    count(t.staff)&&t.staff<=p.jobs&&t.limit===capacityFor(seats,t.staff,p.jobs)&&
    count(t.booked)&&count(t.arrived)&&t.arrived<=t.booked&&t.booked<=t.limit&&
    p.lifetimeUsers>=t.arrived&&p.dailyUsers===(date===today?t.arrived:0),sessionError)
  let previous=p.delivered,recent=0
  const guests=new Set()
  for(const row of rows){
    const a=row&&person(s,row.person),at=dayStart(row?.at)+hour*60
    check(a&&a.id===row.person&&count(row.trip)&&row.trip>0&&row.trip<=s.traffic.counter&&
      !trips.has(row.trip)&&count(row.at)&&row.at>=previous&&row.at<=s.now&&
      at<=t.at&&row.at>=departAt(at,a.id)&&row.at<at+minutes,logError)
    // Personal histories roll over independently. Require an exact match
    // while the journey is still in the retained time window.
    const rec=a.journeys.find(r=>r.id===row.trip)
    check(rec?rec.ok&&rec.person===a.id&&rec.purpose==='visit'&&rec.to===p.id&&rec.at===row.at:
      a.journeys.length>=12&&a.journeys[0].at>=row.at,logError)
    if(dayStart(previous)!==dayStart(row.at))guests.clear()
    check(!guests.has(a.id),logError)
    guests.add(a.id);trips.add(row.trip);previous=row.at
    if(at===t.at)recent++
  }
  check(recent===Math.min(t.arrived,historySize),logError)
}

export function verifyVisits(s){
  const trips=new Set(),outstanding=new Map(),assigned=new Set()
  for(const p of s.projects){
    if(p.type==='venue')verifySession(s,p,trips)
    else check(p.session===undefined&&p.visits===undefined,sessionError)
  }
  // A traveller can be waiting to depart, on the network, or between
  // completing a leg and processing its same-minute arrival event.
  function ticket(d,at,trip){
    const inbound=d?.purpose==='visit'
    if(!inbound&&!d?.afterVisit&&trip?.purpose!=='visit'&&
      !(d?.from&&project(s,d.from)?.type==='venue'))return
    const a=person(s,d?.person),p=project(s,inbound?d.to:d?.from),home=project(s,inbound?d.from:d?.to)
    check(a&&a.id===d.person&&p?.type==='venue'&&p.session&&home?.units&&
      p.id===(inbound?d.to:d.from)&&home.id===(inbound?d.from:d.to),ticketError)
    if(trip)check(trip.kind==='person'&&trip.person===a.id&&trip.to===d.to&&trip.purpose===d.purpose&&
      count(trip.id)&&!trips.has(trip.id)&&trip.id>0&&trip.id<=s.traffic.counter,ticketError)
    if(!inbound){
      // A late guest or a closed hall sends the visitor back after three
      // minutes, even though the guest is absent from the admission log.
      const visit=a.journeys.findLast(r=>r.purpose==='visit'&&r.ok&&r.to===p.id&&r.at<=at)
      const [,hour,minutes]=programs[edition(p.edition).use]
      check(d.afterVisit===true&&d.purpose==='return'&&d.deadline===0&&visit&&
        (at===visit.at+3||at===dayStart(visit.at)+hour*60+minutes+a.id%8),ticketError)
      return
    }
    const t=p.session
    check(!d.afterVisit&&count(d.session)&&d.session===d.deadline&&at===departAt(d.session,a.id)&&
      (!trip||trip.from===d.from)&&!assigned.has(a.id),ticketError)
    assigned.add(a.id)
    // A disruption can outlast the session. In-flight trips to an older
    // show must not use the new day's reservations.
    if(trip&&d.session<t.at){
      check((t.at-d.session)%day===0&&p.delivered<=at,ticketError)
      return
    }
    const total=(outstanding.get(p.id)||0)+1
    check(d.session===t.at&&t.arrived+total<=t.booked,ticketError)
    outstanding.set(p.id,total)
  }
  for(const e of s.queue){
    if(e.kind==='personDepart')ticket(e.data,e.at)
    if(e.kind==='arrived'&&e.data.kind==='person')ticket(e.data.ref,e.data.report?.start,e.data.report)
  }
  for(const t of Object.values(s.traffic.trips))if(t.kind==='person')ticket(t.ref,t.start,t)
}
