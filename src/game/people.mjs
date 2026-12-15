import {bandCard,goalCard} from './societyUI.mjs'
import {clinicLine} from './clinicUI.mjs'
import {pensionRow,pensionFamily} from './pensionUI.mjs'
import {studentRow} from './schoolUI.mjs'
import {familyReview,exitSummary} from './residencyUI.mjs'
import {hiringRow} from './hiringUI.mjs'
import {commuterJob,paySlip} from './outboundUI.mjs'
import {lastBasket} from './retailUI.mjs'
import {voteArchive} from './electionsUI.mjs'
import {familyBenefits} from './budgetUI.mjs'
import {civicRecord} from './chamberUI.mjs'
import {familyHousing} from './housingUI.mjs'
import {parties,limit,backgrounds} from '../sim/defs.mjs'
import {sum,avg,project,firm,person,household,day,clock,calendar} from '../sim/common.mjs'
import {observe,summary,beforeAndAfter} from '../sim/observatory.mjs'
import {icon} from './icons.mjs'
import {h,n,moneyText,exact,pct,pp,stamp,short,span,nameOf,tag,action,btn,sym,link,go,hint,para,head,empty,actions,list,entries,row,projectRow,kv,stats,meter,timeline,tabs,select,field,input,disabled,pages,partyMark,partyName,cashClass} from './ui.mjs'

