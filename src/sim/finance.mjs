import {backgrounds,catalog,funding} from './defs.mjs'
import {calendar,check,clamp,day,money,note,pushTail,sum} from './common.mjs'

export const accountNames={capital:'建设专户',cash:'一般预算',reserve:'应急储备',escrow:'项目贷款'}
export function accounts(background){
  const {capital,cash,reserve}=backgrounds[background]
  return {capital,cash,reserve,escrow:0,holdCapital:0,holdCash:0,holdLoan:0,base:capital+cash+reserve,
    debts:[],guarantees:[],claims:[],ledger:[],months:[],totalIn:0,totalOut:0,otherArrears:0,
    crisis:false,missed:0,settled:0,coverage:1,lastShort:0}
}
export function available(s){
  const f=s.funds
  const capital=money(f.capital-f.holdCapital),cash=money(f.cash-f.holdCash-(f.holdSocial||0))
  return {capital,cash,reserve:f.reserve,total:money(capital+cash),held:money(f.holdCapital+f.holdCash+f.holdLoan+(f.holdSocial||0))}
}
export function monthBalance(s){
  const c=calendar(s.now),months=s.funds.months
  let m=months[months.length-1]
  if(!m||m.at!==c.start){
    m=pushTail(months,{at:c.start,income:0,expense:0,investment:0,loan:0,by:{},tax:0},120)
  }
  return m
}
// Keep appropriations separate from spending. A reservation is not an expense.
function post(s,account,delta,kind,text,refs={}){
  const f=s.funds
  delta=money(delta)
  if(!delta)return
  check(Number.isFinite(delta)&&Object.hasOwn(accountNames,account),'收支账户无效')
  check(money(f[account]+delta)>=0,accountNames[account]+'余额不足')
  f[account]=money(f[account]+delta)
  if(account==='capital')check(f.capital>=f.holdCapital,'建设拨款已被其他项目占用')
  if(account==='cash')check(f.cash>=money(f.holdCash+(f.holdSocial||0)),'一般预算已被其他项目占用')
  const m=monthBalance(s)
  if(delta>0)f.totalIn=money(f.totalIn+delta)
  else f.totalOut=money(f.totalOut-delta)
  m.by[kind]=money((m.by[kind]||0)+delta)
  if(kind==='工程建设')m.investment=money(m.investment-delta)
  else if(kind==='建设贷款')m.loan=money(m.loan+delta)
  else if(kind!=='内部调拨'){
    if(kind==='专项拨款')m.grant=money((m.grant||0)+delta)
    else if(delta>0)m.income=money(m.income+delta)
    else m.expense=money(m.expense-delta)
    if(kind.endsWith('税'))m.tax=money(m.tax+delta)
  }
  const item=pushTail(f.ledger,{id:++s.seq,at:s.now,account,delta,kind,text,balance:f[account],...refs},1500)
  // A busy turnstile must not evict the evidence of a construction vote.
  // Retain per-asset totals and its last capital transactions independently.
  const p=s.projects[refs.project-1]
  if(p){
    const book=p.book??={by:{},records:[],income:0,outlay:0}
    book.by[kind]=money((book.by[kind]||0)+delta)
    if(delta>0)book.income=money(book.income+delta)
    else book.outlay=money(book.outlay-delta)
    if(refs.motion||refs.land||['工程建设','建设贷款','合同赔偿','合同迟延赔偿'].includes(kind))pushTail(book.records,item,240)
  }
}
export function revenue(s,amount,kind,text,refs={}){
  check(amount>=0,'收入不得为负')
  post(s,'cash',amount,kind,text,refs)
}
export function grant(s,amount,text){
  check(amount>0,'拨款须大于零')
  post(s,'capital',amount,'专项拨款',text)
}
export function operatingPayment(s,amount,kind,text,refs={},useReserve=false){
  check(Number.isFinite(amount)&&amount>=0,'支付金额无效')
  const a=available(s),paid=money(Math.min(amount,a.cash+(useReserve?a.reserve:0)))
  const first=Math.min(a.cash,paid)
  post(s,'cash',-first,kind,text,refs)
  if(paid>first)post(s,'reserve',first-paid,kind,text,refs)
  return paid
}
// Move only the portion of a voted programme released by its administrator.
export function depositReserve(s,amount,refs){
  check(amount>0&&amount<=available(s).cash,'转入储备的预算不足')
  post(s,'cash',-amount,'内部调拨','年度预算转入应急储备',refs)
  post(s,'reserve',amount,'内部调拨','年度预算补足储备',refs)
}
export function releaseReserve(s,amount,refs={}){
  check(amount>0&&s.funds.reserve>=amount,'应急储备不足')
  post(s,'reserve',-amount,'内部调拨','应急储备转一般预算',refs)
  post(s,'cash',amount,'内部调拨','转入应急储备金',refs)
}
export function principal(s){return money(sum(s.funds.debts,d=>d.principal))}
export function loanCapacity(s){
  const annual=12*sum(s.funds.months.slice(-12),m=>m.income)/Math.max(1,Math.min(12,s.funds.months.length))
  const base=backgrounds[s.background].capital*.37
  return Math.max(0,Math.floor((Math.max(base,annual*3.4)-principal(s)-s.funds.holdLoan)/1000)*1000)
}
export function fundingPlan(s,p,mode,loan=0){
  check(Object.hasOwn(funding,mode),'投资方式无效')
  const share=funding[mode].share,publicCost=money(p.cost*share),privateCost=money(p.cost-publicCost)
  const longTerm=p.type==='bridge'||p.type==='avenue'||(p.days>=36&&p.type!=='zone')
  check(Number.isSafeInteger(loan)&&loan>=0,'建设贷款无效')
  if(loan){
    check(longTerm&&publicCost>0,'只能为长期建设的公共出资部分申请专项贷款')
    check(Number.isSafeInteger(loan)&&loan>=0&&loan<=publicCost,'贷款不得超过公共建设款')
  }
  const a=available(s),own=money(publicCost-loan)
  const capital=Math.min(a.capital,own),cash=money(own-capital)
  let reason=''
  if(loan>loanCapacity(s))reason='超过建设信用额度'
  else if(cash>a.cash)reason='可用建设款不足'
  else if(s.funds.crisis&&loan)reason='财政违约期间无法获得新增贷款'
  return {share,publicCost,privateCost,loan,capital,cash,ok:!reason,reason,longTerm,rate:money(3.2+s.market.interest*.25)}
}
export function reserveWorks(s,p){
  const f=s.funds,b=fundingPlan(s,p,p.fund,p.loan)
  check(b.ok,b.reason)
  check(!p.finance,'已保留该项目建设款')
  f.holdCapital=money(f.holdCapital+b.capital)
  f.holdCash=money(f.holdCash+b.cash)
  f.holdLoan=money(f.holdLoan+b.loan)
  p.finance={...b,leftCapital:b.capital,leftCash:b.cash,leftLoan:b.loan,spent:0,privateSpent:0,drawn:0}
}
export function releaseWorks(s,p){
  const b=p.finance
  if(!b)return
  const f=s.funds
  f.holdCapital=money(f.holdCapital-b.leftCapital)
  f.holdCash=money(f.holdCash-b.leftCash)
  f.holdLoan=money(f.holdLoan-b.leftLoan)
  b.leftCapital=b.leftCash=b.leftLoan=0
  if(!b.spent&&!b.privateSpent)p.finance=null
}
function drawLoan(s,p,amount){
  const b=p.finance,f=s.funds
  let d=f.debts.find(d=>d.project===p.id)
  if(!d){
    d={project:p.id,rate:b.rate,principal:0,drawn:0,paid:0,unpaidInterest:0,due:0,term:240,next:calendar(s.now).end}
    f.debts.push(d)
  }
  d.principal=money(d.principal+amount);d.drawn=money(d.drawn+amount)
  b.drawn=money(b.drawn+amount)
  f.holdLoan=money(f.holdLoan-amount);b.leftLoan=money(b.leftLoan-amount)
  post(s,'escrow',amount,'建设贷款',p.name+' 专款到账',{project:p.id})
  post(s,'escrow',-amount,'工程建设',p.name+' 专款支付承建方',{project:p.id})
}
export function payWorks(s,p,ratio){
  const b=p.finance,f=s.funds
  check(!!b&&p.status==='building'&&ratio>=0&&ratio<=1,'工程尚未获准支付')
  const goal=money(b.publicCost*ratio)
  let due=money(goal-b.spent)
  check(due>=0&&goal<=b.publicCost,'工程进度款无效')
  const capital=Math.min(b.leftCapital,due)
  f.holdCapital=money(f.holdCapital-capital);b.leftCapital=money(b.leftCapital-capital)
  post(s,'capital',-capital,'工程建设',p.name+' 进度款',{project:p.id})
  due=money(due-capital)
  const cash=Math.min(b.leftCash,due)
  f.holdCash=money(f.holdCash-cash);b.leftCash=money(b.leftCash-cash)
  post(s,'cash',-cash,'工程建设',p.name+' 配套款',{project:p.id})
  due=money(due-cash)
  check(due<=b.leftLoan,'专项借款超额')
  if(due)drawLoan(s,p,due)
  b.spent=goal
  b.privateSpent=money(b.privateCost*ratio)
}
export function debtService(s){
  for(const d of s.funds.debts){
    if(d.next>s.now||d.principal<=0)continue
    d.unpaidInterest=money(d.unpaidInterest+d.principal*d.rate/1200)
    d.due=Math.min(d.principal,money(d.due+d.drawn/d.term))
    const bill=money(d.unpaidInterest+d.due)
    const paid=operatingPayment(s,bill,'偿债','专项建设贷款本息',{project:d.project},true)
    const interest=Math.min(d.unpaidInterest,paid),repaid=money(paid-interest)
    d.unpaidInterest=money(d.unpaidInterest-interest);d.due=money(d.due-repaid)
    d.principal=money(d.principal-repaid);d.paid=money(d.paid+paid)
    d.next=calendar(s.now).end
    if(paid<bill)note(s,'财政','专项贷款未足额偿还，新增举债面临信用限制。',2,{project:d.project})
  }
}
export function addClaim(s,kind,amount,text,refs={}){
  if(amount<=0)return
  const c=s.funds.claims.find(c=>c.kind===kind&&c.text===text&&c.guarantee===refs.guarantee&&c.project===refs.project&&c.person===refs.person&&c.firm===refs.firm&&c.left>0)
  if(c){c.left=money(c.left+amount);c.original=money(c.original+amount);return}
  s.funds.claims.push({at:s.now,kind,original:money(amount),left:money(amount),text,...refs})
}
export function settleClaims(s,onPayment){
  const f=s.funds
  for(const c of f.claims){
    if(!c.left)continue
    const paid=operatingPayment(s,c.left,c.kind,c.text+' 补付',{firm:c.firm,project:c.project},true)
    c.left=money(c.left-paid)
    if(paid)onPayment?.(s,c,paid)
    f.settled=money(f.settled+paid)
    if(!c.left)c.closedAt=s.now
    if(!paid)break
  }
}
export function publicDeficit(s){
  const f=s.funds
  return money(f.otherArrears+sum(f.debts,d=>d.due+d.unpaidInterest)+sum(f.claims,c=>c.left))
}
export function assessSolvency(s){
  const f=s.funds,short=publicDeficit(s)
  if(short>0&&!f.crisis){
    f.crisis=true
    note(s,'财政','一般预算与储备不足，政府进入财政协商。建设贷款不能填补日常欠款。',2)
  }
  if(f.crisis&&!short&&f.coverage>=.99){
    f.crisis=false;f.missed=0
    note(s,'财政','欠款已结清，公共服务恢复正常安排。',1)
  }
  f.lastShort=short
}
// Bookkeeping conservation is checked on every load and in regression tests.
export function verifyFunds(s){
  const f=s.funds
  for(const k of ['capital','cash','reserve','escrow','holdCapital','holdCash','holdLoan']){
    check(Number.isFinite(f[k])&&f[k]>=0,'无效财政余额 '+k)
  }
  const total=money(f.capital+f.cash+f.reserve+f.escrow)
  check(total===money(f.base+f.totalIn-f.totalOut)&&!f.escrow,'财政流水不平')
  check(f.holdCapital<=f.capital&&money(f.holdCash+(f.holdSocial||0))<=f.cash,'存在无资金保障的支出')
  for(const k of ['Capital','Cash','Loan']){
    check(f['hold'+k]===money(sum(s.projects,p=>p.finance?.['left'+k]||0)),'工程保留款不一致')
  }
  for(const p of s.projects){
    const b=p.finance
    if(p.book)check(money(sum(Object.values(p.book.by)))===money(p.book.income-p.book.outlay),'项目总账科目不平')
    if(!b)continue
    check(b.spent>=0&&b.privateSpent>=0&&b.spent<=b.publicCost&&b.privateSpent<=b.privateCost,'项目支付越界')
    if(p.status==='open')check(money(b.spent+b.privateSpent)===p.cost,'项目尾款尚未结清')
  }
  return true
}

