import {consultation,reportDebate} from './publicDebate.mjs'
import {clinicRules,clinicScores,projectClinics} from './clinics.mjs'
import {aidScores} from './interruptionAid.mjs'
import {electExecutive,governing,coalitionWeight,reviewGovernment,endGovernment} from './coalition.mjs'
import {takeoverScores} from './recourse.mjs'
import {nightEvidence,considerNight} from './nightService.mjs'
import {enactPolicy,campaignDay,pollCity,checkPromises,installPlatforms,ensureMayor} from './elections.mjs'
import {budgetScores} from './programs.mjs'
import {nominateSeats,replaceSeats,memberInterest,commissionHearing,recordVote,voteOfResidents} from './politicalLife.mjs'
import {invalidate} from './network.mjs'
import {backgrounds,systems,parties,allOffices as offices,ranks,catalog} from './defs.mjs'
import {day,dayStart,calendar,toMinute,clamp,sum,avg,check,number,money,random,chance,mixSeed,note,decision,pushTail,schedule,project,person} from './common.mjs'
import {fundingPlan,available,publicDeficit,principal,assemblyBudget} from './finance.mjs'

const surnames='顾韩许秦温江谢程方程江季赵张林陆李蒋张贺邵彭沈白叶梅周徐曹'
const names=['思远','子桐','可文','安澜','嘉宁','初阳','泽明','辛夷','青和','清越','宁','文博','之秋','小羽','源','松文','承志','晓澄','砚舟','维民','亦川','曼宁','嘉木','若琳','芷兰','崇礼','泓宇','远达','清','怀安','珂','舒','一帆','新月']
export function humanName(seed){
  return surnames[mixSeed(seed)%surnames.length]+names[mixSeed(seed+8191)%names.length]
}
const candidate=(id,party,seat)=>({id,name:humanName(id*31+5),party,seat,district:seat%3,
  independence:Math.round(chance(id*13+9)*16-8),trust:Math.round(49+chance(id*127)*30),terms:1})
