import {participation,retainRolls,relistable} from './participation.mjs'
import {aidChoice} from './interruptionAid.mjs'
// A grievance is a loss, not an automatic vote. The household has to speak,
// an organisation must take it up and a decision-maker has to put it on the agenda.
import {day,dayIndex,calendar,project,person,firm,household,clamp,check,number,note,money,sum,avg,pushTail,decision} from './common.mjs'
import {parties,offices} from './defs.mjs'
import {available,publicDeficit,nightDifference} from './finance.mjs'
import {raise,chief,proposePolicy,respondDepartment,carryDepartment,submit,policyInfo} from './council.mjs'

export function community(){
  return {cases:[],last:{},watch:[],yearly:[],striking:[],nextCase:1}
}
const related=(s,key)=>s.motions.some(m=>m.status==='queued'&&m.data.key===key)
function hardship(s,a){
  const h=household(s,a.family)
  const late=!!a.schedule&&a.schedule.arrived>a.schedule.deadline
  const renter=h.home?project(s,h.home):null
  if(a.payDue>0)return ['wages',Math.min(100,42+a.payDue/40)]
  if(!renter||renter.purchase)return ['housing',renter?.purchase?85:100]
  if(!renter.on||renter.waste>250)return ['water',75]
  if(a.reason||late||a.journeys.at(-1)?.denied)return ['commute',Math.min(92,(late?30:10)+(a.journeys.at(-1)?.minutes||0)*.8)]
  if(h.lateFees&&h.caregiver===a.id&&a.schedule?.dropped)return ['care',Math.min(94,18+h.lateFees/18)]
  const local=renter.environment
  if(local?.load>10&&local.polluter&&project(s,local.polluter)?.type==='factory'&&local.air<72)return ['fumes',Math.min(94,local.load+28)]
  if(h.stress>48)return ['housing',h.stress]
  if(a.health<48&&!h.clinic)return ['medical',90-a.health]
  return null
}
const topics={
  suspension:['停运误班救助','family','welfare'],
  fumes:['下风向住宅的厂区废气','green','housing'],wages:['追讨欠薪','fiscal','treasury'],housing:['租金与搬迁压力','family','housing'],
  water:['市政供应与环卫','green','housing'],commute:['误工和换乘','industry','transport'],
  care:['托育闭园太早','family','welfare'],medical:['就医困难','family','welfare']
}
function intervention(s,issue){
  const p=s.policy,v=issue.topic
  if(v==='fumes'&&p.scrubber<80)return {policy:'scrubber',value:Math.min(80,p.scrubber+20)}
  if(v==='care'&&p.careClose<21)return {policy:'careClose',value:p.careClose+1,text:'延长托管开放时间一小时。'}
  if(v==='commute'){
    if(p.lastBus<24)return {policy:'lastBus',value:p.lastBus+1,text:'工人要求延长末班车一小时，厂商支持夜班接驳。'}
    if(p.ferryHeadway>15&&s.stats.viaFerry)return {policy:'ferryHeadway',value:p.ferryHeadway-5,text:'跨岸候船时间过长，渡轮间隔缩短五分钟。'}
    if(p.headway>10)return {policy:'headway',value:p.headway-5,text:'增加公交班次缓解高峰拥挤。'}
  }
  if(v==='housing'&&p.rentIndex>80)return {policy:'rentIndex',value:p.rentIndex-5}
  if(v==='medical'&&p.health<130)return {policy:'health',value:p.health+10}
  if(v==='water'&&p.maintenance<125)return {policy:'maintenance',value:p.maintenance+5}
  if(v==='wages'&&s.funds.crisis&&p.incomeTax<15)return {policy:'incomeTax',value:p.incomeTax+1}
  return null
}
function organise(s,bucket,topic,incident=null){
  const [title,axis,key]=topics[topic],c=s.council
  const members=bucket.length,loss=avg(bucket,b=>b[1],0)
  const {voice,roll}=participation(s,bucket)
  const allied=c.seats.filter(v=>parties[v.party].axis===axis)
  const representation=allied.length/Math.max(1,c.seats.length)
  const published=voice.length>=Math.max(2,Math.sqrt(s.population)*.36)&&loss>28
  const chiefOfficer=chief(s,key)
  const political=voice.length/Math.sqrt(Math.max(1,s.population))*34+representation*24+(published?17:0)
  const recognised=Math.round(clamp(loss*(chiefOfficer?.ability||56)*.0041+political+(chiefOfficer?.stance==='进取'?6:-3),0,100))
  const dept=c.departments[key],ability=chiefOfficer?.ability||56
  const reviewPath={route:'silent',population:s.population,loss,pressure:political,ability,seats:c.seats.length,
    officer:chiefOfficer?.name||'常务人员',stance:chiefOfficer?.stance||'',rank:dept.rank,last:dept.last}
  const issue={id:s.community.nextCase++,at:s.now,title,topic,axis,key,members,loss:Math.round(loss),voices:voice.length,
    signers:voice.map(v=>v[0].id),roll,reviewPath,published,representatives:allied.map(v=>v.name),recognised,status:'搁置'}
  if(incident){
    const p=project(s,incident.project)
    const slot=p.shutdowns?.find(q=>q.id===incident.id)
    if(slot)slot.petition=issue.id
    const claims=incident.claims
    Object.assign(issue,{project:p.id,slot:incident.id,claims,lost:money(sum(claims,x=>x.loss)),title:p.name+'停运误班救助',
      households:new Set(claims.map(q=>q.family)).size})
  }
  if(topic==='fumes'){
    // Preserve testimony at filing. A later move, new wind or retrofitted
    // factory must not change the evidence that residents took to council.
    const blocks=new Map()
    for(const [a] of bucket){
      const p=project(s,household(s,a.family).home)
      const t=p.environment
      if(!blocks.has(p.id))blocks.set(p.id,{home:p.id,source:t.polluter,air:t.air,people:0,voices:0})
      blocks.get(p.id).people++
    }
    for(const [a] of voice)blocks.get(household(s,a.family).home).voices++
    issue.samples=[...blocks.values()].sort((a,b)=>a.air-b.air)
    issue.wind=s.services.wind;issue.control=s.policy.scrubber
  }
  pushTail(s.community.cases,issue,140)
  retainRolls(s.community.cases)
  s.community.last[topic]=s.now
  const action=incident?null:intervention(s,issue)
  if(action)reviewPath.offer={policy:action.policy,value:action.value,before:s.policy[action.policy]}
  if(!voice.length)return
  for(const [a] of voice){
    a.lastPetition={at:s.now,issue:issue.id,topic:title}
    a.petitions=(a.petitions||0)+1
  }
  raise(s,axis,Math.ceil(recognised*.16),title+'，'+voice.length+' 人联署。',{case:issue.id})
  if(published)note(s,'社会','《'+s.name+'报》报道'+title+'。受影响 '+members+' 人，公开联署 '+voice.length+' 人。',1,{case:issue.id})
  if(incident){reviewPath.route='relief';return}
  if(!action){reviewPath.route='limit';return}
  if(related(s,action.policy)){
    reviewPath.route='concurrent'
    reviewPath.other=s.motions.find(m=>m.status==='queued'&&m.data.key===action.policy).id
    return
  }
  if(recognised<33){reviewPath.route='limited';return}
  issue.action=action
  const d=c.departments[key]
  const canDelegate=action.text&&recognised<65
  if(canDelegate&&s.now-d.last>17*day){
    respondDepartment(s,key,{...action,petition:issue.id},d.rank===2?2:1)
    reviewPath.route=d.rank===0?'approval':'delegated'
    issue.status=d.rank===0?'上报规划者':'部门执行'
    return
  }
  if(!allied.length&&recognised<68){reviewPath.route='unsupported';return}
  const m=proposePolicy(s,action.policy,action.value,allied[0]?.name||'社区联席会')
  issue.motion=m.id;m.data.case=issue.id
  issue.status='议会审议'
  if(recognised>=86&&published&&action.text)m.data.major=true
  reviewPath.route=m.data.major?'major':'motion'
  for(const v of new Set(allied.map(v=>v.party))){
    m.lobby.push({at:s.now,party:v,weight:Math.round(recognised*.1),by:title+'联署人'})
  }
}
// A planner may bring a neglected request before the council. Changing a
// policy still requires the ordinary vote. Never overwrite a newer policy
// or retroactively claim that the original officer sponsored the motion.
export function reconsideration(s,r){
  const path=r?.reviewPath
  if(!path?.offer||!relistable.includes(path.route)||r.motion)return null
  const {policy,value,before}=path.offer
  if(!Object.hasOwn(policyInfo,policy))return null
  const [name,,,unit]=policyInfo[policy]
  const reason=s.policy[policy]!==before?'现行政策与事发时不同。请按当前情况另拟方案。':
    related(s,policy)?'该政策已有提案在审，结案后可重新核对。':''
  return {policy,value,before,reason,title:name+'从 '+before+unit+' 调至 '+value+unit}
}
export function presentPetition(s,id){
  const r=s.community.cases.find(v=>v.id===id),o=reconsideration(s,r)
  check(o,'没有可补提的居民诉求')
  check(!o.reason,o.reason)
  const m=proposePolicy(s,o.policy,o.value)
  m.data.case=id
  r.motion=m.id;r.submitted=s.now;r.status='议会审议'
  return m
}
export function fileInterruptions(s){
  const d=s.outbound.days.at(-1)
  if(!d.filings||d.boarded+d.missed!==d.booked)return
  for(const item of d.filings){
    const group=item.claims.map(q=>{
      const a=person(s,q.person),h=household(s,q.family)
      const loss=clamp(38+q.loss/14+h.stress*.2,0,99)
      return [a,loss]
    })
    organise(s,group,'suspension',item)
  }
  delete d.filings
}
export function requestAid(s,id,percent,sponsor='规划者'){
  const r=s.community.cases.find(q=>q.id===id)
  const offer=aidChoice(s,r,percent)
  check(!offer.reason,offer.reason)
  const m=submit(s,'interruptionAid',r.title+' · '+percent+'%',{case:r.id,project:r.project,claims:r.claims.map(q=>({...q})),
    percent,households:r.households,amount:offer.amount,voices:r.voices},sponsor,3)
  r.motion=m.id
  const p=project(s,r.project)
  p.motions.push(m.id)
  if(r.voices)m.lobby.push({at:s.now,party:0,weight:Math.ceil(r.recognised/12),by:'误班家庭联署人'})
  return m
}
function petitionDay(s){
  const c=s.council
  for(const r of s.community.cases){
    if(r.topic!=='suspension'||r.motion||r.reviewed||s.now<r.at+day||s.now>r.at+30*day)continue
    const d=c.departments.welfare,champion=c.seats.find(v=>parties[v.party].axis==='family')
    const duty=d.rank===2&&r.recognised>=35
    // An elected representative can bring an issue onto the agenda even
    // when the administrative department itself is not authorised to act.
    const sponsor=duty?'社会服务局':champion&&r.published&&r.recognised>=65?champion.name:null
    r.reviewed=s.now
    if(!sponsor||!r.voices){
      r.response='未形成提案。'+(!r.voices?'没有公开联署。':'当前部门授权与议员支持不足。')
      continue
    }
    const share=chief(s,'welfare')?.stance==='审慎'||s.funds.crisis?25:50
    const offer=aidChoice(s,r,share)
    if(offer.reason){r.response=offer.reason;continue}
    requestAid(s,r.id,share,sponsor)
    r.response=sponsor+'提出一次性拨款，等待表决。'
  }
}
function balanceTalks(s){
  const p=s.policy,c=s.council,d=c.departments.treasury
  if(!s.funds.crisis||s.now-(d.lastTalk||0)<21*day||!d.rank)return
  const stance=chief(s,'treasury')?.stance
  const worn=s.projects.some(p=>p.status==='open'&&p.condition<35)
  const upkeep=['maintenance',Math.min(p.maintenance,Math.max(worn?85:65,p.maintenance-10))]
  const business=['businessTax',Math.min(policyInfo.businessTax[2],p.businessTax+1)]
  const income=['incomeTax',Math.min(policyInfo.incomeTax[2],p.incomeTax+1)]
  const variants=stance==='审慎'?[upkeep,business,income]:[business,income,upkeep]
  // Evaluate expensive optional night service before cutting maintenance
  // across the board. Councillors can reject this and staff can lobby back.
  const interval=Math.min(60,p.nightFerry+15)
  const saving=-nightDifference(s,interval)
  if(saving>=300)variants.unshift(['nightFerry',interval])
  if(worn&&p.maintenance<=85)variants.push(['propertyTax',Math.min(3,money(p.propertyTax+.1))])
  const choice=variants.find(([k,x])=>!related(s,k)&&x!==p[k]&&x<=policyInfo[k][2]&&(k!=='maintenance'||x<p[k]))
  if(!choice)return
  const m=proposePolicy(s,choice[0],choice[1],'财政局')
  m.data.deficit=publicDeficit(s)
  if(choice[0]==='nightFerry'){
    m.data.nightSaving=saving
    m.study='按当前运营线路与合同分摊，减少夜渡预计每日节约 '+saving+' 元。夜班职工候船时间可能延长。'
  }
  d.lastTalk=s.now
  note(s,'财政','财政局为 '+money(m.data.deficit)+' 元欠款重新提出平衡方案。审议期间仍按原规定执行。',1,{motion:m.id})
}
export function civicDay(s){
  petitionDay(s)
  const c=s.community,cm=calendar(s.now)
  if(cm.month===12&&cm.date===31){
    const year=s.funds.months.filter(m=>calendar(m.at).year===cm.year)
    pushTail(c.yearly,{year:cm.year,population:s.population,income:money(sum(year,m=>m.income)),cost:money(sum(year,m=>m.expense)),
      tax:money(sum(year,m=>m.tax)),works:money(sum(year,m=>m.investment)),unpaid:publicDeficit(s),cash:available(s).cash},120)
  }
  if(dayIndex(s.now)%7)return
  balanceTalks(s)
  const groups={}
  for(const a of s.people){
    if(!a.local||!a.alive||a.age<18)continue
    const v=hardship(s,a)
    if(v)(groups[v[0]]??=[]).push([a,v[1]])
  }
  for(const [topic,bucket] of Object.entries(groups)){
    if(s.now-(c.last[topic]||0)>=21*day)organise(s,bucket,topic)
  }
  for(const f of s.firms){
    if(f.status!=='active')continue
    const unpaid=f.workers.filter(id=>person(s,id).payDue>450)
    if(unpaid.length>Math.max(1,f.workers.length*.25)&&s.now-(f.lastStrike||0)>21*day){
      const until=s.now+day*2
      let joined=0
      for(const id of unpaid){
        const a=person(s,id)
        if(a.civic>.32){a.strikeUntil=until;joined++}
      }
      if(!joined)continue
      f.lastStrike=s.now
      pushTail(c.striking,{firm:f.id,joined,at:s.now,until},60)
      note(s,'劳资',f.name+'有 '+joined+' 人因欠薪停工两天。',joined>4?2:1,{firm:f.id})
    }
  }
}
export function proposePriority(s,id){
  const p=project(s,id)
  check(p?.on&&['road','avenue'].includes(p.type)&&!p.busPriority&&!p.busPriorityPlan&&!p.order&&!p.purchase,'当前道路不具备改造条件')
  check(!s.motions.some(m=>m.status==='queued'&&m.type==='referral'&&m.data.project===p.id),'已有道路改造讨论')
  const m=submit(s,'referral',p.name+'公交优先改造',{project:p.id,kind:'busway'},'交通局')
  p.motions.push(m.id)
  return m
}
export function reserveVote(s,amount){
  number(amount,1,s.funds.reserve,'储备金',true)
  check(!s.motions.some(m=>m.type==='reserve'&&m.status==='queued'),'已有储备金动议，等待审议结束')
  return submit(s,'reserve','动用应急储备金 '+amount+' 元',{amount})
}
