import {budgetStance,startBook,verifyBook,checkBook} from './envelopes.mjs'
import {retirementOutlook} from './pension.mjs'
import {calendar,clamp,sum,check,number,money,note,pushTail} from './common.mjs'
import {available,publicDeficit,operatingPayment,depositReserve} from './finance.mjs'
import {familyEntry} from './housing.mjs'

// This is an incremental, one-year general fund appropriation. Current tax
// laws, the basic operating budget and individually voted contracts stand.
export const programmes={
  rent:{name:'租金减负',rate:.25,limit:600,text:'实付租金扣除已有住房补贴后返还 25%，每户每月最多 600 元。'},
  transit:{name:'公交通勤',rate:.35,limit:220,text:'上班、接送、上学和返家的公交、客渡和铁路客票返还 35%，每户每月最多 220 元。'},
  care:{name:'托育补助',rate:.5,limit:400,text:'日间托育费返还 50%，每户每月最多 400 元。延时费自行承担。'},
  senior:{name:'养老补差',text:'对当月已领区域养老金的居民，补足至 2,950 元。每人每月最多 680 元，按家庭收款。'},
  reserve:{name:'应急储备',text:'预算生效时从一般预算划入储备，使用仍受原有应急规则约束。'}
}
const benefits=['rent','transit','care']
// A line is added only when the budget year has eligible ages. Already
// ratified four-line plans (including old saves) keep their exact scope.
export const lineKeys=[...benefits,'reserve']
const extended=Object.keys(programmes),withSenior=[...benefits,'senior']
export const keysFor=lines=>lines&&Object.hasOwn(lines,'senior')?extended:lineKeys
export const aidFor=lines=>lines&&Object.hasOwn(lines,'senior')?withSenior:benefits
const zeros=lines=>Object.fromEntries(keysFor(lines).map(k=>[k,0]))
export const totalLines=lines=>money(sum(keysFor(lines),k=>lines[k]))
export const budgetFor=(s,year)=>s.budgets?.find(q=>q.year===year)
export function eligibility(account,key){
  if(!account)return 0
  if(key==='senior')return account.seniorGap||0
  const paid=key==='rent'?Math.max(0,money((account.rentPaid||0)-(account.grantReceived||0))):
    key==='care'?(account.daycare||0):account.tickets||0
  const rule=programmes[key]
  return Math.min(rule.limit,money(paid*rule.rate))
}
export function annualNeed(h,key){
  // Accounts close at the beginning of the following month. Use three
  // settled months, including months with zero expenses in the mean.
  const past=h.accounts.slice(-3)
  return past.length?money(sum(past,m=>eligibility(m,key))*12/past.length):eligibility(h.month,key)*12
}
export function fiscalOutlook(s,year=calendar(s.now).year){
  const c=calendar(s.now)
  const past=s.funds.months.filter(q=>q.at<c.start).slice(-12)
  const base=available(s),count=past.length
  const annual=k=>count?money(sum(past,m=>m[k])*12/count):0
  const income=annual('income'),expense=annual('expense'),net=money(income-expense)
  const debt=publicDeficit(s)
  // Leave a normal month of operations uncommitted. This guard is used
  // for the recommendation, while council may pass a more exposed plan.
  const buffer=money(expense/12+debt)
  const spare=Math.max(0,money(base.cash-buffer))
  const need=zeros(),households=zeros()
  for(const h of s.families){
    if(!h.local)continue
    for(const k of benefits){
      const cost=annualNeed(h,k)
      if(cost>0){need[k]=money(need[k]+cost);households[k]++}
    }
  }
  need.reserve=Math.max(0,money(expense/6-base.reserve))
  const seniors=retirementOutlook(s,year)
  if(seniors.count){
    need.senior=seniors.need;households.senior=seniors.households
  }
  return {count,income,expense,net,cash:base.cash,buffer,spare,need,households,debt,...(seniors.count?{seniors}:{})}
}
export function budgetScores(s,d){
  const cash=available(s).cash,need=d.outlook.need
  const rate=k=>need[k]?clamp(d.lines[k]/need[k],0,1):0
  const share=k=>d.amount?d.lines[k]/d.amount:0
  const rent=rate('rent'),travel=rate('transit'),child=rate('care')
  const risk=clamp((d.amount+d.outlook.buffer-cash)/Math.max(1,d.outlook.buffer),0,1)*31+
    16*clamp((d.amount-Math.max(0,d.outlook.net))/Math.max(1,cash),0,1)+(publicDeficit(s)>0&&d.amount?25:0)
  const excess=sum(aidFor(need),k=>Math.max(0,d.lines[k]-need[k]))/Math.max(1,d.amount)
  const debate=!d.amount&&cash<=d.outlook.buffer?[53,56,66,52]:[
    49+14*rent+12*child+6*travel-10*share('reserve')-risk*.7-7*excess,
    49+15*travel+8*child+4*rent+4*share('reserve')-risk*.69-9*excess,
    59+12*share('reserve')-28*excess-risk,
    47+22*travel+6*child+4*rent-risk*.6-5*excess
  ]
  const labels=['房租与托育负担','用工与通勤','一般预算余量','公共交通可达性']
  if(need.senior){
    debate[0]+=9*rate('senior')
    debate[2]+=3*rate('senior')-6*share('senior')
    labels[0]='住房、托育与退休保障'
  }
  budgetStance(d.envelope,debate)
  const block=d.year<calendar(s.now).year?'预算年度已结束':budgetFor(s,d.year)?'本年度已有授权':
    d.amount>cash?'可用一般预算不足，不能动用专项贷款或建设款':''
  return {scores:debate,labels,block}
}
function release(s,amount){
  check(amount>=0&&amount<=(s.funds.holdSocial||0),'民生拨款占用不足')
  s.funds.holdSocial=money((s.funds.holdSocial||0)-amount)
}
function activate(s,q){
  q.status='active';q.start=s.now
  const amount=q.left.reserve
  if(amount){
    release(s,amount)
    depositReserve(s,amount,{motion:q.motion})
    q.spent.reserve=amount;q.left.reserve=0
  }
  note(s,'财政',q.year+' 年民生预算生效，按月核对家庭实付费用。',1,{motion:q.motion})
}
export function authorise(s,m){
  const {year,lines,amount}=m.data
  check(m.status==='passed'&&m.type==='annual'&&!budgetFor(s,year),'年度预算没有有效授权')
  check(amount===totalLines(lines)&&amount<=available(s).cash,'本次拨款没有足额一般预算')
  const q={year,motion:m.id,at:s.now,status:'ready',amount,lines:{...lines},left:{...lines},spent:zeros(lines),released:zeros(lines),months:[]}
  startBook(q,m.data.envelope)
  s.budgets??=[]
  s.budgets.push(q)
  s.funds.holdSocial=money((s.funds.holdSocial||0)+amount)
  if(year===calendar(s.now).year)activate(s,q)
  return q
}
export function budgetStart(s){
  const q=budgetFor(s,calendar(s.now).year)
  if(q?.status==='ready')activate(s,q)
}
// Cumulative rounding in cents keeps the cash sum exact without favouring
// residents who happen to come first in the simulation array.
export function apportion(cents,claims){
  const total=sum(claims),pool=Math.min(total,cents)
  if(!pool)return claims.map(()=>0)
  let prefix=0,previous=0
  return claims.map(v=>{
    prefix+=v
    const cumulative=prefix===total?pool:Math.round(prefix/total*pool)
    const due=cumulative-previous
    previous=cumulative
    return due
  })
}
export function payBenefits(s){
  const c=calendar(s.now),q=budgetFor(s,c.year)
  if(c.date!==c.days||q?.status!=='active'||q.months.at(-1)?.month===c.month)return
  const locals=s.families.filter(h=>h.local)
  const report={at:s.now,month:c.month,lines:{}}
  for(const key of aidFor(q.lines)){
    const cap=Math.floor(Math.round(q.left[key]*100)/(13-c.month))
    const claims=locals.map(h=>Math.round(eligibility(h.month,key)*100))
    const shares=apportion(cap,claims),paid=sum(shares)/100
    const item={cap:cap/100,eligible:sum(claims)/100,paid,families:shares.filter(v=>v>0).length}
    report.lines[key]=item
    if(!paid)continue
    release(s,paid)
    const title=programmes[key].name
    const sent=operatingPayment(s,paid,'民生补助',title+' · '+item.families+' 户',{motion:q.motion,benefit:key})
    check(sent===paid,'家庭应收与市府拨款不一致')
    q.left[key]=money(q.left[key]-paid)
    q.spent[key]=money(q.spent[key]+paid)
    for(let i=0;i<locals.length;i++){
      if(!shares[i])continue
      const h=locals[i],value=shares[i]/100
      familyEntry(s,h,value,'民生预算 · '+title,{motion:q.motion,benefit:key})
      pushTail(h.benefits??=[],{at:s.now,value,claim:claims[i]/100,motion:q.motion,key},36)
    }
  }
  q.months.push(report)
  if(c.month===12){
    q.released={...q.left}
    const unused=totalLines(q.released)
    release(s,unused)
    q.left=zeros(q.lines);q.status='closed';q.end=s.now
    note(s,'财政',c.year+' 年民生预算结清，未用额度 '+unused+' 元恢复可用。',1,{motion:q.motion})
  }
}
export function verifyBudgets(s){
  check(s.budgets===undefined||Array.isArray(s.budgets),'预算年度记录缺失')
  const used=new Set()
  let hold=0
  const valid=(lines,scope=lines)=>{
    check(lines&&keysFor(lines)===keysFor(scope)&&Object.keys(lines).length===keysFor(lines).length,'年度预算科目不完整')
    for(const key of keysFor(lines)){
      const n=number(lines[key],0,1e11,'预算金额')
      check(money(n)===n,'预算科目精度不能低于分')
    }
  }
  for(const q of s.budgets||[]){
    const m=s.motions[q.motion-1]
    check(m?.type==='annual'&&m.status==='passed'&&m.data.year===q.year&&!used.has(q.year),'年度预算重复或未经表决')
    verifyBook(q,m)
    used.add(q.year)
    for(const a of [q.lines,q.spent,q.left,q.released])valid(a,m.data.lines)
    check(q.amount===totalLines(q.lines)&&q.amount===m.data.amount,'民生预算总数不符')
    number(q.year,2028,3100,'预算年度',true)
    check(Array.isArray(q.months)&&q.months.length<=12,'月结记录无效')
    const now=calendar(s.now).year
    check(['ready','active','closed'].includes(q.status)&&q.year<=now+1,'预算年度或状态异常')
    check(q.year>=now||q.status==='closed','过期预算仍在支用')
    check(q.status!=='ready'||q.year>now,'尚未启用当年预算')
    check(q.status!=='active'||q.year===now,'当年预算跨年')
    for(const k of keysFor(q.lines)){
      check(m.data.lines[k]===q.lines[k]&&money(q.left[k]+q.spent[k]+q.released[k])===q.lines[k],'民生预算收支不符')
    }
    check(q.status!=='ready'||(!q.months.length&&!totalLines(q.spent)),'未生效的预算已经支用')
    check(q.status==='closed'||!totalLines(q.released),'未结清的预算已返还')
    let prev=0
    for(const p of q.months){
      number(p.at,q.at,s.now,'结算时间',true)
      const date=calendar(p.at)
      check((!prev||p.month===prev+1)&&date.year===q.year&&date.month===p.month&&date.date===date.days,'预算月份重复或未按顺序付款')
      prev=p.month
      check(p.lines&&Object.keys(p.lines).length===aidFor(q.lines).length,'补助科目与拨款不符')
      for(const k of aidFor(q.lines)){
        const b=p.lines[k]
        check(b,'月结科目缺失')
        number(b.families,0,s.families.length,'领取户数',true)
        for(const k of ['paid','eligible','cap'])number(b[k],0,1e11,'月结金额')
        check(b.paid===Math.min(b.eligible,b.cap)&&!!b.families===!!b.paid,'月补助金额与发放记录不符')
      }
    }
    for(const k of aidFor(q.lines))check(money(sum(q.months,p=>p.lines[k].paid))===q.spent[k],'月结与年度支出不符')
    check(q.status!=='closed'||(prev===12&&totalLines(q.left)===0),'上年度拨款未解除')
    hold=money(hold+totalLines(q.left))
  }
  for(const m of s.motions)if(m.type==='annual'){
    const d=m.data
    if(d.envelope){
      check(d.envelope.year===d.year,'部门提案年度不符')
      checkBook(d.envelope,d.amount)
    }
    valid(d.lines);valid(d.outlook.need,d.lines)
    number(d.year,2028,3100,'预算年度',true)
    check(totalLines(d.lines)===d.amount,'年度提案金额不符')
    if(m.status==='passed')check(budgetFor(s,d.year)?.motion===m.id,'缺少年度预算执行记录')
  }
  check(hold===(s.funds.holdSocial??0),'一般预算保留数与各年拨款余额不符')
}
