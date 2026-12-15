// Civil servants use the same site survey, queue, votes, works and ledger
// as the player. Officials never mutate a site or an appropriation directly.
import {day,dayIndex,calendar,check,clamp,alive,project,person,money,sum,avg,decision,note,pushTail} from './common.mjs'
import {cityConcerns,consultation} from './publicDebate.mjs'
import {catalog,allOffices as offices} from './defs.mjs'
import {projectClinics} from './clinics.mjs'
import {siteStudy,siteFacts,studyUnit} from './sites.mjs'
import {quote} from './land.mjs'
import {available,publicDeficit} from './finance.mjs'
import {requestUpgrade} from './services.mjs'
import {upgrades,installed,canImprove,demandRatio} from './upgrades.mjs'
import {chief,proposePolicy,submit,policyInfo} from './council.mjs'
import {planProject,fundProject} from './projects.mjs'

export const powers={
  transport:['日常班次与末班车','班次调研、公交站扩容、跨岸新线提案'],
  treasury:['年度预算与收支平衡预案','收入预警、预算复议与税制谈判'],
  housing:['公租房协调、既有设施养护','水电扩容和新住宅选址'],
  welfare:['托管时段与公共服务协调','托管、学校和门诊扩容与选址'],
  planning:['巡查公共空间','街心花园选址'],
  education:['统计失学和在校人数','校舍扩容、学校选址和教育经费案'],
  health:['医疗资源调研','诊所扩容和门诊建设'],
  police:['治安事件复盘','增派巡逻的经费提案'],
  fire:['隐患排查','高风险设施预防性养护提案'],
  environment:['空气与积水监测','排放标准与调蓄容量提案'],
  economy:['招聘与营商监测','经济承压时提出企业税调整'],
  utilities:['水电与清运负荷监测','管网和回收扩容提案']
}
function candidateSite(s,key,type,reason){
  if(s.motions.some(m=>m.type==='capital'&&m.data.spec.type===type&&
    (m.status==='queued'||s.now-m.submitted<170*day)))return null
  const reserved=new Set()
  for(const m of s.motions){
    if(m.type!=='capital'||m.execution!=='stayed'||s.now-m.submitted>=365*day)continue
    reserved.add(m.data.spec.x+','+m.data.spec.z)
  }
  const options=siteStudy(s,type).options.filter(v=>v.ready&&!reserved.has(v.spec.x+','+v.spec.z))
  const v=options.find(v=>type==='bridge'||type==='residence'||v.gain>0||v.assisted>0)
  if(!v)return null
  const {site,spec}=v
  const walk=type==='bridge'?'拟建通道预计能让 '+v.reach+' 名职工缩短步行时间并在 15 分钟内到岗。':
    '该位置步行 15 分钟内覆盖 '+v.reach+' '+studyUnit[type]+'。'
  const boat=v.ferry?' 另有 '+v.ferry+' '+studyUnit[type]+' 可搭乘轮渡，单程约 '+Math.ceil(v.ferryMinutes)+' 分钟。':''
  return {kind:'capital',key,spec:{...spec},type,name:spec.label,amount:site.cost,reason:reason+walk+boat,
    siting:siteFacts(s,v),alternatives:options.filter(x=>x!==v).map(x=>({name:x.spec.label,...siteFacts(s,x)}))}
}
function problem(s,key,officer){
  const p=s.policy,c=s.council
  if(key==='treasury'){
    const months=s.funds.months.slice(-4,-1)
    if(months.length<2)return null
    const gap=money(avg(months,m=>m.expense-m.income,0))
    const cash=available(s).cash
    if(gap<1||cash>gap*(officer?.stance==='审慎'?24:13))return null
    const policy=p.businessTax<28?'businessTax':'incomeTax'
    if(p[policy]>=policyInfo[policy][2]||s.motions.some(m=>m.data.key===policy&&m.status==='queued'))return null
    return {kind:'policy',key,policy,value:p[policy]+1,name:policyInfo[policy][0]+'提高一个百分点',
      reason:'过往完整月份平均收支缺口 '+Math.round(gap)+' 元。一般预算约可维持 '+Math.max(0,Math.floor(cash/gap))+' 个月。'}
  }
  const limit=officer?.stance==='进取'?.72:officer?.stance==='审慎'?.93:.82
  const remits={school:'education',clinic:'health',basin:'environment',park:'environment',water:'utilities',power:'utilities',recycle:'utilities'}
  const candidates=s.projects.filter(p=>(upgrades[p.type]?.key===key||remits[p.type]===key)&&!upgrades[p.type].planning&&canImprove(s,p))
    // Full design storage is normal. Consider adding pumps or gardens only
    // after an actual recent closure within the same drainage network.
    .filter(p=>!['park','basin'].includes(p.type)||p.outlets?.some(id=>{
      const q=project(s,id)
      return q.floods&&q.lastFlood>s.now-120*day
    }))
    .map(p=>({p,level:demandRatio(s,p)})).sort((a,b)=>b.level-a.level)
  const best=candidates[0]
  if(best&&best.level>=limit){
    const {p,level}=best,u=upgrades[p.type]
    return {kind:'upgrade',key,project:p.id,amount:u.amount,name:p.name+' · '+u.name,level,
      reason:'目前负荷约 '+Math.round(level*100)+'%。不改变地块用途，原址扩容后可达 '+(u.base+u.extra)+' '+u.unit+'。'}
  }
  if(['education','planning','economy','environment','health','utilities','police','fire'].includes(key)){
    const propose=(policy,delta,reason)=>{
      const [name,min,max]=policyInfo[policy],value=clamp(s.policy[policy]+delta,min,max)
      if(value===s.policy[policy]||s.motions.some(m=>m.data.key===policy&&(m.status==='queued'||s.now-m.submitted<120*day)))return null
      return {kind:'policy',key,policy,value,reason,name:name+'调整至 '+value+policyInfo[policy][3]}
    }
    if(key==='planning'&&s.population>sum(s.projects,p=>p.on&&p.type==='park'?120:0))
      return candidateSite(s,key,'park','常住人口增长，评估可步行到达的新绿地。')
    if(key==='fire'&&s.projects.some(p=>p.status==='open'&&p.condition<60))
      return propose('maintenance',5,'部分在用设施完好率低于六成，请增加预防性维护。')
    if(key==='police'&&s.population>sum(s.projects,p=>p.type==='safety'&&p.on&&p.response!=='fire'?p.capacity||0:0))
      return s.projects.some(p=>p.on&&p.type==='safety'&&p.response!=='fire')?propose('safety',5,'现有巡逻覆盖低于常住人口。'):null
    if(key==='environment'&&(s.services.air??100)<85)
      return propose('scrubber',5,'居住区空气质量均值降至 '+s.services.air+' 分，建议收紧工业排放限额。')
    const item=cityConcerns(s).find(i=>i.key===key)
    if(!item)return null
    const reason=item.title+'，涉及 '+item.count+item.unit+'。'
    if(key==='education'&&item.count>=2)return candidateSite(s,key,'school',reason)||propose('education',5,reason)
    if(key==='health'&&item.count>=5)return candidateSite(s,key,'clinic',reason)||propose('health',5,reason)
    if(key==='economy'&&item.heat>=15&&!s.funds.crisis)return propose('businessTax',-1,reason+'建议减轻雇主税负。')
    if(key==='utilities'&&s.projects.some(p=>p.broken))return propose('maintenance',5,reason)
    return null
  }
  if(key==='housing'){
    const occupied=sum(s.projects,p=>p.on&&p.units?p.households.length:0)
    const total=sum(s.projects,p=>p.on&&!p.purchase?p.units||0:0)
    if(s.unhoused.length||total>0&&occupied/total>=limit){
      return candidateSite(s,key,'residence','已入住 '+occupied+' 户，可用住房 '+total+' 套。另有 '+s.unhoused.length+' 户正在过渡。')
    }
  }
  if(key==='transport'){
    const latest=s.history.slice(-14)
    const average=avg(latest,d=>d.viaFerry,0)
    if(average>=Math.max(4,s.population*.16)&&!s.projects.some(p=>p.type==='bridge'&&alive(p))){
      return candidateSite(s,key,'bridge','近期日均 '+Math.round(average)+' 人次乘渡轮。交通局建议增加陆路跨岸通道。')
    }
  }
  if(key==='welfare'){
    const unmet=sum(s.people,a=>a.alive&&a.local&&a.age>=6&&a.age<18&&!a.school?1:0)
    const medical=sum(s.families,h=>h.local&&!h.clinic?1:0)
    const register=s.services.clinics
    if(unmet>=2){
      const request=candidateSite(s,key,'school',unmet+' 名学龄居民没有可达的学校或学位。')
      if(request)return request
    }
    // In a saturated district, after checking existing expansion options,
    // the department may bring allocation before the full council. An
    // adverse vote is respected. Do not repeat it in each fortnightly round.
    if(medical>=5&&c.departments.welfare.rank===2&&!p.clinicRule&&register?.served&&
      register.urgent-register.nextUrgent>=2&&
      !s.motions.some(m=>m.data.key==='clinicRule'&&(m.status==='queued'||s.now-m.submitted<180*day))){
      const q=projectClinics(s,1)
      if(q.nextUrgent>q.nowUrgent)return {kind:'policy',key,policy:'clinicRule',value:1,name:'按健康需求分配门诊名额',
        reason:'重点家庭中有 '+(q.urgent-q.nowUrgent)+' 户暂无服务。调整后预计覆盖 '+q.nextUrgent+' 户重点家庭，原有 '+q.lost.length+' 户会失去名额。'}
    }
    if(medical>=10)return candidateSite(s,key,'clinic',medical+' 户家庭没有可达的基层门诊。')
  }
  return null
}
export function reviewDesk(s,key){
  check(Object.hasOwn(offices,key)&&s.council.departments[key],'未知部门')
  const c=s.council,d=c.departments[key],officer=chief(s,key)
  if(!officer)return {why:'职位空缺，常务人员只处理例行事务。'}
  if(c.interim||!c.handover)return {why:'常设政府接收资产后启动定期调研。'}
  if(s.now-(d.lastAgenda??-Infinity)<45*day)return {why:'上期提案正在跟进，距上次提案 45 天后重新评估。'}
  const proposal=problem(s,key,officer)
  if(!proposal)return {why:'暂无新增需求，或现有路网、水电和用地无法满足选址条件。'}
  const funds=available(s)
  const enough=proposal.kind==='policy'||!s.funds.crisis&&proposal.amount<=(proposal.kind==='capital'?funds.total:funds.cash)
  if(!enough)return {why:'项目存在需求，当前资金不足，待财政磋商。',held:proposal}
  return {proposal}
}
export function present(s,key,automatic=false){
  const d=s.council.departments[key]
  check(d&&(!automatic||d.rank===2),'未授权部门主动提出新方案')
  const {why,proposal:t}=reviewDesk(s,key)
  check(t,why)
  const by=offices[key].name+' · '+chief(s,key).name
  const m=t.kind==='upgrade'?requestUpgrade(s,t.project,by):t.kind==='policy'?proposePolicy(s,t.policy,t.value,by):
    submit(s,'capital',t.name+'建设动议',{spec:t.spec,amount:t.amount,siting:t.siting,alternatives:t.alternatives},by,6)
  d.lastAgenda=s.now
  m.department=key;m.study=t.reason;m.autonomous=automatic
  if(m.consulted?.key!==key){
    const memo=consultation(s,m)
    if(memo)m.consulted=memo
  }
  pushTail(d.docket,{at:s.now,motion:m.id,text:m.title,automatic},30)
  note(s,'行政',by+(automatic?'主动提出':'应要求提出')+m.title+'。'+t.reason,1,{motion:m.id,project:t.project})
  return m
}
export function administrativeDay(s){
  if(!s.council.handover||dayIndex(s.now)%14!==0)return
  for(const [k,d] of Object.entries(s.council.departments)){
    if(d.rank!==2)continue
    if(reviewDesk(s,k).proposal)present(s,k,true)
  }
}
export function planningReview(s,m){
  if(m.status!=='passed')return
  const spec=m.data.spec,q=quote(s,spec)
  if(!q.ok){m.status='expired';m.reason=q.error;return}
  m.execution='waiting'
  decision(s,'capital',spec.label+'选址终审',m.study+' 新增用地需要你批准。按当前地形估算造价 '+Math.round(q.site.cost/10000)+' 万元。通过后仍须另议拨款。',
    ['批准并申请拨款','不批准选址','只保留规划'],{key:'proposal-'+m.id,motion:m.id,department:m.department})
}
export function ruleOnPlan(s,d,index){
  const m=s.motions[d.motion-1]
  check(m.type==='capital'&&m.status==='passed'&&m.execution==='waiting','选址议案已失效')
  if(index===1){m.execution='stayed';return}
  const q=quote(s,m.data.spec)
  if(!q.ok){m.status='expired';m.reason=q.error;m.execution='stayed';return}
  const p=planProject(s,m.data.spec,{author:m.sponsor})
  p.motions.push(m.id);m.data.project=p.id;m.execution='effective'
  if(index===0)fundProject(s,p.id,'city')
}
