// Concession terms, licence amendments, maintenance obligations and settlements.
// The private party is an external operator. Its security is never city cash
// until an established breach or handback defect gives rise to a claim.
import {day,calendar,check,number,money,clamp,project,firm,note,open,pushTail,schedule,mark,sum} from './common.mjs'
import {funding} from './defs.mjs'
import {revenue,operatingPayment,addClaim,nightCharge} from './finance.mjs'
import {takeoverInfo,collectRecourse,verifyRecourse} from './recourse.mjs'
import {submit,raise} from './council.mjs'
import {invalidate,distribute} from './network.mjs'

const clauses=['price','discount','years','index','maintenance','conditionMin','availability']
const cannotAgree='投资人未接受。可延长期限、减少企业养护负担或调整服务对价'
export const canCharge=p=>['bridge','ferry','rail','station'].includes(p.type)
export const securityValue=p=>money(p.cost*.006)
const history=(s,p,text)=>pushTail(p.history,{at:s.now,text},120)
const privatePart=p=>1-funding[p.fund].share
const floorFor=p=>p.type==='bridge'?126:p.type==='ferry'?48:p.type==='rail'?86:27
const termsOf=c=>Object.fromEntries(clauses.map(k=>[k,c[k]]))
export function endOfTerm(t,n){
  const d=calendar(t)
  return t+(Date.UTC(d.year+n,d.month-1,d.date)-Date.UTC(d.year,d.month-1,d.date))/60000
}
export function openingTerms(p){
  const years=['bridge','ferry','rail'].includes(p.type)?30:18
  const price=p.type==='bridge'?10:p.type==='ferry'?4:p.type==='rail'?4:p.type==='station'?2:0
  const fraction=privatePart(p)
  const availability=price?0:Math.ceil((p.upkeep+p.cost*1.32/(years*365))*fraction)
  return {price,years,discount:0,index:3,maintenance:Math.round(100*fraction),conditionMin:85,availability}
}
export function termsFor(p,value,proposal={}){
  const mix={...openingTerms(p),...value,...proposal}
  const t={
    price:money(number(mix.price,0,80,'单次收费')),
    discount:number(mix.discount,0,65,'通勤优惠',true),
    years:number(mix.years,5,50,'经营年限',true),
    index:number(mix.index,0,10,'年内调价幅度',true),
    maintenance:number(mix.maintenance,0,100,'企业养护责任',true),
    conditionMin:number(mix.conditionMin,60,100,'移交完好率',true),
    availability:money(number(mix.availability,0,100000,'每日服务款'))
  }
  check(canCharge(p)||!t.price,'该设施按公共服务标准运营，不直接收费')
  if(!t.price){t.discount=0;t.index=0}
  return t
}
// The bidder weighs a local traffic forecast, forgone fares and required
// maintenance against capital recovery. No demand or return is guaranteed.
export function appraisal(p,t){
  const fraction=privatePart(p)
  const life=t.years*365
  const upkeep=p.upkeep*t.maintenance/100
  const strict=Math.max(0,t.conditionMin-85)*.005
  const construction=p.cost*fraction*(1.12+strict)
  const exposure=canCharge(p)?floorFor(p)*(p.fund==='joint'?.65:1):0
  const trips=exposure?(p.cost*1.12+p.upkeep*365*openingTerms(p).years)/(exposure*365):0
  const fees=t.price*trips*fraction*(1-t.discount*.006)*clamp(1+(t.index-3)*.019,.93,1.13)
  const minimum=money(Math.max(0,(construction/life+upkeep)-fees))
  return {minimum,accepted:t.availability>=minimum,daily:money(upkeep),trips:Math.round(trips)}
}
function request(s,p,type,title,data){
  const m=submit(s,type,p.name+title,{project:p.id,...data},p.contract?.company||p.offer.company)
  p.motions.push(m.id)
  return m
}
export function negotiate(s,id,terms){
  const p=project(s,id)
  check(p?.status==='terms'&&p.offer&&!p.contract,'当前没有可谈判的报价')
  check(s.now<=p.offer.until,'本轮报价已失效，请重新招商')
  const t=termsFor(p,p.offer,terms)
  check(appraisal(p,t).accepted,cannotAgree)
  p.offer={...p.offer,...t}
  p.permit={operation:false,fee:false}
  const m=request(s,p,'operation','经营权',t)
  p.status='review'
  history(s,p,'经营条款提请审议，收费尚未授权。')
  return m
}
export function sign(s,p){
  const security=securityValue(p)
  p.contract={...p.offer,operation:true,feeApproved:!!p.permit.fee,signed:s.now,start:null,end:null,
    original:p.offer.price,settled:0,paidMaintenance:0,expectedMaintenance:0,lastYear:0,ended:false,breaches:0,
    security,escrow:security,consecutive:0,returned:0,penalty:0,awards:0,servicePaid:0,cityPenalty:0,
    cityPaidPenalty:0,cityDue:0,lateDays:0,unavailableDays:0,amendments:[],revision:1}
}
function setEnd(s,p){
  const c=p.contract
  c.end=endOfTerm(c.start,c.years)
  schedule(s,c.end,'handoff',{project:p.id,revision:c.revision},0)
}
export function commence(s,p){
  const c=p.contract
  Object.assign(c,{start:s.now,lastYear:calendar(s.now).year,basePrice:c.price})
  setEnd(s,p)
  history(s,p,'运营方交存保证金 '+c.security+' 元。设施可用时按日结算。')
}
export function priceLimits(s,c){
  const base=calendar(s.now).year===c.lastYear?c.basePrice:c.price
  return {base,min:money(base*(1-c.index/100)),max:money(base*(1+c.index/100))}
}
export function activeReview(s,p){
  return p.motions.map(i=>s.motions[i-1]).find(m=>m?.status==='queued'&&['amend','renegotiate','serviceBudget'].includes(m.type))
}
function ready(s,p){
  const c=p?.contract
  check(c?.operation&&open(p)&&!c.ended&&s.now<c.end,'没有生效中的经营合同')
  check(!p.purchase,'进入征收程序后暂停调价与重谈')
  check(!activeReview(s,p),'本项目已有合同议案')
  return c
}
export function adjustPrice(s,id,price){
  const p=project(s,id),c=ready(s,p)
  check(c.feeApproved,'没有有效收费授权')
  price=money(number(price,0,80,'拟议价格'))
  check(price!==c.price,'价格没有变化')
  const {base,min,max}=priceLimits(s,c)
  if(price<=max&&price>=min){
    c.basePrice=base;c.lastYear=calendar(s.now).year
    c.price=price
    invalidate(s)
    history(s,p,'依合同调价至 '+price.toFixed(2)+' 元。')
    return {immediate:true,price}
  }
  const t=termsFor(p,c,{price})
  check(appraisal(p,t).accepted,cannotAgree)
  const m=request(s,p,'renegotiate','重谈收费标准',{...t,old:c.price,revision:c.revision})
  history(s,p,'超出当年约定幅度，重谈期间维持原价。')
  return {immediate:false,motion:m.id}
}
export function amendContract(s,id,proposal){
  const p=project(s,id),c=ready(s,p)
  const t=termsFor(p,c,proposal)
  check(endOfTerm(c.start,t.years)>s.now+15*day,'经营期从原交付日起算，须留足审议时间')
  check(clauses.some(k=>t[k]!==c[k]),'条款没有变化')
  check(appraisal(p,t).accepted,cannotAgree)
  const operating=['years','maintenance','conditionMin','availability'].some(k=>t[k]!==c[k])
  const fees=['price','discount','index'].some(k=>t[k]!==c[k])
  const m=request(s,p,operating?'amend':'renegotiate',operating?'修订经营条款':'修订收费条款',
    {...t,old:c.price,revision:c.revision,needFee:fees})
  history(s,p,'双方就修约达成初步意向。全部授权通过前，原条款继续生效。')
  return m
}
export function amendmentVote(s,p,m){
  const c=p.contract,d=m.data
  if(!c||c.ended||!open(p)||p.purchase||d.revision!==undefined&&d.revision!==c.revision){
    m.status='expired';m.reason='原合同届满、进入征收程序或已发生变更';return
  }
  const related=[d.related,d.approvedFee].filter(Boolean).map(id=>s.motions[id-1])
  if(m.status!=='passed'){
    m.execution='stayed'
    for(const previous of related)previous.execution='stayed'
    history(s,p,'修约未获完整授权，原合同继续执行。')
    return
  }
  if(m.type==='amend'&&d.needFee){
    m.execution='conditional'
    const next=request(s,p,'renegotiate','修约收费权',{...d,related:m.id})
    m.next=next.id
    return
  }
  if(m.type!=='serviceBudget'&&d.availability>0&&(d.availability>c.availability||d.years>c.years)){
    m.execution='conditional'
    const next=request(s,p,'serviceBudget','修约服务拨款',{...d,amount:money(d.availability*365),related:d.related||m.id,approvedFee:d.related?m.id:null})
    m.next=next.id
    return
  }
  const terms=termsFor(p,c,d)
  if(endOfTerm(c.start,terms.years)<=s.now){m.status='expired';return}
  pushTail(c.amendments,{at:s.now,previous:termsOf(c),terms,motion:m.id},100)
  const newFee=terms.price!==c.price||terms.index!==c.index
  Object.assign(c,terms,{feeApproved:terms.price>0})
  if(newFee){c.basePrice=c.price;c.lastYear=calendar(s.now).year}
  c.revision++;setEnd(s,p)
  m.execution='effective'
  for(const previous of related)previous.execution='effective'
  invalidate(s)
  history(s,p,'完成全部审议，新合同生效。经营期从原交付日计算。')
  note(s,'合同',p.name+'修约通过。新的经营期为 '+c.years+' 年，单价 '+c.price+' 元。',1,{project:p.id})
}
function claim(s,p,value,reason){
  const c=p.contract,paid=money(Math.min(value,c.escrow))
  if(!paid)return 0
  c.escrow=money(c.escrow-paid);c.penalty=money(c.penalty+paid)
  revenue(s,paid,'合同赔偿',p.name+reason,{project:p.id})
  history(s,p,reason+'，从保证金中扣付 '+paid+' 元。')
  return paid
}
export function handback(s,p,rev,early=false){
  const c=p?.contract
  if(!c||c.ended||c.revision!==rev||(!early&&s.now<c.end))return
  const breach=early==='breach'
  collectRecourse(s,p,true)
  if(!early&&p.condition<c.conditionMin){
    const cost=money(p.cost*(c.conditionMin-p.condition)/100*.35)
    const paid=claim(s,p,cost,'未达移交标准')
    c.defect={condition:p.condition,cost,paid,shortfall:money(cost-paid)}
  }
  c.returned=c.escrow;c.escrow=0;c.ended=true;c.operation=false;c.feeApproved=false;c.end=s.now
  c.early=!!early
  if(breach)c.defaulted=true
  p.owner='市政府';p.operator='市政府';p.embargo=false
  const f=firm(s,p.firm)
  if(f?.service)f.publicEquity=1
  for(const id of p.motions){
    const m=s.motions[id-1]
    if(['amend','renegotiate','serviceBudget','takeover'].includes(m.type)&&m.status==='queued'){
      m.status='expired';m.revision++;m.reason='经营合同终止'
      for(const old of [m.data.related,m.data.approvedFee])if(old)s.motions[old-1].execution='stayed'
    }
  }
  const text=breach?'持续违约，按议案提前收回经营及收费授权。':early?'征收交地，原运营授权终止。':'经营期满，无偿移交市府，原收费授权失效。'
  history(s,p,text+'退还保证金 '+c.returned+' 元。')
  note(s,'合同',p.name+text,1,{project:p.id})
  mark(s,true);distribute(s)
}
export function repayOperator(s,entry,paid){
  if(!['合同服务款','合同迟延赔偿'].includes(entry.kind))return
  const c=project(s,entry.project).contract
  c.cityDue=money(c.cityDue-paid)
  if(entry.kind==='合同服务款')c.servicePaid=money(c.servicePaid+paid)
  else c.cityPaidPenalty=money(c.cityPaidPenalty+paid)
}
function balanceDay(s,p){
  const c=p.contract
  if(c.cityDue>0){
    c.lateDays++
    // Late charges apply only to principal. They never compound.
    const debt=sum(s.funds.claims,t=>t.kind==='合同服务款'&&t.project===p.id?t.left:0)
    const fee=money(debt*.0005)
    if(fee>0){
      addClaim(s,'合同迟延赔偿',fee,p.name+'迟延赔偿',{project:p.id})
      c.cityPenalty=money(c.cityPenalty+fee);c.cityDue=money(c.cityDue+fee)
    }
  }
  if(!p.on){c.unavailableDays++;return}
  if(!c.availability)return
  const paid=operatingPayment(s,c.availability,'合同服务款',p.name+'可用服务',{project:p.id},true)
  c.awards=money(c.awards+c.availability);c.servicePaid=money(c.servicePaid+paid)
  const short=money(c.availability-paid)
  if(!short)return
  addClaim(s,'合同服务款',short,p.name+'可用服务',{project:p.id})
  if(!c.cityDue)history(s,p,'市府未能按日支付服务款，逾期按欠款本金每日万分之五计赔。')
  c.cityDue=money(c.cityDue+short)
}
export function maintenanceRate(s,p){
  const c=p.contract
  balanceDay(s,p)
  collectRecourse(s,p)
  const dispatch=p.on&&p.type==='ferry'?nightCharge(s.policy.nightFerry??60):0
  const required=money((p.upkeep+dispatch)*c.maintenance/100)
  c.expectedMaintenance=money(c.expectedMaintenance+required)
  // A temporary shortfall is absorbed by the operator. Sustained losses
  // eventually cut actual work, degrading the same asset used for travel.
  const gap=c.expectedMaintenance-c.settled-c.servicePaid-c.cityPaidPenalty+(c.recourse?.cash||0)
  const underfunded=required>0&&s.now-c.start>365*day&&gap>p.cost*.025
  const rate=underfunded?.46:1
  if(underfunded){
    c.breaches++;c.consecutive++
    if(c.consecutive===1)note(s,'合同',p.name+'收入不足，运营方削减养护，进入履约审查。',1,{project:p.id})
    if(c.consecutive===60){
      claim(s,p,securityValue(p),'连续 60 天养护不足')
      c.disputeAt=s.now
      raise(s,'fiscal',20,p.name+'履约争议',{project:p.id})
      note(s,'合同',p.name+'出现持续违约。可重谈养护责任、服务款与收费。',2,{project:p.id})
    }
  }else if(c.consecutive){
    c.consecutive=0
    history(s,p,'运营商恢复足额养护，既有扣款不退还。')
  }
  c.paidMaintenance=money(c.paidMaintenance+required*rate)
  return rate
}
// Termination changes operating and charging rights only. It never demolishes
// a building or bypasses the separate approval for a new construction project.
export function requestTakeover(s,id,sponsor='规划者'){
  const p=project(s,id),info=takeoverInfo(s,p)
  check(info,'没有生效的经营合同')
  check(!info.blocked,info.blocked)
  check(!info.pending,'接管议案已提交')
  check(!activeReview(s,p),'本项目有尚未表决的合同议案')
  check(p.contract.end>s.now+32*day,'距离约定移交不足 32 天，应按期移交')
  const m=submit(s,'takeover',p.name+'违约接管',{project:p.id,revision:p.contract.revision,info},sponsor,31)
  p.motions.push(m.id)
  m.study='市府接管日常运营，解除原收费授权。通知后留足 30 日补救，表决时复核违约、欠款和合同状态。'
  m.autonomous=sponsor!=='规划者'
  return m
}
export function enforceDefaults(s){
  const d=s.council.departments.transport
  if(d.rank<2||s.now-(d.lastDefault||0)<30*day)return
  for(const p of s.projects){
    const c=p.contract
    if(!c?.operation||c.consecutive<270||c.end<=s.now+32*day||!c.recourse?.open)continue
    const info=takeoverInfo(s,p)
    if(!info||info.blocked||info.pending||activeReview(s,p))continue
    const last=p.motions.map(i=>s.motions[i-1]).findLast(m=>m.type==='takeover')
    if(last&&s.now-last.submitted<180*day)continue
    d.lastDefault=s.now
    requestTakeover(s,p.id,'交通局')
    break
  }
}
export function concludeDefault(s,m){
  const p=project(s,m.data.project),info=takeoverInfo(s,p)
  m.review=info
  if(m.status!=='passed')return
  if(!info||info.blocked||p.contract.revision!==m.data.revision){m.status='expired';return}
  handback(s,p,m.data.revision,'breach')
  p.contract.transferVote=m.id
  m.execution='effective'
}
export function ensureContracts(s){
  for(const p of s.projects){
    const c=p.contract
    if(!c||c.revision!=null)continue
    const old={...c}
    sign(s,p)
    Object.assign(p.contract,old,{availability:0,conditionMin:85,revision:1})
    const b=p.contract
    b.escrow=money(b.security-(b.penalty||0))
    if(b.ended){b.returned=b.escrow;b.escrow=0}
    else if(b.start!=null)schedule(s,Math.max(s.now,b.end),'handoff',{project:p.id,revision:b.revision},0)
  }
}
export function verifyContracts(s){
  for(const p of s.projects){
    const c=p.contract
    if(!c)continue
    termsFor(p,c)
    verifyRecourse(s,p)
    check(c.ended?!c.operation&&!c.feeApproved:c.operation&&(!c.price||c.feeApproved),'合同授权与收费记录不一致')
    check(c.escrow>=0&&c.returned>=0&&c.penalty>=0&&money(c.escrow+c.penalty+c.returned)===c.security,'合同保证金不平')
    check(c.cityDue>=0&&money(c.awards+c.cityPenalty-c.servicePaid-c.cityPaidPenalty)===c.cityDue,'合同付款账不平')
    check(c.cityDue===money(sum(s.funds.claims,t=>t.project===p.id&&['合同迟延赔偿','合同服务款'].includes(t.kind)?t.left:0)),'未付款与债权记录不一致')
    check(c.paidMaintenance<=c.expectedMaintenance&&c.settled>=0,'合同运营结算异常')
    if(!c.ended&&c.start!=null){
      check(c.end===endOfTerm(c.start,c.years)&&s.queue.some(e=>e.kind==='handoff'&&e.data.project===p.id&&e.data.revision===c.revision&&e.at===c.end),'经营期与移交日不一致')
    }
  }
}
