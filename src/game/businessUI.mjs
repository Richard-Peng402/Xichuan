import {sum,firm} from '../sim/common.mjs'
import {n,stamp,exact,moneyText,head,hint,kv,tag,list,row,go,pct} from './ui.mjs'
export const casesOf=x=>n(x,3)+' 单'
export function serviceMarket(s){
  const b=s.market.consulting
  if(!b)return ''
  const rows=b.days.slice(-7)
  return head('专业服务',tag('近 '+rows.length+' 日'))+
    kv(['本地交付',casesOf(sum(rows,r=>r.local))],['区域交付',casesOf(sum(rows,r=>r.regional))],
    ['本地委托外包至外市',casesOf(sum(rows,r=>r.outsourced))],['空余工时折合',casesOf(sum(rows,r=>r.expired))])+
    hint('工作日按实际履约量积累回头客。公司报价越有竞争力、交付越稳定，越容易获得区域订单。')
}
export function commissionBook(f,s){
  const b=f.consulting
  if(!b)return head('商务委托')+hint('等待工作日到岗，21:50 按实际承接量结算。')
  const last=b.hist.at(-1)
  const clients=b.clients.slice(-4).reverse()
  return head('商务委托',tag('履约率 '+pct(b.fulfilment)))+
    kv(['今日可接单',casesOf(b.capacity)],['历年本地 / 区域',n(b.local,3)+' / '+casesOf(b.regional)],
      ['累计回款',exact(b.earned)],f.stock.services?['旧档未结委托',casesOf(f.stock.services)]:null)+
    (last?head('最近一次结算',tag(stamp(last.at)))+kv(['市内委托',casesOf(last.local)],['区域委托',casesOf(last.regional)],
      ['闲置工时折合',casesOf(last.idle)],['当日回款',exact(last.revenue)]):'')+
    hint('64 人出满一个日班可完成 9 单标准业务。每晚 21:50 先匹配本地客户，再承接区域订单，未使用的工时当天失效。')+
    (clients.length?head('近期本地客户')+list(clients,r=>row(go('firm',r.buyer),firm(s,r.buyer).name,
      stamp(r.at)+' · '+casesOf(r.amount),moneyText(r.bill),'factory')):'')
}
export function clientBook(f,s){
  const p=f.purchases
  if(!p)return ''
  return head('委托本地服务商')+kv(['累计委托支出',exact(p.spent)],['较外包至外市节约',exact(p.saved)])+
    list(p.hist.slice(-3).reverse(),r=>row(go('firm',r.provider),firm(s,r.provider).name,
      stamp(r.at)+' · '+casesOf(r.amount),moneyText(r.bill),'office'))+
    hint('费用已计入运营开支。报价不高于区域市场的本地服务商优先接单，差价退回本企业。')
}
