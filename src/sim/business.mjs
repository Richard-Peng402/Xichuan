// A team of 64 full shifts can deliver 9 standard service packages. Fractions
// are billable, but unsold labour time cannot be carried forward as inventory.
import {sectors,catalog} from './defs.mjs'
import {calendar,dayStart,dayIndex,clamp,money,tonnes,sum,pushTail,firm,project,check} from './common.mjs'
import {serviceable} from './network.mjs'

const baseline=sectors.services.output
const capacity=staff=>Math.floor(staff*baseline*1000/catalog.office.jobs)/1000
export const dailyOutput=f=>f.sector==='services'?capacity(f.max):sectors[f.sector]?.output||0
export function serviceOrders(s,cycle){
  // Renewals depend on work actually delivered over about six weeks.
  // Empty towers do not create their own export demand.
  const repeat=s.market.consulting?.repeat||0
  return calendar(s.now).work?tonnes((baseline*1.04+.87*Math.min(43,repeat))*s.market.heat*cycle):0
}
function business(f){
  return f.consulting??={local:0,regional:0,expired:0,capacity:0,earned:0,workload:1,fulfilment:1,hist:[],clients:[]}
}
export function prepareConsultants(s,f){
  const b=business(f),m=s.market
  const old=f.wage
  // Under-booked firms compete on price. Scarce teams can quote a premium.
  f.price=money(m.prices.services*clamp(.86+.15*b.workload+.04*(m.heat-1),.82,1.12))
  if(dayIndex(s.now)%7!==0)return
  f.forecast=clamp(f.forecast*.55+.45*b.workload,.07,1)
  if(f.workers.length<.64*f.target&&f.cash>old*f.target*1.1&&b.workload>.7)f.wage=Math.round(Math.min(f.baseWage*1.32,old*1.023))
  else if(f.losses>=1||b.workload<.58)f.wage=Math.round(Math.max(f.baseWage*.82,old*.982))
  const target=clamp(Math.ceil(f.max*f.forecast*(f.stressDays>8?.68:1)),1,f.max)
  if(f.target!==target||old!==f.wage){
    pushTail(f.decisions,{at:s.now,text:'预计委托占满员产能 '+Math.round(f.forecast*100)+'%，拟聘 '+target+' 人，月薪 '+f.wage+' 元。'})
    f.target=target
  }
}
export function consultantShift(f,staff){
  const b=business(f)
  b.capacity=tonnes(b.capacity+capacity(staff))
}
function accept(s,f,amount,client,post){
  const b=business(f),old=Math.min(f.stock.services||0,amount)
  // Support pre-change saves. Their already completed work is paid once,
  // without charging its production costs twice.
  if(old)f.stock.services=tonnes(f.stock.services-old)
  const made=tonnes(amount-old),bill=money(f.price*amount)
  const overhead=money(made*sectors.services.price*.093)
  b.capacity=tonnes(b.capacity-made)
  f.cash=money(f.cash-overhead);f.month.cost=money(f.month.cost+overhead)
  f.outputToday=tonnes(f.outputToday+made);f.produced=tonnes(f.produced+made)
  f.month.output=tonnes(f.month.output+made);f.sold=tonnes(f.sold+amount)
  b.earned=money(b.earned+bill)
  post(s,f,bill)
  if(client){
    b.local=tonnes(b.local+amount)
    // The buyer already paid the regional outsourcing allowance inside
    // production overhead. Refund only the difference, never the full bill.
    const saved=money(money(amount*s.market.prices.services)-bill)
    client.cash=money(client.cash+saved);client.month.cost=money(client.month.cost-saved)
    const info=client.purchases??={spent:0,saved:0,hist:[]}
    info.spent=money(info.spent+bill);info.saved=money(info.saved+saved)
    pushTail(info.hist,{at:s.now,provider:f.id,bill,amount,saved},16)
    pushTail(b.clients,{at:s.now,buyer:client.id,bill,amount},24)
  }else b.regional=tonnes(b.regional+amount)
  return bill
}
// Use integer milli-packages in the allocation loop. A firm cannot sell
// capacity twice and a rounding remainder cannot make an order go negative.
function assign(clients,demand){
  let left=demand,eligible=clients.filter(x=>x.free>0&&x.weight>0)
  while(left>0&&eligible.length){
    const total=sum(eligible,x=>x.weight),before=left
    for(const x of eligible){
      const take=Math.min(x.free,Math.floor(before*x.weight/total),left)
      x.free-=take;x.regional+=take;left-=take
    }
    if(left===before){
      for(const x of eligible)if(left&&x.free){x.free--;x.regional++;left--}
    }
    eligible=eligible.filter(x=>x.free>0)
  }
  return left
}
export function settleConsulting(s,post){
  const m=s.market,offices=s.firms.filter(f=>f.sector==='services'&&f.status==='active')
  if(!offices.length&&!m.consulting)return
  const book=m.consulting??={repeat:0,days:[]}
  const requested=m.demand.services,rate=m.prices.services
  const teams=offices.map(f=>{
    const b=business(f),potential=dailyOutput(f),on=serviceable(project(s,f.project))
    const free=on?Math.round((b.capacity+(f.stock.services||0))*1000):0
    const weight=on?potential*(.7+.3*b.fulfilment)*clamp(1-3*(f.price/rate-1),0,1.45):0
    return {f,b,on,potential,free,weight,regional:0,local:0,revenue:0}
  }).sort((a,b)=>a.f.price-b.f.price||b.b.fulfilment-a.b.fulfilment||a.f.id-b.f.id)
  const score=sum(teams,x=>x.weight)
  let local=0,regional=0,outsourced=0,expired=0
  for(const f of s.firms){
    if(f.service||!f.outputToday||f.status!=='active'||f.sector==='services')continue
    // At most 3.6 points of the 9.3% overhead can go to local professional
    // services. Any unmet quantity remains paid at the external rate.
    let need=Math.floor(f.outputToday*sectors[f.sector].price*.036*1000/rate)
    for(const x of teams){
      if(!need||x.f.price>rate)break
      const take=Math.min(need,x.free)
      if(!take)continue
      x.free-=take;need-=take;x.local+=take
      x.revenue+=accept(s,x.f,take/1000,f,post)
      local+=take
    }
    outsourced+=need
  }
  const left=assign(teams,Math.round(requested*1000))
  for(const x of teams){
    const {f,b,on,potential}=x
    if(x.regional){
      x.revenue+=accept(s,f,x.regional/1000,null,post)
      regional+=x.regional
    }
    const idle=b.capacity,filled=(x.local+x.regional)/1000
    expired+=idle;b.expired=tonnes(b.expired+idle);b.capacity=0
    if(!calendar(s.now).work&&!filled)continue
    const normal=score?requested*x.weight/score:0
    const possible=Math.max(filled,normal+x.local/1000)
    if(on)b.workload=clamp(b.workload*.88+.12*possible/potential,0,1.15)
    b.fulfilment=clamp(b.fulfilment*.92+.08*(possible>0?filled/possible:on?1:0),0,1)
    pushTail(b.hist,{at:s.now,local:x.local/1000,regional:x.regional/1000,idle,revenue:money(x.revenue)},32)
  }
  local/=1000;regional/=1000;expired=tonnes(expired)
  if(calendar(s.now).work)book.repeat=tonnes(book.repeat*.965+.035*regional)
  m.demand.services=left/1000
  const log={at:s.now,requested,regional,local,outsourced:outsourced/1000,expired,left:left/1000}
  pushTail(book.days,log,62)
  s.stats.consulting=tonnes(local+regional)
}
// A low order book, not fictional warehouse contents, informs new leases.
export function idleEquivalent(f){
  return f.sector==='services'?(1-Math.min(1,f.consulting?.workload??1))*Math.min(2,f.max/catalog.office.jobs):
    (f.stock[f.sector]||0)/sectors[f.sector].output
}
export function verifyConsulting(s){
  const nonnegative=n=>Number.isFinite(n)&&n>=0
  const record=r=>Number.isSafeInteger(r.at)&&r.at>=0&&r.at<=s.now
  const book=s.market.consulting
  if(book){
    check(nonnegative(book.repeat)&&book.days.length<=62,'区域商务需求无效')
    let at=-1
    for(const r of book.days){
      check(record(r)&&dayStart(r.at)>at&&[r.requested,r.regional,r.local,r.expired,r.left,r.outsourced].every(nonnegative)&&
        tonnes(r.left+r.regional)===r.requested,'区域商务委托结余不符')
      at=dayStart(r.at)
    }
  }
  for(const f of s.firms){
    const b=f.consulting,p=f.purchases
    if(b){
      check(f.sector==='services'&&[b.local,b.regional,b.expired,b.earned,b.capacity,b.workload,b.fulfilment].every(nonnegative)&&
        b.workload<=1.15&&b.fulfilment<=1&&b.clients.length<=24&&b.hist.length<=32,'商务工时或回款无效')
      for(const r of b.clients){
        const buyer=firm(s,r.buyer)
        check(record(r)&&buyer&&!buyer.service&&buyer.sector!=='services'&&nonnegative(r.amount)&&nonnegative(r.bill),'商务委托方无效')
      }
      for(const r of b.hist)check(record(r)&&[r.local,r.regional,r.idle,r.revenue].every(nonnegative),'商务历史账单无效')
    }
    if(p){
      check(!f.service&&f.sector!=='services'&&nonnegative(p.saved)&&nonnegative(p.spent)&&p.hist.length<=16,'委外费用无效')
      for(const r of p.hist)check(record(r)&&firm(s,r.provider)?.sector==='services'&&[r.bill,r.amount,r.saved].every(nonnegative),'服务商账单无效')
    }
  }
}
