// Constituencies below are counting locations only. All nine seats are
// allocated citywide. A vote always belongs to the resident at election time.
import {day,dayStart,money,check,number,clamp,chance,person,firm,project,household,sum,avg,note,pushTail} from './common.mjs'
import {parties} from './defs.mjs'
import {available,publicDeficit} from './finance.mjs'

const adult=a=>!!(a?.local&&a.alive&&a.age>=18)
const zeros=()=>[0,0,0,0]
const winner=v=>v.indexOf(Math.max(...v))
const commuter=a=>a.job?.commute==='bus'||a.journeys.some(r=>r.boardings||r.rail||r.ferry)
const used=s=>new Set(s.council.seats.map(v=>v.resident).filter(Boolean))
const has=(s,type)=>s.projects.some(p=>p.type===type&&p.status==='open')
const familyHas=(s,h,max,lo=0)=>h.memberIds.some(id=>{
  const p=person(s,id)
  return p?.alive&&p.age>=lo&&p.age<max
})

// Public platforms respond to the last closed quarter. The parties can
// promise a change, but the statutory vote and any veto still apply.
export function platforms(s){
  const p=s.policy,c=s.council,cash=available(s).cash
  const quarter=s.funds.months.slice(-4,-1)
  const net=money(sum(quarter,a=>a.income-a.expense))
  const tight=publicDeficit(s)>0||net<0||cash<avg(quarter,a=>a.expense,0)
  const families=s.families.filter(h=>h.local)
  const renters=families.filter(h=>!h.owner&&h.home).length
  const care=families.filter(h=>familyHas(s,h,6)).length
  const pupils=families.filter(h=>familyHas(s,h,18,6)).length
  const factories=s.firms.filter(f=>!f.closed&&project(s,f.project)?.type==='factory').length
  const nights=s.people.filter(a=>a.local&&a.job?.shift==='night').length
  const missed=sum(s.history.slice(-28),r=>r.late+r.stranded)
  const decide=(party,rows)=>{
    const selected=rows.find(([ok,key,value])=>ok&&p[key]!==value)
    if(!selected)return {party,key:'',baseline:0,target:0,reason:'维持现行政策，监督既有项目。'}
    const [,key,target,reason]=selected
    return {party,key,baseline:p[key],target,reason}
  }
  return {net,tight,cash,population:s.population,at:s.now,term:c.term+1,system:c.system,until:c.nextElection,
    lists:[
      decide(0,[
        [care>0&&has(s,'care')&&p.careFee>10,'careFee',Math.max(10,p.careFee-6),care+' 户有学龄前孩子，主张减少家长的日常开支。'],
        [renters&&p.rentIndex>70,'rentIndex',Math.max(70,p.rentIndex-5),renters+' 户租住，优先降低市有住房租金。'],
        [pupils&&p.education<140,'education',Math.min(140,p.education+10),pupils+' 户有学龄孩子，优先改善校内服务。'],
        [p.health<140,'health',Math.min(140,p.health+10),'增加诊所服务经费。'],
        [p.incomeTax>0,'incomeTax',Math.max(0,money(p.incomeTax-.5)),'降低受薪家庭税负。']
      ]),
      decide(1,[
        [nights>0&&has(s,'ferry')&&p.nightFerry>15,'nightFerry',Math.max(15,p.nightFerry-10),nights+' 人上夜班，主张在深夜加开轮渡。'],
        [missed&&p.maintenance<135,'maintenance',Math.min(135,p.maintenance+5),'近四周发生 '+missed+' 次迟到或滞留，主张优先保障道路养护。'],
        [p.businessTax>0,'businessTax',Math.max(0,money(p.businessTax-1)),factories+' 家工厂仍在经营，希望把更多利润留给企业。'],
        [p.lastBus<26,'lastBus',p.lastBus+1,'保障延时营业与夜班出行。']
      ]),
      decide(2,[
        [tight&&p.incomeTax<25,'incomeTax',Math.min(25,money(p.incomeTax+.5)),'日常预算吃紧，主张增加稳定税源。'],
        [tight&&p.propertyTax<3,'propertyTax',Math.min(3,money(p.propertyTax+.1)),'一般预算余量有限，主张调整房产税。'],
        [!tight&&p.incomeTax>0,'incomeTax',Math.max(0,money(p.incomeTax-.5)),'近期收支有余，主张减轻工资税负。'],
        [p.propertyTax>0,'propertyTax',Math.max(0,money(p.propertyTax-.1)),'减少房屋持有成本。']
      ]),
      decide(3,[
        [factories&&p.scrubber<80,'scrubber',Math.min(80,p.scrubber+20),factories+' 家在营工厂，主张提高废气削减标准。'],
        [p.bus&&p.headway>8,'headway',Math.max(8,p.headway-4),'缩短候车时间，鼓励减少驾车。'],
        [p.bus&&p.fare>0,'fare',Math.max(0,money(p.fare-.5)),'降低经常乘公交的家庭开支。'],
        [has(s,'rail')&&p.railHeadway>8,'railHeadway',Math.max(8,p.railHeadway-2),'利用已有轨道增加客运。'],
        [p.education<140,'education',Math.min(140,p.education+5),'把公共资金投向社区学校。']
      ])
    ]}
}
function selectNominees(s,race){
  if(race.system!=='direct')return
  const c=s.council,taken=used(s)
  for(const list of race.lists){
    if(list.candidate&&adult(person(s,list.candidate))&&!taken.has(list.candidate))taken.add(list.candidate)
    else list.candidate=0
  }
  for(const list of race.lists){
    if(list.candidate)continue
    let candidate=0,best=-Infinity
    for(const a of s.people){
      if(!adult(a)||a.civic<.32||taken.has(a.id))continue
      const points=a.lean[list.party]+a.civic*22+(a.vote?.party===list.party?8:0)+
        Math.min(12,(a.petitions||0)*.5)+Math.min(7,a.contacts.length*.45)+
        (c.head.resident===a.id&&c.head.party===list.party?12:0)
      if(points>best){best=points;candidate=a.id}
    }
    list.candidate=candidate
    if(candidate)taken.add(candidate)
  }
}
export function campaignDay(s){
  const c=s.council
  // Founding charters elect an assembly before a fiscal record exists.
  if(c.interim||!c.nextElection||s.now<c.nextElection-30*day){c.campaign=null;return}
  if(c.campaign?.until!==c.nextElection||c.campaign?.system!==c.system){
    c.campaign=platforms(s)
    note(s,'选举','各党公布换届政纲。可在议会查看候选人、提案目标和上届履约记录。',1)
  }
  selectNominees(s,c.campaign)
}
export function kept(q,value){
  return q.key&&(q.target>q.baseline?value>=q.target:value<=q.target)
}
export function standing(s,q){
  const value=q.endValue??s.policy[q.key]
  if(!q.key)return '维持现状'
  if(kept(q,value))return '已兑现'
  if(q.endValue!=null)return '任满未兑现'
  if(q.achievedAt)return '已回调'
  const m=s.motions[q.motion-1]
  if(m?.status==='queued')return '审议中'
  if(m?.status==='denied')return '提案未通过'
  if(!q.due)return '未获提案席位'
  if(q.expired)return '未在首年提交'
  return '等待提案'
}
function pollImpact(s,a,h,q){
  const issue=q.key
  const policyDir=q.target>q.baseline?1:-1
  const employed=!!a.job
  if(issue==='careFee')return familyHas(s,h,6)?15:0
  if(issue==='rentIndex')return !h.owner&&project(s,h.home)?.finance?.share===1?14:!h.owner?3:0
  if(issue==='health')return a.health<70||a.age>=65?10:3
  if(issue==='education')return familyHas(s,h,18,6)?13:1
  if(issue==='nightFerry'||issue==='lastBus')return a.job?.shift==='night'?15:0
  if(issue==='scrubber'){
    const f=firm(s,a.job?.firm),atRisk=project(s,h.home)?.environment?.load>7
    return (atRisk?15:3)-(project(s,f?.project)?.type==='factory'?7:0)
  }
  if(['headway','fare','railHeadway'].includes(issue))return commuter(a)?12:(!a.car?4:0)
  if(issue==='maintenance')return a.job&&a.job.minutes>10||a.totalLate?9:3
  if(issue==='businessTax')return a.job&&!firm(s,a.job.firm)?.service?8:-1
  if(['propertyTax','incomeTax'].includes(issue)){
    const paying=issue==='propertyTax'?h.owner:employed
    return (paying?-policyDir*6:0)+(policyDir>0&&s.funds.crisis?7:0)
  }
  return 0
}
function priorScore(s,prior,party){
  const q=prior?.campaign?.lists[party]
  if(!q?.key||!q.due)return 0
  return kept(q,q.endValue??s.policy[q.key])?6:q.achievedAt?-2:q.motion?-3:-7
}
const winnerBy=(a,c,pick,score)=>score.map((v,i)=>v+
  (i===c.head.party?(c.head.trust-57)*.65:0)+chance(a.id*83+i+c.term*9)*16+
  (pick?.lists[i]?.candidate===a.id?14:a.contacts.includes(pick?.lists[i]?.candidate)?7:0))