// Compensation and demolition for a publicly approved capital scheme may
// use uncommitted construction grants. A commercial acquisition cannot draw
// on those grants, a project loan or another scheme's reserved balance.
export function assemblyBudget(s,amount,purpose){
  const a=available(s)
  const capital=purpose==='商业开发'?0:Math.min(a.capital,amount)
  const cash=money(amount-capital)
  return {capital,cash,ok:a.cash>=cash}
}
export function buyLand(s,p,awards,clearance){
  const total=money(sum(awards,a=>a.amount)+clearance)
  const budget=assemblyBudget(s,total,p.purchase.purpose)
  check(budget.ok&&total===p.purchase.amount,'补偿与清场拨款不足')
  let capital=budget.capital
  function pay(amount,kind,name,family=0){
    const first=Math.min(capital,amount)
    const refs={project:p.id,family,land:true}
    post(s,'capital',-first,kind,p.name+' · '+name,refs)
    capital=money(capital-first)
    post(s,'cash',-money(amount-first),kind,p.name+' · '+name,refs)
  }
  for(const a of awards)pay(a.amount,'征收补偿',a.name,a.family)
  pay(clearance,'场地清理','清场承包商')
  return budget
}


// Same extra departures as the actual nightly operating settlement. The
// concessionaire's contracted share cannot be claimed as a city saving.
export function nightCharge(period){
  // Slots follow the same 23:10 anchor as scheduled(). The ordinary
  // watch covers 23:30 and 05:10, so only the open interval counts.
  const departures=Math.ceil(360/period)-Math.ceil(21/period)
  return 145*(departures-5)
}
export function nightDifference(s,period){
  const delta=nightCharge(period)-nightCharge(s.policy.nightFerry)
  return money(sum(s.projects,p=>p.type==='ferry'&&p.on?(p.contract?.operation?1-p.contract.maintenance/100:p.contract?.ended?1:p.finance?.share??1)*delta:0))
}
