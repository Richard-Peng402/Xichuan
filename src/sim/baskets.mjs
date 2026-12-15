// One day of shelf prices is retained. Routes belong to a building, but
// each shopper brings their own budget and loyalty. A replay has its own
// inventory, never a reference to the live warehouse or the family ledger.
import {check,firm,project,household,clamp,money,tonnes} from './common.mjs'
import {findRoute} from './network.mjs'

export const weightOf=h=>clamp(.35+h.cash/130000,.24,1.2)
export const comparison=(price,need,repeat,time,minutes,cost)=>
  money((price*need)*(repeat ? .985 : 1)+2*(time*minutes+cost)/7)

function stock(offers){
  const result=new Map()
  for(const item of offers)result.set(item.id,{...item})
  return result
}
export function takePrices(s,shops,external){
  const offers=shops.map(({f})=>({id:f.id,price:f.price,stock:f.stock.retail||0}))
  const journal=s.market.purchases={at:s.now,market:s.market.prices.retail,external,offers,blocks:[]}
  return {journal,stock:stock(offers),byHome:[],shops}
}
function walks(s,home,tills){
  let block=tills.byHome[home.id]
  if(!block){
    block=tills.byHome[home.id]=[]
    for(const q of tills.shops){
      const r=findRoute(s,home,q.p,'walk')
      if(r)block.push({id:q.f.id,minutes:r.minutes,cost:r.cost})
    }
    if(block.length)tills.journal.blocks.push({home:home.id,walks:block})
  }
  return block
}
function select(route,items,rate,priceHistory,trace=false){
  const {need,repeat,weight}=priceHistory
  const limit=rate*need*1.08
  const comparisons=trace?[]:null
  let best=null,item,score=Infinity
  for(const q of route){
    const offer=items.get(q.id)
    if(!trace&&!(offer.stock>0))continue
    const value=comparison(offer.price,need,repeat===q.id,weight,q.minutes,q.cost)
    const onBudget=value<=limit
    if(trace)comparisons.push({...q,price:offer.price,available:offer.stock,value,onBudget,repeat:repeat===q.id})
    if(!onBudget||!(offer.stock>0)||value>score||value===score&&best&&
      (best.minutes<q.minutes||best.minutes===q.minutes&&best.id<q.id))continue
    score=value;best=q;item=offer
  }
  const n=item?Math.min(need,item.stock):0
  const local=n?money(n*item.price):0
  if(n)item.stock=tonnes(item.stock-n)
  return {shop:item?.id||0,minutes:best?.minutes||0,n,local,external:money(tonnes(need-n)*rate),comparisons}
}
export function buyFromShelves(s,home,h,need,tills){
  const route=walks(s,home,tills)
  const history={home:home.id,need,repeat:h.basket?.shop||0,weight:weightOf(h)}
  const {shop,minutes,n,local,external}=select(route,tills.stock,tills.journal.external,history)
  return {at:s.now,...history,shop,minutes,n,local,external}
}
function replay(journal){
  return {stock:stock(journal.offers),byHome:new Map(journal.blocks.map(q=>[q.home,q.walks]))}
}
export function basketReview(s,id){
  const journal=s.market.purchases,b=household(s,id)?.basket
  if(!journal||!b||b.at!==journal.at||b.weight==null)return
  const {stock,byHome}=replay(journal)
  for(const h of s.families){
    const sale=h.basket
    if(sale?.at!==journal.at)continue
    const data=select(byHome.get(sale.home)||[],stock,journal.external,sale,h.id===id)
    if(h.id===id){
      data.comparisons.sort((a,b)=>a.value-b.value||a.minutes-b.minutes||a.id-b.id)
      return {...data,at:journal.at,priceLimit:money(journal.external*b.need*1.08)}
    }
  }
}
// Recalculate the whole queue, with a single operator changing its posted
// price. Running out of goods early can move a later family to a third store.
export function testPrice(s,id,percent){
  const journal=s.market.purchases
  if(!journal)return
  check(Number.isInteger(percent)&&percent>=-20&&percent<=20,'试算价格超出范围')
  const {stock,byHome}=replay(journal)
  const entry=stock.get(id)
  if(!entry)return
  const original=entry.price,supply=entry.stock
  entry.price=money(original*(1+percent/100))
  const q={at:journal.at,market:journal.market,price:entry.price,original,supply,percent,bought:0,served:0,bills:0,next:0,
    volume:0,proposed:0,elsewhere:0,unreachable:0,buyers:[],gained:[],lost:[],rivals:[]}
  const rivals=new Map()
  for(const h of s.families){
    const b=h.basket
    if(b?.at!==journal.at)continue
    const route=byHome.get(b.home)||[]
    const result=select(route,stock,journal.external,b)
    const row={family:h.id,before:b.shop,after:result.shop,old:money(b.local+b.external),bill:money(result.local+result.external)}
    if(b.shop===id){
      q.bills=money(q.bills+b.local);q.bought++
      q.volume=tonnes(q.volume+b.n)
      q.buyers.push(row)
      if(result.shop!==id)q.lost.push(row)
    }else{
      if(result.shop===id)q.gained.push(row)
      if(!route.some(r=>r.id===id))q.unreachable++
      else if(!b.shop)q.elsewhere++
      else{
        if(!rivals.has(b.shop))rivals.set(b.shop,{id:b.shop,price:journal.offers.find(x=>x.id===b.shop).price,count:0,switched:0,example:h.id})
        const rival=rivals.get(b.shop)
        rival.count++
        if(result.shop===id)rival.switched++
      }
    }
    if(result.shop===id){
      q.next=money(q.next+result.local);q.served++
      q.proposed=tonnes(q.proposed+result.n)
    }
  }
  q.rivals=[...rivals.values()].sort((a,b)=>b.count-a.count||a.id-b.id)
  return q
}
const valid=n=>Number.isFinite(n)&&n>=0
export function verifyPurchases(s){
  const journal=s.market.purchases
  if(!journal)return
  check(Number.isSafeInteger(journal.at)&&journal.at>=0&&journal.at<=s.now&&valid(journal.market)&&valid(journal.external)&&
    Array.isArray(journal.offers)&&Array.isArray(journal.blocks),'零售价格记录损坏')
  const stores=new Set(),homes=new Set()
  for(const q of journal.offers){
    check(firm(s,q.id)?.sector==='retail'&&!stores.has(q.id)&&valid(q.price)&&valid(q.stock),'货架库存异常')
    stores.add(q.id)
  }
  for(const q of journal.blocks){
    check(project(s,q.home)?.units&&!homes.has(q.home)&&Array.isArray(q.walks),'商圈住宅异常')
    homes.add(q.home)
    const seen=new Set()
    for(const r of q.walks){
      check(stores.has(r.id)&&!seen.has(r.id)&&valid(r.minutes)&&valid(r.cost),'商圈路线异常')
      seen.add(r.id)
    }
  }
  const {stock,byHome}=replay(journal)
  for(const h of s.families){
    const b=h.basket
    if(b?.at!==journal.at)continue
    check(project(s,b.home)?.units&&Number.isFinite(b.weight)&&b.weight>=.24&&b.weight<=1.2&&
      (b.repeat===0||firm(s,b.repeat)?.sector==='retail'),'采购条件异常')
    const receipt=select(byHome.get(b.home)||[],stock,journal.external,b)
    check(receipt.shop===b.shop&&receipt.n===b.n&&receipt.local===b.local&&receipt.external===b.external&&
      receipt.minutes===b.minutes,'购物凭证与商店报价不符')
  }
}
