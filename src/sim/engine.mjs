import {setCampus,verifyEducation} from './education.mjs'
import {changeResponse,incident,responseDay,responseArrival,verifyResponse} from './response.mjs'
import {openVenues,venueArrival} from './visits.mjs'
import {paintCity,undoPaint,lockFacade,removeOrnament,verifyLooks} from './beauty.mjs'
import {registerForums,setForumHours,forumDepart,forumArrival,forumClose,verifyForums} from './forum.mjs'
import {reviewAcquisition,verifyLandReview} from './landReview.mjs'
import {verifyClinics} from './clinics.mjs'
import {verifyAid,payAid} from './interruptionAid.mjs'
import {planClosure,cancelClosure,startClosure,executeClosure,verifyClosures} from './downtime.mjs'
import {verifyOutbound,departCoach,returnCoach} from './outbound.mjs'
import {verifyGovernment} from './coalition.mjs'
import {verifyRetail} from './retail.mjs'
import {verifyConsulting} from './business.mjs'
import {watch,verifyWatch} from './register.mjs'
import {verifyPolls,enactPolicy} from './elections.mjs'
import {reportDebate,verifyDebate} from './publicDebate.mjs'
import {budgetDay,proposeBudget} from './annual.mjs'
import {authorise,budgetStart,payBenefits,verifyBudgets} from './programs.mjs'
import {assessEnvironment,verifyEnvironment} from './environment.mjs'
import {beginStorm,verifyStorms,surveyDrainage} from './drainage.mjs'
import {broker,verifyRegional} from './wholesale.mjs'
import {prepareShifts,reserveCharter,dispatchCharter,settleCharter,verifyShifts} from './shifts.mjs'
import {verifyRail} from './rail.mjs'
import {relet,leaseVote,openTenant} from './reletting.mjs'
import {verifyCredit,guaranteedPayment} from './invoices.mjs'
import {present,administrativeDay,planningReview,ruleOnPlan} from './mandates.mjs'
import {confer,verifyOfficials} from './politicalLife.mjs'
import {requestTakeover,enforceDefaults,concludeDefault,negotiate,adjustPrice,amendContract,handback,repayOperator,verifyContracts} from './concessions.mjs'
import {proposeSales,housingVote,exploreSale} from './landRights.mjs'
import {verifyTitles} from './housing.mjs'
import {catalog,backgrounds,version,systems,limit} from './defs.mjs'
import {day,dayStart,dayIndex,calendar,project,firm,person,household,check,number,sum,random,clamp,note,decision,pushTail,schedule,nextEvent,mark,money,drain} from './common.mjs'
import {newCity,stats} from './world.mjs'
import {fundingPlan,available,principal,settleClaims,debtService,releaseReserve,assessSolvency,verifyFunds,grant,revenue,operatingPayment,addClaim} from './finance.mjs'
import {verifyParticipation} from './participation.mjs'
import {civicDay,fileInterruptions,requestAid,presentPetition,proposePriority,reserveVote} from './civic.mjs'
import {expandCabinet,hearing,callRecall,policyInfo,resolveMotion,proposePolicy,proposeSystem,appoint,delegate,applyConstitution,enactSystem,politicsDay,carryDepartment,submit,raise} from './council.mjs'
import {renameProject,planProject,fundProject,cancelProject,buildBlueprint,bids,acquire,clearSite,projectVote,buildDay,maintainDay} from './projects.mjs'
import {distribute,graph,invalidate} from './network.mjs'
import {enableSociety,socialMonth,planOutings,verifySociety} from './society.mjs'
import {enableCycle,settleCycle,verifyCycle} from './creditCycle.mjs'
import {manageStreet} from './streetControl.mjs'
import {routePreference} from './transit.mjs'
import {roadPeak,rollTraffic,rerouteQueues,legArrived,departRun,verifyTraffic} from './traffic.mjs'
import {orderMaterials,dispatchCargo,unload,freightArrived,verifyCargo} from './logistics.mjs'
import {commission,economyDay,worksToday,staffExternal,externalDeparture,externalArrival,externalReturn,attendance,manufacture,sellDay,settleBusiness,offerRelief,enactRelief} from './economy.mjs'
import {migration,planPeopleChunks,householdDayChunks,personDepart,personArrival,leaveWork,familiesMonthChunks,displace,deliverBirth,verifyPeople,repayWage,repayStaff} from './population.mjs'