export function pollCity(s){
  const c=s.council,race=c.campaign,prior=c.elections.at(-1)
  const historic=parties.map((_,i)=>priorScore(s,prior,i))
  const votes=zeros(),headVotes=zeros(),precincts=new Map(),pending=[]
  let eligible=0,ballots=0
  for(const a of s.people){
    if(!adult(a))continue
    const h=household(s,a.family),home=h.home||0
    let booth=precincts.get(home)
    if(!booth){
      booth={home,eligible:0,votes:zeros(),mayor:zeros(),ballots:0}
      precincts.set(home,booth)
    }
    booth.eligible++;eligible++
    const turnout=clamp(.18+.54*a.civic+Math.abs(a.happiness-60)*.006+(a.job?.shift==='night'?-.09:0),.15,.97)
    const yes=chance(s.seed+Math.imul(a.id,11731)+c.term*997)<turnout
    const vote={at:s.now,term:c.term+1,home,turnout:money(turnout*100),participated:yes}
    pending.push([a,vote])
    if(!yes)continue
    const peers=zeros()
    // All neighbours refer to the preceding ballot, never to a vote cast
    // earlier in this loop. Moving or departing doesn't move their old vote.
    if(race)for(const id of a.contacts){
      const b=person(s,id)
      if(adult(b)&&b.vote?.participated&&b.vote.term===c.term)peers[b.vote.party]+=1.5
    }
    const scores=parties.map((party,i)=>{
      const base=a.lean[i],events=c.pressure[party.axis]*.13
      const loyal=c.head.party===i?(a.happiness-55)*.46:0
      const fit=race?pollImpact(s,a,h,race.lists[i]):0
      const ties=Math.min(6,peers[i])
      const total=base+events+loyal+chance(a.id*57+i*42+c.term*90)*11+fit+ties+historic[i]
      return {lean:money(base),events:money(events),incumbent:money(loyal),fit,ties,history:historic[i],impression:money(total-base-events-loyal-fit-ties-historic[i]),total:money(total),raw:total}
    })
    const preference=scores.map(v=>v.raw)
    const pick=winner(preference)
    const executiveScores=winnerBy(a,c,race,preference)
    const elect=winner(executiveScores)
    if(c.system==='direct')vote.executiveScores=executiveScores.map(money)
    ballots++;booth.ballots++
    votes[pick]++;booth.votes[pick]++
    if(c.system==='direct'){headVotes[elect]++;booth.mayor[elect]++}
    vote.party=pick;vote.direct=c.system==='direct'?elect:null
    vote.scores=scores.map(({raw,...record})=>record)
  }
  if(ballots)for(const [a,vote] of pending){
    if(a.vote?.term)pushTail(a.pastVotes??=[],{at:a.vote.at,home:a.vote.home,term:a.vote.term,
      participated:a.vote.participated,party:a.vote.party??null,direct:a.vote.direct??null},5)
    a.vote=vote
  }
  return {eligible,ballots,votes,headVotes,precincts:[...precincts.values()].sort((a,b)=>b.eligible-a.eligible||a.home-b.home)}
}