const purpose={connector:'跨城接驳',visit:'场馆活动',forum:'广场议事',work:'上班',return:'回家',drop:'送托',pickup:'接园',school:'上学',clinic:'就医',leisure:'休闲',haul:'货运',external:'跨城通勤',commute:'通勤',waste:'清运',repair:'维修'}
export const travelMode={rail:'市域列车',railCargo:'铁路货列',bus:'公交',car:'驾车',walk:'步行',ferry:'渡轮',truck:'货车',freight:'货运',external:'通勤车',coach:'通勤车',taxi:'出租车',repair:'工程车',cycle:'骑行',shuttle:'企业班车'}
const shift={day:'日班',night:'夜班'}
const personStatus=(s,a)=>!a.alive?'已故':!a.local?'已迁出':a.job?firm(s,a.job.firm).name+' · '+shift[a.job.shift]:a.regional?a.regional.name+' · 市外日班':a.age<6?'学龄前':a.age<18?a.school?'在校':'学龄':a.age>=65?'退休':a.jobReason||'求职'
export const personRow=(s,a)=>row(go('person',a.id),a.name+' · '+a.age+' 岁',personStatus(s,a),a.trip?'在途':a.local?'满意度 '+n(a.happiness):'','person')
const familyRow=(s,x)=>row(go('family',x.id),x.name+(x.pilot?' · 首批':''),!x.local?(x.mergedInto?'已合户':x.departed?'已迁出':'已结户'):x.home?nameOf(s,x.home):'正在找房',x.memberIds.filter(id=>person(s,id).alive).length+' 人','people')
const searchForm=u=>'<form class="query" data-search>'+icon('search',17)+'<input id="query" type="search" aria-label="搜索姓名或编号" value="'+h(u.query)+'" placeholder="姓名或编号"><button type="submit">查找</button></form>'
export function populationPanel(s,u){
  const c=s.census,tab=u.tab||'families',query=(u.query||'').trim()
  const matching=x=>!query||x.name.includes(query)||String(x.id)===query
  const local=s.families.filter(h=>h.local).length
  let body=row('go:society','人生与消费','人生目标、家庭阶层、代际变化与休闲消费',s.society?'':'待启用','people')+stats(['常住',n(s.population)+' 人'],['家庭',n(local)+' 户'],['待迁入',s.candidates.length+' 户'])+
    tabs(tab,{families:'家庭',residents:'个人',migration:'迁移',census:'人口'})
  if(tab==='census'){
    const base=s.people.filter(p=>p.local&&p.alive)
    body+=row('go:pensions','养老与补差','区域统筹、个人权益和本市补助','','finance')+head('年龄结构')+[[0,5,'幼儿'],[6,17,'学龄'],[18,34,'青年'],[35,64,'中年'],[65,200,'老年']].map(([l,r,name])=>{
      const k=base.filter(p=>p.age>=l&&p.age<=r).length
      return kv([name+' · '+l+(r>150?' 岁以上':' 至 '+r+' 岁'),n(k)+' 人'])+meter(k,base.length)
    }).join('')+head('自然增长与迁移')+kv(['累计出生 / 死亡',n(c.born)+' / '+n(c.died)],['累计迁入 / 迁出',n(c.immigrated)+' / '+n(c.emigrated)],
      ['已知待产名额',n(s.expected)],['常住人口上限',n(limit)],c.bornOutside&&['随家庭在城外出生',n(c.bornOutside)],['仍需找房',s.unhoused.length+' 户'],['平均健康',base.length?n(avg(base,a=>a.health),1):'—'])+hint('迁入按整户评估。已知待产孩子预留名额，临近上限时自愿外迁优先。')
    if(c.records?.length){
      const last=c.records.at(-1),old=c.records.at(-13)
      body+=head('逐月人口变动',old?.local?tag('近一年 '+pp((last.local-old.local)/old.local*100)):'')+
        pages(c.records.slice().reverse(),u.page,12,m=>row('',stamp(m.at-1).slice(0,7)+' · '+n(m.local)+' 人','出生 '+n(m.births)+'　死亡 '+n(m.deaths)+'　迁入 '+n(m.arrivals)+'　迁出 '+n(m.exits),(m.growth>0?'+':'')+n(m.growth),'',cashClass(m.growth)))
    }
  }else if(tab==='migration'){
    body+=hint(backgrounds[s.background].welcome+'。意向家庭会比较可负担房租、到手工资、交通和服务。')+exitSummary(s)+head('候选家庭')+
      list(s.candidates.slice(0,22),r=>row('',r.name+' · '+r.group.length+' 人',r.reason||r.source,stamp(r.at)))
  }else{
    const families=tab==='families'
    const items=(families?s.families:s.people).filter(a=>(a.local||query)&&matching(a))
    body+=searchForm(u)+pages(items,u.page,20,x=>families?familyRow(s,x):personRow(s,x),query?'没有找到符合条件的档案。':'房屋、水电和工作具备后，家庭会陆续搬入。')
  }
  return ['居民档案','people',body,actions(btn('go:community','社会诉求','people'),btn('go:compare','通行对照','branch'))]
}
export function tenantsPanel(s,u){
  const p=project(s,+u.id)
  return [p?.name+' · 住户','residence',pages(p?.households||[],u.page,24,id=>familyRow(s,household(s,id)))]
}
export function familyPanel(s,u,f){
  if(!f)return ['家庭档案','people',empty('还没有家庭迁入。')]
  const home=project(s,f.home),tab=u.tab||'family'
  let body=tabs(tab,{family:'成员',housing:'住房',decision:'决策',money:'账本'})
  if(tab==='family')body+=hint(f.source+' · '+stamp(f.at)+' 迁入'+(f.local?'':f.mergedInto?' · 已合户':f.departed?' · 已迁出':' · 已结户'))+(f.mergedInto?familyRow(s,household(s,f.mergedInto)):'')+
    stats(['家庭现金',moneyText(f.cash)],['债务',moneyText(f.debt+(f.mortgage?.principal||0))],['压力',n(f.stress)])+
    (f.review||f.exit?row('tab:decision','去留商议',f.exit?'查看迁出前的处境':f.review.stage==='pending'?'复核日 '+stamp(f.review.until):'查看家庭决定','意见与原因','people'):'')+
    bandCard(s,f)+head('家庭成员')+list(f.memberIds,id=>personRow(s,person(s,id)))+
    head('居住与服务')+(home?row(go('project',home.id),home.name,f.owner?'自有住房':'月租 '+exact(f.rent),'','residence'):hint(f.local?'正在寻找新住所。':'已迁出。'))+
    clinicLine(s,f)+['care','school','clinic','safety'].map(k=>f[k]?projectRow(project(s,f[k])):'').join('')+
    kv(f.caregiver&&['日常接送',person(s,f.caregiver)?.name],['延时托费累计',exact(f.lateFees)],['家庭凝聚力',n(f.cohesion,1)],f.expected&&['预计出生',stamp(f.birthDue)])
  if(tab==='housing')body+=familyHousing(s,f,home)
  if(tab==='decision'){
    body+=familyReview(s,f)
    const o=f.offer
    if(o)body+=head('迁入时的评估')+kv(['选中住房',nameOf(s,o.home)],['月租',exact(o.rent)],o.job&&['候选雇主',o.job.regional?o.job.name+' · 跨城':firm(s,o.job.firm)?.name],o.job&&['月薪 / 税后',moneyText(o.job.wage)+' / '+moneyText(o.job.net)],o.job&&['估计通勤',o.job.minutes+' 分钟'],['可支配结余',exact(o.after)],['可达托育',o.care?'有':'无'])
    if(f.debate){
      const d=f.debate
      body+=head('最近搬家讨论',tag(d.agree?'迁居':'暂缓',d.agree?'good':'warm'))+
        hint(d.reason)+kv(['备选住宅',nameOf(s,d.project)],['原支出 / 新月租',exact(d.before)+' / '+exact(d.rent)])+
        list(d.voters,v=>row(go('person',v.id),person(s,v.id).name,'工作或通学往返 '+v.minutes+' → '+v.next+' 分钟'+(v.environment?' · 环境 '+(v.environment>0?'+':'')+v.environment:''),v.yes?'支持':v.no?'反对':'中立'))+
        hint('成员分别考虑到手工资、通勤、转学和搬家成本。紧急情况下优先恢复居住条件。')
    }
    body+=head('家庭商议与变动')+timeline(f.discussion,30)
  }
  if(tab==='money')body+=stats(['本月收入',moneyText(f.month.income)],['本月支出',moneyText(f.month.cost)],['现金',moneyText(f.cash)])+
    kv(['欠缴',exact(f.arrears)],['延时托费累计',exact(f.lateFees)],['周转贷款',exact(f.debt)],f.mortgage&&['住房贷款',exact(f.mortgage.principal)])+
    pensionFamily(s,f)+familyBenefits(f)+lastBasket(s,f)+head('近期家庭流水')+pages(f.ledger.slice().reverse(),u.page,18,r=>{
      const a=person(s,r.person)
      const trip=r.trip&&a?.journeys.find(j=>j.id===r.trip)
      return row(r.shop?go('firm',r.shop):r.motion?go('motion',r.motion):trip?'journey:'+a.id+':'+r.trip:a?go('person',a.id):'',(a?a.name+' · ':'')+r.reason,short(r.at)+' · 余额 '+moneyText(r.balance),exact(r.value),'',cashClass(r.value))
    })+head('月度结余')+list(f.accounts.slice(-6).reverse(),m=>row('',stamp(m.at).slice(0,7)+' 结算','支出 '+moneyText(m.cost),moneyText(m.income-m.cost)))
  return [f.name,'people',body,actions(home&&btn('locate:'+home.id,'查看住所','locate'),btn('go:population','居民档案','people'))]
}
const tripName=r=>purpose[r.purpose]||({external:'跨城',person:'居民',freight:'货运',waste:'清运',repair:'维修'})[r.kind]||'出行'
export function tripRow(s,r,prefix=''){
  const a=r.person&&person(s,r.person)
  return row(a?'journey:'+a.id+':'+r.id:'track:'+r.id,prefix+tripName(r)+' · '+(r.from?nameOf(s,r.from):'区域入口')+' → '+nameOf(s,r.to),
    short(r.start)+' · '+(travelMode[r.mode]||'换乘')+(r.ferry?' · 渡轮':r.bridge?' · 经桥':'')+' · '+exact(r.cost),
    r.ok?(r.late?'迟到 '+r.late+' 分':r.minutes+' 分'):'未抵达','',!r.ok||r.late?'negative':'')
}
export function personPanel(s,u,a){
  if(!a)return ['个人档案','person',empty()]
  const tab=u.tab||'life',f=household(s,a.family),job=a.job
  let body=tabs(tab,{life:'生活',work:'职业',trips:'行程',social:'关系与政治'})
  if(tab==='life')body+=head(a.name+' · '+a.age+' 岁',tag(personStatus(s,a)))+
    stats(['健康',n(a.health)],['满意度',n(a.happiness)],['性格',a.temper])+
    kv(['教育',a.education],a.custodian&&a.age<18&&['共同照护',person(s,a.custodian)?.name],['偏好出行',travelMode[a.prefer]||a.prefer],['自有汽车',a.car?'有':'无'],['当前位置',a.outsideUntil?'市外 · '+clock(a.outsideUntil)+' 返站':a.trip?'在途':a.local?nameOf(s,a.location):'城外'])+
    (a.exposedDays?kv(['累计环境负担',n(a.exposedDays)+' 天'],['累计健康扣分',n(a.exposureLoss||0,2)]):'')+
    (f?.home&&project(s,f.home)?.environment?link('go:project:'+f.home,'查看住处的空气和噪声','park'):'')+
    goalCard(s,a)+familyRow(s,f)+studentRow(s,a)+(a.age>=60?pensionRow(a):'')+(a.school?projectRow(project(s,a.school)):'')+(a.care?projectRow(project(s,a.care)):'')+
    head('个人经历')+timeline(a.life,32)
  else if(tab==='work'){
    if(job)body+=row(go('firm',job.firm),firm(s,job.firm).name,shift[job.shift]+' · '+stamp(job.at)+' 入职',exact(job.wage),'factory')+
      kv(['技能 / 职级',a.skill+' / '+job.level],['预计去程',job.minutes+' 分钟'],['择业时预计回程',(travelMode[job.returnMode]||'')+' '+job.returnMinutes+' 分钟'],['今日班次',a.schedule?.deadline?clock(a.schedule.deadline)+' 至 '+clock(a.schedule.release):'休息'],a.schedule?.arrived&&['抵达',clock(a.schedule.arrived)])
    else if(a.regional)body+=commuterJob(s,a)
    else body+=head(personStatus(s,a))+hint(a.jobReason||'目前无劳动合同。')
    if(job?.shift==='night'&&firm(s,job.firm).transport)body+=row(go('shift',job.firm),'夜班接驳安排',a.lastCharterMiss?stamp(a.lastCharterMiss)+' 曾因班车满员自行返程':'查看厂方排班和实际运力','','station')
    body+=pensionRow(a)+hiringRow(s,a)+paySlip(s,a)+kv(['累计出勤 / 误点',n(a.workDays)+' / '+n(a.lateDays)+' 天'],['病休',n(a.sickDays)+' 天'],['待付工资',exact(a.payDue)],a.wageLoss&&['清算未收工资',exact(a.wageLoss),'bad'])+head('履历')+timeline(a.life,22)
  }else if(tab==='trips'){
    body+=stats(['出行',n(a.totalTrips)],['迟到',n(a.totalLate)],['交通支出',moneyText(a.totalFare)])+
      (a.trip?hint('途中 · 正在前往 '+nameOf(s,s.traffic.trips[a.trip]?.to)+'。'):'')+
      head('最近行程')+pages(a.journeys.slice().reverse(),u.page,18,j=>tripRow(s,j))
  }else{
    if(a.lastForum)body+=row(go('forumRecord',a.lastForum.hall+':'+a.lastForum.session),'最近参加的议事会',short(a.lastForum.at),a.lastForum.vote?'赞成':'反对','meeting')
    body+=head('政治倾向')+parties.map((p,i)=>kv([p.name,n(a.lean[i],1)])+meter(a.lean[i],100)).join('')+
      kv(['参与倾向',pct(a.civic)],['最近选举',a.vote?.at?stamp(a.vote.at):'尚无记录'],a.vote&&['议席票',a.vote.participated?partyName(a.vote.party):'弃权'],a.vote?.direct!=null&&['市长票',partyName(a.vote.direct)])+
      voteArchive(s,a)+civicRecord(s,a)+head('亲属')+list([...new Set([...a.parentIds,a.partner,a.custodian,...a.children].filter(Boolean))],id=>personRow(s,person(s,id)))+
      head('社交联系')+list(a.contacts,id=>personRow(s,person(s,id)))
  }
  return [a.name,'person',body,actions(btn('go:family:'+f.id,'家庭档案','people'),a.location&&btn('locate:'+a.location,'定位','locate'),a.local&&a.alive&&btn('follow:'+a.id,'跟拍','camera','primary'))]
}
export function routeSteps(s,steps){
  if(!steps?.length)return empty('没有可展示的路段记录。')
  return '<ol class="timeline">'+steps.map(r=>'<li><time>'+clock(r.at)+(r.arrive?' – '+clock(r.arrive):'')+'</time>'+
    '<b>'+h(travelMode[r.mode]||'接驳')+'　'+(r.denied?h(r.reason||'满员未上车'):exact(r.cost))+'</b>'+
    (r.line||r.wait?hint([r.line,r.wait?'候车 '+n(r.wait)+' 分钟':''].filter(Boolean).join(' · ')):'')+
    (r.via?.length?'<div class="links">'+[...new Set(r.via)].map(id=>link('go:project:'+id,nameOf(s,id))).join(' · ')+'</div>':'')+'</li>').join('')+'</ol>'
}
export function journeyPanel(s,u,r){
  if(!r)return ['行程','road',empty('较早的行程已归入累计统计。')]
  const a=person(s,r.person)
  const stops=[project(s,r.from),project(s,r.to)].filter(Boolean)
  const body=head((a?a.name+' · ':'')+tripName(r),tag(r.ok?r.late?'误点':'抵达':'未抵达',r.ok&&!r.late?'good':'warm'))+
    stats(['全程',n(r.minutes)+' 分'],['费用',exact(r.cost)],['未上车',n(r.denied)+' 次'])+
    kv(['出发',stamp(r.start,true)],['结束',stamp(r.at,true)],['误点',n(r.late)+' 分钟'],['桥渡与铁路费用',exact(r.crossingFee)])+
    (r.parking?row(go('project',r.parking),'停车 · '+nameOf(s,r.parking),'步行至目的地 '+n(r.parkingWalk)+' 米',exact(r.parkingFee),'road'):'')+
    (r.employer?row(go('shift',r.employer),'企业承担全程费用',firm(s,r.employer).name,'班车','station'):'')+
    (r.why?hint(r.why,'warn'):'')+list(stops,projectRow)+head('行程明细')+routeSteps(s,r.steps)
  return ['行程 #'+r.id,'road',body,actions(a&&btn('go:person:'+a.id,'个人','person'),a&&btn('go:family:'+a.family+':money','查账','finance'),r.steps.some(x=>x.via?.length)&&btn('route','查看路线','pin','primary'))]
}
export function comparePanel(s){
  const {p,before,after}=beforeAndAfter(s),pilot=s.families.find(f=>f.pilot)||s.families[0],hq=s.firms.find(f=>project(s,f.project).type==='factory')
  let body=actions(btn('report','城市年鉴','chart'),btn('reportPick','分支对照','branch'))+hint(p?'对照通车前和最近的完整日。日均值按有记录的日期计算，延误与滞留为期内合计。':'先记录家庭乘渡或绕行时的结果。桥梁交付时会封存此前七天的统计。')
  if(p)body+=projectRow(p)
  if(before){
    const value=(v,d=1)=>Number.isFinite(v)?n(v,d):'—'
    const k=(key,label,format=value)=>'<tr><th>'+h(label)+'</th><td>'+h(format(before[key]))+'</td><td>'+h(after?format(after[key]):'—')+'</td></tr>'
    body+='<table class="compare"><thead><tr><th>观察项目</th><th>'+(p?'通车前':'当前')+' '+before.count+' 天</th><th>通车后'+(after?' '+after.count+' 天':'')+'</th></tr></thead><tbody>'+
      k('out','上班 · 分钟')+k('back','回家 · 分钟')+k('fare','家庭日交通费',exact)+k('care','延时托费',exact)+k('ferry','乘渡人次')+k('bridge','过桥人次')+k('late','全城迟到')+k('halted','未能抵达')+k('wait','满员未上车')+
      k('nightSigned','夜班排班')+k('night','夜班到岗')+k('output','工厂日产 · 吨')+k('tax','当月累计税收',moneyText)+k('capital','桥梁公共投资',moneyText)+k('cost','日维护',exact)+k('debt','贷款余额',moneyText)+'</tbody></table>'+
      hint(short(before.first).slice(0,5)+' 至 '+short(before.at).slice(0,5)+(after?'　对比　'+short(after.first).slice(0,5)+' 至 '+short(after.at).slice(0,5):'')+'。税收、建设支出和债务按期末列示。')
  }else body+=empty('第一天结算后开始记录。')
  if(pilot)body+=head('跟踪对象')+familyRow(s,pilot)+list(pilot.memberIds,id=>personRow(s,person(s,id)))
  if(hq)body+=row(go('firm',hq.id),hq.name,'核查用工与库存','','factory')
  return ['通行对照','branch',body,actions(btn('save','另存分支','save'),p?btn('jump:7','推进七天','fast','primary'):btn('bridge','查看桥位','bridge','primary'))]
}
