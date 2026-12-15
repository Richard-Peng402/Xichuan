import {wageCredit} from './pension.mjs'
// Local trade can carry 14-day supplier credit. Cash in transit, receivables
// for delivered invoices and the buyer's unfinished inventory are disjoint.
import {day,dayStart,check,project,firm,person,household,money,clamp,sum,note,pushTail} from './common.mjs'
import {revenue,operatingPayment,addClaim} from './finance.mjs'
import {familyEntry} from './housing.mjs'

export const creditBook=()=>({open:{},history:[],number:0,issued:0,settled:0,writtenOff:0})
export function registerBusiness(f){
  f.supplierCredit??={lent:0,owed:0,reserved:0,offered:0,late:0,lost:0,recovered:0}
}
export function ensureCredit(s){
  s.invoices??=creditBook()
  for(const f of s.firms)registerBusiness(f)
}
export function tradeTerms(s,seller,buyer,value){
  if(!seller||!buyer||value<1000||buyer.stressDays||buyer.unpaid||seller.stressDays||seller.cash<seller.wage*4)return 0
  const a=seller.supplierCredit,b=buyer.supplierCredit
  if(!a||!b||b.late||a.lost>seller.capital*.25)return 0
  const appetite=1-(s.market.credit?.pressure||0)*.65
  const allowance=Math.min(seller.capital*.23*appetite-a.offered-a.lent,buyer.capital*.16*appetite-b.reserved-b.owed)
  return money(Math.max(0,Math.min(allowance,value*(buyer.losses?.15:.4))))
}
export function reserveCredit(s,b,amount){
  b.credit=amount
  if(!amount)return
  const payer=firm(s,b.buyer).supplierCredit,lender=firm(s,b.seller).supplierCredit
  payer.reserved=money(payer.reserved+amount)
  lender.offered=money(lender.offered+amount)
}
function release(s,b){
  if(!b.credit)return
  const payer=firm(s,b.buyer).supplierCredit,lender=firm(s,b.seller).supplierCredit
  payer.reserved=money(payer.reserved-b.credit)
  lender.offered=money(lender.offered-b.credit)
}
export function settleDelivery(s,b,delivered){
  const amount=b.credit||0
  if(!amount)return
  release(s,b)
  if(!delivered)return
  const f=firm(s,b.buyer),g=firm(s,b.seller),book=s.invoices
  const id=++book.number
  book.open[id]={id,batch:b.id,at:s.now,due:dayStart(s.now)+15*day,buyer:f.id,seller:g.id,amount,left:amount,paid:0,lost:0,
    status:'open',assigned:!!g.estate}
  b.invoice=id
  book.issued=money(book.issued+amount)
  f.supplierCredit.owed=money(f.supplierCredit.owed+amount)
  g.supplierCredit.lent=money(g.supplierCredit.lent+amount)
}
function recordInvoice(s,r,buyer,supplier,available,close=false){
  const book=s.invoices,paid=money(Math.max(0,Math.min(available,r.left)))
  const lost=close?money(r.left-paid):0
  r.left=money(r.left-paid-lost)
  r.paid=money(r.paid+paid);r.lost=money(r.lost+lost)
  book.settled=money(book.settled+paid);book.writtenOff=money(book.writtenOff+lost)
  const a=supplier.supplierCredit,b=buyer.supplierCredit
  b.owed=money(b.owed-paid-lost);a.lent=money(a.lent-paid-lost)
  if(available>0&&paid){
    if(!close)buyer.cash=money(buyer.cash-paid)
    if(r.assigned||supplier.estate){
      if(supplier.estate)supplier.estate.factorReceived=money(supplier.estate.factorReceived+paid)
    }else{
      supplier.cash=money(supplier.cash+paid)
      a.recovered=money(a.recovered+paid)
    }
  }
  if(lost>0){
    if(!r.assigned&&!supplier.estate){
      a.lost=money(a.lost+lost);supplier.month.cost=money(supplier.month.cost+lost)
      pushTail(supplier.decisions,{at:s.now,text:buyer.name+'清算，已交付的货款损失 '+lost+' 元。'})
    }
    r.status='loss'
  }else r.status=r.left?'late':'paid'
  if(!r.left){
    r.end=s.now
    delete book.open[r.id]
    pushTail(book.history,r,360)
  }
  return paid
}
export function creditDay(s){
  for(const f of s.firms)f.supplierCredit.late=0
  for(const r of Object.values(s.invoices.open)){
    if(s.now<r.due)continue
    const f=firm(s,r.buyer),g=firm(s,r.seller)
    const cash=Math.max(0,f.cash-f.unpaid)
    const first=r.status!=='late'
    recordInvoice(s,r,f,g,cash)
    if(r.left){
      f.supplierCredit.late=money(f.supplierCredit.late+r.left)
      if(first){
        pushTail(f.decisions,{at:s.now,text:'未及时付清'+g.name+'第 '+r.id+' 笔赊销款，暂停新增赊购。'})
        pushTail(g.decisions,{at:s.now,text:f.name+'拖欠货款 '+r.left+' 元。'})
      }
    }
  }
}
export function receiveWage(s,a,paid,f,reason){
  if(!paid)return
  wageCredit(s,a,paid)
  const h=household(s,a.family),tax=money(paid*s.policy.incomeTax/100)
  familyEntry(s,h,paid,f.name+' '+reason,{person:a.id,firm:f.id})
  familyEntry(s,h,-tax,'工资税',{person:a.id})
  revenue(s,tax,'工资税',a.name,{person:a.id,firm:f.id})
}
export function guaranteeLoss(debt,recovered,share){
  return money(Math.max(0,debt-recovered)*clamp(share,0,1))
}
function wages(s,f,e){
  const owed=Object.entries(f.dueWages)
  const due=money(sum(owed,([,amount])=>amount))
  const ratio=due?clamp(e.remaining/due,0,1):1
  let pot=money(Math.min(e.remaining,due))
  for(const [i,[id,claim]] of owed.entries()){
    const a=person(s,+id)
    const paid=money(Math.min(claim,pot,i===owed.length-1?pot:money(ratio*claim)))
    pot=money(pot-paid)
    const lost=money(claim-paid)
    e.remaining=money(e.remaining-paid);e.wages=money(e.wages+paid);e.wageLoss=money(e.wageLoss+lost)
    a.payDue=money(Math.max(0,a.payDue-claim))
    a.wageLoss=money((a.wageLoss||0)+lost)
    receiveWage(s,a,paid,f,'清算补发工资')
    const text=f.name+'清算，追偿工资 '+paid+' 元'+(lost?'，余款 '+lost+' 元未能收回':'')+'。'
    pushTail(a.life,{at:s.now,text},28);pushTail(household(s,a.family).discussion,{at:s.now,text},26)
    if(lost)a.happiness=clamp(a.happiness-12,0,100)
  }
  f.dueWages={};f.unpaid=0
}
function accountLoans(s,f,e){
  const bills=f.loans.filter(l=>l.principal>0).sort((a,b)=>Number(!!b.collateral)-Number(!!a.collateral)||a.at-b.at)
  for(const l of bills){
    const principal=l.principal
    const recovered=money(Math.min(principal,e.remaining))
    e.remaining=money(e.remaining-recovered)
    e.loanPaid=money(e.loanPaid+recovered)
    if(l.kind==='municipal'){
      if(recovered)revenue(s,recovered,'贷款回收',f.name+' 清算回收',{firm:f.id})
      e.publicLoanLoss=money(e.publicLoanLoss+principal-recovered)
    }
    if(l.kind==='guarantee'){
      const loss=guaranteeLoss(principal,recovered,l.share)
      const paid=operatingPayment(s,loss,'担保代偿',f.name+' 担保损失',{firm:f.id},true)
      addClaim(s,'担保代偿',money(loss-paid),f.name+' 担保欠款',{firm:f.id,guarantee:l.guarantee})
      const g=s.funds.guarantees[l.guarantee-1]
      if(g)Object.assign(g,{end:s.now,loss,recovered,paid,unpaid:money(loss-paid),principal})
      e.guarantee=money(e.guarantee+loss)
    }
    l.loss=money(principal-recovered);l.recovered=recovered;l.principal=0;l.settled=s.now
    l.interestLoss=l.dueInterest||0;l.dueInterest=l.duePrincipal=l.unpaid=0
  }
}
export function windUp(s,f){
  check(!f.estate,'企业已完成清算')
  const p=project(s,f.project),c=f.supplierCredit
  const inventory=money(sum(Object.entries(f.stock),([g,v])=>v*s.market.prices[g]*.31))
  const equipment=money(p.cost*(f.lease?.012:.032))
  // The receiver sells outstanding claims and possible refunds. Later cash
  // from these rights belongs to the outside purchaser, never to a new tenant.
  const refunds=money(sum(Object.values(s.logistics.cargo),b=>b.buyer===f.id?b.value-(b.credit||0):0))
  const invoices=money(c.lent+f.receivable+refunds)
  const assigned=money(invoices*.42)
  for(const r of Object.values(s.invoices.open))if(r.seller===f.id)r.assigned=true
  const available=money(Math.max(0,f.cash+inventory+equipment+assigned))
  const e=f.estate={at:s.now,inventory,equipment,invoices,assigned,factorReceived:0,available,remaining:available,
    wages:0,wageLoss:0,loanPaid:0,publicLoanLoss:0,guarantee:0,supplierPaid:0,supplierLoss:0,capital:f.capital}
  wages(s,f,e)
  accountLoans(s,f,e)
  const claims=Object.values(s.invoices.open).filter(r=>r.buyer===f.id)
  const total=sum(claims,r=>r.left)
  const ratio=total?clamp(e.remaining/total,0,1):0
  for(const [i,r] of claims.entries()){
    const pot=Math.min(e.remaining,i===claims.length-1?e.remaining:money(ratio*r.left))
    const paid=recordInvoice(s,r,f,firm(s,r.seller),pot,true)
    e.remaining=money(e.remaining-paid);e.supplierPaid=money(e.supplierPaid+paid)
    e.supplierLoss=money(e.supplierLoss+r.lost)
  }
  c.late=0
  e.publicRecovery=money(e.remaining*f.publicEquity)
  e.publicStakeLoss=money(Math.max(0,f.capital*f.publicEquity-e.publicRecovery))
  if(e.publicRecovery)revenue(s,e.publicRecovery,'清算分配',f.name+' 股权残值',{firm:f.id})
  pushTail(f.decisions,{at:s.now,text:'清算财产 '+e.available+' 元。欠薪优先清偿，贷款回收 '+e.loanPaid+' 元，供应商损失 '+e.supplierLoss+' 元。'})
  f.cash=0;f.stock={}
  return e
}
export function guaranteedPayment(s,c,paid){
  if(!c.guarantee)return
  const g=s.funds.guarantees[c.guarantee-1]
  g.paid=money(g.paid+paid);g.unpaid=money(g.unpaid-paid)
}
export function verifyCredit(s){
  const b=s.invoices
  const all=Object.values(b.open)
  const lent=new Map(),owed=new Map(),offered=new Map(),reserved=new Map()
  function add(a,k,v){a.set(k,money((a.get(k)||0)+v))}
  for(const r of all){
    check(r.left>0&&money(r.left+r.paid+r.lost)===r.amount,'在账发票余额异常')
    add(lent,r.seller,r.left);add(owed,r.buyer,r.left)
  }
  check(money(b.issued-b.settled-b.writtenOff)===money(sum(all,r=>r.left)),'应收账款与已结发票不平')
  for(const t of Object.values(s.logistics.cargo)){
    if(!t.credit)continue
    check(t.credit>=0&&t.credit<=t.value&&t.buyer&&t.seller,'在途账期无效')
    add(offered,t.seller,t.credit);add(reserved,t.buyer,t.credit)
  }
  for(const f of s.firms){
    const c=f.supplierCredit,e=f.estate
    if(!c)continue
    for(const [k,values] of Object.entries({lent,owed,reserved,offered})){
      check(c[k]===(values.get(f.id)||0),'企业往来账不平 '+f.id+' '+k)
    }
    if(e)check(money(e.wages+e.loanPaid+e.supplierPaid+e.remaining)===e.available,'清算财产分配不平')
    check(money(sum(Object.values(f.dueWages)))===f.unpaid,'员工欠薪合计不平')
  }
  for(const g of s.funds.guarantees){
    if(g.paid!=null)check(money(g.paid+g.unpaid)===g.loss,'市府担保代偿记录不平')
  }
}
