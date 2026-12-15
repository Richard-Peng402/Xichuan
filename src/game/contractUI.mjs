import {takeoverInfo} from '../sim/recourse.mjs'
import {day,money,project} from '../sim/common.mjs'
import {canCharge,openingTerms,securityValue,termsFor,appraisal,endOfTerm,priceLimits,activeReview} from '../sim/concessions.mjs'
import {n,pp,exact,moneyText,stamp,short,tag,btn,link,actions,hint,head,tabs,kv,row,field,input,stats,disabled,timeline} from './ui.mjs'

export function readTerms(fieldNumber){
  const values={}
  for(const k of ['years','price','discount','index','maintenance','availability','conditionMin']){
    if(document.getElementById(k))values[k]=fieldNumber(k)
  }
  return values
}
export function pricing(s,p,t){
  const r=appraisal(p,t)
  return stats(['通勤单价',exact(money(t.price*(1-t.discount/100)))],['企业日养护',exact(r.daily)],['年服务款',moneyText(t.availability*365)])+
    hint((r.accepted?'运营商愿意签约。':'运营商未接受。按现有其他条款，每日服务款至少需要 '+exact(r.minimum)+'。')+
      (p.contract?' 原交付日起算，预计 '+stamp(endOfTerm(p.contract.start,t.years))+' 移交。':'')+' 年款按 365 天可用估算。',r.accepted?'':'warn')
}
function form(s,p,source){
  const c={...openingTerms(p),...source}
  return field('经营期（5 至 50 年）',input('years',c.years,5,50))+
    (canCharge(p)?field('单次收费（元）',input('price',c.price,0,80,.01))+field('通勤优惠（%）',input('discount',c.discount,0,65))+
      field('年内调价上限（±%）',input('index',c.index,0,10)):'')+
    field('企业养护份额（%）',input('maintenance',c.maintenance,0,100))+
    field('市府每日服务款（元）',input('availability',c.availability,0,100000,.01))+
    field('移交最低完好率（%）',input('conditionMin',c.conditionMin,60,100))+
    '<div id="pricing" aria-live="polite">'+pricing(s,p,c)+'</div>'
}
export function terms(s,p){
  const c=p.offer
  return head('待议经营条款')+kv(['投资方',c.company],['履约保证金',exact(securityValue(p))],['报价截止',stamp(c.until)])+
    form(s,p,c)+hint('市府仅在设施可用时按日支付服务款。经营、收费、服务拨款分别审议，公私合资另议建设拨款。')+
    actions(btn('terms:'+p.id,'确认条款并送审','meeting','primary',disabled(c.until<s.now)),btn('refinance','更换出资方式'))+
    (c.until<s.now?hint('报价已失效，可更换出资方式或再次招商。','warn'):'')
}
export function permit(s,p){
  const c=p.contract
  if(!c)return ''
  return head('经营合同',tag(c.ended?'已终止':c.start?'履约中':'等待交付'))+
    row('go:contract:'+p.id,c.company,c.years+' 年 · '+(c.feeApproved?'单价 '+exact(c.price):'无收费权')+' · 养护 '+pp(c.maintenance),'结算与条款','finance')+
    (c.cityDue?hint('市府尚欠 '+exact(c.cityDue)+'，含逾期赔偿。','warn'):'')+
    (c.consecutive&&!c.ended?hint('养护连续 '+c.consecutive+' 天未达标。','warn'):'')+
    (c.recourse?link('go:contract:'+p.id+':recourse',c.recourse.open?'待追偿 '+exact(c.recourse.open):'查看代修结算','finance'):'')
}
function details(s,p,c){
  const cost=money(c.settled+c.servicePaid+c.cityPaidPenalty-c.paidMaintenance-c.penalty-(c.recourse?.cash||0))
  return stats(['累计票款分成',moneyText(c.settled)],['累计服务款',moneyText(c.servicePaid)],['运营净收支',moneyText(cost),cost<0?'bad':'good'])+
    hint('运营净收支计入养护、追偿和双向赔偿。初始建设投资另列。')+
    kv(['经营者',c.company],['企业建设投入',exact(p.finance.privateSpent)],['签署日',stamp(c.signed)],
      ['运营起点',c.start?stamp(c.start):'待交付'],['移交日期',c.end?stamp(c.end):'交付后 '+c.years+' 年'],
      ['经营 / 收费授权',(c.operation?'有效':'终止')+' / '+(c.feeApproved?'有效':'无')],
      c.feeApproved&&['单价 / 通勤',exact(c.price)+' / '+exact(money(c.price*(1-c.discount/100)))],
      ['企业养护份额',pp(c.maintenance)],['移交最低完好率',pp(c.conditionMin)],['每日可用服务款',exact(c.availability)])+
    head('履约与结算')+kv(['累计已养护 / 应养护',exact(c.paidMaintenance)+' / '+exact(c.expectedMaintenance)],
      ['养护不足日数',n(c.breaches)+' 天'],['设施不可用',n(c.unavailableDays)+' 天'],
      ['履约保证金余额',exact(c.escrow)],['累计扣款',exact(c.penalty)],c.ended&&['已退还保证金',exact(c.returned)],
      c.defect&&['移交缺陷待修',exact(c.defect.shortfall)],['市府累计应付服务款',exact(c.awards)],
      ['未清市府款项',exact(c.cityDue),c.cityDue?'bad':''],['累计迟延赔偿 / 已付',exact(c.cityPenalty)+' / '+exact(c.cityPaidPenalty)])+
    hint('市府逾期按未付本金每日万分之五计赔。运营商连续 60 天未足额养护，或移交时出现缺陷，按合同从保证金中扣款。')+
    link('go:ledger:'+p.id,'查看市府关联流水','finance')+
    head('合同变更')+timeline(c.amendments.map(a=>({at:a.at,text:'议案 #'+a.motion+' 通过。期限 '+a.terms.years+' 年，养护 '+a.terms.maintenance+'%，单价 '+exact(a.terms.price)+'。'})))
}
function remedy(s,p,c,info){
  const b=c.recourse
  let body=head('市府代修',tag(c.defaulted?'已接管':c.ended?'已结案':'履约中'))+
    stats(['应追偿',moneyText(b?.billed||0)],['实收',moneyText(b?.cash||0)],[c.ended?'未追回':'待收',moneyText(b?.lost||b?.open||0)])+
    hint('市府先支付维修费。运营方未足额养护累计达到 60 日时，按合同份额和未履行金额中较低者追偿。保证金赔偿与此前已计金额会先扣除。')+
    hint('只从之后实收的票款分成与服务款中扣收 30%，按工单先后结清。移交时核销未追回部分。应追偿金额不计入可花的预算。')
  if(info){
    body+=head('持续违约',tag('连续 '+c.consecutive+' 日'))+
      kv(['市府拖欠',exact(c.cityDue)],['已扣保证金',exact(c.penalty)],['接管后每日责任变化',(info.cost>0?'+':'')+exact(info.cost)])+
      hint('满 180 日后可以提请议会终止授权。提前通知后至少留 30 日补救。接管仅更换运营与收费安排。日成本按新增养护义务减原服务款估算，客流和收费另计。')
    if(info.pending)body+=link('go:motion:'+info.pending,'接管案正在审议','vote')
    else if(info.blocked)body+=hint(info.blocked+'。')
    else if(c.end<=s.now+32*day)body+=hint('已接近约定移交日。')
    else if(activeReview(s,p))body+=hint('等待在审的合同议案表决。')
  }
  if(c.transferVote)body+=link('go:motion:'+c.transferVote,'违约接管表决记录','vote')
  if(b)body+=head('工单结算',tag(b.list.length+' 笔'))+b.list.slice().reverse().map(r=>{
    const w=s.services.work[r.order-1]
    return row('go:motion:'+w.motion,stamp(r.at)+' · '+(w.target?'抢修':'大修'),'追回 '+exact(r.paid)+' / '+exact(r.amount),r.settled?'已结清':c.ended?'已结案':'追偿中','finance')
  }).join('')
  return body+link('go:ledger:'+p.id,'市府关联流水','finance')
}
export function contractPanel(s,u){
  const p=project(s,+u.id),c=p?.contract
  if(!c)return ['经营合同','meeting',hint('尚未签署合同。')]
  const tab=u.tab||'book',review=activeReview(s,p)
  const editable=c.operation&&c.start!=null&&!p.purchase
  const info=takeoverInfo(s,p)
  const opts={book:'履约',...(c.recourse||c.breaches||c.defaulted?{recourse:'代修'}:{}),...(editable&&c.feeApproved?{price:'调价'}:{}),...(editable?{terms:'重谈'}:{})}
  let body=head(p.name,tag(c.ended?'已终止':c.start?'运营中':'已签约'))+tabs(tab,opts)
  if(review)body+=row('go:motion:'+review.id,review.title,'完成全部授权前维持原合同',short(review.due),'vote')
  let foot=''
  if(tab==='recourse'){
    body+=remedy(s,p,c,info)
    if(info&&!info.blocked&&!info.pending&&!review&&c.end>s.now+32*day)foot=actions(btn('takeover:'+p.id,'提请接管审议','vote','primary'))
  }else if(!editable||tab==='book'||review)body+=details(s,p,c)
  else if(tab==='price'&&c.feeApproved){
    const l=priceLimits(s,c)
    body+=stats(['现价',exact(c.price)],['年内基准',exact(l.base)],['年内幅度','±'+pp(c.index)])+
      kv(['无需重审区间',exact(l.min)+' 至 '+exact(l.max)],['通勤优惠',pp(c.discount)])+
      field('拟调单价（元）',input('newPrice',c.price,0,80,.01))+
      hint('在区间内可依约调价，不能叠加涨幅。超出区间须重新审议，审批完成前按原价收费。')
    foot=actions(btn('price:'+p.id,'申请调价','meeting','primary'))
  }else{
    body+=hint('从交付日起计算总经营期。经营与收费同时改变时，两项都通过后才生效。')+
      form(s,p,c)+hint('企业增加养护份额可能要求更多服务款。市府承担剩余的养护责任。')
    foot=actions(btn('amend:'+p.id,'提交修约方案','vote','primary'))
  }
  return ['经营合同','meeting',body,foot||actions(btn('go:project:'+p.id,'返回工程','build'))]
}
