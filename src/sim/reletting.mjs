import {tenantOutlook} from './retail.mjs'
import {idleEquivalent} from './business.mjs'
// A failed operator does not erase the building, payroll history or invoices.
// A replacement leases the same legal use. Other uses require a new plan.
import {day,project,firm,money,check,clamp,sum,note,pushTail,schedule,mark} from './common.mjs'
import {sectors} from './defs.mjs'
import {submit} from './council.mjs'
import {revenue} from './finance.mjs'

export function termsForTenant(s,p){
  if(!p?.vacant||!p.sector||p.status!=='open'||p.purchase||p.leaseOffer)return {reason:'地块未空置或已有招商计划'}
  if(!p.on||!p.connected)return {reason:'须先恢复水电、道路与区域货运'}
  if(s.now<(p.rebidAfter||0))return {reason:'新一轮招商须等待区域投资人重新评估'}
  const peers=s.firms.filter(f=>f.status==='active'&&f.sector===p.sector)
  const competition=sum(peers,idleEquivalent)
  if(s.market.heat<.76||competition>8)return {reason:'市场需求偏弱或同行积压，暂未收到有约束力的承租申请'}
  const rent=Math.ceil(p.cost*.043/12)
  return {label:sectors[p.sector].name+'业 · 原址复产',rent,capital:money(p.cost*.115),share:p.finance?.share||0,former:p.firm}
}
function arrange(s,p){
  const o=p.leaseOffer
  o.start=s.now+15*day
  schedule(s,o.start,'lease',{project:p.id,former:o.former},1)
  pushTail(p.history,{at:s.now,text:'新经营者自行筹措周转金。十五天后按原用途重新招工。'},120)
}
export function relet(s,id){
  const p=project(s,id),offer=termsForTenant(s,p)
  check(!offer.reason,offer.reason)
  p.leaseOffer={...offer,at:s.now,opening:tenantOutlook(s,p)}
  if(!offer.share){
    arrange(s,p)
    note(s,'招商',p.name+'已由产权人签订新租约，原企业清算记录保留。',1,{project:id})
    return null
  }
  const m=submit(s,'lease',p.name+'闲置物业招租',{project:id,former:p.firm,rent:offer.rent,share:offer.share},'建设局')
  p.leaseOffer.motion=m.id;p.motions.push(m.id)
  return m
}
export function leaseVote(s,m){
  const p=project(s,m.data.project)
  if(p?.leaseOffer?.motion!==m.id){m.status='expired';return}
  if(m.status!=='passed'||p.purchase||p.status!=='open'){
    if(m.status==='passed')m.status='expired'
    p.leaseOffer=null;return
  }
  arrange(s,p)
}
export function openTenant(s,d,commission){
  const p=project(s,d.project),o=p?.leaseOffer
  if(!o||o.former!==d.former||o.start!==s.now)return
  p.leaseOffer=null
  if(p.purchase||p.status!=='open'||!p.vacant||!p.on||!p.connected){
    note(s,'招商',p.name+'复产条件未满足，待恢复后可再次招商。',1,{project:p.id})
    return
  }
  const former=firm(s,p.firm)
  p.vacant=false;p.issue=''
  commission(s,p)
  const f=firm(s,p.firm)
  f.name='新岸'+sectors[f.sector].name+' · '+String(f.id).padStart(2,'0')
  f.publicEquity=0
  f.lease={start:s.now,former:former.id,rent:o.rent,share:o.share,paid:0}
  f.decisions=[{at:s.now,text:'租用'+p.name+'，新股东出资 '+f.capital+' 元，按原用途招聘。'}]
  if(o.opening){
    const q=o.opening
    f.lease.opening=q
    f.forecast=q.staff/f.max;f.target=q.staff
    pushTail(f.decisions,{at:s.now,text:'签约时估计 '+q.homes+' 户客源，开业首月'+(q.discount?'报价不超过区域市价的 '+(100-q.discount)+'%':'按行情定价')+'，先招聘 '+q.staff+' 人。'})
  }
  former.successor=f.id;p.operator=f.name
  pushTail(p.history,{at:s.now,text:f.name+'接手经营，月租 '+o.rent+' 元。'},120)
  note(s,'招商',p.name+'按原用途恢复经营。人员重新应聘，原企业负债仍按清算记录处理。',1,{firm:f.id,project:p.id})
  mark(s,true)
}
export function accrueRent(s,f,m){
  const l=f.lease
  if(!l)return
  const due=money(l.rent*clamp((s.now-l.start)/(30*day),0,1))
  f.cash=money(f.cash-due);l.paid=money(l.paid+due)
  m.cost=money(m.cost+due)
  if(l.share)revenue(s,money(due*l.share),'物业租金',f.name+' 场地租金',{project:f.project,firm:f.id})
}
