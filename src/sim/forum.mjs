// The city can open its garden as a meeting place. Petitioners recruit
// neighbours from their own networks. The city controls the opening hours,
// never the agenda, the participants, their trip outcomes or their votes.
import {check,chance,clamp,day,dayStart,calendar,person,project,household,pushTail,note,schedule,sum,money} from './common.mjs'
import {policyInfo,proposePolicy,raise} from './council.mjs'
import {parties} from './defs.mjs'
import {installed} from './upgrades.mjs'
import {chooseTrip,startTrip} from './traffic.mjs'

export const sessions={
  weekend:{name:'周六下午',weekday:6,minute:840},
  noon:{name:'周三午间',weekday:3,minute:735},
  evening:{name:'周三晚间',weekday:3,minute:1185}
}
const resident=a=>a?.local&&a.alive&&a.age>=18
const open=p=>p?.type==='hall'&&p.status==='open'&&p.on&&p.connected&&!p.purchase
const concurrent=(s,key)=>s.motions.find(m=>m.status==='queued'&&m.data.key===key)
export const currentForum=p=>p?.forum?.history.at(-1)
export function setForumHours(s,id,slot){
  const p=project(s,id),f=p?.forum,last=currentForum(p)
  check(open(p)&&f&&Object.hasOwn(sessions,slot)&&f.slot!==slot,'请为开放的议事廊选择其他时段')
  check(!last||last.finished,'本次报名已经开始，散会后可改下次开放时段')
  f.slot=slot
  pushTail(p.history,{at:s.now,text:'议事廊改在'+sessions[slot].name+'开放。'},120)
}
export function nextForum(s,p,slot=p.forum.slot){
  // Registration closes in the morning before ordinary departures.
  const {weekday,minute}=sessions[slot]
  const last=currentForum(p)
  const first=Math.max(s.now+1,last?.at?dayStart(last.at)+28*day:0)
  let date=dayStart(first)
  if(first>date+320)date+=day
  return date+((7+weekday-calendar(date).dow)%7)*day+minute
}
// Only unresolved repeats of an identical proposal qualify. A new policy
// or another pending motion pre-empts a petition for the old terms.
export function forumTopics(s,p){
  const groups=new Map()
  const previous=[]
  for(const hall of s.projects)if(hall.forum)for(const r of hall.forum.history)previous.push(r)
  previous.sort((a,b)=>a.at-b.at)
  for(const r of s.community.cases){
    const path=r.reviewPath,o=path?.offer
    if(!o||r.at<s.now-126*day||!r.signers?.length||s.policy[o.policy]!==o.before)continue
    if(r.motion?!['denied','expired'].includes(s.motions[r.motion-1]?.status):
      !['limited','unsupported','concurrent'].includes(path.route))continue
    const key=r.topic+'-'+o.policy+'-'+o.before+'-'+o.value
    let group=groups.get(key)
    if(!group){
      const old=previous.findLast(v=>v.topic===r.topic&&v.policy===o.policy)
      group={key,topic:r.topic,axis:r.axis,title:r.title,...o,records:[],members:new Map(),loss:0,old:old?.at||0}
      groups.set(key,group)
    }
    group.records.push(r.id)
    group.loss+=r.loss
    group.latest=r.at
    for(const id of r.signers)if(resident(person(s,id)))group.members.set(id,(group.members.get(id)||0)+1)
  }
  const result=[]
  for(const g of groups.values()){
    if(g.latest<=g.old||g.records.length<2||g.members.size<2||concurrent(s,g.policy))continue
    g.priority=g.records.length*8+g.loss/g.records.length+Math.sqrt(g.members.size)*5
    result.push(g)
  }
  return result.sort((a,b)=>b.priority-a.priority||a.records[0]-b.records[0])
}
function invitations(s,p,g,at){
  // Moving a meeting from noon to evening is not a reroll. For the same
  // docket and hall, stable willingness, lottery and preference draws.
  const candidates=new Map(),salt=s.initialSeed+g.records.at(-1)*1733+p.id*473
  const add=(id,link=0,publicNotice=false)=>{
    const a=person(s,id)
    if(!resident(a))return
    const h=household(s,a.family)
    if(!h?.home)return
    const old=candidates.get(id)
    if(old){if(link&&!old.signed)old.links++;return}
    candidates.set(id,{id,home:h.home,family:h.id,signed:g.members.get(id)||0,invitedBy:link,links:link?1:0,publicNotice})
  }
  for(const id of g.members.keys())add(id)
  for(const id of g.members.keys())for(const contact of person(s,id).contacts)add(contact,id)
  // A public notice also reaches people who have no link to the organisers.
  // Sample the notice board readers deterministically, without consuming
  // the simulation's migration, employment or weather random streams.
  const readership=Math.min(.2,50/Math.max(1,s.population))
  for(const a of s.people)if(resident(a)&&a.civic>=.53&&chance(salt+a.id*617)<readership)add(a.id,0,true)
  const axis=parties.findIndex(t=>t.axis===g.axis),list=[]
  let applicants=0
  for(const q of candidates.values()){
    const a=person(s,q.id),h=household(s,q.family)
    const lean=a.lean[axis]||0,frustration=q.signed?Math.min(.6,.31+q.signed*.08):0
    const ties=Math.min(3,q.links)
    const interest=clamp(a.civic*.41+frustration+ties*.054+lean*.0013-(q.publicNotice?.10:0)-h.stress*.001,0,.99)
    if(chance(salt+q.id*3943)>interest)continue
    applicants++
    // Save the basis of the judgement. A later job change, policy or move
    // must never rewrite an existing ballot.
    const need=g.topic==='medical'&&!h.clinic||g.topic==='housing'&&!h.owner&&h.stress>15||
      g.topic==='commute'&&a.job?.shift==='night'||g.topic==='wages'&&a.payDue>0||g.topic==='care'&&h.care
    const strain=h.stress>45||s.funds.crisis
    const affinity=(lean-(a.lean[2]||0))*.34
    const score=44+affinity+Math.min(q.signed*11,29)+(need?15:0)+ties*3-(strain?7:0)+
      (chance(salt+q.id*1229)-.5)*24
    q.position=Math.round(clamp(score,0,100))
    q.argument=q.signed?'参加过原联署':need?'本户也有同样困难':q.position>=50?'支持改善公共服务':
      strain?'担心增加家庭或财政负担':'希望优先处理其他事务'
    q.draw=chance(salt+q.id*991)
    list.push(q)
  }
  // Half the seats are held for petitioners, if there is sufficient
  // demand. The remaining places are allocated in an open lottery.
  const seats=installed(p)
  list.sort((a,b)=>a.draw-b.draw||a.id-b.id)
  const priority=list.filter(q=>q.signed).slice(0,Math.floor(seats/2))
  const reserved=new Set(priority)
  const guests=priority.concat(list.filter(q=>!reserved.has(q))).slice(0,seats)
  for(const q of guests){
    q.status='报名'
    q.leave=at-49+q.id%13
    delete q.draw
  }
  return {readers:candidates.size,applicants,seats,guests}
}
function signUp(s,p,g,at){
  const f=p.forum
  const r={id:++f.serial,hall:p.id,opened:s.now,at,slot:f.slot,cutoff:at+10,end:at+55,topic:g.topic,axis:g.axis,
    cases:g.records,title:g.title,policy:g.policy,value:g.value,before:g.before,
    organisers:g.members.size,...invitations(s,p,g,at)}
  pushTail(f.history,r,36)
  for(const q of r.guests){
    schedule(s,q.leave,'forumDepart',{hall:p.id,session:r.id,person:q.id},5)
  }
  schedule(s,r.end,'forumClose',{hall:p.id,session:r.id},7)
  note(s,'社会',p.name+'议事廊今天讨论「'+r.title+'」，'+r.guests.length+' 名居民报名。',1,{project:p.id,forum:r.id})
}
// Called after the normal shift, school, clinic and coach assignments.
export function registerForums(s){
  let reserved=null
  for(const p of s.projects){
    if(!p.forum||!open(p)||s.council.interim)continue
    const last=currentForum(p),slot=sessions[p.forum.slot]
    if(last&&!last.finished||last&&dayStart(s.now)-dayStart(last.at)<28*day)continue
    if(calendar(s.now).dow!==slot.weekday)continue
    // One public agenda per city and day avoids double-booking citizens.
    if(reserved)continue
    const topic=forumTopics(s,p)[0]
    if(!topic)continue
    const at=dayStart(s.now)+slot.minute
    if(at-s.now<60)continue
    signUp(s,p,topic,at)
    reserved=p.id
  }
}
const busy=(a,now,end)=>{
  const w=a.schedule
  if(w&&w.deadline-50<end&&w.release+15>now)return true
  const route=a.regional
  return a.outsideUntil>now||route&&route.leave<=end&&route.depart>=now
}
function unavailable(s,p,r,q,a,h){
  if(!open(p))return '场地停用'
  if(!resident(a)||!h?.home||a.family!==q.family||h.home!==q.home)return '住址变更'
  if(busy(a,s.now,r.end+25))return '工作冲突'
  if(a.trip||a.location!==h.home)return '尚未回家'
  const others=h.memberIds.map(id=>person(s,id)).filter(v=>v.id!==a.id&&v.local&&v.alive)
  if(others.some(v=>v.age<6)&&!others.some(v=>resident(v)&&!v.trip&&v.location===h.home&&!busy(v,s.now,r.end+25)))return '需要照护'
  const trip=chooseTrip(s,project(s,h.home),p,a,s.now,{quick:true})
  if(!trip)return '没有通路'
  if(trip.cost*2>Math.max(0,h.cash))return '路费不足'
  return ''
}
export function forumDepart(s,d){
  const p=project(s,d.hall),r=currentForum(p)
  if(!r||r.id!==d.session||r.finished)return
  const q=r.guests.find(v=>v.id===d.person)
  if(!q||q.status!=='报名')return
  const a=person(s,q.id),h=household(s,q.family)
  const reason=unavailable(s,p,r,q,a,h)
  if(reason){q.status=reason;return}
  q.status='在途'
  startTrip(s,{kind:'person',person:a.id,from:h.home,to:p.id,deadline:r.cutoff,purpose:'forum',
    ref:{...d,family:h.id,purpose:'forum',end:r.end}})
}
export function forumArrival(s,d,t){
  const p=project(s,d.hall),r=p?.forum?.history.find(w=>w.id===d.session)
  const q=r?.guests.find(v=>v.id===d.person)
  if(!q||q.status!=='在途')return
  const a=person(s,q.id),h=household(s,a.family)
  Object.assign(q,{journey:t.id,mode:t.mode,paid:t.cost,minutes:t.minutes,arrival:s.now})
  q.status=!t.ok?'途中受阻':!open(p)?'场地停用':s.now>r.cutoff?'迟到':'到场'
  // Even a late arrival or an unexpected closure creates a real return trip.
  if(t.ok&&resident(a)&&h?.home){
    const at=Math.max(s.now+2,r.end+2+q.id%5)
    schedule(s,at,'personDepart',{person:q.id,to:h.home,purpose:'return',deadline:0,forum:r.id,hall:p.id},5)
  }
}
function refer(s,p,r,cast){
  const key=r.policy
  if(!open(p))return '场地已停用，未作有效表决。'
  if(r.households<3)return '出席不足三户，未形成公开建议。'
  if(!cast.some(q=>q.signed))return '原联署人无人到场陈述，建议未能转交。'
  if(r.yes*2<=cast.length)return '未过半数，议事廊没有提出建议。'
  if(s.policy[key]!==r.before)return '相关政策已经改变，原建议失效。'
  const existing=concurrent(s,key)
  if(existing){
    r.related=existing.id
    return '同类议案已在审议，避免重复提案。'
  }
  const c=s.council
  const local=new Set(cast.filter(q=>q.vote).map(q=>q.home))
  const allies=c.seats.filter(v=>parties[v.party].axis===r.axis)
  const neighbour=allies.find(v=>local.has(household(s,person(s,v.resident)?.family)?.home))
  const champion=neighbour||allies[0]||(r.yes*3>=cast.length*2&&r.yes>=5?c.seats.find(v=>v.resident):null)
  if(!champion)return '建议获多数支持，但没有议员愿意提案。'
  const m=proposePolicy(s,key,r.value,champion.name)
  m.data.forum={hall:p.id,session:r.id,yes:r.yes,total:cast.length}
  m.data.case=r.cases.at(-1)
  const strength=Math.min(9,Math.max(1,r.yes-(cast.length-r.yes)))
  m.lobby.push({at:s.now,party:champion.party,weight:strength,by:'市民议事廊'})
  r.motion=m.id;r.sponsor=champion.name
  for(const id of r.cases){
    const item=s.community.cases.find(x=>x.id===id)
    if(item&&!item.motion){
      item.motion=m.id;item.status='议会审议'
      item.forum={hall:p.id,session:r.id}
    }
  }
  return champion.name+'将居民建议提交议会，等待法定表决。'
}
export function forumClose(s,d){
  const p=project(s,d.hall),r=currentForum(p)
  if(!r||r.id!==d.session||r.finished)return
  const cast=[]
  for(const q of r.guests){
    if(q.status!=='到场')continue
    const a=person(s,q.id)
    if(!open(p)){q.status='场地停用';continue}
    if(!resident(a)||a.trip||a.location!==p.id){q.status='提前离场';continue}
    q.vote=q.position>=50
    cast.push(q)
    pushTail(a.life,{at:s.now,text:'参加「'+r.title+'」议事会，'+(q.vote?'支持':'反对')+'居民建议。'},28)
    a.lastForum={hall:p.id,session:r.id,at:s.now,vote:q.vote}
  }
  r.finished=s.now
  r.households=new Set(cast.map(q=>q.family)).size
  r.total=cast.length
  r.yes=cast.filter(q=>q.vote).length
  if(r.yes>0)raise(s,r.axis,Math.min(9,Math.ceil(r.yes/2)),r.title+'议事会有 '+r.yes+' 人赞成。',{project:p.id})
  r.outcome=refer(s,p,r,cast)
  note(s,'社会',r.title+'议事会 '+r.yes+' 票赞成、'+(r.total-r.yes)+' 票反对。'+r.outcome,1,
    {project:p.id,forum:r.id,motion:r.motion})
}


