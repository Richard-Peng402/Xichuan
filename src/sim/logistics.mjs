import {verifyDockJobs,holdDockJob,checkHold} from './handling.mjs'
import {retain,verifyOrders} from './orders.mjs'
import {settleDelivery,tradeTerms,reserveCredit} from './invoices.mjs'
import {day,money,tonnes,project,firm,check,schedule,sum,note} from './common.mjs'
import {closest,findRoute,graph} from './network.mjs'
import {startTrip} from './traffic.mjs'

export const freightMode=s=>graph(s).cargoRails?'haul':'truck'
export function activeDepot(s,p){
  return closest(s,p,s.projects.filter(q=>q.type==='depot'&&q.on),freightMode(s))?.p
}
// A berth is a serial resource: 30 t/h means that unloading 100 t occupies
// 200 minutes even if all five lorries arrive together. Keep reservations in saves.
export function reserveBerth(s,pid,at,amount,rate=30){
  const h=s.logistics.handling
  const start=Math.max(h[pid]||0,at)
  const until=start+Math.ceil(60*amount/rate)
  h[pid]=until
  return {start,until}
}
function dispatch(s,o){
  const l=s.logistics
  let left=tonnes(o.amount),n=0,spent=0,allocated=0
  const first=l.counter+1,total=Math.ceil(left/20)
  check(o.amount>0&&o.amount<=5000,'单批运输数量无效')
  while(left>0){
    const amount=Math.min(left,20)
    left=tonnes(left-amount)
    const id=++l.counter,value=left?money(o.value*amount/o.amount):money(o.value-spent)
    const b=l.cargo[id]={...o,id,amount,value,at:s.now,status:'loading',retries:0,transitCost:0,trip:0}
    if(total>1)Object.assign(b,{order:first,orderCount:total,orderAmount:o.amount,index:n+1})
    if(o.credit){
      const credit=money(Math.min(value,o.credit-allocated,left?money(o.credit*amount/o.amount):o.credit))
      reserveCredit(s,b,credit);allocated=money(allocated+credit)
    }
    const base=s.now+(b.kind==='import'||b.kind==='works'?180:0)+Math.floor(n/2)*3
    l.sent=tonnes(l.sent+amount)
    if(b.kind==='import'||b.kind==='works'&&!b.direct){
      const {start,until}=reserveBerth(s,b.from,base,amount)
      b.loadStart=start;b.ready=until
    }else b.ready=base+(b.direct?360:15)
    schedule(s,b.ready,'cargoDepart',{id},4)
    spent=money(spent+value)
    n++
  }
  return o.amount
}
export function orderMaterials(s,p,amount){
  // Worksites use contractors' temporary access during the founding phase.
  // Once a reachable freight terminal is commissioned it becomes the supply node.
  const depot=!p.points&&p.type!=='depot'?activeDepot(s,p):null
  const direct=!depot
  return dispatch(s,{kind:'works',good:'material',amount,value:0,from:depot?.id||0,to:p.id,seller:0,buyer:0,direct})
}
export function stock(f,good,amount){
  const next=tonnes((f.stock[good]||0)+amount)
  check(next>=0,'库存不能为负数')
  f.stock[good]=next
}
export function trade(s,kind,good,amount,price,from,to){
  const a=project(s,from),b=project(s,to)
  if(!a?.on||!b?.on||amount<=0||!findRoute(s,a,b,freightMode(s)))return 0
  const seller=kind==='import'?null:firm(s,a.firm)
  const buyer=kind==='export'?null:firm(s,b.firm)
  if(kind!=='import'&&(!seller||seller.status!=='active'))return 0
  if(kind!=='export'&&(!buyer||buyer.status!=='active'))return 0
  amount=Math.floor(Math.min(amount,seller?seller.stock[good]||0:5000,buyer?Math.max(0,buyer.cash/price):5000)*1000)/1000
  if(amount<.001)return 0
  const value=money(amount*price),credit=tradeTerms(s,seller,buyer,value)
  if(seller){
    stock(seller,good,-amount)
    seller.receivable=money(seller.receivable+value)
  }
  if(buyer){
    buyer.cash=money(buyer.cash-value+credit);buyer.month.cost=money(buyer.month.cost+value)
    buyer.pending[good]=tonnes((buyer.pending[good]||0)+amount)
  }
  return dispatch(s,{kind,good,amount,value,credit,from,to,seller:seller?.id||0,buyer:buyer?.id||0,direct:false})
}
function queueAgain(s,b,why){
  b.status='waiting';b.reason=why;b.retries++;b.trip=0;b.ready=s.now+Math.min(1440,60*2**Math.min(5,b.retries))
  schedule(s,b.ready,'cargoDepart',{id:b.id},4)
  if(b.retries===2&&s.now-(s.logistics.warning||0)>day){
    s.logistics.warning=s.now
    note(s,'物流','货运受阻，未交付的货物仍在途或排队。恢复通路后重试。',1,{cargo:b.id})
  }
}
function archive(s,b,status){
  const l=s.logistics
  b.status=status;b.end=s.now
  if(status==='delivered')l.arrived=tonnes(l.arrived+b.amount)
  else l.writtenOff=tonnes(l.writtenOff+b.amount)
  delete l.cargo[b.id]
  retain(s,b)
}
function cancelShipment(s,b){
  const seller=firm(s,b.seller),buyer=firm(s,b.buyer)
  settleDelivery(s,b,false)
  if(seller){
    seller.receivable=money(seller.receivable-b.value)
    if(seller.status==='active')stock(seller,b.good,b.amount)
  }
  if(buyer){
    const returned=money(b.value-(b.credit||0))
    if(buyer.estate)buyer.estate.factorReceived=money(buyer.estate.factorReceived+returned)
    else buyer.cash=money(buyer.cash+returned)
    buyer.month.cost=money(buyer.month.cost-b.value)
    buyer.pending[b.good]=tonnes(buyer.pending[b.good]-b.amount)
  }
  if(b.kind==='works')project(s,b.to).incoming-=b.amount
  archive(s,b,'returned')
}
export function dispatchCargo(s,id){
  const b=s.logistics.cargo[id]
  if(!b||!['loading','waiting'].includes(b.status))return
  const source=project(s,b.from),dest=project(s,b.to)
  if(!dest||dest.status==='removed'||source?.status==='removed'||(b.buyer&&firm(s,b.buyer)?.status!=='active')){
    cancelShipment(s,b);return
  }
  if(checkHold(s,b))return
  if(!b.direct&&(!b.resume&&!source.on||!findRoute(s,b.resume||source,dest,freightMode(s)))){
    queueAgain(s,b,'始发设施或路网停运');return
  }
  b.status='transit';b.depart=s.now;b.reason=''
  if(b.direct){
    schedule(s,s.now+180,'unload',{id},4)
    return
  }
  b.trip=startTrip(s,{kind:'freight',from:b.from,to:b.to,mode:'truck',purpose:'haul',ref:{id},resume:b.resume})
}
export function freightArrived(s,id,report){
  const b=s.logistics.cargo[id]
  if(!b||b.status!=='transit')return
  b.transitCost=money(b.transitCost+report.cost)
  if(!report.ok){
    // Retain the last physical stop and the paid legs across an outage.
    // A renewed dispatch never replays the lorry's already covered miles.
    if(report.node)b.resume=report.node
    if(report.steps.length)b.route=[...(b.route||[]),...report.steps].slice(-96)
    queueAgain(s,b,report.why);return
  }
  b.status='unloading';b.arrival=s.now;b.route=[...(b.route||[]),...report.steps]
  delete b.resume
  s.stats.haulage=tonnes(s.stats.haulage+b.amount)
  const dest=project(s,b.to)
  const {start,until}=reserveBerth(s,b.to,s.now,b.amount,dest.type==='depot'?30:60)
  b.unloadStart=start;b.due=until
  if(dest.type==='depot'&&!dest.on)holdDockJob(s,b)
  schedule(s,until,'unload',{id},4)
}
export function unload(s,id){
  const l=s.logistics,b=l.cargo[id]
  if(!b||!['unloading','transit'].includes(b.status))return
  const a=firm(s,b.seller),f=firm(s,b.buyer),p=project(s,b.to)
  if(p.status==='removed'||(f&&f.status!=='active')){cancelShipment(s,b);return}
  if(checkHold(s,b))return
  if(b.kind!=='works'&&!p.on){
    b.due=s.now+120;schedule(s,b.due,'unload',{id},4);return
  }
  if(b.kind==='works'){
    p.incoming-=b.amount
    p.totalSupply+=b.amount
    check(p.incoming>=0&&p.totalSupply<=p.tonnes,'工地建材数量不一致')
  }
  if(f){
    f.pending[b.good]=tonnes(f.pending[b.good]-b.amount)
    stock(f,b.good,b.amount)
    if(b.kind==='import')s.stats.imports=tonnes(s.stats.imports+b.amount)
  }
  settleDelivery(s,b,true)
  if(a){
    a.receivable=money(a.receivable-b.value)
    const collected=money(b.value-(b.credit||0))
    if(a.estate)a.estate.factorReceived=money(a.estate.factorReceived+collected)
    else{a.cash=money(a.cash+collected);a.month.revenue=money(a.month.revenue+b.value)}
    a.sold=tonnes(a.sold+b.amount)
    if(b.kind==='export'){
      s.stats.exports=tonnes(s.stats.exports+b.amount)
      s.milestones.exports=tonnes(s.milestones.exports+b.amount)
    }
  }
  const carrier=f||a
  if(carrier){
    const haul=money(b.transitCost+23+b.amount*3)
    if(carrier.estate)carrier.estate.factorReceived=money(carrier.estate.factorReceived-haul)
    else{carrier.cash=money(carrier.cash-haul);carrier.month.cost=money(carrier.month.cost+haul)}
  }
  if(b.kind!=='works')s.stats.delivered=tonnes(s.stats.delivered+b.amount)
  archive(s,b,'delivered')
}
export function verifyCargo(s){
  verifyOrders(s)
  const l=s.logistics,all=Object.values(l.cargo)
  verifyDockJobs(s,all)
  check(tonnes(l.arrived+l.writtenOff+sum(all,b=>b.amount))===l.sent,'货物总量不守恒')
  const due=new Map(),ordered=new Map(),owed=new Map()
  for(const b of all){
    check(b.amount>0&&b.amount<=20,'单车配载无效')
    if(b.kind==='works')due.set(b.to,(due.get(b.to)||0)+b.amount)
    if(b.buyer)ordered.set(b.buyer+':'+b.good,(ordered.get(b.buyer+':'+b.good)||0)+b.amount)
    if(b.seller)owed.set(b.seller,(owed.get(b.seller)||0)+b.value)
  }
  for(const p of s.projects){
    check(p.incoming===(due.get(p.id)||0)&&p.totalSupply>=p.materialUsed&&p.totalSupply+p.incoming<=p.tonnes,'工程建材重复或失踪')
  }
  for(const f of s.firms){
    for(const [good,n] of Object.entries(f.pending))check(tonnes(ordered.get(f.id+':'+good)||0)===n,'在途原料不一致')
    for(const n of Object.values(f.stock))check(n>=0&&Number.isFinite(n),'可用库存无效')
    check(money(owed.get(f.id)||0)===f.receivable,'应收货款不一致')
  }
  return true
}