import {record,summary} from './observatory.mjs'
import {services,requestRepair,requestUpgrade,startOrder,dispatchRepair,crewArrives,finishRepair,planCollections,collection,wasteArrival,processWaste,maintenanceReview,verifyServices} from './services.mjs'

function* morning(s){
  const base=dayStart(s.now)
  buildDay(s,orderMaterials,commission)
  for(const p of s.projects)if(p.type==='bridge'&&p.delivered===s.now)p.comparison=summary(s)
  distribute(s)
  economyDay(s)
  migration(s)
  prepareShifts(s,worksToday)
  yield
  yield* planPeopleChunks(s)
  registerForums(s)
  staffExternal(s)
  planCollections(s)
  responseDay(s)
  for(const [minute,kind,shift] of [[510,'attendance','day'],[925,'make','day'],[930,'attendance','night'],[1300,'make','night'],[1310,'sales'],[1420,'close']]){
    schedule(s,base+minute,kind,shift?{shift}:{},9)
  }
}
function reportYear(s){
  const v=s.milestones
  if(v.reported||s.now<v.deadline)return
  const homes=sum(s.projects.filter(p=>p.on),p=>p.units||0)
  const good=s.background==='public'?s.population>=60:s.background==='company'?v.exports>=100:homes>=30&&s.service.water>=s.service.waterDemand
  v.reported=true;v.met=good
  if(good)grant(s,4800000,'兑现建城协议，第二期专项拨款到账')
  else raise(s,s.background==='company'?'industry':'family',22,'未能如期达成建城目标。')
  note(s,'建城',backgrounds[s.background].goal+(good?'，目标已达成，获得第二期建设款 480 万元。':'，期限已到，目标未达成。后续专项款未发放，城市继续运转。'),1)
}
function* closeDay(s){
  repayStaff(s)
  assessEnvironment(s)
  surveyDrainage(s)
  yield
  yield* householdDayChunks(s)
  maintainDay(s)
  processWaste(s)
  maintenanceReview(s)
  enforceDefaults(s)
  settleClaims(s,(world,claim,paid)=>{repayWage(world,claim,paid);repayOperator(world,claim,paid);guaranteedPayment(world,claim,paid)})
  payBenefits(s)
  yield
  assessSolvency(s)
  politicsDay(s)
  civicDay(s)
  reportDebate(s)
  administrativeDay(s)
  budgetDay(s)
  reportYear(s)
  s.stats.population=s.population;s.stats.funds=available(s).total
  s.stats.peak=roadPeak(s)
  pushTail(s.history,{...s.stats},730)
  record(s)
  if(s.stats.stranded>6&&s.stats.stranded>s.population*.12&&s.now-(s.lastAlert||0)>10*day){
    s.lastAlert=s.now
    note(s,'交通','多个家庭因交通中断未抵达，需要检查道路和班次。',2)
  }
  if(s.stats.denied>8&&s.now-(s.lastRoadProposal||0)>120*day&&s.council.departments.transport.rank>=1){
    const road=s.projects.find(p=>p.type==='road'&&p.on&&!p.busPriority&&!p.busPriorityPlan&&!p.order&&!p.purchase)
    if(road){
      s.lastRoadProposal=s.now
      if(!s.motions.some(m=>m.status==='queued'&&m.data.project===road.id&&m.type==='referral'))proposePriority(s,road.id)
    }
  }
}
function updateWeather(s){
  const c=calendar(s.now)
  if(s.weather.storm&&s.weather.until<=s.now){
    s.weather.storm=false;s.weather.rain=0
    note(s,'天气','降雨结束，排水部门正在复查低洼路段。')
  }
  if(s.weather.storm||s.now<42*day)return
  if(random(s)<(c.month>=5&&c.month<=9?.016:.004)){
    s.weather.storm=true;s.weather.until=s.now+2*day
    const rain=beginStorm(s)
    note(s,'天气','两天内预计降雨 '+rain.mm+' 毫米，施工放缓。预计调蓄 '+rain.held+' 立方米，'+rain.exposed+' 条低洼道路有积水风险。',1)
    if(rain.road)closeLink(s,rain.road,rain.minutes,'低洼路段积水')
  }
}
function* startDay(s){
  rollTraffic(s);s.stats=stats(s.now)
  if(calendar(s.now).date===1)budgetStart(s)
  for(const p of s.projects)p.dailyUsers=0
  updateWeather(s)
  if(calendar(s.now).date===1){
    settleBusiness(s)
    yield* familiesMonthChunks(s)
    settleCycle(s)
    yield* socialMonth(s)
    debtService(s)
    if(s.population){
      const equalisation=1250*s.population
      revenue(s,equalisation,'转移支付','按常住人口核定的基本公共服务拨付')
    }
    assessSolvency(s)
  }
  schedule(s,s.now+320,'morning',{},1)
  schedule(s,s.now+day,'day',{},0)
}
function handleVote(s,m){
  if(!m)return
  if(['appropriation','operation','toll','serviceBudget','amend','renegotiate','acquire'].includes(m.type)){
    projectVote(s,m);s.visualVersion++;return
  }
  if(m.type==='interruptionAid'){payAid(s,m);return}
  if(m.type==='takeover'){concludeDefault(s,m);return}
  if(m.type==='annual'){
    if(m.status==='passed')authorise(s,m)
    else note(s,'财政',m.data.year+' 年增补未获批准，延续既有基本服务，可调整后重提。',1,{motion:m.id})
    return
  }
  if(m.type==='lease'){leaseVote(s,m);return}
  if(m.type==='capital'){planningReview(s,m);return}
  if(m.type==='sales'){housingVote(s,m);return}
  if(m.type==='priorityBudget'||m.type==='repair'||m.type==='upgrade'){startOrder(s,m);return}
  if(m.status!=='passed')return
  const d=m.data
  if(m.type==='reform'||m.type==='recall')applyConstitution(s,m)
  if(m.type==='relief')enactRelief(s,m)
  if(m.type==='reserve')releaseReserve(s,d.amount,{motion:m.id})
  if(m.type==='policy'){
    if(d.major){
      decision(s,'policy',m.title+'终审','受到广泛关注的运营方案已通过议会。是否执行新规？',['同意执行','保留原调整前的政策'],{key:'policy-'+m.id,motion:m.id})
      m.execution='waiting'
      return
    }
    enactPolicy(s,d.key,d.value)
    if(d.key==='clinicRule')s.services.clinicMotion=m.id
    invalidate(s);distribute(s)
    note(s,'政策',m.title+'，新规开始执行。',1,{motion:m.id})
  }
  if(m.type==='referral'){
    const p=project(s,d.project)
    if(!p?.on)return
    decision(s,'road',p.name+'交通改造终审','议会支持公交优先。改造将改变道路结构，需由你核准后另行审议工程拨款。',['同意规划','维持原状'],{key:'road-'+p.id,project:p.id,motion:m.id})
  }
}
export function closeLink(s,id,minutes=480,reason='检修停运'){
  const p=project(s,id)
  check(p?.status==='open'&&!p.broken&&!p.embargo,'设施尚未交付或已经停用')
  number(minutes,15,30*day,'停运时间',true)
  p.closedUntil=Math.max(p.closedUntil,s.now+minutes);p.closureReason=reason
  schedule(s,p.closedUntil,'reopen',{project:id,until:p.closedUntil},1)
  mark(s,true);distribute(s)
  const affected=s.projects.filter(v=>v.units&&(!v.on||!v.connected)).reduce((n,v)=>n+v.households.length,0)
  const runs=Object.values(s.traffic.runs).filter(r=>r.project===id)
  const waiting=sum(runs,r=>r.ids.length)
  const reroute=waiting?'等候的 '+waiting+' 组客货将尝试改道。':''
  note(s,'运营',p.name+'因'+reason+'暂停 '+minutes+' 分钟。'+(affected?'影响 '+affected+' 户的连接。':'')+reroute,
    affected>5||waiting>=20?2:minutes>90||waiting?1:0,{project:id})
}
function reopen(s,id,until){
  const p=project(s,id)
  if(!p||p.status!=='open'||p.closedUntil!==until)return
  p.closedUntil=0;p.closureReason=''
  delete p.pondDepth;delete p.waterline
  mark(s,true);distribute(s)
  note(s,'运营',p.name+'恢复使用。',0,{project:id})
}
export function answer(s,id,index){
  const d=s.pending.find(d=>d.id===id)
  check(d&&d.options[index]!==undefined,'待批事项无效')
  number(index,0,d.options.length-1,'裁定',true)
  if(d.kind==='department'&&d.action.petition){
    const r=s.community.cases.find(x=>x.id===d.action.petition)
    if(r)r.status=index===0?'终审通过':'维持原状'
  }
  if(d.kind==='capital')ruleOnPlan(s,d,index)
  if(d.kind==='policy'){
    const m=s.motions[d.motion-1]
    m.execution=index===0?'effective':'stayed'
    if(!index){enactPolicy(s,m.data.key,m.data.value);invalidate(s);distribute(s)}
  }
  if(index===0){
    if(d.kind==='department')carryDepartment(s,d.department,d.action)
    if(d.kind==='road'){
      const p=project(s,d.project)
      if(p?.on){
        p.busPriorityPlan=true
        const m=submit(s,'priorityBudget',p.name+'公交优先施工拨款',{project:p.id,amount:Math.round(p.cost*.14)},'交通局')
        p.motions.push(m.id)
      }
    }
  }
  s.pending=s.pending.filter(item=>item.id!==id)
  if(!s.pending.length)s.interrupt=null
  note(s,'终审',d.title+' · '+d.options[index],1)
}
// A daily rollover, morning allocation or evening settlement is a single
// simulation event. Suspension points are internal. Network refresh and
// any interrupts take effect only after the whole event has committed.
function* rollAttendance(s,d){
  const version=s.networkVersion
  attendance(s,d.shift,d.early)
  if(d.shift==='day'&&!d.early){openVenues(s);yield* planOutings(s)}
  if(version!==s.networkVersion)rerouteQueues(s)
}
function* routine(s,kind){
  const version=s.networkVersion
  if(kind==='morning')yield* morning(s)
  else if(kind==='day')yield* startDay(s)
  else yield* closeDay(s)
  if(version!==s.networkVersion)rerouteQueues(s)
}
function daily(kind){return kind==='morning'||kind==='day'||kind==='close'}
export function handleEvent(s,e){
  const d=e.data,versionBefore=s.networkVersion
  switch(e.kind){
    case 'morning':case 'day':case 'close':return drain(routine(s,e.kind))
    case 'collection':collection(s,d.id);break
    case 'dispatchRepair':dispatchRepair(s,d.id);break
    case 'incident':incident(s,d);break
    case 'outsideRepair':crewArrives(s,d.id,true);break
    case 'repairDone':finishRepair(s,d.id);break
    case 'charterQueue':reserveCharter(s,d.firm);break
    case 'charter':dispatchCharter(s,d.firm);break
    case 'attendance':return drain(rollAttendance(s,d))
    case 'make':manufacture(s,d.shift);break
    case 'sales':sellDay(s);break
    case 'coachOut':departCoach(s,d);fileInterruptions(s);break
    case 'coachBack':returnCoach(s,d);break
    case 'forumDepart':forumDepart(s,d);break
    case 'forumClose':forumClose(s,d);break
    case 'personDepart':personDepart(s,d);break
    case 'outsideReturn':externalReturn(s,d);break
    case 'outside':externalDeparture(s,d);break
    case 'leaveWork':leaveWork(s,d);break
    case 'cargoDepart':dispatchCargo(s,d.id);break
    case 'unload':unload(s,d.id);break
    case 'run':departRun(s,d.key);break
    case 'leg':legArrived(s,d.id);break
    case 'alight':legArrived(s,d.id,true);break
    case 'arrived':
      if(d.kind==='freight')freightArrived(s,d.ref.id,d.report)
      else if(d.kind==='shuttle')settleCharter(s,d.ref,d.report)
      else if(d.kind==='external')externalArrival(s,d.ref,d.report)
      else if(d.kind==='waste')wasteArrival(s,d.ref.id,d.report)
      else if(d.kind==='repair')crewArrives(s,d.ref.id,d.report.ok)
      else if(d.kind==='response')responseArrival(s,d.ref.id,d.report)
      else if(d.kind==='person'){
        personArrival(s,d.ref,d.report)
        if(d.report.purpose==='visit')venueArrival(s,d.ref,d.report)
        if(d.report.purpose==='forum')forumArrival(s,d.ref,d.report)
      }
      break
    case 'birth':deliverBirth(s,d.family,d.count);break
    case 'vote':handleVote(s,resolveMotion(s,d.motion,d.revision));break
    case 'lease':openTenant(s,d,commission);break
    case 'bids':bids(s,d.project,d.attempt);break
    case 'remove':clearSite(s,d.project,displace);break
    case 'shutdown':executeClosure(s,e,closeLink);break
    case 'reopen':reopen(s,d.project,d.until);break
    case 'reform':enactSystem(s,d.system);break
    case 'handoff':handback(s,project(s,d.project),d.revision);break
    case 'handover':
      s.council.handover=s.now
      for(const item of s.council.transfer){const p=project(s,item.project);if(p)p.transferred=s.now}
      note(s,'交接','新政府接收 '+s.council.transfer.length+' 项公共资产与在建责任，已签合同继续履行。',1)
      break
    default:throw Error('未识别事件 '+e.kind)
  }
  if(versionBefore!==s.networkVersion)rerouteQueues(s)
}
export function advanceTo(s,goal,options={}){
  return drain(advanceChunks(s,goal,options))
}
export function* advanceChunks(s,goal,options={}){
  number(goal,s.now,525960000,'目标时间',true)
  const max=options.maxEvents??1000000
  let processed=0,stopped=false
  const watched=person(s,options.watchId)
  while(s.queue.length&&s.queue[0].at<=goal&&processed<max){
    if(s.pending.length||s.interrupt&&options.stopOnAlert){stopped=true;break}
    const e=nextEvent(s.queue)
    check(e.at>=s.now,'事件先后顺序错误')
    s.now=e.at
    if(daily(e.kind))yield* routine(s,e.kind)
    else if(e.kind==='attendance'&&s.society)yield* rollAttendance(s,e.data)
    else handleEvent(s,e)
    processed++
    // An observer can stop at the end of the minute. Never change event
    // order or leave a boarding half processed because the camera moved.
    if(watched&&(watched.trip!==options.watchTrip||!watched.local))goal=s.now
    if(options.watchBatch&&!s.logistics.cargo[options.watchBatch])goal=s.now
    if(options.watchRail&&e.kind==='run'&&s.traffic.vehicles.at(-1)?.run===e.data.key&&
       s.traffic.vehicles.at(-1).links[0]===options.watchRail)goal=s.now
    if(s.pending.length||s.interrupt&&options.stopOnAlert){stopped=true;break}
  }
  if(!stopped&&!s.pending.length&&(!s.queue.length||s.queue[0].at>goal))s.now=goal
  return {processed,stopped,now:s.now,reached:s.now===goal&&s.queue[0]?.at>goal}
}
export function validate(s){
  check(s?.version===version&&s.generator===2,'存档版本与此应用不兼容')
  check(s?.name&&Object.hasOwn(backgrounds,s.background)&&Object.hasOwn(systems,s.council.system),'城市资料不完整')
  check(s.queue.length&&s.queue.every(e=>Number.isSafeInteger(e.at)&&e.at>=s.now),'存档事件时间异常')
  check(s.projects.every((p,j)=>p.id===j+1&&Object.hasOwn(catalog,p.type)),'工程编号错误')
  verifyResponse(s)
  verifySociety(s);verifyCycle(s);verifyDebate(s);verifyLooks(s);verifyForums(s);verifyLandReview(s);verifyClinics(s);verifyParticipation(s,policyInfo);verifyAid(s);verifyClosures(s);verifyOutbound(s);verifyWatch(s);verifyGovernment(s,policyInfo);verifyRetail(s);verifyConsulting(s);verifyFunds(s);verifyBudgets(s);verifyContracts(s);verifyOfficials(s);verifyPolls(s,policyInfo);verifyCargo(s);verifyCredit(s);verifyPeople(s);verifyEducation(s);verifyTitles(s);verifyTraffic(s);verifyServices(s);verifyRail(s);verifyShifts(s);verifyRegional(s);verifyEnvironment(s);verifyStorms(s)
  return true
}