const stages=new Set(['报名','场地停用','住址变更','工作冲突','尚未回家','需要照护','没有通路','路费不足','在途','途中受阻','迟到','到场','提前离场'])
export function verifyForums(s){
  const bad='议事廊档案不完整'
  let active=0
  for(const p of s.projects){
    const f=p.forum
    if(!f)continue
    check(p.type==='hall'&&p.upgrade&&Object.hasOwn(sessions,f.slot)&&Number.isSafeInteger(f.serial)&&
      Array.isArray(f.history)&&f.history.length===Math.min(f.serial,36),bad)
    let n=f.serial-f.history.length,previous=-Infinity
    for(const r of f.history){
      const slot=sessions[r.slot]
      check(r.id===++n&&r.hall===p.id&&Object.hasOwn(sessions,r.slot)&&r.at>=previous+27*day&&
        r.opened===dayStart(r.at)+320&&r.opened<=s.now&&calendar(r.at).dow===slot.weekday&&
        r.at===dayStart(r.at)+slot.minute&&r.end===r.at+55&&r.cutoff===r.at+10,bad)
      previous=r.at
      const policy=policyInfo[r.policy]
      check(Object.hasOwn(policyInfo,r.policy)&&r.value>=policy[1]&&r.value<=policy[2]&&r.value!==r.before&&
        r.before>=policy[1]&&r.before<=policy[2]&&parties.some(t=>t.axis===r.axis)&&
        Array.isArray(r.cases)&&r.cases.length>=2&&r.cases.every((id,i)=>id>0&&id<s.community.nextCase&&(!i||id>r.cases[i-1])),bad)
      check(Array.isArray(r.guests)&&r.readers>=r.applicants&&r.seats===installed(p)&&
        r.guests.length===Math.min(r.applicants,r.seats),bad)
      const seen=new Set(),cast=[]
      for(const q of r.guests){
        check(!seen.has(q.id)&&person(s,q.id)&&household(s,q.family)&&project(s,q.home)?.units&&
          (!q.invitedBy||person(s,q.invitedBy))&&stages.has(q.status)&&
          Number.isInteger(q.position)&&q.position>=0&&q.position<=100&&q.leave===r.at-49+q.id%13,bad)
        seen.add(q.id)
        if(q.journey)check(q.arrival<=s.now&&q.arrival===q.leave+q.minutes&&q.paid>=0&&q.paid===money(q.paid),bad)
        if(q.status==='报名')check(!r.finished&&s.queue.some(e=>e.kind==='forumDepart'&&e.at===q.leave&&
          e.data.person===q.id&&e.data.hall===p.id&&e.data.session===r.id),bad)
        if(q.status==='到场')check(q.journey&&q.arrival<=r.cutoff,bad)
        if(q.status==='迟到')check(q.journey&&q.arrival>r.cutoff,bad)
        if(q.vote!==undefined){
          check(r.finished&&q.status==='到场'&&q.vote===(q.position>=50),bad)
          cast.push(q)
        }else check(!r.finished||q.status!=='到场',bad)
      }
      if(!r.finished){
        active++
        check(r===currentForum(p)&&!r.motion&&s.now<=r.end&&s.queue.some(e=>e.kind==='forumClose'&&e.at===r.end&&
          e.data.hall===p.id&&e.data.session===r.id),bad)
      }else{
        check(r.finished===r.end&&r.finished<=s.now&&r.total===cast.length&&r.yes===sum(cast,q=>Number(q.vote))&&
          r.households===new Set(cast.map(q=>q.family)).size,bad)
        if(r.motion){
          const m=s.motions[r.motion-1],record=m?.data.forum
          check(m?.type==='policy'&&m.submitted===r.finished&&r.households>=3&&cast.some(q=>q.signed)&&r.yes*2>r.total&&
            m.data.key===r.policy&&m.data.value===r.value&&record?.session===r.id&&record.hall===p.id&&
            record.yes===r.yes&&record.total===r.total&&m.sponsor===r.sponsor,bad)
        }
      }
    }
  }
  check(active<=1,bad)
}

