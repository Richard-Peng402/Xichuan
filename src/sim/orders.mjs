// Older rows roll out of the 220-row dispatch log. Retain complete
// wholesale orders separately, without duplicating a batch in the save.
import {money,tonnes,check,sum} from './common.mjs'

const limit=12
function prune(s){
  const book=s.logistics.orders,keep=s.casefile?.key==='steel'?s.casefile.first:0
  if(!book)return
  const closed=Object.values(book).filter(o=>o.end&&o.id!==keep).sort((a,b)=>a.end-b.end)
  for(let i=0;i<closed.length-limit;i++)delete book[closed[i].id]
}
export function placeOrder(s,q,first){
  const l=s.logistics,book=l.orders??={}
  book[first]={id:first,at:s.now,buyer:q.id,depot:q.depot,good:q.good,amount:q.amount,value:q.value,
    count:l.counter-first+1,finished:0,delivered:0,returned:0,haulage:0,rail:0,roads:0,end:0,rows:{}}
  for(let id=first;id<=l.counter;id++){
    const b=l.cargo[id]
    Object.assign(b,{wholesale:true,order:first,index:id-first+1,orderAmount:q.amount,orderCount:book[first].count})
  }
  prune(s)
}
export function retain(s,b){
  const l=s.logistics,book=l.orders
  if(l.closed.length>=220){
    const oldest=l.closed.shift()
    const entry=book?.[oldest.order]
    if(entry)entry.rows[oldest.id]=oldest
  }
  l.closed.push(b)
  const o=book?.[b.order]
  if(!o)return
  o.finished++
  if(b.status==='delivered'){
    o.delivered=tonnes(o.delivered+b.amount)
    if(b.route?.some(v=>v.mode==='railCargo'&&!v.denied))o.rail=tonnes(o.rail+b.amount)
    else o.roads=tonnes(o.roads+b.amount)
    o.haulage=money(o.haulage+b.transitCost+23+b.amount*3)
  }else o.returned=tonnes(o.returned+b.amount)
  if(o.finished===o.count){o.end=s.now;prune(s)}
}
export function batchRecord(s,id){
  const l=s.logistics,record=l.cargo[id]||l.closed.find(v=>v.id===id)
  if(record)return record
  for(const order of Object.values(l.orders||{}))if(order.rows[id])return order.rows[id]
}
export function settledRows(s,first){
  const l=s.logistics
  return Object.values(l.orders?.[first]?.rows||{}).concat(l.closed.filter(b=>b.order===first))
}
export function verifyOrders(s){
  const l=s.logistics
  if(!l.orders)return
  for(const [key,o] of Object.entries(l.orders)){
    check(+key===o.id&&o.count===Math.ceil(o.amount/20)&&o.amount>0&&o.amount<=5000&&o.value>0,'大宗订单无效')
    const closed=settledRows(s,o.id),active=Object.values(l.cargo).filter(b=>b.order===o.id)
    check(closed.length===o.finished&&o.finished+active.length===o.count&&!!o.end===(o.finished===o.count),'采购交付数量不符')
    check(tonnes(o.delivered+o.returned+sum(active,v=>v.amount))===o.amount&&tonnes(o.rail+o.roads)===o.delivered,'大宗采购在途或到货量不符')
    const all=active.concat(closed)
    check(all.every(b=>b.id===o.id+b.index-1&&b.buyer===o.buyer&&b.good===o.good&&b.from===o.depot&&b.order===o.id&&b.wholesale&&b.index<=o.count&&b.index>=1)
      &&new Set(all.map(b=>b.id)).size===o.count&&money(sum(all,v=>v.value))===o.value,'大宗订单批次无效')
    check(tonnes(sum(closed.filter(b=>b.status==='delivered'),b=>b.amount))===o.delivered,'批次和订单入库量不符')
  }
}

