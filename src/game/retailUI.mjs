import {basketReview,testPrice} from '../sim/baskets.mjs'
import {sum,day,dayStart,firm,project,household} from '../sim/common.mjs'
import {storeStudy} from '../sim/retail.mjs'
import {n,exact,moneyText,head,hint,go,stamp,kv,list,row,tag,cashClass,stats,pages,tabs,empty,btn,actions,link} from './ui.mjs'

export function lastBasket(s,h){
  const b=h.basket
  if(!b)return ''
  const store=firm(s,b.shop)
  return head('最近一笔日用品',tag(stamp(b.at)))+
    (store?row(go('firm',store.id),store.name,'预计单程 '+n(b.minutes)+' 分钟 · 成交 '+n(1000*b.n)+' 公斤',exact(b.local),'shop'):'')+
    kv(['家庭当天用量',n(1000*b.need)+' 公斤'],b.external>0&&['从外市补足',exact(b.external)],
      ['当天合计',exact(b.local+b.external)])+(s.market.purchases?.at===b.at&&b.weight!=null?row(receiptLink(h.id),'为什么在这里买','查看当日可达店铺、存货与比价','','shop'):'')+hint('按一周采购的往返时间与票价比较店铺，每天结算商品费用。')
}
export function shopBook(s,f){
  if(f.sector!=='retail')return ''
  const since=dayStart(s.now)-day*(s.now-dayStart(s.now)<1420?7:6)
  const days=f.store?.days.filter(r=>r.at>=since)||[]
  const count=sum(days,r=>r.families)
  const opening=f.lease?.opening
  const promo=opening&&opening.discount&&f.lease.start+30*day>s.now&&f.status==='active'
  return (s.society?row('go:society::leisure','休闲消费累计收入','茶点、用餐和休闲购物单独结算',exact(f.leisureSales||0),'shop'):'')+
    head('日用品消费',tag('近七日'))+
    (s.market.purchases?.offers.some(o=>o.id===f.id)?row(go('demand',f.id),'客源试算','使用上次日结的报价与库存','比较调价','shop'):'')+
    (opening?kv(['签约时预计客源',n(opening.homes)+' 户'],['拟招人数 / 本地签约',n(opening.staff)+' / '+n(f.workers.length)+' 人'],
      ['签约估算月收支',exact(opening.net)],['本地月租',exact(f.lease.rent)]):'')+
    (promo?hint('开业报价不超过区域市价的 '+(100-opening.discount)+'%，至 '+stamp(f.lease.start+30*day)+'。'):'')+
    kv(['家庭购买',n(count)+' 户次'],['零售额',exact(sum(days,r=>r.bills))],
      ['售出日用品',n(1000*sum(days,r=>r.volume))+' 公斤'],count&&['平均单程',n(sum(days,r=>r.minutes)/count,1)+' 分钟'])+
    (opening&&days.length?head('逐日成交与到岗')+list(days.slice(-7).reverse(),r=>row('',stamp(r.at)+' · '+n(r.families)+' 户',
      r.visitors==null?'到岗数据未保留':'准时到岗　市内 '+n(r.present-r.visitors)+' · 外聘 '+n(r.visitors)+'　迟到或缺勤 '+n(r.missed),moneyText(r.bills))):'')+
    (f.store?.last.length?head('最近购物的家庭')+list(f.store.last.slice(-3).reverse(),r=>
      row('go:family:'+r.family+':money',household(s,r.family).name,stamp(r.at)+' · '+n(1000*r.n)+' 公斤',exact(r.bill),'residence')):'')
}
export function shopOutlook(s,p){
  const v=storeStudy(s,p)
  if(!v)return ''
  const best=v.best,opening=p.leaseOffer?.opening
  return head('客源测算',tag('步行 15 分钟内 '+n(v.nearby)+' 人'))+
    list(v.trials,r=>row('',(r.discount?'市价的 '+(100-r.discount)+'%':'区域市价')+' · '+n(r.homes)+' 户',
      '预计 '+n(r.people)+' 人 · 每日 '+n(r.quantity*1000)+' 公斤',moneyText(r.net),'',cashClass(r.net)))+
    hint('右侧是 30 天收支估算。假设供货充足、其他店维持今日报价，扣除食品、场租、工资和日常开支，未计运费、利息和税费。')+
    (opening?hint('签约方案按 '+n(opening.homes)+' 户估算，首月拟招 '+opening.staff+' 人。'):
      hint('按今日客源，预期收支最好的报价为'+(best.discount?'市价的 '+(100-best.discount)+'%':'区域市价')+'。'+(best.net<=0?'仍可能亏损。':'承租人会在签约时重新估算。'),best.net<=0?'warn':''))+
    (best.blocks.length?list(best.blocks.slice(0,3),r=>row(go('project',r.home),project(s,r.home).name,
      (r.ferry?'需渡船':'步行')+' · 单程 '+n(r.minutes)+' 分钟',n(r.count)+' 人','residence')):'')
}

