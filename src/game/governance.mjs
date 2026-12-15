import {challengeRow} from './landReviewUI.mjs'
import {clinicMotionLine,clinicLine} from './clinicUI.mjs'
import {receiptLine} from './aidUI.mjs'
import {currentSeats} from './coalitionUI.mjs'
import {sitingRecord} from './sitingUI.mjs'
import {nightEvidence} from '../sim/nightService.mjs'
import {annualItem,programmeLink} from './budgetUI.mjs'
import {impactOfStandard} from './climateUI.mjs'
import {reviewDesk,powers} from '../sim/mandates.mjs'
import {voteDetails,publicHearing} from './chamberUI.mjs'
import {backgrounds,systems,parties,allOffices as offices,ranks,funding} from '../sim/defs.mjs'
import {calendar,day,sum,avg,project,firm,person,clamp} from '../sim/common.mjs'
import {available,principal,loanCapacity,publicDeficit,accountNames} from '../sim/finance.mjs'
import {chief,policyInfo,forecast} from '../sim/council.mjs'
import {icon} from './icons.mjs'
import {h,n,moneyText,exact,pct,pp,stamp,short,span,nameOf,tag,action,btn,sym,link,go,hint,para,head,empty,actions,list,entries,row,projectRow,kv,stats,meter,timeline,tabs,select,field,input,disabled,pages,partyMark,partyName,cashClass} from './ui.mjs'
import {mstatus,petitionRow,petitionPanel} from './petitions.mjs'
import {motionRow} from './construction.mjs'

