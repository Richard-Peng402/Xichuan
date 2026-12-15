// Annual general fund. Statutory pay, debt, voted works and signed contracts
// are disclosed separately. Only maintenance/service authorisations may be
// scaled by this vote. The cash account is still charged at actual delivery.
import {calendar,day,dayStart,toMinute,check,sum,money,clamp} from './common.mjs'
import {nightCharge} from './finance.mjs'
import {housingShare} from './housing.mjs'

export const bureaus={
  transport:'交通运输',treasury:'财政',housing:'住房管理',welfare:'民政保障',
  planning:'城市规划',education:'教育',health:'卫生健康',police:'公安',
  fire:'消防救援',environment:'生态环境',economy:'商务工业',utilities:'市政公用'
}
const agency={
  road:'transport',avenue:'transport',rail:'transport',station:'transport',bridge:'transport',ferry:'transport',depot:'transport',
  care:'welfare',school:'education',clinic:'health',safety:'police',recycle:'utilities',power:'utilities',basin:'utilities',water:'utilities',
  park:'environment',residence:'housing',villa:'housing',shop:'economy',office:'economy',factory:'economy',hall:'planning',venue:'welfare'
}
export const agencyOf=p=>p.response==='fire'?'fire':p.type==='venue'&&['university','vocational'].includes(p.campus)?'education':agency[p.type]||'planning'
const keys=Object.keys(bureaus)
const vector=fn=>Object.fromEntries(keys.map(k=>[k,fn(k)]))
export const sumBids=lines=>sum(keys,k=>lines[k])
export function normalBill(s,p,publicShare){
  let maintenance=p.upkeep*publicShare*s.policy.maintenance/100
  if(['care','school'].includes(p.type))maintenance*=s.policy.education/100
  if(p.type==='clinic')maintenance*=s.policy.health/100
  if(p.type==='safety')maintenance*=s.policy.safety/100
  const operations=p.type==='station'&&s.policy.bus?128+(9400+(s.policy.lastBus-22)*680)/s.policy.headway:
    p.type==='ferry'&&p.on?publicShare*nightCharge(s.policy.nightFerry??60):
    p.type==='rail'&&p.on?publicShare*(180+(p.underground?33600:16800)/s.policy.railHeadway):0
  return {cost:money(maintenance+operations),operations}
}
function publicShare(p){
  return p.contract?.operation?1-p.contract.maintenance/100:p.housing?housingShare(p):p.contract?.ended?1:p.finance?.share??1
}
export function requestBook(s,year,o,aid){
  const start=Math.max(dayStart(s.now),toMinute(year,1,1)),end=toMinute(year+1,1,1)
  const days=Math.max(1,(end-start)/day),part=days/((end-toMinute(year,1,1))/day)
  const need=vector(()=>0)
  for(const p of s.projects)if(p.status==='open'&&p.type!=='monument'){
    need[agencyOf(p)]+=normalBill(s,p,publicShare(p)).cost
  }
  for(const k of keys)need[k]=Math.ceil(need[k]*days)
  const past=s.funds.months.filter(q=>q.at<calendar(s.now).start).slice(-12)
  const estimate=(...names)=>past.length?Math.max(0,Math.round(-sum(past,m=>sum(names,key=>m.by[key]||0))*12/past.length*part)):0
  const income=Math.floor(o.income*part),pay=estimate('公共服务工资','外聘人员工资')
  const debt=estimate('偿债'),contracts=estimate('合同服务款','合同赔偿','合同迟延赔偿')
  const other=Math.max(0,Math.round(o.expense*part)-estimate('养护与运营','民生补助')-pay-debt-contracts)
  const fixed=pay+debt+contracts+other+Math.ceil(o.debt)
  const ceiling=Math.max(0,Math.floor(o.cash+income-fixed))
  const priority=vector(k=>{
    const d=s.council.departments[k],bias=d?.candidates[d.current]?.stance
    return bias==='进取'?1.08:bias==='审慎'?.96:1
  })
  const requested=vector(k=>Math.ceil(need[k]*priority[k]))
  const rate=clamp((ceiling-aid)/Math.max(1,sumBids(requested)),0,1)
  return {year,days,need,requested,ceiling,income,pay,debt,contracts,other,fixed,
    capital:s.funds.holdCapital,loan:s.funds.holdLoan,reserve:s.funds.reserve,
    lines:vector(k=>Math.floor(requested[k]*rate))}
}
export function checkBook(book,aid){
  check(book?.lines&&book.need&&book.requested&&Object.keys(book.lines).length===keys.length,'缺少部门预算')
  for(const group of [book.lines,book.requested,book.need])for(const k of keys){
    check(Number.isSafeInteger(group[k])&&group[k]>=0&&group[k]<=1e12,'部门金额须为非负整数')
  }
  check(Number.isSafeInteger(book.ceiling)&&book.ceiling>=0&&Number.isSafeInteger(book.days)&&book.days>0&&book.days<=366,'总预算口径错误')
  check(aid>=0&&aid<=book.ceiling&&sumBids(book.lines)<=book.ceiling-aid,'超出年度可分配额度，请在部门间调剂或减少增补。')
  for(const k of keys)check(book.lines[k]<=Math.ceil(book.need[k]*1.5),'部门运维超过测算需求的 150%，请另提扩建或设备案。')
}
export function budgetStance(book,scores){
  if(!book)return
  const r=k=>book.need[k]?clamp(book.lines[k]/book.need[k],0,1.2)-1:0
  scores[0]+=10*r('health')+12*r('education')+6*r('welfare')+4*r('fire')
  scores[1]+=15*r('transport')+8*r('utilities')+4*r('police')
  scores[2]+=clamp((sumBids(book.need)-sumBids(book.lines))/Math.max(1,sumBids(book.need))*18,-8,6)
  scores[3]+=14*r('environment')+10*r('transport')+7*r('utilities')
}
export function startBook(q,book){
  if(book)q.envelope={...book,lines:{...book.lines},spent:vector(()=>0)}
}
const current=s=>s.budgets?.findLast(b=>b.year===calendar(s.now).year&&b.status==='active')?.envelope
export function serviceFactor(s,p){
  const book=current(s)
  if(!book)return 1
  const k=agencyOf(p)
  return book.need[k]?clamp(book.lines[k]/book.need[k],0,1.5):1
}
export function ration(s,rows){
  const book=current(s)
  if(!book)return
  const demand=vector(()=>0)
  for(const row of rows)demand[agencyOf(row.p)]+=row.cost
  const days=Math.max(1,(toMinute(book.year+1,1,1)-dayStart(s.now))/day)
  const fraction=vector(k=>demand[k]&&book.need[k]?Math.min(1.5,Math.max(0,book.lines[k]-book.spent[k])/(days*demand[k])):1)
  const left=vector(k=>money(book.lines[k]-book.spent[k]))
  for(const row of rows){
    const k=agencyOf(row.p)
    // A new service voted after this budget retains its separate approval.
    if(!book.need[k])continue
    row.section=k
    row.cost=Math.min(left[k],money(row.cost*fraction[k]))
    row.operations*=fraction[k]
    left[k]=money(left[k]-row.cost)
  }
}
export function recordOperations(s,rows,paid,required){
  const book=current(s)
  if(!book||!required)return
  let total=0,charged=0
  for(const r of rows){
    total=money(total+r.cost)
    const next=money(total*paid/required)
    if(r.section)book.spent[r.section]=money(book.spent[r.section]+money(next-charged))
    charged=next
  }
}
export function verifyBook(q,m){
  const b=q.envelope,source=m.data.envelope
  check(!!b===!!source,'部门执行依据缺失')
  if(!b)return
  checkBook(b,q.amount)
  const same=['year','days','ceiling','income','pay','debt','contracts','other','fixed','capital','loan','reserve']
  check(same.every(k=>Number.isFinite(b[k])&&b[k]===source[k]),'部门执行与表决记录不符')
  check(b.year===q.year&&b.spent&&keys.every(k=>b.lines[k]===source.lines[k]&&b.need[k]===source.need[k]&&b.requested[k]===source.requested[k]&&b.spent[k]>=0&&b.spent[k]<=b.lines[k]&&money(b.spent[k])===b.spent[k]),'部门拨款或执行金额异常')
}
