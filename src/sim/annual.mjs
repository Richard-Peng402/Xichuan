import {requestBook,checkBook} from './envelopes.mjs'
import {day,calendar,check,number,note,sum} from './common.mjs'
import {submit,chief} from './council.mjs'
import {fiscalOutlook,budgetFor,totalLines,keysFor,aidFor} from './programs.mjs'

export function budgetYear(s){
  const c=calendar(s.now)
  return c.month>=10?c.year+1:c.year
}
export function deliberations(s,year){
  return s.motions.filter(m=>m.type==='annual'&&m.data.year===year)
}
export function offerBudget(s,year=budgetYear(s)){
  const history=deliberations(s,year),last=history.at(-1)
  const stance=chief(s,'treasury')?.stance||'均衡'
  const outlook=fiscalOutlook(s,year),{cash,spare,income,net,need}=outlook
  const months=year===calendar(s.now).year?13-calendar(s.now).month:12
  const near=months/12
  const aid=aidFor(need)
  const obligations=sum(aid,k=>need[k])*near
  const preference=stance==='审慎'?.62:stance==='进取'?1:.84
  const discount=Math.pow(.76,Math.min(6,history.length))
  const baseline=Math.max(0,Math.min(spare*.35,Math.max(0,net)*.5+spare*.08,income*.1))
  const cap=preference*baseline*discount
  const reserve=Math.min(need.reserve,cap*(obligations?stance==='审慎'?.38:.19:1))
  const coefficient=obligations?Math.min(1,(cap-reserve)/obligations)*near:0
  const round=x=>Math.floor(x/100)*100
  const lines={...Object.fromEntries(aid.map(k=>[k,round(need[k]*coefficient)])),reserve:round(reserve)}
  if(last?.status==='denied'&&last.data.amount!==0){
    // A new draft is voted from scratch. Give low-cost programmes space in
    // the compromise without transferring an existing appropriation.
    const sections=aid.filter(k=>last.data.lines[k]>0)
    for(const k of sections)lines[k]=Math.min(lines[k],round(last.data.lines[k]*.8))
  }
  const active=budgetFor(s,year)
  const c=calendar(s.now)
  let reason=''
  if(s.council.interim)reason='筹建期按现行服务标准支出，首届议会成立后才能提出民生增补。'
  else if(active)reason=year+' 年度已有法定拨款，不能重复批准。'
  else if(last?.status==='queued')reason='本年度预算已经排入议程，等待表决。'
  else if(year!==c.year&&!(c.month>=10&&year===c.year+1))reason='第四季度起可提下一年度预算。'
  else if(year===c.year&&c.month===12&&c.date>18)reason='本年度已进入关账期。'
  if(s.council.expanded&&totalLines(lines)>requestBook(s,year,outlook,0).ceiling){
    for(const k of keysFor(lines))lines[k]=0
  }
  return {year,months,outlook,stance,lines,cash,amount:totalLines(lines),history,reason}
}
export function proposeBudget(s,year=budgetYear(s),lines,automatic=false,allocations=null){
  number(year,2028,3100,'预算年度',true)
  const draft=offerBudget(s,year)
  check(!draft.reason,draft.reason)
  const accepted={}
  check(!lines?.senior||keysFor(draft.lines).includes('senior'),'本年度尚无退休金领取对象')
  for(const key of keysFor(draft.lines)){
    const value=lines?.[key]
    number(value,0,1e11,'增补申请金额',true)
    accepted[key]=value
  }
  const amount=totalLines(accepted)
  check(amount<=draft.cash,'申请超出可用一般预算。请调低金额，不得动用建设专款或贷款。')
  const last=draft.history.at(-1)
  const full=allocations!==null||s.council.expanded
  const label=full?'年度综合预算':amount?'年度民生增补预算':'年度不增支案'
  const data={year,lines:accepted,amount,outlook:draft.outlook,prior:last?.id||0}
  if(full){
    const b=requestBook(s,year,draft.outlook,amount)
    if(allocations!==null)b.lines={...allocations}
    checkBook(b,amount)
    check(amount<=b.ceiling,'综合预算收入不足以覆盖增补，请调整方案')
    data.envelope=b
  }
  const m=submit(s,'annual',year+' '+label+(last?' · 第 '+(draft.history.length+1)+' 稿':''),data,
    automatic?(last?'财政局与议会预算组':'财政局'):'规划者',6)
  m.autonomous=automatic
  m.study='按过去 '+data.outlook.count+' 个已结月份估算全年收支。基本服务和原有合同照常执行。'+
    (amount?'表决通过后占用一般预算，按月支付，年底解除未用额度。':'今年不追加支出。')
  if(full)m.study='按已结月份估算一般收入。保障合同、工资、偿债和已表决工程。部门运维额度与民生增补一并表决，未通过时延续原标准。'
  if(last)last.next=m.id
  if(automatic&&last)note(s,'财政','上稿未获通过，财政局提交年度预算修订稿。',1,{motion:m.id})
  return m
}
export function budgetDay(s){
  if(s.council.interim)return
  const c=calendar(s.now),rank=s.council.departments.treasury.rank
  if(rank<1)return
  // The first automatic forecast needs a municipal operating history.
  // A planner can still request a supplementary appropriation before this.
  if(c.month===11&&c.date===5){
    const draft=offerBudget(s,c.year+1)
    if(!draft.reason&&!draft.history.length&&draft.outlook.count===12)proposeBudget(s,draft.year,draft.lines,true)
  }
  const years=c.month>=10?[c.year,c.year+1]:[c.year]
  for(const year of years){
    const past=deliberations(s,year),last=past.at(-1)
    if(!last||last.status!=='denied'||past.length>rank||s.now-last.votedAt<14*day)continue
    const d=offerBudget(s,year)
    if(!d.reason&&(d.amount||last.data.amount))proposeBudget(s,year,d.lines,true)
  }
}