// Commands are the only public game actions. A map click never edits money,
// mobility or government state directly; physical and fiscal checks run here.
export function apply(s,c){
  check(c&&typeof c==='object'&&typeof c.kind==='string','操作无效')
  const id=c.id,versionBefore=s.networkVersion
  if(s.pending.length)check(['decision','alert'].includes(c.kind),'先处理需要终审的事项')
  let result
  switch(c.kind){
    case 'campus':result=setCampus(s,id,c.mode);break
    case 'response':result=changeResponse(s,c);break
    case 'watch':result=watch(s,c.record,id,c.mode);break
    case 'expandCabinet':result=expandCabinet(s);break
    case 'annual':result=proposeBudget(s,c.year,c.lines,false,c.allocations??null);break
    case 'broker':result=broker(s,c);break
    case 'enableSociety':result=enableSociety(s);break
    case 'enableCycle':result=enableCycle(s);break
    case 'streets':result=manageStreet(s,c);break
    case 'trunk':result=routePreference(s,c.from,c.to,c);break
    case 'rename':result=renameProject(s,id,c.name);break
    case 'restyle':result=paintCity(s,c.changes);break
    case 'undoPaint':result=undoPaint(s);break
    case 'lockLook':result=lockFacade(s,id);break
    case 'removeScenery':result=removeOrnament(s,id);break
    case 'plan':result=planProject(s,c.spec);break
    case 'place':{
      if(c.spec.type==='zone'||c.spec.type==='monument'){result=planProject(s,c.spec);break}
      const count=buildBlueprint(s,[{spec:c.spec,mode:c.mode,loan:c.loan??0}])
      result=s.projects.at(-1);break
    }
    case 'blueprint':result=buildBlueprint(s,c.selection);break
    case 'fund':result=fundProject(s,id,c.mode,c.loan??0);break
    case 'terms':result=negotiate(s,id,c.terms);break
    case 'takeover':result=requestTakeover(s,id);break
    case 'amend':result=amendContract(s,id,c.terms);break
    case 'price':result=adjustPrice(s,id,c.price);break
    case 'cancel':result=cancelProject(s,id);break
    case 'sales':result=proposeSales(s,id,c.allow);break
    case 'reviewLand':result=reviewAcquisition(s,id);break
    case 'inquire':result=exploreSale(s,id);break
    case 'acquire':result=acquire(s,id,c.purpose);break
    case 'confer':result=confer(s,id,c.party,c.position);break
    case 'hearing':result=hearing(s,id);break
    case 'policy':result=proposePolicy(s,c.key,c.value);break
    case 'reform':result=proposeSystem(s,c.system);break
    case 'recall':result=callRecall(s);break
    case 'appoint':result=appoint(s,c.key,c.choice);break
    case 'present':result=present(s,c.key);break
    case 'delegate':result=delegate(s,c.key,c.rank);break
    case 'relet':result=relet(s,id);break
    case 'relief':result=offerRelief(s,id,c.method,c.amount);break
    case 'presentPetition':result=presentPetition(s,id);break
    case 'aid':result=requestAid(s,id,c.percent);break
    case 'reserve':result=reserveVote(s,c.amount);break
    case 'priority':result=proposePriority(s,id);break
    case 'forumHours':result=setForumHours(s,id,c.slot);break
    case 'upgrade':result=requestUpgrade(s,id);break
    case 'repair':result=requestRepair(s,id,'规划者',c.urgent===true);break
    case 'close':result=startClosure(s,project(s,id),c.minutes??480,closeLink);break
    case 'scheduleClosure':result=planClosure(s,id,c.at,c.minutes);break
    case 'cancelClosure':result=cancelClosure(s,id,c.plan);break
    case 'decision':result=answer(s,id,c.index);break
    case 'alert':if(!s.pending.length)s.interrupt=null;break
    default:throw new RangeError('没有相应的城市操作')
  }
  if(versionBefore!==s.networkVersion)rerouteQueues(s)
  if(['fund','terms','cancel'].includes(c.kind))s.visualVersion++
  mark(s)
  if(!['alert','watch'].includes(c.kind))pushTail(s.events,{at:s.now,kind:c.kind,id:c.id||result?.id||0},180)
  return result
}