function cabinet(salt,office){
  const indexes=Object.keys(offices)
  return ['均衡','审慎','进取'].map((stance,i)=>{
    const id=3500+salt+indexes.indexOf(office)*4+i
    return {id,name:humanName(id),stance,ability:65+Math.floor(chance(id)*30)}
  })
}
export function government(background,system,seed){
  const order={public:[0,2,1,0,3],company:[1,1,2,1,0],settlers:[0,0,3,2,0]}[background]
  const departments={}
  for(const key of Object.keys(offices).slice(0,4))departments[key]={rank:1,current:0,candidates:cabinet(seed%200,key),last:0,actions:[],docket:[]}
  return {system,interim:true,term:0,head:{name:backgrounds[background].authority,party:order[0],trust:62},
    seats:order.map((p,i)=>candidate(500+i+seed%79,p,i)),departments,
    successions:[],vacancies:0,elections:[],nextElection:0,transfer:[],transferAt:0,changes:[],campaigns:[],reforms:[],
    pressure:{family:0,industry:0,fiscal:0,green:0},mood:61,issues:[],lastReview:0,lastPetition:{},lastMeeting:0}
}
export function expandCabinet(s){
  const c=s.council
  check(!c.expanded,'已经完成分设')
  for(const k of Object.keys(offices))if(!c.departments[k]){
    c.departments[k]={rank:1,current:0,candidates:cabinet(s.initialSeed%200,k),last:0,actions:[],docket:[]}
  }
  c.expanded=true;c.press=[]
  reportDebate(s,true)
  return c
}
export function chief(s,key){
  const d=s.council.departments[key]
  return d.candidates[d.current]||null
}
export function appoint(s,key,choice){
  check(Object.hasOwn(s.council.departments,key)&&Object.hasOwn(offices,key),'民选职位不得直接任免')
  const d=s.council.departments[key]
  number(choice,-1,d.candidates.length-1,'人选',true)
  check(choice!==d.current,'该任免未改变人选')
  const old=chief(s,key)
  d.current=choice
  const head=chief(s,key)
  pushTail(s.council.changes,{at:s.now,key,old:old?.name||'空缺',new:head?.name||'空缺'})
  note(s,'行政',offices[key].name+(head?'由'+head.name+'接任，倾向'+head.stance+'。':'暂时空缺，由常务人员代管。'),1)
}
export function delegate(s,key,rank){
  check(Object.hasOwn(s.council.departments,key)&&Object.hasOwn(offices,key),'请选择行政部门')
  number(rank,0,2,'授权等级',true)
  s.council.departments[key].rank=rank
  note(s,'行政',offices[key].name+'调整为'+ranks[rank]+'。重大改造仍须规划终审。')
}
export function raise(s,axis,amount,source,links={}){
  const c=s.council
  c.pressure[axis]=Math.round(clamp(c.pressure[axis]+amount,0,100))
  if(source)pushTail(c.issues,{at:s.now,axis,source,amount,...links},80)
}
export function submit(s,type,title,data={},sponsor='规划者',days=null){
  const c=s.council
  const id=s.motions.length+1
  const urgent=['reserve','relief','budget'].includes(type)
  const period=days??(urgent?1:c.interim?2:Math.max(2,5-(s.projects.some(p=>p.type==='hall'&&p.on)?1:0)))
  const due=dayStart(s.now)+period*day+15*60
  const m={id,type,title,data,sponsor,submitted:s.now,due,status:'queued',system:c.system,interim:c.interim,
    hearing:null,lobby:[],votes:[],reason:'',revision:0}
  const memo=consultation(s,m)
  if(memo)m.consulted=memo
  s.motions.push(m)
  schedule(s,due,'vote',{motion:id,revision:0},2)
  note(s,'议会',title+'已提请'+(c.interim?'筹建委员会':'市议会')+'审议。',0,{motion:id,project:data.project})
  return m
}
// The council uses the last week of actual traffic rather than the clock
// hour at which an appropriation happens to come up for a vote.
function crossings(s){
  const a=s.history.slice(-7)
  return {crossings:avg(a,d=>d.crossings,s.stats.crossings),late:avg(a,d=>d.late,s.stats.late)}
}
export function hearing(s,id){
  const m=s.motions[id-1]
  check(m?.status==='queued'&&!m.hearing,'议案已结束或已举行听证')
  const ballot=commissionHearing(s,m),participants=ballot.count,yes=ballot.yes
  const support=participants?Math.round(100*yes/participants):50
  m.hearing={at:s.now,...ballot,participants,support,
    story:!participants?'无常住居民出席，未形成听证意见。':support>=60?'多数出席者认同方案，要求明确服务承诺。':
      support<45?'反对者担心家庭与公共预算负担，要求重新谈判。':'各方意见分歧，要求公布工程明细与收入预测。'}
  m.due+=2*day;m.revision++
  schedule(s,m.due,'vote',{motion:id,revision:m.revision},2)
  note(s,'听证',m.title+'听证完成，'+(participants?participants+' 名参与者中有 '+yes+' 票赞成。':'没有居民出席。')+'表决顺延两天。',1,{motion:id})
}
function baseline(s,m){
  const c=s.council,f=s.funds,d=m.data,p=project(s,d.project)
  if(m.type==='interruptionAid')return aidScores(s,d)
  if(m.type==='annual')return budgetScores(s,d)
  if(m.type==='takeover')return takeoverScores(s,d)
  if(m.type==='policy'&&d.key==='clinicRule')return clinicScores(s,m)
  if(m.type==='policy'&&d.key==='nightFerry')return considerNight(s,d.value)
  const a=available(s),mood=c.mood
  const risk=f.crisis?16:0
  const toll=d.price??p?.offer?.price??0
  let scores=[64,62,55,60],labels=['社区需求','用工与物流','财政风险','环境影响'],block=''
  if(m.type==='appropriation'){
    const b=fundingPlan(s,p,p.fund,p.loan)
    if(!b.ok)block=b.reason
    const share=b.publicCost/Math.max(1,a.total+b.loan)
    const loan=b.loan/Math.max(1,b.publicCost)
    const heavy=share*31+loan*16+risk
    scores=[74-heavy,72-heavy,67-heavy*1.5,70-heavy]
    if(c.interim&&b.capital>0&&!b.cash&&!b.loan&&p.type!=='bridge')scores=scores.map(x=>x+16)
    if(p.type==='bridge'){
      const recent=crossings(s)
      const use=Math.min(16,recent.crossings*.40+recent.late*.8)
      scores=[61+use-heavy,82+use*.3-heavy*.73,64-heavy*1.3,49+use*.42-heavy]
      labels=['跨岸通勤与造价','缩短交货时间','债务与养护支出','水岸占用与公交替代']
    }else if(p.type==='rail'){
      const passengers=Math.min(14,crossings(s).crossings*.25)
      scores=[70+passengers-heavy,83-heavy*.8,64-heavy*1.46,75-heavy]
      labels=['乘客可达与换乘','批量运输与岗位','长期运营与偿债','电力需求与沿线噪声']
    }else if(p.type==='factory'){scores[1]+=14;scores[3]-=22}
    else if(['care','residence','water','clinic','school'].includes(p.type)){scores[0]+=12;scores[3]+=7}
    else if(p.type==='park'){scores[3]+=18;scores[2]-=8}
  }else if(m.type==='operation'||m.type==='amend'){
    const term=d.years,burden=Math.max(0,term-22)*.85+toll*.52
    const subsidy=d.availability||0
    const target=p?.fund==='joint'?60:100
    const serviceRisk=clamp(365*subsidy/Math.max(1,a.cash)*21,0,55)
    const fiscal=(target-(d.maintenance??target))*.13+serviceRisk
    const guarantee=((d.conditionMin??85)-85)*.22
    scores=[63-burden-fiscal*.45+guarantee,77+serviceRisk*.05,78-term*.36-fiscal,60-burden+guarantee-fiscal*.33]
    labels=['服务价格承诺','运营效率','政府风险分担','经营期与公共性']
  }else if(m.type==='serviceBudget'){
    const burden=Math.min(50,d.amount/Math.max(1,a.cash)*14)
    scores=[74-burden*.75,78-burden*.48,72-burden*1.2,76-burden*.85]
    labels=['服务收益','企业回款','经常性开支','长期财政承诺']
    if(f.crisis||a.cash<d.availability*30)block='一般预算不能承担首月服务款或仍有到期债务'
  }else if(m.type==='toll'||m.type==='renegotiate'){
    const discount=d.discount||0,effective=toll*(1-discount/100)
    const exposure=Math.max(0,(d.index??3)-3)
    scores=[71-effective*2.35-exposure,80-toll*1.15,75-toll*.42-exposure*.8,63-effective*1.27-exposure]
    labels=['居民通勤负担','运营商回报','履约与维护能力','公共交通可负担性']
    if(m.type==='renegotiate'){
      const change=toll-(p.contract?.price||0)
      scores=scores.map((x,i)=>x-Math.max(0,change)*[3,.5,1.1,2][i])
    }
  }else if(m.type==='policy'||m.type==='budget'){
    const current=s.policy[d.key],delta=d.value-current
    if(['incomeTax','businessTax','propertyTax'].includes(d.key)){
      scores=[58-delta*4,57-(d.key==='businessTax'?7:3)*delta,61+delta*2,57-delta]
      if(f.crisis&&delta>0)scores=scores.map(x=>x+12)
    }else if(d.key==='scrubber'){
      const exposed=Math.min(20,(s.services.exposed||0)/Math.max(1,s.population)*56)
      scores=[55+delta*.19+exposed,62-delta*.52,62-Math.max(0,delta)*.16,56+delta*.61+exposed]
    }else if(d.key==='parkingFare'){
      scores=[62-delta*3,59-delta*2,62+delta*2,63+delta]
    }else if(d.key==='fare'||d.key==='ferryFare'||d.key==='railFare'){
      scores=[58-delta*9,59-delta*3,65+delta*3,57-delta*6]
    }else{
      const service=['headway','ferryHeadway','railHeadway','nightFerry'].includes(d.key)?-delta:delta
      scores=[65+Math.sign(service)*6,61,61-Math.sign(service)*8-risk,63]
    }
    labels=d.key==='scrubber'?['居住环境','企业治理成本','税源稳定','空气改善']:['家庭可支配收入','经营成本','预算平衡','出行公平']
  }else if(m.type==='reform'){
    scores=[58,47,53,56]
    if(d.system==='manager')scores=[49,67,75,56]
    if(d.system==='direct')scores=[69,51,43,53]
    if(c.system==='council')scores=scores.map(x=>x-4)
    if(c.mood<48)scores=scores.map(x=>x+13)
    labels=['居民代表性','行政可预期性','财政专业能力','监督机制']
  }else if(m.type==='recall'){
    scores=[76-mood*.56,75-mood*.63,76-mood*.59,74-mood*.58]
    labels=parties.map(()=> '执政满意度 '+mood+'%')
  }else if(m.type==='relief'){
    const strain=d.amount/Math.max(1,a.cash)*24
    scores=[67-strain,77,54-strain-risk,51-strain]
    if(!['guarantee','tax'].includes(d.kind)&&a.cash<d.amount)block='一般预算不足，建设专款不可用'
  }else if(m.type==='lease'){
    scores=[71,81,72,57]
    if(!p?.vacant||p.firm!==d.former||p.purchase||!p.on||!p.connected)block='原物业暂不具备重新出租条件'
    labels=['岗位恢复','产能与订单','租金收入','厂区环境']
  }else if(m.type==='sales'){
    if(!p?.housing||p.purchase||p.status!=='open')block='住宅已退出正常运营'
    const scarce=s.projects.some(x=>x.units&&x.on&&x.households.length>=x.units*.9)
    scores=d.allow?[scarce?49:68,71,77,55]:[76,52,49,66]
    labels=['保障可负担租赁房源','住房选择','一次性出售收入与租金损失','社区稳定']
  }else if(m.type==='acquire'){
    const fee=d.amount/Math.max(1,a.total)*26
    const extended=m.land?.resolution?.notice>7
    const tenants=Math.min(19,(d.tenants||0)*1.3)*(extended?.69:1)
    const agreed=d.agreement?7:0,publicWorks=d.purpose==='公共工程'?6:0
    scores=[59-fee-tenants+agreed+publicWorks,75-fee+agreed,72-fee-risk+publicWorks,49-fee-tenants*.6+agreed+publicWorks]
    if(!assemblyBudget(s,d.amount,d.purpose).ok)block=d.purpose==='商业开发'?'商业开发只能使用一般预算，当前补偿款不足':'可用建设款和一般预算不足'
    if(!p||p.status!=='open'||!p.purchase)block='该地块已退出征收程序'
    labels=[extended?'延长租户找房期':'租户自行择居压力','更新收益','补偿资金','街区保护']
  }else if(m.type==='reserve'){
    scores=[71,72,55+(f.crisis?21:0),62]
    if(d.amount>a.reserve)block='应急储备不足'
  }else if(m.type==='priorityBudget'||m.type==='repair'||m.type==='upgrade'){
    const strain=d.amount/Math.max(1,a.cash)*29
    scores=[76-strain,69-strain,64-risk-strain,76-strain]
    if(m.type==='upgrade'){
      const benefit=clamp(d.level*16,0,19)
      scores=[62+benefit-strain,69+benefit*.3-strain,55+benefit-strain-risk,64+benefit*.5-strain]
      if((d.response?p?.response:p?.upgrade)||p?.contract?.operation||p?.order)block='该设施已有扩容、运营或施工安排'
    }
    if(d.amount>a.cash)block='一般预算不足，不能动用建设专款'
    if(!p||p.status!=='open'||p.purchase)block='设施已退出正常运营或拟被征收'
    labels=m.type==='upgrade'?['服务覆盖','建设周期','追加运营与用工成本','既有用地利用']:['出行可靠性','运输时效','改造维护开支','公共交通服务']
  }else if(m.type==='capital'){
    const burden=Math.min(46,22*d.amount/Math.max(1,a.total))
    scores=[78-burden,72-burden,66-1.2*burden-risk,75-burden]
    labels=['需求与选址','通勤效益','后续拨款压力','用地适宜性']
  }else if(m.type==='referral'){
    scores=[71,64,57,49]
  }
  return {scores,labels,block}
}
export function forecast(s,m){
  const {scores,labels,block}=baseline(s,m),c=s.council
  const votes=c.seats.map(v=>{
    const i=v.party,axis=parties[i].axis
    const represented=c.pressure[axis]*.084
    const pressure=(axis==='fiscal'&&['appropriation','relief','interruptionAid'].includes(m.type)?-1:1)*represented
    const heard=m.hearing?.participants?clamp((m.hearing.support-46)*.36,-12,15)*(i===2?.47:1):0
    const interest=memberInterest(s,m,v)
    const outreach=sum(m.talks||[],x=>x.party===i?x.weight:0)
    const campaign=sum(m.lobby,x=>x.party===i?x.weight:0)
    const coalition=coalitionWeight(s,m,i)
    const executive=c.system==='council'&&c.head.party===i?3:0
    const brief=m.consulted?.weights[i]||0
    const score=clamp(Math.round(scores[i]+brief+v.independence+pressure+heard+campaign+executive+coalition+interest.weight+outreach),0,100)
    return {id:v.id,name:v.name,party:v.party,yes:score>=50&&!block&&!interest.abstain,score,why:block||labels[i],
      resident:v.resident||0,interest:interest.weight,interestReason:interest.reason||'',abstain:!!interest.abstain,outreach,
      ...(brief?{brief}:{}),base:Math.round(scores[i]),stand:v.independence,heard:Math.round(heard),pressure:Math.round(pressure),campaign,executive,coalition}
  })
  const yes=votes.filter(v=>v.yes).length,total=votes.length
  const loan=m.type==='appropriation'&&project(s,m.data.project).loan>0
  const special=loan||m.type==='takeover'||m.type==='serviceBudget'||m.type==='relief'&&m.data.kind==='guarantee'
  let needed=Math.floor(total/2)+1
  if(!c.interim&&c.system==='manager'&&special)needed=Math.ceil(total*.6)
  if(m.type==='reform')needed=Math.ceil(total*.6)
  const veto=!c.interim&&c.system==='direct'&&m.type!=='recall'&&m.type!=='reform'&&
    scores[c.head.party]<37&&!m.reconsidered&&yes>=needed&&yes<Math.ceil(total*2/3)
  if(m.reconsidered)needed=Math.ceil(total*2/3)
  return {votes,yes,total,needed,passed:!veto&&!block&&yes>=needed,block,veto}
}
export function resolveMotion(s,id,revision){
  const m=s.motions[id-1]
  if(!m||m.status!=='queued'||m.revision!==revision)return null
  if(m.type==='recall'&&m.data.target&&(m.data.system!==s.council.system||m.data.term!==s.council.term||
    m.data.target!==s.council.head.name||m.data.government!==(governing(s)?.id||0))){
    m.status='expired';m.reason='原行政负责人或本届政府已离任';m.expiredAt=s.now
    note(s,'议会',m.title+'失效，'+m.reason+'。',1,{motion:m.id})
    return null
  }
  const f=forecast(s,m),c=s.council
  if(m.type==='policy'&&m.data.key==='nightFerry')m.night=nightEvidence(s,m.data.value)
  m.votes=f.votes;m.yes=f.yes;m.needed=f.needed;m.votedAt=s.now
  m.system=c.system;m.interim=c.interim
  if(f.veto){
    m.firstBallot={at:s.now,votes:m.votes,yes:m.yes}
    m.due+=3*day;m.reconsidered=true;m.revision++
    schedule(s,m.due,'vote',{motion:id,revision:m.revision},2)
    note(s,'议会',m.title+'被市长要求复议。下次表决须获三分之二支持。',1,{motion:id})
    return null
  }
  m.status=f.passed?'passed':'denied'
  m.reason=f.block||('获得 '+f.yes+' / '+f.total+' 票，须 '+f.needed+' 票')
  recordVote(s,m)
  if(f.passed&&!voteOfResidents(s,m)){
    m.status='denied'
    m.reason='收费争议触发居民公投，仅 '+m.referendum.yes+' / '+m.referendum.count+' 票同意'
  }
  c.lastMeeting=s.now
  note(s,'议会',m.title+(m.status==='passed'?'通过。':'未通过。')+m.reason,m.status==='passed'&&m.interim?0:1,{motion:id,project:m.data.project})
  return m
}
export const policyInfo = {
  incomeTax:['工资税率',0,25,'%'],businessTax:['企业利润税率',0,38,'%'],propertyTax:['年房产税率',0,3,'%'],
  bus:['常规公交',0,1,''],headway:['公交间隔',5,90,'分钟'],lastBus:['末班车时间',18,26,'时'],
  railHeadway:['铁路客班间隔',8,30,'分钟'],railFare:['公营铁路客票',0,20,'元'],
  parkingFare:['公营停车费',0,40,'元 / 次'],fare:['公交票价',0,20,'元'],ferryFare:['渡轮客票',0,20,'元'],ferryHeadway:['日间轮渡间隔',10,90,'分钟'],nightFerry:['夜间轮渡间隔',15,60,'分钟'],
  clinicRule:['门诊名额分配',0,2,''],careClose:['托育闭园时间',16,22,'时'],careFee:['每日托费',0,100,'元'],
  health:['医疗经费',40,140,'%'],education:['教育经费',40,140,'%'],safety:['巡逻经费',40,140,'%'],
  scrubber:['工业废气削减要求',0,80,'%'],maintenance:['养护拨付',30,155,'%'],rentIndex:['市有住房租金',50,160,'%'],housingGrant:['每户月补贴',0,1200,'元']
}
export function proposePolicy(s,key,value,sponsor='规划者'){
  check(Object.hasOwn(policyInfo,key),'政策项目无效')
  const [label,min,max,suffix]=policyInfo[key]
  value=number(value,min,max,label,!['propertyTax','fare','ferryFare','railFare','incomeTax','businessTax'].includes(key))
  check((s.policy[key]??0)!==value,'新方案和现行政策一致')
  check(!s.motions.some(m=>m.status==='queued'&&m.data.key===key),'已有同类议案在审议')
  if(key==='clinicRule'){
    const proposal=projectClinics(s,value)
    check(proposal.families,'目前没有登记住户')
    const m=submit(s,'policy','门诊名额改为'+clinicRules[value],{key,value},sponsor)
    m.clinics={before:s.policy.clinicRule??0,proposal}
    return m
  }
  const m=submit(s,'policy',key==='bus'?(value?'恢复常规公交':'暂停常规公交'):label+'调至 '+value+suffix,{key,value},sponsor)
  if(key==='nightFerry')m.night=nightEvidence(s,value)
  return m
}
export function proposeSystem(s,system,sponsor='规划者'){
  const c=s.council
  check(!c.interim,'首届选举交接后可启动制度改革')
  check(Object.hasOwn(systems,system)&&system!==c.system,'请选择其他有效制度')
  check(!s.motions.some(m=>m.type==='reform'&&m.status==='queued')&&!c.transition,'已有制度改革在审议或过渡')
  return submit(s,'reform','改行'+systems[system].name,{system},sponsor,12)
}
export function callRecall(s,sponsor='规划者'){
  check(!s.council.interim,'临时机构尚未交接')
  check(!s.motions.some(m=>m.type==='recall'&&m.status==='queued'),'已有动议正在审议')
  const type=s.council.system
  return submit(s,'recall',type==='direct'?'市长罢免投票动议':type==='council'?'行政长官不信任案':'解聘市经理动议',
    {target:s.council.head.name,system:type,term:s.council.term,government:governing(s)?.id||0},sponsor,8)
}
function leader(s,cause='election',excluded=0){
  const c=s.council
  if(c.system==='manager'){
    const choices=[0,1,2].map((v)=>({name:humanName(s.seed+v*587),party:2,trust:Math.round(58+random(s)*32)}))
    return choices.sort((a,b)=>b.trust-a.trust)[0]
  }
  if(c.system==='council')return electExecutive(s,cause,excluded)
  const hist=c.elections[c.elections.length-1]
  const party=hist?hist.headVotes.indexOf(Math.max(...hist.headVotes)):0
  const a=person(s,c.campaign?.lists[party]?.candidate)
  if(a?.local&&a.alive){
    pushTail(a.life,{at:s.now,text:'作为'+parties[party].name+'候选人当选市长。'},28)
    return {name:a.name,resident:a.id,party,trust:c.mood}
  }
  return {name:humanName(328+party*71+c.term*117+c.changes.length),party,trust:c.mood}
}
export function holdElection(s){
  const c=s.council,previous=c.seats,initial=c.interim
  campaignDay(s)
  const {eligible,ballots,votes,headVotes,precincts}=pollCity(s)
  if(ballots<1){
    c.nextElection=s.now+30*day
    note(s,'议会','本次选举没有有效选票，现任人员看守，30 天后再选。',1)
    return
  }
  c.term++;c.interim=false
  const seats=[],allocation=[0,0,0,0]
  // Highest averages by odd divisors. Keep incumbents only if their list has seats.
  for(let i=0;i<9;i++){
    const scores=votes.map((v,j)=>v/(allocation[j]*2+1))
    const party=scores.indexOf(Math.max(...scores))
    const old=initial?null:previous.filter(v=>v.party===party)[allocation[party]]
    const rep=old&&old.trust>=45?{...old,seat:i,terms:old.terms+1}:candidate(700+c.term*27+i,party,i)
    seats.push(rep);allocation[party]++
  }
  const elected=c.system==='direct'?c.campaign?.lists[headVotes.indexOf(Math.max(...headVotes))].candidate:0
  nominateSeats(s,seats,elected)
  c.seats=seats
  const record={at:s.now,system:c.system,term:c.term,eligible,ballots,votes,allocation,headVotes,precincts}
  c.elections.push(record)
  c.head=leader(s);record.head=c.head.name
  if(c.system==='council')record.government=governing(s).id
  installPlatforms(s,record)
  const d=calendar(s.now)
  c.nextElection=toMinute(d.year+4,d.month,d.date,12)
  if(initial){
    c.transferAt=s.now+7*day
    c.transfer=s.projects.filter(p=>p.finance||p.contract).map(p=>({project:p.id,ongoing:p.status==='building',contract:!!p.contract,at:c.transferAt}))
    schedule(s,c.transferAt,'handover',{},1)
  }
  note(s,'选举','第 '+c.term+' 届议会产生，'+ballots+' 人投票。'+c.head.name+'出任'+systems[c.system].head+'。'+(initial?'七日后移交公共资产与合同。':''),1)
}
export function enactSystem(s,system){
  const c=s.council
  if(!c.transition||c.transition.system!==system)return
  const former=c.system
  endGovernment(s,'市政制度变更')
  c.system=system
  c.campaign=null
  c.reforms.push({from:former,to:system,at:s.now,motion:c.transition.motion})
  c.transition=null
  if(system==='direct'){c.nextElection=s.now+14*day;c.head.acting=true}
  else c.head=leader(s,'reform')
  note(s,'制度',systems[system].name+'今日生效。'+(system==='direct'?'两周后补选。':'完成行政交接。')+'原有合同与规划权继续有效。',1)
}
export function applyConstitution(s,m){
  const c=s.council
  if(m.type==='reform'){
    const voters=s.people.filter(p=>p.local&&p.alive&&p.age>=18)
    let yes=0,count=0
    for(const p of voters){
      if(chance(p.id*6181+m.id*599)>p.civic*.5+.43)continue
      const affinity=p.lean[m.data.system==='manager'?2:m.data.system==='direct'?0:1]
      count++
      const approves=chance(p.id*79+m.id*218)<clamp(.52+(affinity-45)*.008+(54-c.mood)*.004,.18,.96)
      if(approves)yes++
      pushTail(p.referendums??=[],{at:s.now,motion:m.id,yes:approves},20)
    }
    m.referendum={at:s.now,count,yes}
    if(!count||yes*2<=count){
      m.status='denied';m.reason='公投未过半，'+yes+' / '+count+' 票支持'
      note(s,'制度','公投未过半，维持现行制度。',1,{motion:m.id})
      return
    }
    c.transition={at:s.now+30*day,system:m.data.system,motion:m.id}
    schedule(s,c.transition.at,'reform',{system:m.data.system},1)
    note(s,'制度','改革经公投通过，30 天后生效。在任人员按过渡条款履职。',1,{motion:m.id})
  }else if(m.type==='recall'){
    if(c.system==='direct'){
      const participants=s.people.filter(p=>p.alive&&p.local&&p.age>=18&&chance(p.id+47*m.id)<.39+p.civic*.5)
      const yes=participants.filter(p=>p.happiness<49).length
      for(const p of participants)pushTail(p.referendums??=[],{at:s.now,motion:m.id,yes:p.happiness<49},20)
      m.referendum={at:s.now,count:participants.length,yes}
      if(yes*2<=participants.length){m.status='denied';m.reason='未获多数居民同意罢免';return}
      c.nextElection=s.now+14*day
      c.head={...c.seats[0],name:c.seats[0].name+'（代行）',acting:true};c.campaign=null
    }else if(c.system==='council'){
      c.head=leader(s,'recall',c.head.id)
      m.replacement=governing(s).id
    }else{
      const old=c.head
      const alt=leader(s)
      c.head=alt.name===old.name?{...c.seats.find(v=>v.name!==old.name)}:alt
    }
    note(s,'行政','依现行程序更换行政负责人。'+c.head.name+'履职。',1)
  }
}
export function respondDepartment(s,key,action,rank=1){
  const d=s.council.departments[key]
  if(s.motions.some(m=>m.status==='queued'&&m.data.key===action.policy))return
  if(d.rank<rank){
    decision(s,'department',offices[key].name+'申请调整',action.text,['同意','维持现状'],{key:key+'-'+action.policy,action,department:key})
    return
  }
  carryDepartment(s,key,action)
}
export function carryDepartment(s,key,action){
  check(Object.hasOwn(s.council.departments,key)&&Object.hasOwn(offices,key)&&['headway','lastBus','ferryHeadway','careClose'].includes(action.policy),'行政授权范围无效')
  const [,min,max]=policyInfo[action.policy]
  const before=s.policy[action.policy]
  number(action.value,min,max,'调整值',true)
  enactPolicy(s,action.policy,action.value)
  invalidate(s)
  const d=s.council.departments[key]
  d.last=s.now
  pushTail(d.actions,{at:s.now,before,chief:chief(s,key)?.name||'常务人员',rank:d.rank,...action})
  note(s,'行政',offices[key].name+'调整运营。'+action.text,1)
}
export function politicsDay(s){
  const c=s.council,st=s.stats,policy=s.policy
  if(c.interim&&!c.nextElection&&s.population>=12){
    c.nextElection=dayStart(s.now)+14*day+12*60
    note(s,'选举','常住居民已组成社区，首届议会选举将在两周后举行。',1)
  }
  if(c.nextElection&&s.now>=c.nextElection)holdElection(s)
  else campaignDay(s)
  replaceSeats(s,candidate)
  ensureMayor(s)
  reviewGovernment(s,proposePolicy,callRecall)
  checkPromises(s,proposePolicy)
  if(!s.population)return
  c.mood=Math.round(clamp(c.mood*.84+avg(s.people.filter(p=>p.local),p=>p.happiness,55)*.16,0,100))
  c.head.trust=Math.round((c.head.trust+c.mood*2)/3)
  const p=c.pressure
  for(const axis in p)p[axis]=Math.max(0,Math.floor(p[axis]*.94))
  const missed=st.late+st.stranded+st.pickupLate
  const short=s.projects.filter(v=>v.status==='open'&&!v.on&&v.units).length
  if(missed||short)raise(s,'family',Math.min(14,missed+short*5),null)
  if(st.unfilled>6)raise(s,'industry',2,null)
  if(s.funds.crisis)raise(s,'fiscal',9,null)
  if(s.now-c.lastReview<7*day)return
  c.lastReview=s.now
  for(const m of s.motions.filter(m=>m.status==='queued')){
    const industrial=m.type==='appropriation'||m.type==='operation'
    const interest=industrial?1:0
    pushTail(m.lobby,{at:s.now,party:interest,weight:industrial?3:2,by:industrial?'工商业联合会':'社区联席会'},6)
  }
  if(s.funds.crisis){
    if(s.funds.reserve>0&&!s.motions.some(m=>m.status==='queued'&&m.type==='reserve')){
      submit(s,'reserve','紧急动用储备金',{amount:Math.min(s.funds.reserve,Math.max(30000,publicDeficit(s)))},'财政局')
    }
    if(policy.headway<45&&s.now-c.departments.transport.last>21*day){
      respondDepartment(s,'transport',{policy:'headway',value:Math.min(60,policy.headway+10),text:'因燃料和工资欠款缩减发车频率。'})
    }
  }else if((p.family>28||st.stranded>0)&&policy.headway>8&&s.now-c.departments.transport.last>21*day){
    const chiefValue=chief(s,'transport')?.stance
    if(chiefValue!=='审慎'||p.family>60){
      respondDepartment(s,'transport',{policy:'headway',value:Math.max(8,policy.headway-4),text:'客流积压，使用核定运力加密发车。'})
    }
  }
  // Organised voices are a subset of those affected. A vote is not guaranteed.
  const active=s.people.filter(v=>v.local&&v.age>=18&&v.civic>.53&&v.happiness<61)
  const reach=Math.max(0,Math.min(100,Math.round(148*active.length/s.population+p.family*.36)))
  if(reach>=21&&s.now-(c.lastPetition.media||0)>25*day){
    c.lastPetition.media=s.now
    const text=active.length+' 名活跃居民向《'+s.name+'报》反映住房、交通与公共服务压力。'
    raise(s,'family',reach*.25,text)
    note(s,'社会',text,1)
    if(st.pickupLate&&policy.careClose<21&&!s.motions.some(m=>m.status==='queued'&&m.data.key==='careClose')){
      proposePolicy(s,'careClose',policy.careClose+1,'托育家长联署')
    }
  }
  if(!c.interim&&reach>39&&c.mood<43&&!c.transition&&s.now-(c.lastPetition.reform||0)>365*day&&
    !s.motions.some(m=>m.type==='reform'&&m.status==='queued')){
    c.lastPetition.reform=s.now
    proposeSystem(s,c.system==='manager'?'direct':'manager','居民改革联盟')
  }
}
