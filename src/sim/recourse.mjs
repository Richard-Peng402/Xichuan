// The operator's concession is ring-fenced. The city pays a repair crew
// up front, then receives only the assigned part of actual future receipts.
// No cash is created when a claim is assessed, or when an asset returns.
import {check,day,money,note,number,sum,project} from './common.mjs'
import {revenue,nightCharge,available} from './finance.mjs'

const gross=c=>money(c.settled+c.servicePaid)
const collectible=.3
export function repairClaim(p,paid){
  const c=p?.contract
  if(!c?.operation||c.breaches<60||c.ended)return 0
  // Past guarantee deductions already compensated part of the shortfall.
  const uncovered=money(c.expectedMaintenance-c.paidMaintenance-c.penalty-(c.recourse?.billed||0))
  return money(Math.max(0,Math.min(paid*c.maintenance/100,uncovered)))
}
export function recordClaim(s,p,w){
  if(w.type!=='repair')return
  const amount=repairClaim(p,w.paid)
  if(!amount)return
  const c=p.contract
  const book=c.recourse??={billed:0,cash:0,open:0,lost:0,base:gross(c),list:[]}
  collectRecourse(s,p)
  book.billed=money(book.billed+amount)
  book.open=money(book.open+amount)
  book.list.push({at:s.now,order:w.id,amount,paid:0})
  w.claim=amount
  const m=s.motions[w.motion-1]
  m.recourse=amount
  note(s,'合同',p.name+'代修追偿 '+amount+' 元，按后续实收款的 30% 抵扣。',1,{motion:w.motion,project:p.id})
}
export function collectRecourse(s,p,final=false){
  const c=p.contract,b=c?.recourse
  if(!b)return
  const receipts=gross(c),net=money(receipts-b.base)
  b.base=receipts
  let amount=money(Math.min(b.open,Math.max(0,net)*collectible))
  if(amount){
    b.cash=money(b.cash+amount)
    b.open=money(b.open-amount)
    revenue(s,amount,'代修追偿',p.name+'运营收入抵扣',{project:p.id})
    for(const a of b.list){
      const part=money(Math.min(amount,a.amount-a.paid))
      if(!part)continue
      a.paid=money(a.paid+part)
      amount=money(amount-part)
      if(a.paid===a.amount)a.settled=s.now
      if(!amount)break
    }
    if(!b.open)note(s,'合同',p.name+'代修款已收齐，停止扣收。',0,{project:p.id})
  }
  if(final){
    b.lost=b.open;b.open=0;b.closed=s.now
    if(b.lost)note(s,'合同',p.name+'原合同终止。经营收入不足，未收回的 '+b.lost+' 元作为代修损失结案。',1,{project:p.id})
  }
}

export function takeoverInfo(s,p){
  const c=p?.contract
  if(!c?.operation||c.ended||c.start==null)return null
  const current=p.motions.map(i=>s.motions[i-1]).find(m=>m?.status==='queued'&&m.type==='takeover')
  const obligation=(p.upkeep+(p.type==='ferry'?nightCharge(s.policy.nightFerry):0))*c.maintenance/100
  const cost=money(obligation-c.availability)
  const blocked=p.status!=='open'||p.purchase?'正在交地或已退出运营':
    c.cityDue>0?'市府须先结清拖欠的合同款':
    c.consecutive<180?'连续养护不足满 180 日方可提请接管':
    c.end<=s.now?'已到约定移交日':''
  return {blocked,pending:current?.id||0,consecutive:c.consecutive,cost,open:c.recourse?.open||0,
    repaired:c.recourse?.billed||0,penalty:c.penalty,price:c.price,at:s.now}
}
export function takeoverScores(s,d){
  const p=project(s,d.project)
  const info=takeoverInfo(s,p)
  const block=info?.blocked||(!info?'原授权已经终止':p.contract.revision!==d.revision?'经营合同已经变更':'')
  const labels=['服务连续性','经营稳定性','长期养护支出','公共交通可达性']
  if(block)return {scores:[0,0,0,0],block,labels}
  const history=Math.min(12,(info.consecutive-180)/40)
  const risk=info.cost>0?Math.min(38,info.cost*90/Math.max(1,available(s).cash)*45)+(s.funds.crisis?14:0):0
  const worn=p.broken?20:p.condition<45?9:0
  const outlay=info.repaired?9:0
  return {scores:[59+history+worn+outlay-risk,43+history+worn+outlay-risk,
    49+history+outlay-risk*1.35,58+history+worn+outlay-risk],labels,block}
}
export function verifyRecourse(s,p){
  const c=p.contract,b=c.recourse
  if(!b)return
  for(const key of ['billed','cash','open','lost','base'])number(b[key],0,1e13,'代修结算')
  check(money(b.cash+b.open+b.lost)===b.billed&&money(sum(b.list,i=>i.amount))===b.billed&&
    money(sum(b.list,i=>i.paid))===b.cash&&b.base<=gross(c)&&b.cash<=gross(c),'代修追偿与实收不符')
  check(c.ended?b.open===0&&b.closed===c.end:!b.lost&&!b.closed,'合同结束与代修清算不符')
  const used=new Set()
  for(const r of b.list){
    const w=s.services.work[r.order-1]
    check(!used.has(r.order)&&w?.type==='repair'&&w.state==='done'&&w.project===p.id&&w.claim===r.amount&&
      w.paid>=r.amount&&r.paid>=0&&r.paid<=r.amount&&w.end===r.at&&s.motions[w.motion-1]?.recourse===r.amount,'代修凭证与工单不符')
    used.add(r.order)
  }
}