const outcomes={low10:-10,low5:-5,low2:-2,actual:0,high5:5}
const changeLabels={low10:'降 10%',low5:'降 5%',low2:'降 2%',actual:'原价',high5:'涨 5%'}
const marketName=(s,id)=>firm(s,id)?.name||'市外采购'
const receiptLink=h=>'go:receipt:'+h
const kilo=tonnes=>'¥'+n(tonnes/1000,4)+'/公斤'
export function demandPanel(s,u){
  const f=firm(s,+u.id),tab=u.tab||'low2',q=f&&testPrice(s,f.id,outcomes[tab])
  if(!q)return ['客源试算','shop',empty('这家店最近一次结账时没有对外营业。')]
  const opening=f.lease?.opening
  const customers=q.gained.length?q.gained:q.lost.length?q.lost:q.buyers
  const body=head(f.name,tag(stamp(q.at)))+
    stats(['当日成交',n(q.bought)+' 户'],['当日零售额',exact(q.bills)],['售出',n(q.volume*1000)+' 公斤'])+
    kv(opening&&['签约时预计',n(opening.homes)+' 户'],['当日挂牌价',kilo(q.original)],['结账前存货',n(q.supply*1000)+' 公斤'])+
    head('如果只改这家店的售价')+
    tabs(tab,changeLabels)+
    kv(['试算单价',kilo(q.price)],['购买家庭',n(q.bought)+' → '+n(q.served)+' 户',cashClass(q.served-q.bought)],
      ['新增 / 流失',n(q.gained.length)+' / '+n(q.lost.length)+' 户'],
      ['试算销量',n(q.proposed*1000)+' 公斤'],['试算零售额',exact(q.next),cashClass(q.next-q.bills)])+
    hint('沿用结账时的库存、其他店报价、路程和购买顺序重新计算。试算只看当天销售，企业不会据此调价。')+
    head('其余顾客去了哪里')+
    list(q.rivals,r=>row('go:demand:'+r.id+':actual',marketName(s,r.id),kilo(r.price)+' · 试算转来 '+n(r.switched)+' 户',n(r.count)+' 户','shop'),'没有其他本地店成交。')+
    kv(['可达但只在外市购买',n(q.elsewhere)+' 户'],['本店无法到达',n(q.unreachable)+' 户'])+
    head(q.gained.length?'试算转入的家庭':q.lost.length?'试算转出的家庭':'当天在此购物')+
    pages(customers,u.page,10,r=>row(receiptLink(r.family),household(s,r.family).name,
      r.before===r.after?marketName(s,r.before):marketName(s,r.before)+' → '+marketName(s,r.after),
      r.old===r.bill?exact(r.old):exact(r.old)+' → '+exact(r.bill),'people'),'当天没有家庭在此购物。')
  return ['客源试算','shop',body,actions(btn(go('firm',f.id),'返回企业','factory'),btn('go:economy::market','区域行情','economy'))]
}
export function receiptPanel(s,u){
  const h=household(s,+u.id),r=basketReview(s,+u.id)
  if(!r)return ['家庭比价','shop',empty('这里能回看最近一次全城日结。')]
  const b=h.basket
  let body=head(h.name,tag(stamp(r.at)))+
    row(go('project',b.home),project(s,b.home).name,'结账时的住址',n(b.need*1000)+' 公斤','residence')+
    stats(['实际购买',marketName(s,r.shop)],['实付合计',exact(r.local+r.external)])+
    kv(['本地购入 / 市外补足',exact(r.local)+' / '+exact(r.external)],['本地比价上限',exact(r.priceLimit)])+
    hint('家庭按商品金额和平均出行负担比价。回上家购买时，比较值里的商品金额降低 1.5%，结账仍付标价。超过上限就从外市补足。')
  if(!r.comparisons.length)body+=empty('当天没有可达的本地店。')
  for(const o of r.comparisons){
    const decision=o.id===r.shop?'选中':!o.available?'售罄':!o.onBudget?'超过上限':'未选'
    body+=head(marketName(s,o.id),tag(decision,o.id===r.shop?'good':''))+
      kv(['当日单价',kilo(o.price)],['单程 / 往返票价',n(o.minutes)+' 分钟 / '+exact(2*o.cost)],
        ['轮到本户时库存',n(1000*o.available)+' 公斤'],['按需购足的标价',exact(o.price*b.need)],
        ['比较值'+(o.repeat?' · 上家':'') ,exact(o.value),o.id===r.shop?'good':''])+
      link(go('demand',o.id),'查看这家店的客源试算','shop')
  }
  return ['家庭比价','shop',body,actions(btn('go:family:'+h.id+':money','核对家庭账本','finance'))]
}
