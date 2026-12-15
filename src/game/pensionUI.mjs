import {monthlyPension,pensionGap,pensionRules,retirementOutlook} from '../sim/pension.mjs'
import {budgetYear} from '../sim/annual.mjs'
import {budgetFor} from '../sim/programs.mjs'
import {calendar,person,household,money} from '../sim/common.mjs'
import {n,exact,stamp,head,hint,list,row,btn,actions,go,stats,tag,kv,empty,pages,tabs,link} from './ui.mjs'

const current=a=>a.local&&a.alive
const insured=a=>a.pension?.retired!==undefined
const month=t=>stamp(t).slice(0,7)
const line=a=>row(go('pension',a.id),a.name+' · '+a.age+' 岁',insured(a)?
  '区域月额 '+exact(monthlyPension(a))+' · '+(pensionGap(a)?'有补差':'无差额'):'已记 '+n(a.pension?.months||0)+' 个月',
  insured(a)?exact(pensionGap(a)):'月额 '+exact(monthlyPension(a)),'person')
export function pensionRow(a){
  if(!a?.pension&&a?.age<60)return ''
  const r=a.pension
  return row(go('pension',a.id),insured(a)?'区域养老金':'退休权益',r?.paidMonths?'已领取 '+r.paidMonths+' 个月':
    '按已付工资累计 '+n(r?.months||0)+' 个月',(insured(a)?'':'暂计 ')+exact(monthlyPension(a)),'finance')
}
export function pensionFamily(s,h){
  const paid=h.memberIds.map(id=>person(s,id)).filter(a=>a?.pension?.household===h.id)
  if(!paid.length)return ''
  const transfers=h.benefits?.filter(p=>p.key==='senior').slice(-3)||[]
  return head('家庭养老收入')+paid.map(a=>row(go('pension',a.id),a.name+' · 区域养老金',
    '最近发放 '+stamp(a.pension.lastPay),exact(monthlyPension(a)),'person')).join('')+
    transfers.map(t=>row(go('annual',calendar(t.at).year),'市府养老补差',stamp(t.at)+' · 应补 '+exact(t.claim),exact(t.value),'finance')).reverse().join('')
}
export function pensionPanel(s,u){
  const a=person(s,+u.id)
  if(!a)return ['退休权益','finance',empty()]
  const r=a.pension||{},receipts=household(s,r.household)?.benefits?.filter(p=>p.key==='senior')||[]
  const paid=r.paidMonths||0,rate=monthlyPension(a),gap=pensionGap(a)
  let body=head(a.name+' · '+a.age+' 岁',tag(!current(a)?'停止发放':insured(a)?'已退休':'累计中'))+
    kv([insured(a)?'每月养老金':'当前累计月额',exact(rate)],['基础月额',exact(pensionRules.base)],['按工资累计',exact(rate-pensionRules.base)],['已记工资月数',n(r.months||0)+' 个月'])+
    (insured(a)?kv(['退休登记日',stamp(r.retired)],['开始领取',stamp(r.due)],paid&&['最近到账',stamp(r.lastPay)],
      ['已领月数 / 合计',paid+' 个月 · '+exact(money(paid*rate))]):hint('年满 65 岁退出就业市场。下月起由区域统筹发放，未来工资会改变月额。'))+
    head('市级补差',tag('每月最多 '+exact(pensionRules.limit)))+
    kv([insured(a)?'本人的月差额':'按当前权益试算',exact(gap)])+
    hint('按月初实际领取额，补至 '+exact(pensionRules.floor)+'。市议会须另批年度额度，月末按家庭发放。经费不足时同比例分配。')+
    (receipts.length?head('领取家庭的补差回单')+list(receipts.slice(-3).reverse(),b=>row(go('motion',b.motion),stamp(b.at),'全户符合 '+exact(b.claim),exact(b.value),'calendar')):'')+
    head('工资记录')+
    kv(r.months&&['首月 / 最近一月',month(r.first)+' / '+month(r.last)],['市内实发税前工资',exact((r.local||0)/100)],
       ['跨城实发税前工资',exact((r.outside||0)/100)],['累计计入',exact((r.credited||0)/100)])+
    hint('每月合并实发工资和退休前收到的补发款，最多计入 '+exact(pensionRules.monthlyCap)+'。累计计入金额除以 '+pensionRules.divisor+'，再加基础月额。按个人累计，换岗位或搬家不清零。')+
    link(go('person',a.id)+':work','查看职业经历','factory')
  return ['退休权益','finance',body,actions(btn(go('family',r.household||a.family)+':money','家庭账本','people'),btn('go:pensions','全市养老','finance','primary'))]
}
export function pensionsPanel(s,u){
  const year=budgetYear(s),outlook=retirementOutlook(s,year),q=budgetFor(s,year)
  const latest=s.retirements?.months.at(-1),tab=u.tab||'retired'
  const local=s.people.filter(current)
  const retired=local.filter(a=>a.age>=65).sort((a,b)=>pensionGap(b)-pensionGap(a)||a.id-b.id)
  const soon=local.filter(a=>a.age>=60&&a.age<65).sort((a,b)=>b.age-a.age||a.id-b.id)
  let body=head('区域统筹',latest?tag(month(latest.at)):'')+
    stats(['退休居民',n(retired.length)],['本月已领',n(latest?.count||0)],['符合补差',n(latest?.eligible||0)])+
    kv(['区域本月发放',exact((latest?.paid||0)/100)],['对应市级差额',exact((latest?.gaps||0)/100)])+
    head(year+' 年市级预算')+
    kv(['预计领取 / 新增',n(outlook.count)+' / '+n(outlook.entering)+' 人'],['预计补差',exact(outlook.amount)],q&&['批准 / 已付',exact(q.lines.senior||0)+' / '+exact(q.spent.senior||0)])+
    hint('区域统筹直接支付给居民。市级差额按生日和已计入工资估计，未来迁居、工资和在世人数都会影响实付。')+
    tabs(tab,{retired:'退休与补差',soon:'60 至 64 岁',past:'区域月报'})
  if(tab==='past')body+=pages((s.retirements?.months||[]).slice().reverse(),u.page,12,m=>
    row('',month(m.at)+' · '+m.count+' 人','市级差额 '+exact(m.gaps/100),exact(m.paid/100),'calendar'),'首次发放后可查。')
  else body+=pages(tab==='soon'?soon:retired,u.page,12,line,tab==='soon'?'暂无临近退休的居民。':'暂无退休居民。')
  return ['养老与补差','finance',body,actions(btn('go:population::census','年龄结构','people'),btn(go('annual',year)+(q?'':':draft'),'年度民生预算','calendar','primary'))]
}