const policyValue=(s,k,x=s.policy[k])=>k==='bus'?(x?'运营':'停运'):k==='lastBus'&&x>=24?'次日 '+(x-24)+' 时':x+policyInfo[k][3]
const seatBar=seats=>'<div class="seats" aria-hidden="true">'+seats.slice().sort((a,b)=>a.party-b.party).map(v=>partyMark(v.party)).join('')+'</div>'
const totals=(seats,r=null)=>'<div class="breakdown">'+parties.map((p,i)=>'<div>'+partyMark(i)+h(p.name)+'<span>'+(r?r.votes[i]+' 票 · ':'')+seats.filter(v=>v.party===i).length+' 席</span></div>').join('')+'</div>'
const recallName=system=>({direct:'启动市长罢免',council:'提出不信任案',manager:'提议解聘市经理'})[system]
const pendingFor=(s,key)=>s.motions.find(m=>m.status==='queued'&&m.data.key===key)
export function councilPanel(s,u){
  const c=s.council
  const upcoming=s.motions.filter(m=>m.status==='queued').sort((a,b)=>a.due-b.due||a.id-b.id)
  const tab=u.tab||'agenda'
  const sys=systems[c.system]
  let body=tabs(tab,{agenda:'议程',seats:'议席',elections:'选举',reform:'制度'})
  let foot=''
  if(tab==='agenda'){
    body+=row('tab:seats',c.interim?c.head.name:'第 '+c.term+' 届议会',sys.name+' · '+c.seats.length+' 席',upcoming.length+' 项待议','hall')+seatBar(c.seats)
    if(s.pending.length)body+=row('review','待你终审',s.pending[0].title,s.pending.length+' 项','warning')
    body+=currentSeats(s)
    if(upcoming.length)body+=head('表决日程')+list(upcoming,motionRow)
    else body+=hint('暂无议案排期。建设拨款、经营授权、税率和公共政策要按制度分别表决。')
    body+=programmeLink(s)+pressLink(s)
    const past=s.motions.filter(m=>m.status!=='queued').reverse()
    body+=head('历史议案')+pages(past,u.page,18,motionRow)
    foot=actions(btn('go:admin','部门授权','settings'),btn('go:policy','提出政策','meeting','primary'))
  }else if(tab==='seats'){
    body+=head(c.interim?'筹建委员会':'第 '+c.term+' 届市议会')+seatBar(c.seats)+totals(c.seats)+
      kv([c.interim?'临时机构':sys.head,c.head.name],['信任度',pp(c.head.trust)])+
      currentSeats(s)+head('代表名册')+list(c.seats,v=>row(go('representative',v.id),v.name,partyName(v.party)+' · '+v.terms+' 届',v.trust+' 信任'))+
      head('社会压力',link('go:community','追溯诉求','people'))+parties.map(p=>kv([p.idea,n(c.pressure[p.axis])+' / 100'])+meter(c.pressure[p.axis],100)).join('')
  }else if(tab==='elections'){
    const e=c.elections.at(-1)
    body+=head(c.interim?'首届选举':'下届选举')+
      hint(c.nextElection?'预计 '+stamp(c.nextElection)+' 进行投票，结果当晚公布。':'常住人口达到 12 人后安排首届选举，竞选期两周。')+
      hint('成年居民按立场、家庭经历和组织动员决定是否投票。每届任期四年，九个议席按政党票分配。')
    body+=currentSeats(s)
    if(c.campaign)body+=row('go:ballot:'+c.campaign.term,'候选人与政纲','查看各党对本市事务的主张','竞选中','vote')
    if(e)body+=head('第 '+e.term+' 届结果')+actions(btn('go:ballot:'+e.term+':precincts','住区计票','residence'),btn('go:ballot:'+e.term,'履约记录','vote'))+stats(['有权投票',e.eligible+' 人'],['投票',e.ballots+' 人'],['投票率',pct(e.ballots/e.eligible)])+
      totals(e.allocation.flatMap((v,i)=>Array.from({length:v},()=>({party:i}))),e)+
      (e.system==='direct'?head('市长选举')+kv(...parties.map((p,i)=>[p.name,e.headVotes[i]+' 票'])):'')+
      kv(['就任',e.head],['资产移交',c.handover?stamp(c.handover):stamp(c.transferAt)],['项目与存续责任',c.transfer.length+' 项'])+
      (c.elections.length>1?head('历届记录')+list(c.elections.slice().reverse(),r=>row('go:ballot:'+r.term+':total',stamp(r.at)+'　'+r.head,systems[r.system].name,r.ballots+' 票')):'')
    if(c.successions?.length)body+=head('递补记录')+list(c.successions.slice(-8),r=>row('',r.from+' → '+r.to,stamp(r.at)+' · '+partyName(r.party),r.head?'兼任行政负责人':''))
    if(!c.interim)body+=head('行政负责人')+hint('民选职位受制度约束。启动动议后须经议会表决，直选制还需居民投票。')+actions(btn('recall',recallName(c.system),'scale'))
    foot=actions(btn('until:election',c.interim?'推进至首届选举':'推进至下次选举','fast','primary',disabled(!c.nextElection&&!s.projects.length)))
  }else{
    body+=head('现行 · '+sys.name)+para(sys.text)+hint('你永久保留规划终审、行政任免和全城信息查阅权。制度改革须五分之三议席支持并经公投过半，通过后按期生效。')
    if(c.transition)body+=head('制度过渡')+para('将于 '+stamp(c.transition.at)+' 改行'+systems[c.transition.system].name+'。')+motionRow(s.motions[c.transition.motion-1])
    if(c.interim)body+=hint('首届选举后可提议改革。','warn')
    const ongoing=s.motions.find(m=>m.status==='queued'&&m.type==='reform')
    if(ongoing)body+=motionRow(ongoing)
    body+=entries(systems,(k,v)=>k===c.system?'':head(v.name)+hint(v.text)+
      (!c.interim&&!c.transition&&!ongoing?actions(btn('reform:'+k,'提议改行'+v.name,'meeting')):''))
    if(c.reforms.length)body+=head('制度沿革')+list(c.reforms.slice().reverse(),r=>row(go('motion',r.motion),systems[r.from].name+' → '+systems[r.to].name,stamp(r.at)))
  }
  return ['议会','hall',body,foot]
}
export function motionPanel(s,u,m){
  if(!m)return ['议案','vote',empty('议案已不存在。')]
  const queued=m.status==='queued',a=queued?forecast(s,m):m
  const f=m.data,p=project(s,f.project),seat=a.votes.length
  let body=head(m.title,tag(mstatus[m.status],queued?'warm':m.status==='passed'?'good':''))+
    kv(['提案方',m.sponsor],['提案日',stamp(m.submitted)],['审议机构',m.interim?'筹建委员会':systems[m.system].name],[m.expiredAt?'失效时间':'表决时间',stamp(m.votedAt||m.expiredAt||m.due,true)],
      f.mode&&['投资方式',funding[f.mode].name],f.amount!==undefined&&[m.type==='annual'?'增补金额':'金额',exact(f.amount)],f.loan&&['专项借款',exact(f.loan)],f.years&&['经营期',f.years+' 年'],
      f.price!==undefined&&['收费',exact(f.price)],f.discount!==undefined&&['通勤优惠',pp(f.discount)],f.purpose&&['用途',f.purpose])
  if(m.consulted){
    const r=m.consulted,t=n=>n>0?'支持 +'+n:n<0?'保留 '+n:'暂未表态'
    body+=head('部门会签',link('go:press','舆论周报','news'))+
      kv([offices[r.key].name+' · '+(r.chief||'空缺'),t(r.leadVote)],[offices[r.co].name+' · '+(r.partner||'空缺'),t(r.partnerVote)],
        r.article&&['近期报道 · '+r.article,t(r.publicSide)])+
      hint('会签按主管能力、党团议题和近期报道折算。每一席的“部门与舆论”项显示最终影响。')
  }
  if(f.forum)body+=row(go('forumRecord',f.forum.hall+':'+f.forum.session),'广场议事会',f.forum.total+' 人出席，'+f.forum.yes+' 票赞成','查看名单','meeting')
  if(m.clinics)body+=clinicMotionLine(m)
  if(m.type==='interruptionAid')body+=receiptLine(m)
  if(m.type==='annual')body+=annualItem(m)
  if(m.type==='takeover'){
    const i=m.review||f.info
    body+=head('解除授权审查',tag(m.review?'复核时':'发出通知时'))+kv(['养护不足',i.consecutive+' 天'],['已扣保证金',exact(i.penalty)],
      ['代修待收',exact(i.open)],['接管后每日责任变化',(i.cost>0?'+':'')+exact(i.cost)])+
      link('go:contract:'+p.id+':recourse','代修账与接管条件','finance')
  }
  if(m.type==='repair'&&(f.recoverable||m.recourse))body+=kv(['预计可追偿',exact(f.recoverable||0)],
    m.recourse&&['完工时认定',exact(m.recourse)])+link('go:contract:'+p.id+':recourse','核对追偿进度','finance')
  if(f.key==='nightFerry'){
    const d=queued?nightEvidence(s,f.value):m.night
    if(d)body+=head('夜航调度评估',tag(queued?'审议中':'表决当日'))+
      kv(['间隔调整',d.policy+' → '+d.target+' 分钟'],['市府每日支出变化',(d.cost>0?'+':'')+exact(d.cost)],
        ['近期月均运营结余',moneyText(d.margin)],['统计天数',d.count+' 日'],['夜间实际发船',d.runs+' 班'],
        ['夜间乘客',d.passengers+' 人次'],['人均候船',d.passengers?d.wait+' 分钟':'无乘客记录'],['因满载滞留',d.rejected+' 人次'])+
      hint('按现行时刻实施后最近 28 个完整日计算客流。支出按正在运营的线路与合同分摊，短期内反复调整会影响支持。')+
      (d.earlier?link('go:motion:'+d.earlier,'上次调班 · '+d.days+' 天前','vote'):'')
  }
  if(f.case&&s.community.cases.some(r=>r.id===f.case))body+=link(go('community',f.case),'追溯居民联署与当时的诉求','people')
  if(f.agreement||f.government)body+=link(go('investiture',f.agreement?.id||f.government),'查看原组阁协议与信任票','meeting')
  if(m.replacement)body+=link(go('investiture',m.replacement),'查看接任政府','hall')
  if(m.study)body+=head(f.agreement?'执政协议':f.platform?'竞选承诺':'部门调研',tag(m.autonomous?'自主提案':'受托提案'))+hint(m.study)
  if(f.platform)body+=link('go:ballot:'+f.platform.term,'第 '+f.platform.term+' 届 · '+partyName(f.platform.party)+'政纲','vote')
  if(m.type==='capital')body+=sitingRecord(f)+hint('此次审议决定是否提交规划终审。通过选址后，建设拨款单独表决。')
  if(m.execution==='waiting'&&s.pending[0]?.motion===m.id)body+=actions(btn('review','做出终审决定','vote','primary'))
  if(m.type==='lease')body+=kv(['招租月租',exact(f.rent)],['市府租金份额',pct(f.share)])
  if(m.type==='serviceBudget')body+=hint('每个可用日支付 '+exact(f.availability)+'。上列为 365 天的估算，按实际可用天数结算，不能使用建设贷款。')
  if(f.maintenance!=null)body+=kv(['企业养护责任',pp(f.maintenance)],['市府日服务款',exact(f.availability)],['合同调价幅度','±'+pp(f.index)],['最低移交完好率',pp(f.conditionMin)])
  if(m.next)body+=link('go:motion:'+m.next,'查看下一项授权','vote')
  if(f.related)body+=link('go:motion:'+f.related,'查看配套经营权授权','vote')
  if(m.type==='sales')body+=hint(f.allow?'允许承租家庭自主购买，合计不超过 '+n(f.quota)+' 套。':'仅停办新售，保留已登记产权。')
  if(m.type==='acquire')body+=kv(['产权补偿',exact(f.compensation)],['清场',exact(f.clearance)],['受影响家庭',f.affected+' 户'],['其中租住',f.tenants+' 户'])+
    challengeRow(m)+link('go:land:'+f.project,'用地、补偿与迁居','branch')
  if(p)body+=projectRow(p)
  if(f.firm)body+=row(go('firm',f.firm),firm(s,f.firm)?.name,'经营记录','','factory')
  if(m.expiredAt)body+=hint(m.reason+'，未进行表决。')
  if(seat){
    const absent=a.votes.filter(v=>v.abstain).length
    body+=head(queued?'当前投票意向':'表决记录')+stats(['赞成',a.yes+' 票'],['反对',seat-a.yes-absent+' 票'],['门槛',a.needed+' 票'])+meter(a.yes,seat,a.yes<a.needed?'warning':'')
    if(absent)body+=hint('另有 '+absent+' 席因直接利益关系回避。通过门槛仍按法定议席计算。')
    if(queued||m.talks?.length)body+=link('go:confer:'+m.id,queued?'与党团会商':'查看会商记录','meeting')
    if(queued)body+=hint(a.block|| (a.veto?'按当前意向，市长可能要求复议。':'逐席估算会随财政、游说与生活经历变化。点击代表可查看依据。'),a.block?'warn':'')
    else body+=hint(m.reason,m.status==='denied'?'warn':'')
    if(m.firstBallot)body+=hint('首轮获得 '+m.firstBallot.yes+' 票，市长要求复议，须达三分之二。')
    if(m.referendum)body+=hint('居民投票 '+m.referendum.count+' 票，其中赞成 '+m.referendum.yes+' 票。')
    if(m.execution)body+=hint(({waiting:'待规划者终审',effective:'已经执行',conditional:s.motions[m.next-1]?.type==='serviceBudget'?'待服务拨款通过，继续执行原约':'待收费权通过，继续执行原约',stayed:m.type==='capital'?'未批准选址':f.project?'维持原约':'维持原政策'})[m.execution])
    body+='<div class="list">'+a.votes.map(voteDetails).join('')+'</div>'
  }
  body+=publicHearing(s,m)
  if(m.lobby.length)body+=head('游说记录')+list(m.lobby,v=>row('',v.by,short(v.at)+' · '+partyName(v.party),'影响 '+(v.weight>0?'+':'')+v.weight))
  const foot=queued?actions(!m.hearing&&btn('hearing:'+m.id,'听证 · 顺延两天','people'),btn('until:motion:'+m.id,'推进至表决','fast','primary')):actions(p&&btn('go:project:'+p.id,'返回工程','build','primary'),btn('go:council','全部议案','hall'))
  return ['议案 #'+m.id,'vote',body,foot]
}
function bureauSelector(s,key){
  if(!s.council.expanded)return tabs(key,{transport:'交通',treasury:'财政',housing:'建设',welfare:'民生'})+
    hint('这座城市沿用四部门。分设后保留原负责人和授权，增加八个主管部门，并启动舆论周报。')+actions(btn('expandCabinet','分设十二部门','settings'))
  return '<div class="lens">'+entries({transport:'交通',treasury:'财政',housing:'住房',welfare:'民政',planning:'规划',education:'教育',health:'卫健',police:'公安',fire:'消防',environment:'环境',economy:'商务',utilities:'市政'},(k,v)=>
    btn('tab:'+k,v+' · '+['报批','日常','自主'][s.council.departments[k].rank],'',key===k?'primary':''))+'</div>'
}
function pressLink(s){
  const c=s.council
  return c.expanded?row('go:press','舆论周报',c.press.at(-1)?.title||'媒体关注与社会压力','查看','news'):
    row('go:admin','行政分设','增加主管部门和周报','查看','settings')
}
export function pressPanel(s,u){
  const c=s.council
  let body=head('全城议题',tag('近 52 期'))+parties.map(p=>kv([p.idea,n(c.pressure[p.axis])+' / 100'])+meter(c.pressure[p.axis],100)).join('')+
    hint('每七天根据服务、求职和通勤实绩选题。报道改变议题关注度，四周内也会影响相关议案的部门会签。点击报道查看主管部门。')
  body+=pages((c.press||[]).slice().reverse(),u.page,8,r=>head(r.source,tag(stamp(r.at)))+
    row('go:admin::'+r.key,r.title,r.count+' '+r.unit+' · '+offices[r.key].name,'压力 +'+r.increase,'news')+
    (r.motion?link('go:motion:'+r.motion,'当期在审议案','vote'):''),'还没有周报。城市有居民且出现服务缺口后，媒体会开始跟进。')
  return ['舆论周报','news',body,actions(btn('go:admin','行政授权','settings'),btn('go:council','议会议程','vote'))]
}
export function adminPanel(s,u){
  const k=u.tab||'transport',d=s.council.departments[k],office=offices[k]
  const current=chief(s,k),desk=reviewDesk(s,k),proposal=desk.proposal||desk.held
  const review=head('部门调研',tag(d.rank===2?'每两周评估':'按需提交'))+
    (proposal?kv(['建议',proposal.name],proposal.amount&&['估算',moneyText(proposal.amount)])+hint(proposal.reason):'')+
    (proposal?.siting?link('go:siting:'+proposal.type,'比较本次候选位置','pin'):'')+
    (desk.why?hint(desk.why):actions(btn('present:'+k,'要求部门提案','meeting')))+
    (d.docket?.length?list(d.docket.slice(-5).reverse(),t=>motionRow(s.motions[t.motion-1])):'')
  return ['行政授权','settings',
    bureauSelector(s,k)+head(office.name,current?tag(current.name+' 主持'):tag('职位空缺','warm'))+hint(office.responsibility+'。')+
    head('授权范围')+tabs(d.rank,Object.fromEntries(ranks.map((name,i)=>[i,name])),'rank')+
    hint(['处室的运营调整需先报你批准。','在核定预算内办理例行调整，复杂争议提交议会。','部门可主动处理更多运营问题，重大改造仍需你的终审。'][d.rank])+
    hint('日常职责包括'+powers[k][0]+'。自主治理可主动发起'+powers[k][1]+'，新增支出须另议。')+review+
    head('负责人',current?link('appoint:-1','免职'):'')+
    '<div class="list">'+d.candidates.map((v,i)=>'<div class="line">'+icon('person',18)+'<div class="rowTitle"><b>'+h(v.name)+'</b><small>'+h(v.stance)+' · 专业能力 '+v.ability+'</small></div>'+(i===d.current?tag('在任','good'):btn('appoint:'+i,'任命','','small'))+'</div>').join('')+'</div>'+
    pressLink(s)+head('部门执行记录')+timeline(d.actions.map(a=>({...a,text:(a.chief?a.chief+' · ':'')+a.text})))+head('任免记录')+timeline(s.council.changes.filter(r=>r.key===k).map(r=>({...r,text:r.old+' → '+r.new}))),
    actions(btn('go:policy','调整公共政策','meeting'),btn('go:community','社会诉求','people'))]
}
const policies={green:['scrubber'],transport:['bus','headway','lastBus','fare','ferryFare','ferryHeadway','nightFerry','railHeadway','railFare'],social:['careClose','careFee','health','education','safety','maintenance'],tax:['incomeTax','businessTax','propertyTax','rentIndex','housingGrant']}
export function policyPanel(s,u){
  const k=u.tab||'transport'
  let body=tabs(k,{transport:'公共交通',social:'服务经费',tax:'税费住房',green:'环保'})
  body+=hint('每项调整独立审议。在新案通过前，城市继续按现行政策运行。')
  if(k==='social')body+=clinicLine(s)
  if(k==='green')body+=hint('工厂按实际产量支付处理费。要求越高，单位削减成本越高，可能影响税收、招聘与企业现金流。')+
    kv(...[0,20,40,60,80].map(x=>[x+'% · 日处理费估算',exact(impactOfStandard(s,x))]))+
    hint('按各厂今天已生产的数量估算，尚未生产的取上一日。只影响通过后新生产的批次。')
  for(const key of policies[k]){
    const [label,min,max,suffix]=policyInfo[key],pending=pendingFor(s,key)
    const form=key==='bus'?select('policy-'+key,s.policy[key],{1:'运营',0:'停运'},label):input('policy-'+key,s.policy[key],min,max,['fare','ferryFare','railFare','propertyTax','incomeTax','businessTax'].includes(key)?.01:1)
    body+=head(label,tag('现行 '+policyValue(s,key)))+(pending?motionRow(pending):'<div class="inlineForm">'+field(key==='bus'?'状态':min+' 至 '+max+' '+suffix,form)+btn('policy:'+key,'送审','meeting','small')+'</div>')
  }
  return ['公共政策','meeting',body,actions(btn('go:council','议程与表决','hall'),btn('go:admin','部门授权','settings'))]
}
export function communityPanel(s,u){
  if(u.id)return petitionPanel(s,u)
  const c=s.council,topics=s.community.cases.slice().reverse()
  let body=stats(['满意度',s.population?c.mood+' / 100':'—'],['诉求总数',s.community.nextCase-1],['罢工中',n(s.people.filter(a=>a.local&&a.strikeUntil>s.now&&a.payDue).length)+' 人'])+
    head('利益与压力')+parties.map(({axis,idea})=>kv([idea,n(c.pressure[axis])+' / 100'])+meter(c.pressure[axis],100)).join('')+head('社会诉求')
  body+=pages(topics,u.page,12,r=>petitionRow(s,r),'受影响的居民可能联署、组织听证或推动议会干预。')
  body+=head('争议来源')+timeline(c.issues.map(v=>({...v,text:v.source})))
  return ['社会动态','people',body,actions(btn('go:admin','部门授权','settings'),btn('go:council','议会','hall','primary'))]
}
function budgetMonth(m){
  if(!m)return empty('本月暂无收支。')
  return stats(['经常收入',moneyText(m.income)],['经常支出',moneyText(m.expense)],['结余',moneyText(m.income-m.expense),cashClass(m.income-m.expense)])+
    kv(['税收合计',exact(m.tax)],['专项拨款',exact(m.grant||0)],['建设支出',exact(m.investment)],['贷款提取',exact(m.loan)])+head('科目净额')+
    kv(...Object.entries(m.by).filter(([,x])=>x).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).map(([key,x])=>[key,exact(x),cashClass(x)]))
}
export function ledgerPanel(s,u){
  const target=Number(u.id),tab=u.tab||'all'
  const book=target?project(s,target)?.book:null
  const source=book?[...new Map([...book.records,...s.funds.ledger.filter(r=>r.project===target)].map(r=>[r.id,r])).values()].sort((a,b)=>a.id-b.id):s.funds.ledger
  const lines=source.filter(x=>(!target||x.project===target)&&(tab==='all'||x.account===tab)).reverse()
  const totals=book?head('累计项目收支')+kv(...Object.entries(book.by).map(([k,v])=>[k,exact(v),cashClass(v)])):''
  return ['市府流水','finance',(target?hint(nameOf(s,target)):'')+totals+tabs(tab,{all:'全部',cash:'日常',capital:'建设',reserve:'储备',escrow:'借款'})+hint('按时间倒序，显示最近 1,500 笔市政交易中的相关记录。'+(book?'该项目另存最近 240 条建设和重大款项。':''))+
    pages(lines,u.page,25,r=>row(r.benefit&&r.motion?go('motion',r.motion):r.project?go('project',r.project):r.person?go('person',r.person):r.firm?go('firm',r.firm):'',r.kind+' · '+r.text,short(r.at)+' '+accountNames[r.account]+' 余 '+moneyText(r.balance),exact(r.delta),'',cashClass(r.delta)))]
}
export function financePanel(s,u){
  const f=s.funds,a=available(s),debt=principal(s),unpaid=publicDeficit(s)
  const c=calendar(s.now)
  const mode=u.tab||'funds'
  let body=tabs(mode,{funds:'账户',months:'收支',debt:'债务',crisis:'应急'})
  if(f.crisis)body+=hint('进入财政协商。当前逾期 '+exact(unpaid)+'，建设贷款不得填补日常缺口。','bad')
  if(mode==='funds'){
    const current=f.months.find(m=>m.at===c.start)
    body+=programmeLink(s)+head('可用建设资金')+stats(['专户可用',moneyText(a.capital)],['一般可用',moneyText(a.cash)],['合计',moneyText(a.total)])+
      kv(['建设专户余额',exact(f.capital)],['一般预算余额',exact(f.cash)],['应急储备',exact(f.reserve)],['已获批待支付',exact(a.held)],f.holdSocial&&['其中民生增补',exact(f.holdSocial)],['累计借款本金余额',exact(debt)])+
      hint('可用额已扣除拨款占用。合同按工程进度付款，储备金和专项贷款另列。')+
      head(c.month+' 月预算',link('tab:months','过往记录','calendar'))+budgetMonth(current)
  }else if(mode==='months'){
    const months=f.months.slice().reverse()
    if(!months.length)body+=empty()
    else{
      const idx=clamp(u.month||0,0,months.length-1)
      body+=field('会计期间',select('month',idx,Object.fromEntries(months.map((m,i)=>[i,stamp(m.at).slice(0,7)])),'会计期间'))+budgetMonth(months[idx])
      body+=head('近十二个月经常结余')+list(months.slice(0,12),(m,i)=>row('month:'+i,stamp(m.at).slice(0,7),'税收 '+moneyText(m.tax),moneyText(m.income-m.expense),'',cashClass(m.income-m.expense)))
    }
  }else if(mode==='debt'){
    body+=stats(['未还本金',moneyText(debt)],['贷款占用',moneyText(f.holdLoan)],['剩余额度',moneyText(loanCapacity(s))])+hint('仅长期建设可申请专项贷款，提款后按月偿付本息。新借款会影响可贷额度和议会表决。')+
      head('专项借款')+list(f.debts,d=>row(go('project',d.project),nameOf(s,d.project),pp(d.rate)+' 年息 · 已付 '+moneyText(d.paid)+' · 欠付 '+moneyText(d.due+d.unpaidInterest),moneyText(d.principal),'build'))+
      head('信贷担保')+list(f.guarantees,g=>row(go('firm',g.firm),firm(s,g.firm)?.name,stamp(g.at)+' · 损失分担 '+pct(g.share),moneyText(g.amount),'economy'))
  }else{
    body+=stats(['储备金',moneyText(f.reserve)],['未结欠款',moneyText(unpaid)],['已补付',moneyText(f.settled)])+
      head('动用储备金')+hint('从储备转入一般预算需紧急表决。日常缺口持续时，可调整税收或经费，居民和议员会回应。')+
      (f.reserve>=1?field('调拨金额（元）',input('reserve',Math.min(Math.floor(f.reserve),500000),1,Math.floor(f.reserve)))+actions(btn('reserve','提请审议','meeting')):'')+
      head('待偿债权')+list(f.claims.filter(a=>a.left).slice(-25),r=>row(r.firm?go('firm',r.firm):r.person?go('person',r.person):r.project?go('project',r.project):'',r.kind,stamp(r.at)+' · '+r.text,exact(r.left)))
  }
  return ['市府财政','finance',body,actions(btn('go:ledger','查看流水','list'),btn('go:policy::tax','税费政策','meeting','primary'))]
}
