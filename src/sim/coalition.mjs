// In a parliamentary city the executive must actually carry a majority.
// No seat or budget changes hands through a policy agreement. Its clauses
// must still survive the ordinary hearing, vote and implementation rules.
import {parties} from './defs.mjs'
import {day,person,sum,avg,clamp,check,number,note,pushTail} from './common.mjs'
import {platforms,kept} from './elections.mjs'
import {publicDeficit} from './finance.mjs'

const affinity=[
  [100,48,37,78], // household services & public transport
  [48,100,72,32], // employment & investment
  [37,72,100,53], // balanced accounts
  [78,32,53,100]  // clean air
]
export const reasons={election:'议会换届',reform:'改行议会制',recall:'不信任案通过',vacancy:'原长官离任',return:'重新协商'}
export function governing(s){
  const c=s.council,g=c.investitures?.at(-1)
  if(!c.interim&&c.system==='council'&&g&&!g.ended)return g
}
export function endGovernment(s,reason){
  const g=s.council.investitures?.at(-1)
  if(!g||g.ended)return
  g.ended=s.now;g.endReason=reason
}
function partyStanding(s,a,b){
  const c=s.council
  const concern=i=>c.pressure[parties[i].axis]
  const alignment=affinity[a][b]
  const deficit=publicDeficit(s)>0
  const economy=deficit&&(a===2||b===2)?8:0
  return clamp(alignment+economy+.06*(concern(a)+concern(b)),0,100)
}
function proposal(s,lead,partners,count,terms,excluded,consensus=false){
  const c=s.council,members=[lead,...partners],seats=sum(members,i=>count[i])
  const nominee=c.seats.filter(v=>v.party===lead&&v.id!==excluded).sort((a,b)=>b.trust-a.trust||b.terms-a.terms||a.id-b.id)[0]
  if(!nominee)return
  const fit=partners.length?avg(partners,i=>partyStanding(s,lead,i)):100
  const goals=partners.map(i=>terms[i]).filter(q=>q?.key)
  const risk=goals.filter(q=>q.key==='businessTax'&&lead===2||q.key==='scrubber'&&lead===1||q.key==='incomeTax'&&lead===0).length
  const score=Math.round(fit+count[lead]*8+nominee.trust*.27-(seats-5)*4-risk*7)
  const votes=c.seats.map(v=>{
    const inside=members.includes(v.party),same=v.party===lead
    const resident=person(s,v.resident)
    const tie=resident?.contacts?.includes(nominee.resident)?4:0
    const weight=same?75:inside?33+.43*partyStanding(s,lead,v.party):16+.27*partyStanding(s,lead,v.party)
    const trust=(nominee.trust-60)*.24
    const support=Math.round(clamp((consensus?64:weight)+trust+v.independence+tie,0,100))
    const yes=support>=50&&v.id!==excluded
    return {id:v.id,name:v.name,party:v.party,resident:v.resident||0,score:support,yes,
      why:v.id===excluded?'不信任案后的回避':consensus?'跨党看守协议':same?'本党提名':!inside?'未加入协议':yes?'接受施政条件':'对合作条件有保留'}
  })
  return {lead,nominee,partners,members,seats,fit:Math.round(fit),score,goals,votes,yes:sum(votes,v=>+v.yes),consensus}
}
export function electExecutive(s,cause,excluded=0){
  const c=s.council,needed=Math.floor(c.seats.length/2)+1
  const count=parties.map((_,i)=>sum(c.seats,v=>+(v.party===i)))
  const caucuses=[0,1,2,3].filter(i=>count[i])
  const terms=(c.campaign||platforms(s)).lists
  const options=[]
  // Enumerate the smallest winning agreements for each possible leader.
  // Larger coalitions are costlier to maintain and a redundant partner
  // cannot extract another policy concession.
  for(const lead of caucuses){
    for(let bits=0;bits<16;bits++){
      if(bits&(1<<lead))continue
      const others=caucuses.filter(i=>bits&(1<<i))
      if(sum(others,i=>1<<i)!==bits)continue
      const size=count[lead]+sum(others,i=>count[i])
      if(size<needed||others.some(i=>size-count[i]>=needed)||others.length&&size-count[lead]>=needed)continue
      const q=proposal(s,lead,others,count,terms,excluded)
      if(q)options.push(q)
    }
  }
  options.sort((a,b)=>b.score-a.score||b.yes-a.yes||b.nominee.trust-a.nominee.trust||a.lead-b.lead)
  let result=options.find(q=>q.yes>=needed)
  if(!result){
    // A broad caretaker mandate is temporary and is put to the chamber
    // again in a fortnight. No previous executive can survive a recall.
    const lead=c.seats.filter(v=>v.id!==excluded).sort((a,b)=>b.trust-a.trust||a.id-b.id)[0].party
    result=proposal(s,lead,caucuses.filter(i=>i!==lead),count,terms,excluded,true)
    options.push(result)
  }
  check(result?.yes>=needed,'组阁未获多数信任')
  endGovernment(s,reasons[cause])
  const log=c.investitures??=[]
  const {nominee,partners,members,seats,yes,votes,consensus}=result
  const g={id:log.length+1,term:c.term,cause,at:s.now,head:nominee.id,name:nominee.name,party:nominee.party,resident:nominee.resident||0,
    members,count,seats,needed,yes,votes,caretaker:consensus,excluded,events:[],withdrawn:[],
    talks:options.map(o=>({name:o.nominee.name,lead:o.lead,members:o.members,fit:o.fit,seats:o.seats,yes:o.yes,chosen:o===result})),
    clauses:consensus?[]:result.goals.map((q,i)=>({party:q.party,key:q.key,baseline:q.baseline,target:q.target,reason:q.reason,
      due:s.now+(14+21*i)*day,stage:'scheduled'}))}
  log.push(g)
  if(partners.length){
    note(s,'议会',nominee.name+'获 '+yes+' 票信任。'+members.map(i=>parties[i].name).join('、')+
      (consensus?'组成看守政府。':'达成联合执政协议。'),1)
    if(g.resident)pushTail(person(s,g.resident).life,{at:s.now,text:'获 '+yes+' 票信任，主持联合政府。'},28)
  }
  return {...nominee}
}
export function supportSeats(g){
  return sum(g.members,i=>g.withdrawn.includes(i)?0:g.count[i])
}
export function coalitionWeight(s,m,party){
  const g=governing(s)
  if(!g||g.members.length===1)return 0
  const ally=g.members.includes(party)&&!g.withdrawn.includes(party)
  if(m.type==='recall'){
    if(ally)return -9
    if(g.withdrawn.includes(party))return 33
    return g.withdrawn.length?18:4
  }
  if(!ally||m.type!=='policy')return 0
  const term=g.clauses.find(q=>q.key===m.data.key&&!g.withdrawn.includes(q.party))
  if(!term)return 0
  if(kept(term,m.data.value))return term.party===party?9:6
  return kept(term,s.policy[term.key])?-8:0
}
function record(s,g,text,motion=0){
  pushTail(g.events,{at:s.now,text,motion},36)
  note(s,'议会',text,1,motion?{motion}:{})
}
function reviewClause(s,g,q,propose){
  if(q.stage==='withdrawn')return
  const current=s.policy[q.key],partner=parties[q.party].name
  if(kept(q,current)){
    if(q.stage!=='enacted'){
      q.stage='enacted'
      q.effective=s.now
      delete q.review
      record(s,g,partner+'的组阁条件已生效。',q.motion)
    }
    return
  }
  if(q.stage==='scheduled'){
    if(s.now<q.due)return
    let m=s.motions.find(m=>m.type==='policy'&&m.status==='queued'&&m.data.key===q.key)
    if(m&&!kept(q,m.data.value))return
    if(!m){
      m=propose(s,q.key,q.target,partner+'议员团')
      m.study=q.reason
      m.autonomous=true
    }
    q.motion=m.id;q.stage='voting'
    m.data.agreement={id:g.id,party:q.party}
    const election=s.council.elections.at(-1)?.campaign
    const pledge=election?.lists[q.party]
    if(pledge?.key===q.key&&pledge.target===q.target&&!pledge.motion){
      pledge.motion=m.id;m.data.platform={party:q.party,term:g.term}
    }
    record(s,g,partner+'要求履行组阁承诺，'+m.title+'进入议程。',q.motion)
    return
  }
  if(q.stage==='voting'){
    const m=s.motions[q.motion-1]
    if(m.status==='queued'||m.execution==='waiting'||s.pending.some(d=>d.motion===m.id))return
  }
  if(q.stage!=='dispute'){
    q.review=s.now+30*day;q.stage='dispute'
    record(s,g,partner+'要求在 30 天内恢复约定政策，否则撤回支持。',q.motion)
  }else if(s.now>=q.review){
    q.stage='withdrawn';g.withdrawn.push(q.party)
    record(s,g,partner+'退出执政协议。现有支持 '+supportSeats(g)+' 席。',q.motion)
  }
}
export function reviewGovernment(s,propose,recall){
  const c=s.council,g=governing(s)
  // Old saves without a recorded confidence ballot keep their incumbent
  // until the next election, vacancy, reform or successful recall.
  if(!g)return
  if(g.head!==c.head.id||g.caretaker&&s.now>=g.at+14*day){
    c.head=electExecutive(s,g.head!==c.head.id?'vacancy':'return',g.caretaker?g.excluded:0)
    return
  }
  for(const q of g.clauses)reviewClause(s,g,q,propose)
  if(supportSeats(g)>=g.needed||g.challenge||c.transition||c.nextElection&&s.now+14*day>=c.nextElection)return
  if(s.motions.some(m=>m.type==='recall'&&m.status==='queued'))return
  const mover=parties[g.withdrawn[0]].name
  const m=recall(s,mover+'议员团')
  m.autonomous=true;g.challenge=m.id
  record(s,g,mover+'因联盟失去多数支持提出不信任案。',m.id)
}
export function verifyGovernment(s,policy){
  const c=s.council,log=c.investitures||[]
  const valid=i=>Number.isInteger(i)&&i>=0&&i<parties.length
  let latest=-1
  for(const [index,g] of log.entries()){
    check(g.id===index+1&&Object.hasOwn(reasons,g.cause)&&Number.isSafeInteger(g.at)&&g.at>=latest&&g.at<=s.now&&
      Number.isInteger(g.term)&&g.term>0&&g.term<=c.term,'组阁届次或生效时间无效')
    latest=g.ended||g.at
    check((g.ended?g.ended>=g.at&&g.ended<=s.now:index===log.length-1&&c.system==='council')&&
      g.count.length===4&&g.count.every(n=>Number.isInteger(n)&&n>=0)&&g.members.every(valid)&&g.party===g.members[0]&&
      new Set(g.members).size===g.members.length&&g.seats===sum(g.members,i=>g.count[i]),'组阁党团和席位无效')
    const votes=g.votes,expected=g.count.map((n,i)=>votes.filter(v=>v.party===i).length)
    check(votes.length===9&&g.count.every((n,i)=>n===expected[i])&&new Set(votes.map(v=>v.id)).size===votes.length&&
      votes.every(v=>valid(v.party)&&typeof v.yes==='boolean'&&Number.isInteger(v.score)&&v.score>=0&&v.score<=100&&
      (v.resident===0||person(s,v.resident)))&&votes.some(v=>v.id===g.head&&v.party===g.party&&v.id!==g.excluded)&&
      g.yes===sum(votes,v=>+v.yes)&&g.needed===5&&g.yes>=g.needed,'信任投票或长官记录损坏')
    check(g.talks.length<=33&&g.talks.filter(q=>q.chosen).length===1&&g.talks.every(q=>valid(q.lead)&&q.members.every(valid))&&
      g.events.length<=36&&g.clauses.length<=3&&new Set(g.withdrawn).size===g.withdrawn.length&&g.withdrawn.every(i=>g.members.includes(i)&&i!==g.party),'联合执政记录无效')
    for(const q of g.clauses){
      check(q.party!==g.party&&g.members.includes(q.party)&&Object.hasOwn(policy,q.key)&&
        ['scheduled','voting','enacted','dispute','withdrawn'].includes(q.stage)&&g.withdrawn.includes(q.party)===(q.stage==='withdrawn'),'组阁协议条款无效')
      const [,min,max]=policy[q.key]
      number(q.target,min,max,'组阁政策目标')
      number(q.baseline,min,max,'原政策')
      check(Number.isSafeInteger(q.due)&&q.due>g.at&&q.baseline!==q.target,'组阁承诺生效日期无效')
      if(q.motion){
        const m=s.motions[q.motion-1]
        check(m?.type==='policy'&&m.data.key===q.key&&kept(q,m.data.value),'施政承诺与议案不符')
      }
    }
    if(g.challenge)check(s.motions[g.challenge-1]?.type==='recall','缺少组阁信任记录')
  }
}