export function installPlatforms(s,e){
  const c=s.council,previous=c.elections.at(-2)
  if(previous?.campaign){
    for(const q of previous.campaign.lists)if(q.key)q.endValue=s.policy[q.key]
  }
  e.executive={name:c.head.name,party:c.head.party,resident:c.head.resident||0}
  e.members=c.seats.map(v=>({id:v.id,party:v.party,resident:v.resident||0,name:v.name}))
  if(!c.campaign)return
  e.campaign=c.campaign
  c.campaign=null
  const order=e.campaign.lists.filter(q=>q.key&&(e.allocation[q.party]>0||e.system==='direct'&&c.head.party===q.party))
  const strength=q=>e.allocation[q.party]+(e.system==='direct'&&c.head.party===q.party?10:0)
  order.sort((a,b)=>strength(b)-strength(a)||e.votes[b.party]-e.votes[a.party]||a.party-b.party)
  for(const [index,q] of order.entries())q.due=s.now+(30+28*index)*day
}
// Detect delivery when the ordinance actually takes effect. An approved
// policy awaiting the planner's review is not in force until that decision.
export function enactPolicy(s,key,value){
  s.policy[key]=value
  const run=s.council.elections.at(-1)?.campaign
  if(!run)return
  for(const q of run.lists)if(q.key===key&&kept(q,value))q.achievedAt??=s.now
}
export function checkPromises(s,propose){
  const c=s.council,e=c.elections.at(-1)
  if(!e?.campaign)return
  for(const q of e.campaign.lists){
    if(!q.key)continue
    if(kept(q,s.policy[q.key])){
      q.achievedAt??=s.now
      continue
    }
    if(q.achievedAt||q.motion||!q.due||s.now<q.due||q.expired)continue
    if(s.now>e.at+365*day){q.expired=true;continue}
    if(s.motions.some(m=>m.type==='policy'&&m.data.key===q.key&&m.status==='queued'))continue
    if(!c.seats.some(v=>v.party===q.party)&&!(c.system==='direct'&&c.head.party===q.party))continue
    const m=propose(s,q.key,q.target,parties[q.party].name+(e.allocation[q.party]?'议员团':'市长办公室'))
    q.motion=m.id
    m.data.platform={party:q.party,term:e.term}
    m.lobby.push({at:s.now,party:q.party,weight:6,by:'竞选政纲'})
    m.study=q.reason
    m.autonomous=true
  }
}
// A direct election is required even when there is an acting executive.
export function ensureMayor(s){
  const c=s.council
  if(c.interim||c.system!=='direct'||c.head.acting||!c.head.resident||adult(person(s,c.head.resident)))return
  const old=c.head
  const deputy=c.seats.slice().sort((a,b)=>b.trust-a.trust)[0]
  c.head={...deputy,name:deputy.name+'（代行）',acting:true}
  c.nextElection=Math.min(c.nextElection||Infinity,dayStart(s.now)+14*day+720)
  note(s,'行政',old.name+'已失去本市任职资格。'+deputy.name+'代行市长职责，等待选举。',1)
}
export function verifyPolls(s,policy){
  const c=s.council
  const checkPlatform=r=>{
    check(Array.isArray(r.lists)&&r.lists.length===parties.length,'政纲缺少党派')
    const used=new Set()
    for(const [i,q] of r.lists.entries()){
      check(q.party===i&&typeof q.reason==='string','竞选政纲党派无效')
      if(q.candidate){
        check(person(s,q.candidate)&&!used.has(q.candidate),'候选人重复或不存在')
        used.add(q.candidate)
      }
      if(!q.key)continue
      check(Object.hasOwn(policy,q.key),'竞选政纲政策无效')
      const [,min,max]=policy[q.key]
      number(q.target,min,max,'政纲目标')
      number(q.baseline,min,max,'政纲起点')
      if(q.motion){
        const m=s.motions[q.motion-1]
        check(m?.data.platform?.party===i&&m.data.platform.term===r.term&&m.type==='policy'&&m.data.key===q.key&&m.data.value===q.target,'竞选承诺与议案不符')
      }
    }
  }
  if(c.campaign)checkPlatform(c.campaign)
  const counts=new Map()
  // Keep a rolling six ballots per person. An adult who moved or died still
  // appears at their former address, independent of today's electoral roll.
  for(const a of s.people){
    if(!a.vote?.term)continue
    const records=[...(a.pastVotes||[]),a.vote]
    check(records.length<=6,'个人选举记录超出保留范围')
    let last=0
    for(const q of records){
      const e=c.elections[q.term-1]
      check(q.term>last&&e?.at===q.at&&typeof q.participated==='boolean','个人选票届次或时间异常')
      last=q.term
      if(!e.precincts)continue
      if(q.participated){
        number(q.party,0,3,'个人议席票',true)
        if(e.system==='direct')number(q.direct,0,3,'个人市长票',true)
        else check(q.direct==null,'该制度没有市长直选票')
        if(q===a.vote){
          check(q.scores?.length===4&&q.scores.every(v=>Number.isFinite(v.total))&&
            q.scores[q.party].total===Math.max(...q.scores.map(v=>v.total)),'个人议席票与选择依据不符')
          if(e.system==='direct')check(q.executiveScores?.length===4&&q.executiveScores[q.direct]===Math.max(...q.executiveScores),'个人市长票与选择依据不符')
        }
      }else check(q.party==null&&q.direct==null,'未参与者不应有选票')
      if(q.term<=c.term-6)continue
      if(!counts.has(q.term))counts.set(q.term,new Map())
      const booths=counts.get(q.term)
      if(!booths.has(q.home))booths.set(q.home,{eligible:0,votes:zeros(),mayor:zeros()})
      const box=booths.get(q.home)
      box.eligible++
      if(q.participated){
        box.votes[q.party]++
        if(q.direct!=null)box.mayor[q.direct]++
      }
    }
  }
  for(const [j,e] of c.elections.entries()){
    if(!e.precincts)continue // prior editions only retained city totals
    check(e.term===j+1&&e.at<=s.now&&e.ballots<=e.eligible&&e.members.length===9,'选举记录不完整')
    const homes=new Set(),votes=zeros(),head=zeros()
    const tally=counts.get(e.term)
    if(e.term>c.term-6)check(tally?.size===e.precincts.length,'个人选票与计票处不符')
    let voters=0,count=0
    for(const b of e.precincts){
      check((!b.home||project(s,b.home))&&!homes.has(b.home),'选举当日住处重复或不存在')
      homes.add(b.home)
      number(b.eligible,1,300000,'有权投票人数',true)
      number(b.ballots,0,b.eligible,'投票人数',true)
      check(sum(b.votes)===b.ballots&&sum(b.mayor)===(e.system==='direct'?b.ballots:0),'住区计票不符')
      const personal=tally?.get(b.home)
      if(tally)check(personal?.eligible===b.eligible,'住区登记人数与个人记录不符')
      for(let i=0;i<4;i++){
        if(tally)check(personal.votes[i]===b.votes[i]&&personal.mayor[i]===b.mayor[i],'住区票数与个人选票不符')
        votes[i]+=number(b.votes[i],0,b.ballots,'政党票',true)
        head[i]+=number(b.mayor[i],0,b.ballots,'市长票',true)
      }
      voters+=b.eligible;count+=b.ballots
    }
    check(count===e.ballots&&voters===e.eligible,'住区与全市投票人数不符')
    for(let i=0;i<4;i++){
      check(votes[i]===e.votes[i]&&head[i]===e.headVotes[i],'分区与全市得票不符')
      check(e.allocation[i]===e.members.filter(v=>v.party===i).length,'席位总数不符')
    }
    const assigned=zeros()
    for(const v of e.members){
      const next=winner(votes.map((n,i)=>n/(2*assigned[i]+1)))
      check(v.party===next,'议席分配顺序不符')
      assigned[next]++
    }
    if(e.system==='direct'){
      check(e.executive?.party===winner(head),'当选市长与选票不符')
      if(e.executive.resident)check(!e.members.some(v=>v.resident===e.executive.resident),'直选市长兼任议员')
    }
    if(e.campaign)checkPlatform(e.campaign)
  }
}
