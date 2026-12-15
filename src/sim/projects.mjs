import {sign,openingTerms,commence,maintenanceRate,amendmentVote,handback} from './concessions.mjs'
import {acquisitionCost as costOfSite,acquire as askSite,landVote} from './landRights.mjs'
import {registerUnits,housingShare,propertyDay,valuation} from './housing.mjs'
import {catalog,funding,backgrounds} from './defs.mjs'
import {responsePlan} from './responsePlan.mjs'
import {check,number,money,clamp,day,dayStart,calendar,project,firm,alive,open,note,schedule,mark,pushTail,decision,sum} from './common.mjs'
import {survey,quote,street,crossing,skeleton,frontage,distance} from './land.mjs'
import {initialPlan,matchingSite} from './plans.mjs'
import {normalBill,ration,recordOperations} from './envelopes.mjs'
import {reserveWorks,releaseWorks,fundingPlan,payWorks,available,operatingPayment,loanCapacity,revenue} from './finance.mjs'
import {distribute,invalidate,attached,groupFor,serviceable} from './network.mjs'
import {submit,raise,chief} from './council.mjs'

function history(s,p,text){
  pushTail(p.history,{at:s.now,text},120)
}
function titleFor(s,type,label){
  const clean=typeof label==='string'?label.replace(/[<>&"\x00-\x1f]/g,'').slice(0,18).trim():''
  return clean||catalog[type].name+' '+(1+s.projects.filter(p=>p.type===type).length)
}
export function renameProject(s,id,value){
  const p=project(s,id)
  check(p&&alive(p),'工程已经撤回或清场')
  const name=typeof value==='string'?value.trim():''
  check(name&&name.length<=18,'请输入 1 至 18 个字符的项目名称')
  check(!/[<>&"\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(name),'名称里不能有控制字符或特殊标记')
  if(name===p.name)return p
  const old=p.name
  p.name=name
  if(p.type==='safety'||p.type==='clinic')p.namedByPlayer=true
  history(s,p,'由「'+old+'」改名为「'+name+'」。')
  s.visualVersion++
  note(s,'地名','「'+old+'」更名为「'+name+'」。',0,{project:id})
  return p
}
export function planProject(s,spec,meta={}){
  const site=survey(s,spec)
  const id=s.projects.length+1
  const p={...site,id,name:titleFor(s,site.type,spec.label||(site.underground?'地铁 '+(1+s.projects.filter(q=>q.underground).length)+' 号线':'')),status:site.type==='zone'?'zone':'plan',
    planned:s.now,planner:meta.author||'规划者',owner:site.type==='zone'?'委托开发':'市有土地',lot:id,
    history:[],motions:[],progress:0,totalSupply:0,incoming:0,materialUsed:0,condition:100,closedUntil:0,
    fund:null,loan:0,finance:null,contract:null,attempts:0,firm:0,households:[],on:false,connected:false,
    issue:'',dailyUsers:0,lifetimeUsers:0,publicFees:0}
  s.projects.push(p)
  if(p.response&&!spec.label)p.name=responsePlan[p.response].name+' '+s.projects.filter(q=>q.response===p.response).length
  if(spec.namedByPlayer&&(p.type==='safety'||p.type==='clinic'))p.namedByPlayer=true
  if(site.type==='monument'){
    Object.assign(p,{status:'open',progress:1,on:true,opened:s.now})
    history(s,p,'观赏地标免费摆放，不占运营预算。')
    s.visualVersion++
    return p
  }
  history(s,p,p.status==='zone'?'批准用途与容积限制，委托开发商评估。':'规划批准，尚未动用资金。')
  if(!meta.silent)note(s,'规划',p.name+'规划已登记。',0,{project:id})
  s.visualVersion++
  return p
}
export function cancelProject(s,id){
  const p=project(s,id)
  check(p&&['plan','zone','bid','terms','review','shelved'].includes(p.status),'只能撤回尚未开工的规划')
  if(street(p)){
    const sk=skeleton(s,id)
    const dependent=s.projects.find(q=>q.id!==id&&alive(q)&&(q.points&&!street(q)?q.points:q.access?[q.access]:[]).some(point=>
      !sk.nodes.get(point.slice(0,2).join(','))?.streets.length&&p.points.some(n=>!distance(n,point))))
    check(!dependent,'请先处理依赖这条道路的「'+dependent?.name+'」')
  }
  for(const i of p.motions){
    const m=s.motions[i-1]
    if(m.status==='queued'){m.status='withdrawn';m.revision++}
  }
  releaseWorks(s,p)
  p.status='cancelled';p.attempts++;p.offer=null;p.permit=null
  history(s,p,'撤回未施工规划，解除保留款。')
  note(s,'规划',p.name+'规划已撤回。',0,{project:id})
  s.visualVersion++
}
function requestWorks(s,p){
  const m=submit(s,'appropriation',p.name+'建设拨款',{project:p.id,mode:p.fund,loan:p.loan},p.planner)
  p.motions.push(m.id);p.status='review'
  history(s,p,'提交公共建设拨款，议案 #'+m.id+'。')
  return m
}
export function fundProject(s,id,mode,loan=0){
  const p=project(s,id)
  check(p&&['plan','shelved','terms'].includes(p.status),'当前工程不能更换出资方式')
  check(p.type!=='zone','委托地块由开发商自主选择方案')
  fundingPlan(s,p,mode,loan)
  // An unsigned term sheet may be abandoned. A signed contract cannot be discarded here.
  check(!p.contract,'现有合同仍有效')
  releaseWorks(s,p)
  p.attempts++;p.fund=mode;p.loan=loan;p.offer=null;p.permit=null;p.issue=''
  if(mode==='city')requestWorks(s,p)
  else{
    p.status='bid'
    p.bidDue=s.now+(s.background==='company'?3:5)*day
    schedule(s,p.bidDue,'bids',{project:id,attempt:p.attempts},3)
    history(s,p,'公开征集'+funding[mode].name+'方案，尚未承诺补贴或收益。')
  }
  return p
}
export function suggestFunding(s,spec){
  if(s.background==='public')return 'city'
  if(spec.type==='factory'||spec.type==='shop'||spec.type==='office')return 'private'
  if(s.background==='settlers'&&spec.type==='residence')return 'joint'
  return 'city'
}
export function considerBlueprint(s,selection){
  const specs=selection||initialPlan(s)
  const shadow={...s,projects:s.projects.slice()}
  const candidates=[]
  let publicCost=0,privateCost=0,loans=0
  for(const a of specs){
    const spec=a.spec||a
    if(matchingSite(shadow,spec))continue
    const q=quote(shadow,spec)
    if(!q.ok)return {ok:false,error:spec.label+'　'+q.error,items:candidates}
    const mode=a.mode||suggestFunding(s,spec)
    const b=fundingPlan(s,q.site,mode,a.loan??0)
    publicCost+=b.publicCost;privateCost+=b.privateCost;loans+=b.loan
    candidates.push({spec,mode,site:q.site,loan:a.loan??0})
    shadow.projects.push({...q.site,name:spec.label,status:'plan',id:shadow.projects.length+1})
  }
  return {ok:true,items:candidates,publicCost:money(publicCost),privateCost:money(privateCost),loans,affordable:money(publicCost-loans)<=available(s).total&&loans<=loanCapacity(s)}
}
export function buildBlueprint(s,selection){
  const result=considerBlueprint(s,selection)
  check(result.ok,result.error)
  check(result.items.length,'蓝图内的地块已经规划')
  for(const a of result.items){
    const p=planProject(s,a.spec,{silent:true})
    // A decorative landmark is already in place, even in a mixed blueprint.
    if(p.status==='plan')fundProject(s,p.id,a.mode,a.loan)
  }
  note(s,'规划','已提交 '+result.items.length+' 项工程。各项目独立审议与施工，规划不等于拨款。',1)
  return result.items.length
}
function beginWorks(s,p){
  if(!p.finance)reserveWorks(s,p)
  if(catalog[p.type].public&&p.fund!=='city'){
    check(p.permit?.operation&&p.offer&&(!p.offer.price||p.permit.fee)&&(!p.offer.availability||p.permit.budget),'公共设施经营或收费尚未获批')
    sign(s,p)
  }
  p.status='building';p.start=s.now;p.progress=0;p.issue='等待首批建材'
  p.owner=p.fund==='city'?'市政府':p.fund==='joint'?'公私合资':p.offer?.company||'开发商'
  p.effort=0;p.totalSupply=0;p.incoming=0;p.materialUsed=0
  p.nextPhase=0
  history(s,p,'出资落实，工程移交施工。')
  note(s,'施工',p.name+'已开工。进度款随实际施工拨付。',0,{project:p.id})
  s.visualVersion++
}
export function bids(s,id,attempt){
  const p=project(s,id)
  if(p?.status!=='bid'||p.attempts!==attempt)return
  const def=catalog[p.type]
  const industrial=!!def.sector
  const housingReturn=p.units&&s.market.credit?(s.market.credit.houses-1)*.5-s.market.credit.pressure*.21:0
  const interest=s.market.heat+housingReturn+(s.background==='company'?.17:0)+(p.fund==='joint'?.24:0)
  const homes=sum(s.projects.filter(q=>open(q)&&q.units),q=>q.units)
  const saturated=!!p.units&&homes>Math.max(120,s.population*.88)
  const customer=s.population>4||s.projects.some(q=>alive(q)&&(q.units||q.sector))
  const viable=industrial?interest>.74&&s.projects.some(q=>alive(q)&&q.type==='depot'):
    p.units?interest>.79&&!saturated:
    (crossing(p)||p.type==='rail')?customer&&interest>.65:
    p.type==='hall'?false:p.fund==='joint'||(customer&&['station','depot','care','power','water','clinic'].includes(p.type))
  if(!viable){
    p.status='plan'
    p.issue=saturated?'空置住房偏多，开发商暂停拿地':!customer?'尚未形成服务需求，暂无有效报价':'预期回报不能覆盖成本，未收到有效报价'
    history(s,p,p.issue)
    note(s,'招商',p.name+'流标。可调整出资结构或改为政府建设。',1,{project:p.id})
    return
  }
  const company=industrial?'汇川实业':p.units?'松林置业':'安澜交通与公用事业'
  p.offer={company,...openingTerms(p),until:s.now+90*day}
  history(s,p,company+'提交报价。')
  if(def.public){
    p.status='terms'
    note(s,'招商',p.name+'收到经营报价，请核对期限、收费和维护责任。',1,{project:id})
  }else if(p.fund==='joint')requestWorks(s,p)
  else beginWorks(s,p)
}
export function projectVote(s,m){
  const p=project(s,m.data.project),yes=m.status==='passed'
  if(!p||!alive(p)){m.status='expired';return}
  history(s,p,'议案 #'+m.id+' '+m.title+(yes?'通过':'被否决')+'。'+m.reason)
  if(m.type==='renegotiate'||m.type==='amend'||m.type==='serviceBudget'&&p.contract){amendmentVote(s,p,m);return}
  if(m.type==='acquire'){landVote(s,p,m);return}
  if(p.status!=='review')return
  if(!yes){
    releaseWorks(s,p)
    p.status=['operation','toll','serviceBudget'].includes(m.type)?'terms':'plan'
    p.issue='上次'+(m.type==='appropriation'?'拨款':m.type==='operation'?'经营权':m.type==='toll'?'收费权':'服务拨款')+'未通过，原规划保留'
    return
  }
  if(m.type==='appropriation'){
    reserveWorks(s,p)
    beginWorks(s,p)
  }else if(['operation','toll','serviceBudget'].includes(m.type)){
    if(m.type==='operation'){
      p.permit.operation=true
      if(p.offer.price>0){
        const fee=submit(s,'toll',p.name+'收费权',{project:p.id,price:p.offer.price,discount:p.offer.discount,index:p.offer.index},p.offer.company)
        p.motions.push(fee.id)
        return
      }
    }else if(m.type==='toll')p.permit.fee=true
    else p.permit.budget=true
    if(p.offer.availability&&!p.permit.budget){
      const budget=submit(s,'serviceBudget',p.name+'可用服务拨款',{project:p.id,availability:p.offer.availability,
        amount:money(p.offer.availability*365),years:p.offer.years},'财政局')
      p.motions.push(budget.id)
      return
    }
    if(p.fund==='joint')requestWorks(s,p)
    else beginWorks(s,p)
  }
}
export const acquisitionCost=costOfSite
export const acquire=askSite
export function clearSite(s,id,displace){
  const p=project(s,id)
  if(!p||!open(p)||!p.purchase?.approved||p.purchase.paid!==p.purchase.amount)return
  displace(s,p)
  p.status='removed';p.removedAt=s.now;p.on=false
  if(s.lastPaint?.some(row=>row.id===id))delete s.lastPaint
  if(p.contract)handback(s,p,p.contract.revision,true)
  history(s,p,'原设施已拆除，用地交还。')
  note(s,'征收',p.name+'拆除。'+p.purchase.tenantCount+' 户租赁家庭自行择居。',1,{project:id})
  mark(s,true);distribute(s)
}
function selectZone(s,p){
  if(s.now<p.planned+5*day||s.now<(p.nextBid||0))return
  const type=p.landUse,c=catalog[type],households=sum(s.projects,q=>q.households?.length||0)
  const rooms=sum(s.projects.filter(q=>alive(q)),q=>q.units||0)
  const demand=type==='residence'||type==='villa'?(!rooms||households/rooms>.69):
    s.population>(type==='office'?55:12)*Math.max(1,s.projects.filter(q=>alive(q)&&q.type===type).length)
  if(!demand||s.market.heat<.83){p.issue='需求或租售回报偏低，开发商暂缓拿地';p.nextBid=s.now+21*day;return}
  const [dx,dz]=frontage(p.turn)
  const x=p.x+dx*(catalog.zone.d-c.d)/2,z=p.z+dz*(catalog.zone.d-c.d)/2
  const floors=Math.max(c.levels[0],Math.min(p.cap,Math.round(c.levels[2]*s.market.heat)))
  const q=quote(s,{type,x,z,turn:p.turn,floors,skin:p.id%6,style:(p.id+floors)%3},{ignore:p.id})
  if(!q.ok){p.issue=q.error;p.nextBid=s.now+21*day;return}
  p.developer={landUse:type,cap:p.cap,at:s.now,name:p.name,zone:[p.x,p.z]}
  Object.assign(p,q.site)
  p.status='plan';p.name=p.name.startsWith('招商地块 ')?titleFor(s,p.type,''):p.name.replace(/地块$/,type==='residence'?'公寓':type==='shop'?'商店':c.name);p.planner='松林置业'
  history(s,p,'开发商按用途与限高选定 '+floors+' 层方案，自筹资金。')
  fundProject(s,p.id,'private')
  note(s,'招商',p.name+'获得开发商选址，正在落实资金。',1,{project:p.id})
  s.visualVersion++
}
export function buildDay(s,orderMaterials,commission){
  const ready=[],all=s.projects
  for(const p of all){
    if(p.status==='zone'){selectZone(s,p);continue}
    if(p.status==='terms'&&s.now>p.offer.until){
      p.status='plan';p.offer=null;p.permit=null;p.issue='招商报价到期，保留规划';s.visualVersion++
      history(s,p,p.issue)
    }
    if(p.status!=='building')continue
    const def=catalog[p.type]
    if(!p.points&&!attached(s,p)){
      p.issue='接入道路尚未通车';continue
    }
    if((crossing(p)||p.type==='rail')&&p.points.some(a=>!groupFor(s,{access:a})?.street)){
      p.issue='等待两端道路接入';continue
    }
    const want=p.tonnes-p.totalSupply-p.incoming
    if(want>0){
      const rate=Math.max(6,Math.ceil(p.tonnes/p.days))
      if(p.totalSupply-p.materialUsed+p.incoming<rate*3){
        const ordered=orderMaterials(s,p,Math.min(want,rate*4))
        p.incoming+=ordered
      }
    }
    const before=p.progress
    const speed=(s.weather.storm?.64:1)*(chief(s,'housing')?.stance==='进取'?1.07:1)
    const target=Math.min(1,(p.effort+speed)/p.days)
    const next=Math.min(target,p.totalSupply/p.tonnes)
    p.effort=next*p.days;p.progress=next>.9999999?1:next
    p.materialUsed=Math.min(p.totalSupply,Math.floor(p.tonnes*p.progress))
    p.issue=before===p.progress?'等待建材到场':s.weather.storm?'强降雨影响施工':''
    if(Math.floor(before*4)!==Math.floor(p.progress*4))s.visualVersion++
    // Owners pay only on certified milestones, with no financing charge before drawdown.
    while(p.nextPhase<4&&p.progress>=[.1,.4,.75,1][p.nextPhase]){
      const fraction=[.10,.4,.75,1][p.nextPhase++]
      payWorks(s,p,fraction)
      history(s,p,'验收至 '+Math.round(fraction*100)+'%，已支付 '+money(p.finance.spent+p.finance.privateSpent)+' 元。')
    }
    if(p.progress===1)ready.push(p)
  }
  if(!ready.length)return
  for(const p of ready){
    p.status='open';p.delivered=s.now;p.issue=''
    if(p.contract){
      commence(s,p)
    }
    p.operator=p.contract?.company||p.owner
    if(p.units)registerUnits(p)
    history(s,p,'完成竣工验收，交付使用。')
    note(s,'交付',p.name+'已交付。',p.type==='bridge'||p.type==='rail'||p.type==='factory'||p.units?1:0,{project:p.id})
  }
  mark(s,true);distribute(s)
  for(const p of ready)commission(s,p)
}
export function effectiveShare(p){return p.housing?housingShare(p):p.contract?.ended?1:p.finance?.share??1}
export function maintainDay(s){
  let required=0,by=[],dirty=false
  for(const p of s.projects){
    if(!open(p)||p.type==='monument')continue
    const c=p.contract
    if(p.housing)propertyDay(s,p)
    const privateShare=c?.operation?c.maintenance/100:1-effectiveShare(p),publicShare=1-privateShare
    const {cost,operations}=normalBill(s,p,publicShare)
    by.push({p,cost,privateShare,operations})
  }
  ration(s,by)
  required=money(sum(by,r=>r.cost))
  const paid=operatingPayment(s,required,'养护与运营','道路、市政设施和公共服务',{},true)
  recordOperations(s,by,paid,required)
  const ratio=required?paid/required:1
  if(ratio<.999){
    s.funds.missed++
    // Unfunded optional maintenance is deferred. Contractual dues are enforceable.
    const wages=money((required-paid)*.35)
    s.funds.otherArrears=money(s.funds.otherArrears+wages)
  }else if(s.funds.otherArrears){
    const paid=operatingPayment(s,s.funds.otherArrears,'补发欠款','支付拖欠的公共服务款项')
    s.funds.otherArrears=money(s.funds.otherArrears-paid)
  }
  s.funds.coverage=ratio
  for(const {p,cost,privateShare,operations} of by){
    const c=p.contract
    const privateRate=c?.operation?maintenanceRate(s,p):1
    p.dailyCost=money(cost*ratio)
    const works=cost-operations
    const planned=Math.max(0,works)*ratio/Math.max(p.upkeep,1)+privateShare*privateRate
    const wear=Math.max(0,.84-planned)*.45+(s.weather.storm&&p.points?.053:0)
    const health=clamp(p.condition+Math.max(0,planned-.86)*.23-wear,0,100)
    if((health<35)!==(p.condition<35))dirty=true
    p.condition=Math.round(health*1000)/1000
    if(health<12&&!p.broken){
      p.broken=true;dirty=true
      note(s,'养护',p.name+'年久失修，暂停使用。',2,{project:p.id})
    }
    if(health>26&&p.broken){p.broken=false;dirty=true;note(s,'养护',p.name+'恢复使用。',1,{project:p.id})}
  }
  if(dirty){mark(s,true);distribute(s)}
}
