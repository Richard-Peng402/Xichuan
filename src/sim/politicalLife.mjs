import {clinicWeight} from './clinics.mjs'
import {annualNeed,aidFor} from './programs.mjs'
// A resident can be a worker, a relative, a voter and a councillor at once.
// Only the person id is retained by an office, so household moves, job changes
// and death are reflected without a second copy of a citizen.
import {day,calendar,check,clamp,chance,number,person,firm,household,project,sum,avg,money,note,pushTail} from './common.mjs'
import {parties,offices} from './defs.mjs'

const localAdult=a=>!!(a?.alive&&a.local&&a.age>=18)
function nominee(s,party,occupied){
  let best=null,high=-Infinity
  for(const a of s.people){
    if(!localAdult(a)||occupied.has(a.id)||a.civic<.22)continue
    const alignment=a.vote?.party===party?18:0
    const score=a.lean[party]+alignment+a.civic*23+a.contacts.length*.5+(a.petitions||0)*.16
    if(score>high){best=a;high=score}
  }
  return best
}
function attach(s,v,a){
  v.resident=a?.id||0
  if(!a)return
  v.name=a.name
  v.trust=Math.round(clamp(30+a.civic*12+a.happiness*.44,36,87))
  pushTail(a.life,{at:s.now,text:'代表'+parties[v.party].name+'出任市议员。'},28)
}
export function nominateSeats(s,seats,mayor=0){
  const used=new Set(mayor?[mayor]:[])
  for(const v of seats){
    const a=person(s,v.resident)
    if(localAdult(a)&&!used.has(a.id))used.add(a.id)
    else v.resident=0
  }
  for(const v of seats){
    if(v.resident)continue
    const a=nominee(s,v.party,used)
    attach(s,v,a)
    if(a)used.add(a.id)
  }
}
export function replaceSeats(s,create){
  const c=s.council
  if(c.interim)return
  const used=new Set(c.seats.map(v=>v.resident))
  if(c.system==='direct'&&c.head.resident)used.add(c.head.resident)
  for(const [index,old] of c.seats.entries()){
    if(!old.resident||localAdult(person(s,old.resident)))continue
    c.successions??=[]
    const v=create(1000000+(c.vacancies=(c.vacancies||0)+1),old.party,old.seat)
    const a=nominee(s,v.party,used)
    attach(s,v,a)
    if(a)used.add(a.id)
    c.seats[index]=v
    const changed=c.head.id===old.id
    if(changed){
      const next=c.seats.filter(u=>u.party===old.party).sort((a,b)=>b.trust-a.trust)[0]
      c.head=c.head.acting?{...next,acting:true,name:next.name+'（代行）'}:{...next}
    }
    pushTail(c.successions,{at:s.now,from:old.name,to:v.name,party:v.party,head:changed},64)
    note(s,'议会',old.name+'离任，'+v.name+'按原党名单递补。'+(changed?c.head.name+'接任行政负责人。':''),1)
  }
}
export function connections(s,v){
  const a=person(s,v.resident)
  if(!a)return {person:null,home:null,job:null,house:null,family:[]}
  const h=household(s,a.family)
  return {person:a,home:project(s,h.home),house:h,job:firm(s,a.job?.firm),family:h.memberIds.map(id=>person(s,id)).filter(a=>a?.alive)}
}
export function memberInterest(s,m,v){
  const d=m.data
  if(!v.resident||s.council.interim)return {weight:0}
  const {person:a,home,job,house:h,family}=connections(s,v)
  if(!localAdult(a))return {weight:0,reason:'失去本地居民资格',abstain:true}
  if(m.type==='interruptionAid'&&d.claims.some(x=>x.family===h.id||x.person===a.id))
    return {weight:0,abstain:true,reason:'本人或所在家庭列入停运救助清单'}
  const employer=family.some(u=>u.job?.firm&&u.job.firm===d.firm)
  if((m.type==='relief'&&employer)||(m.type==='acquire'&&h.home===d.project&&h.owner)){
    return {weight:0,abstain:true,reason:employer?'同户成员受雇于受援企业':'同户成员拥有被征收房产'}
  }
  if(m.type==='acquire'&&h.home===d.project&&m.land?.resolution?.notice>7)return {weight:-9,reason:'现居租户，找房期延长，仍须自行搬迁'}
  if(m.type==='acquire'&&h.home===d.project)return {weight:-17,reason:'现居租户，自行承担搬迁费用'}
  if(m.type==='sales'&&h.home===d.project&&!h.owner)return {weight:d.allow?5:-5,reason:'本楼租户可选择购买产权'}
  const p=project(s,d.project)
  const transit=family.some(u=>u.job?.commute==='bus'||u.journeys?.some(t=>t.ferry||t.bridge||t.rail||t.boardings))
  if(['toll','renegotiate'].includes(m.type)&&transit&&p){
    const previous=d.old??0
    const burden=d.price*(1-d.discount/100)-previous*(1-(p.contract?.discount||0)/100)
    return {weight:clamp(Math.round(-burden*.57),-10,7),reason:'家庭通勤将承担实际票价变动'}
  }
  if(m.type==='annual'){
    const costs=aidFor(d.lines).filter(k=>annualNeed(h,k)>0)
    if(costs.includes('senior')&&d.lines.senior>0)return {weight:6,reason:'同户退休者可申请养老补差'}
    if(costs.some(k=>d.lines[k]>0))return {weight:6,reason:'同户成员近期实际支付过符合补助条件的费用'}
    if(costs.length)return {weight:-4,reason:'续行方案未覆盖本户近期负担'}
  }
  if(m.type==='policy'){
    if(d.key==='clinicRule')return clinicWeight(m.clinics.proposal,h.id)
    const dir=Math.sign(d.value-s.policy[d.key])
    if(d.key==='rentIndex'&&home&&!h.owner)return {weight:-dir*6,reason:'租户关注居住开支'}
    if(d.key==='propertyTax'&&h.owner)return {weight:-dir*5,reason:'自有住房承担房产税'}
    if(d.key==='careClose'&&h.care)return {weight:dir*8,reason:'有接送幼儿的需要'}
    if(d.key==='incomeTax'&&job)return {weight:-dir*5,reason:'工资税影响家庭实得收入'}
    if(transit&&['bus','lastBus','headway','fare','ferryFare','ferryHeadway','nightFerry','railHeadway','railFare'].includes(d.key)){
      const more=['bus','lastBus'].includes(d.key)?1:-1
      return {weight:dir*more*6,reason:'家庭依靠公共交通'}
    }
  }
  if(m.type==='appropriation'&&(p?.type==='bridge'||p?.type==='rail')&&transit)return {weight:5,reason:'家人在跨岸通勤'}
  return {weight:0}
}
// One stated position per party per proposal. An audience records the
// response of the caucus, never an instruction to an elected representative.
export function confer(s,id,party,position){
  const m=s.motions[id-1],c=s.council
  check(m?.status==='queued'&&s.now<m.due,'议案已进入表决或结束')
  number(party,0,parties.length-1,'党团',true)
  check(position===1||position===-1,'请选择支持或反对')
  const seats=c.seats.filter(v=>v.party===party)
  check(seats.length,'该党没有议席')
  check(!(m.talks||[]).some(t=>t.party===party),'本案已与该党团会商')
  const chair=seats.sort((a,b)=>b.trust-a.trust)[0]
  const {axis,name}=parties[party]
  const evidence=m.hearing?(m.hearing.support-50)*position:0
  const interests=avg(seats,v=>memberInterest(s,m,v).weight,0)*position
  const burden=axis==='fiscal'&&position===1&&(c.pressure.fiscal>=35||s.funds.crisis)
  const willing=clamp(Math.round(2+evidence*.13+interests*.18+(chair.trust-53)*.085+
    chance(id*79+chair.id*113+s.initialSeed)*4-(burden?8:0)),0,10)
  const weight=position*willing
  const text=willing?name+'收到规划者的'+(position>0?'支持':'反对')+'意见。'+chair.name+'愿将理由带回党团，保留独立投票权。':
    name+'认为意见与选民诉求或财政约束冲突，未承诺转达。'
  const r={at:s.now,party,position,weight,by:'规划者与'+chair.name+'会商',text}
  ;(m.talks??=[]).push(r)
  note(s,'协商',text,1,{motion:m.id})
  return r
}
export function recordVote(s,m){
  const c=s.council
  if(c.interim)return
  for(const v of c.seats){
    const vote=m.votes.find(b=>b.id===v.id)
    if(!vote||vote.abstain)continue
    const accord=m.hearing?Math.sign(m.hearing.support-50)*(vote.yes?1:-1):0
    const highCost=vote.yes&&s.funds.crisis&&m.data.amount?1:0
    v.trust=clamp(v.trust+accord*2-highCost,15,95)
    v.ballots=(v.ballots||0)+1
    if(accord<0)v.dissent=(v.dissent||0)+1
  }
}
export function commissionHearing(s,m){
  const p=project(s,m.data.project)
  const goal=m.data.value-s.policy[m.data.key]
  const rate=m.data.price*(1-(m.data.discount||0)/100)
  let eligible=0,count=0,yes=0,direct=0
  const sample=[]
  const shift=m.clinics?.proposal
  const gain=shift&&new Set(shift.gained),loss=shift&&new Set(shift.lost)
  const eligibleHomes=m.type==='interruptionAid'?new Set(m.data.claims.map(q=>q.family)):null
  for(const a of s.people){
    if(!localAdult(a))continue
    eligible++
    const h=household(s,a.family),employee=a.job?.firm
    const commuter=a.job?.commute==='bus'||a.journeys.some(t=>t.ferry||t.bridge||t.rail)
    const covered=m.type==='annual'&&aidFor(m.data.lines).some(k=>m.data.lines[k]&&annualNeed(h,k)>0)
    const touched=shift?gain.has(h.id)||loss.has(h.id):eligibleHomes?eligibleHomes.has(h.id):(covered||h.home===p?.id||(p?.type==='bridge'||p?.type==='rail')&&commuter||m.data.firm&&m.data.firm===employee||
      m.data.key==='careClose'&&h.care||m.data.key==='rentIndex'&&!h.owner||m.type==='policy'&&commuter)
    if(touched)direct++
    const participate=.07+a.civic*.43+(touched?.36:0)+(a.contacts.length?.035:0)-(a.job?.shift==='night'?.11:0)
    if(chance(s.initialSeed+Math.imul(a.id,1729)+m.id*581)>participate)continue
    let support=.53+(a.happiness-55)*.002
    if(['toll','renegotiate','operation','amend'].includes(m.type))support+=.09-rate*(commuter?.028:.013)
    if(m.type==='takeover'){
      support+=commuter?.19:0
      if(s.funds.crisis&&m.data.info.cost>0)support-=.22
    }
    if(m.type==='acquire')support+=touched?-.39:.015
    if(m.type==='appropriation'&&(p?.type==='bridge'||p?.type==='rail'))support+=commuter?.35:.13
    if(m.type==='interruptionAid')support+=touched?.32:.05-m.data.percent*.0025
    if(m.type==='relief')support+=touched?.24:-.07
    if(m.type==='annual'){
      support+=covered?.23:-.04
      if(m.data.amount>m.data.outlook.spare)support-=.18
    }
    if(m.type==='sales')support+=h.home===p?.id?.18:-.03
    if(shift){
      support+=gain.has(h.id)?.37:loss.has(h.id)?-.39:(shift.nextUrgent-shift.nowUrgent)*.09/Math.max(1,shift.urgent)
    }else if(m.type==='policy'){
      const less=['fare','headway','ferryHeadway','nightFerry','railHeadway','railFare','careFee','incomeTax','businessTax','rentIndex','propertyTax','ferryFare'].includes(m.data.key)
      support+=Math.sign(goal)*(less?-1:1)*(touched?.22:.09)
    }
    if(s.funds.crisis&&['appropriation','relief','serviceBudget','interruptionAid'].includes(m.type))support-=.16
    const agree=chance(Math.imul(a.id,173)+m.id*641+s.initialSeed)<clamp(support,.04,.96)
    if(agree)yes++
    count++
    if(sample.length<32)sample.push({person:a.id,yes:agree,direct:!!touched})
    pushTail(a.hearings??=[],{at:s.now,motion:m.id,yes:agree},20)
  }
  return {eligible,direct,count,yes,sample}
}
export function voteOfResidents(s,m){
  if(s.council.interim||!['toll','renegotiate'].includes(m.type))return true
  const d=m.data
  if(!m.hearing||m.hearing.support>=45||m.hearing.participants<Math.max(8,m.hearing.eligible*.2))return true
  let count=0,yes=0
  for(const a of s.people){
    if(!localAdult(a))continue
    if(chance(a.id*617+s.initialSeed+71*m.id)>.35+a.civic*.53)continue
    count++
    const uses=a.journeys.some(t=>t.ferry||t.bridge||t.rail)||a.job?.commute==='bus'
    const price=d.price*(1-d.discount/100)
    const approve=chance(151*a.id+m.id*83+s.initialSeed)<clamp(.79-price*(uses?.045:.022)+(a.happiness-58)*.004,.04,.96)
    if(approve)yes++
    pushTail(a.referendums??=[],{at:s.now,motion:m.id,yes:approve},20)
  }
  m.referendum={at:s.now,count,yes}
  return !!count&&yes*2>count
}
export function ensureOfficials(s){
  const c=s.council
  c.successions??=[]
  c.vacancies??=0
  for(const k of Object.keys(offices)){
    const d=c.departments[k]
    d.docket??=[]
  }
}
export function verifyOfficials(s){
  const c=s.council
  check(new Set(c.seats.map(v=>v.id)).size===c.seats.length,'议员席位编号重复')
  const people=c.seats.filter(v=>v.resident).map(v=>v.resident)
  check(new Set(people).size===people.length&&people.every(id=>person(s,id)),'代表人物无效')
  check(!s.pending.some(d=>d.motion&&['reform','recall'].includes(s.motions[d.motion-1]?.type)),'制度改革不可提交规划终审')
  for(const m of s.motions){
    if(m.votedAt){
      check(m.votes.length===5||m.votes.length===9,'议案缺失投票记录')
      check(m.yes===m.votes.filter(v=>v.yes).length,'表决票数记录不一致')
      check(m.votes.every(v=>!(v.abstain&&v.yes)),'利益回避时不能赞成提案')
    }
  }
}
