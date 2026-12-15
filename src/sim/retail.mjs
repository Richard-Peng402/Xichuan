import {takePrices,buyFromShelves,comparison,weightOf,verifyPurchases} from './baskets.mjs'
// Baskets are closed on the household ledger at 23:40. Travel time is a
// shopping preference, not another cash fare or a simulated passenger ride.
import {dayStart,money,tonnes,project,person,firm,sum,check,pushTail} from './common.mjs'
import {findRoute,serviceable} from './network.mjs'
import {sectors} from './defs.mjs'

const standard=.002
const externalRate=s=>14500*money(s.market.prices.food/7200)
function till(s,f){
  const store=f.store??={days:[],last:[]}
  let today=store.days.at(-1)
  if(today?.at!==dayStart(s.now)){
    const a=f.day.day,b=f.day.night
    today={at:dayStart(s.now),families:0,volume:0,bills:0,minutes:0,present:a.arrived+b.arrived,visitors:(a.externalOnTime||0)+(b.externalOnTime||0),missed:Math.max(0,a.signed+b.signed+a.external+b.external-a.arrived-b.arrived)}
    pushTail(store.days,today,31)
  }
  return today
}
export function openTills(s){
  for(const f of s.firms)if(f.status==='active'&&f.sector==='retail')till(s,f)
  return takePrices(s,candidates(s),externalRate(s))
}
const deposit=(s,f,n,bill,h,minutes)=>{
  f.stock.retail=tonnes(f.stock.retail-n)
  f.sold=tonnes(f.sold+n)
  f.cash=money(f.cash+bill);f.month.revenue=money(f.month.revenue+bill)
  const store=f.store??={days:[],last:[]}
  const today=till(s,f)
  today.volume=tonnes(today.volume+n);today.bills=money(today.bills+bill)
  today.families++;today.minutes+=minutes
  pushTail(store.last,{at:s.now,family:h.id,minutes,bill,n},8)
}
function candidates(s){
  const list=[]
  for(const f of s.firms){
    if(f.status!=='active'||f.sector!=='retail')continue
    const p=project(s,f.project)
    if(serviceable(p))list.push({f,p,price:f.price})
  }
  return list
}
function offers(s,home,h,size,list){
  const result=[],rate=externalRate(s)
  // Time and fares are averaged over a weekly shopping round. The small
  // familiarity preference can be outweighed by a price cut or a closure.
  const time=weightOf(h)
  for(const q of list){
    const r=findRoute(s,home,q.p,'walk')
    if(!r)continue
    const price=comparison(q.price,size,h.basket?.shop===q.f.id,time,r.minutes,r.cost)
    if(price>rate*size*1.08)continue
    result.push({...q,minutes:r.minutes,score:price})
  }
  result.sort((a,b)=>a.score-b.score||a.minutes-b.minutes||a.f.id-b.f.id)
  return result
}
// A closing round freezes routes and shelf prices for a single block, but
// the next family sees every previous sale. Never preallocate today’s goods.
export function buyBasket(s,home,h,count,tills){
  const b=h.basket=buyFromShelves(s,home,h,tonnes(standard*count),tills)
  if(b.n)deposit(s,firm(s,b.shop),b.n,b.local,h,b.minutes)
  return money(b.local+b.external)
}
// Compare an entrant to existing operators under identical network and
// household conditions. Offers are evaluated separately, never three rivals.
export function storeStudy(s,p){
  if(p?.type!=='shop'||!p.vacant)return
  const list=candidates(s)
  const trials=[0,10,15].map(discount=>({discount,price:money(s.market.prices.retail*(1-discount/100)),homes:0,people:0,blocks:new Map()}))
  let nearby=0
  for(const h of s.families){
    if(!h.local||!h.home)continue
    const home=project(s,h.home)
    const size=sum(h.memberIds,id=>{
      const a=person(s,id)
      return a.local&&a.alive?1:0
    })
    if(!size)continue
    const r=findRoute(s,home,p,'walk')
    if(!r)continue
    if(!r.ferry&&r.minutes<=15)nearby+=size
    const incumbent=offers(s,home,h,size*standard,list)[0]
    for(const q of trials){
      const offer=offers(s,home,h,size*standard,[{f:{id:s.firms.length+1},price:q.price,p}])[0]
      if(!offer||incumbent&&(offer.score>incumbent.score||offer.score===incumbent.score&&r.minutes>=incumbent.minutes))continue
      q.homes++;q.people+=size
      const b=q.blocks.get(home.id)||{home:home.id,count:0,minutes:r.minutes,ferry:r.ferry}
      b.count+=size;q.blocks.set(home.id,b)
    }
  }
  const rent=Math.ceil(p.cost*.043/12),def=sectors.retail
  for(const q of trials){
    q.blocks=[...q.blocks.values()].sort((a,b)=>b.count-a.count)
    q.quantity=tonnes(Math.min(def.output,standard*q.people))
    q.month=money(30*q.price*q.quantity)
    q.balance=money(q.month-rent-30*q.quantity*s.market.prices.food)
    q.staff=Math.min(p.jobs,Math.max(2,Math.ceil(p.jobs*q.quantity/def.output)))
    q.net=money(q.balance-def.wage*q.staff-def.price*.093*30*q.quantity-p.cost*.115*.016)
  }
  const best=trials.reduce((a,b)=>b.net>a.net?b:a)
  return {rent,nearby,trials,best}
}
export function tenantOutlook(s,p){
  const market=storeStudy(s,p)
  if(!market)return
  const {discount,homes,staff,net}=market.best
  return {at:s.now,discount,homes,staff,net}
}
export function verifyRetail(s){
  const amount=v=>Number.isFinite(v)&&v>=0
  const dated=q=>Number.isSafeInteger(q.at)&&q.at>=0&&q.at<=s.now
  for(const h of s.families){
    const b=h.basket
    if(b)check(dated(b)&&[b.need,b.n,b.local,b.external,b.minutes].every(amount)&&b.n<=b.need&&
      Number.isInteger(b.shop)&&(b.shop?firm(s,b.shop)?.sector==='retail'&&b.n>0:!b.n&&!b.local),'家庭购物凭证损坏')
  }
  verifyPurchases(s)
  for(const f of s.firms){
    const opening=f.lease?.opening
    if(opening)check(f.sector==='retail'&&dated(opening)&&[0,10,15].includes(opening.discount)&&
      Number.isSafeInteger(opening.staff)&&opening.staff>=1&&opening.staff<=f.max&&Number.isFinite(opening.net)&&
      Number.isInteger(opening.homes)&&opening.homes>=0,'开业报价无效')
    if(!f.store)continue
    check(f.sector==='retail'&&f.store.days.length<=31&&f.store.last.length<=8,'商店销售记录无效')
    for(const q of f.store.days)check(dated(q)&&[q.volume,q.bills,q.minutes,q.families].every(amount)&&(!('visitors' in q)||amount(q.visitors)&&amount(q.missed)&&q.present>=q.visitors),'零售日结单无效')
    for(const q of f.store.last)check(dated(q)&&Number.isInteger(q.family)&&s.families[q.family-1]&&[q.minutes,q.n,q.bill].every(amount),'零售客户无效')
  }
}
