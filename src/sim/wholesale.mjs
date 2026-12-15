import {placeOrder} from './orders.mjs'
// A depot can put a manufacturer in touch with a regional wholesaler.
// Goods are yesterday's unsold regional supply, held for up to three days.
// A firm declines orders which exhaust payroll or exceed estimated use.
import {goods,sectors} from './defs.mjs'
import {project,firm,day,number,money,tonnes,sum,avg,note,check,pushTail} from './common.mjs'
import {serviceable,findRoute} from './network.mjs'
import {trade,freightMode} from './logistics.mjs'

export function carrySupply(s){
  const m=s.market
  const stock=m.wholesale??=[]
  if(Object.keys(m.imports).length)pushTail(stock,{at:s.now,available:{...m.imports}},3)
}
export function heldSupply(s,good){
  return tonnes(sum(s.market.wholesale||[],w=>s.now-w.at>=3*day?0:w.available[good]||0))
}
export function offerTo(s,id,depot,good,amount){
  const f=firm(s,id),p=project(s,f?.project),a=project(s,depot)
  check(p?.type==='factory'&&f.status==='active','只可向正在经营的制造企业转交报价')
  check(a?.type==='depot'&&a.status==='open','请选择已投用的城际货站')
  const def=sectors[f.sector]
  check(Object.hasOwn(def.inputs,good),'工厂不使用这种原料')
  const size=number(amount,20,5000,'大宗货物吨数',true)
  const price=s.market.prices[good]
  const value=money(price*size),handling=23*Math.ceil(size/20)+size*3
  const daily=def.output*def.inputs[good]*f.forecast
  const current=tonnes((f.stock[good]||0)+(f.pending[good]||0))
  const benchmark=money(avg(s.market.records.slice(-8),v=>v.prices[good],price))
  const durable=['steel','metal','ore'].includes(good)
  const horizon=good==='farm'?7:durable&&price<=benchmark*1.05?120:60
  const room=Math.floor(Math.max(0,daily*horizon-current))
  const available=heldSupply(s,good)
  const holdback=money(f.target*f.wage*1.5+f.unpaid+f.supplierCredit.owed)
  const capacity=Math.floor(Math.max(0,f.cash-holdback)/(price+4.15))
  const limit=Math.min(room,capacity,Math.floor(available),5000)
  const route=a.on&&serviceable(p)&&findRoute(s,a,p,freightMode(s))
  let why=''
  if(!route)why='货站至工厂之间缺少可用的运输路线'
  else if(f.stressDays||f.unpaid||f.supplierCredit.late)why='企业正在处理债务或欠薪，拒绝额外备货'
  else if(room<size)why='预计 '+horizon+' 天内无法消化这笔库存'
  else if(available<size)why='外部市场的结余供应不足'
  else if(capacity<size||f.cash-holdback<value+handling)why='订单将占用必要的工资与还款准备金'
  const start=Math.max(s.now+180,s.logistics.handling[a.id]||0)
  return {id,depot,good,amount:size,why,price,horizon,benchmark,value,handling,holdback,room,current,available,limit,rail:!!route?.rail,
    travel:route?.minutes||0,days:daily?Math.ceil((current+size)/daily):0,begin:start,until:start+size*2}
}
export function broker(s,c){
  const q=offerTo(s,c.id,c.depot,c.good,c.amount)
  check(!q.why,q.why)
  const f=firm(s,q.id),first=s.logistics.counter+1
  const taken=trade(s,'import',q.good,q.amount,q.price,q.depot,f.project)
  check(taken===q.amount,'货物预订量不完整')
  let remaining=q.amount
  for(const w of s.market.wholesale){
    if(s.now-w.at>=3*day)continue
    const got=Math.min(remaining,w.available[q.good]||0)
    w.available[q.good]=tonnes((w.available[q.good]||0)-got)
    remaining=tonnes(remaining-got)
    if(!remaining)break
  }
  check(!remaining,'区域库存不足')
  const text=f.name+'接受区域报价，自付 '+q.value+' 元采购 '+q.amount+' 吨'+goods[q.good]+'。'
  placeOrder(s,q,first)
  pushTail(f.decisions,{at:s.now,text,cargo:first})
  note(s,'物流',text,1,{firm:f.id,cargo:first,project:f.project})
  return s.logistics.cargo[first]
}
export function verifyRegional(s){
  const stock=s.market.wholesale||[]
  check(stock.length<=3&&stock.every((v,i)=>v.at<=s.now&&(!i||stock[i-1].at<=v.at)&&
    Object.entries(v.available).every(([k,a])=>Object.hasOwn(goods,k)&&Number.isFinite(a)&&a>=0)),'区域留存供应异常')
}

