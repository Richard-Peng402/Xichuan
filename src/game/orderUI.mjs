import {goods,sectors} from '../sim/defs.mjs'
import {firm,project,sum,tonnes} from '../sim/common.mjs'
import {settledRows} from '../sim/orders.mjs'
import {offerTo} from '../sim/wholesale.mjs'
import {n,stamp,short,exact,moneyText,head,hint,list,row,btn,actions,go,stats,kv,tag,field,input,select,disabled,empty,pages,nameOf} from './ui.mjs'

const weight=x=>n(x,3)+' 吨'
export function marketLink(s,f){
  if(f.status!=='active'||project(s,f.project)?.type!=='factory'||!Object.keys(sectors[f.sector].inputs).length)return ''
  return row(go('source',f.id),'大宗原料询价','由工厂独立评估区域报价','询价','depot')
}
export function reviewOffer(q){
  return head('企业评估',tag(q.why?'不接受':'可接受',q.why?'warm':'good'))+
    kv(['区域结余 / 可采购上限',weight(q.available)+' / '+weight(q.limit)],['市价 / 近八周均价',exact(q.price)+' / '+exact(q.benchmark)],
      ['现有库存与在途',weight(q.current)],['下单后备货期',q.days+' 天 / 限 '+q.horizon+' 天'],['工资与货款准备金',exact(q.holdback)])+
    (q.why?hint(q.why+'。','warn'):kv(['企业预付',exact(q.value)],['基础运费',exact(q.handling)],['装车完成',stamp(q.until,true)]))+
    hint('装车受货站队列限制。路径按实际发运时的路况选择，桥渡与铁路费用另计。')
}
export function supplyPanel(s,u){
  const f=firm(s,+u.id)
  const title='大宗原料询价'
  if(!f||!marketLink(s,f))return [title,'depot',empty('没有符合条件的工厂。')]
  const depots=s.projects.filter(p=>p.status==='open'&&p.type==='depot')
  if(!depots.length)return [title,'depot',hint('先建成一座城际货站。')]
  const inputs=Object.keys(sectors[f.sector].inputs)
  const data=u.entry||{depot:depots[0].id,good:inputs[0],amount:20}
  const q=offerTo(s,f.id,data.depot,data.good,data.amount)
  return [title,'depot',head(f.name,tag('现金 '+moneyText(f.cash)))+
    hint('从区域市场近三日未售出的原料中询价。工厂保留工资与还款准备金后，才会考虑预付备货。')+
    field('到货站',select('fromPort',data.depot,Object.fromEntries(depots.map(p=>[p.id,p.name])),'到货站'))+
    field('采购原料',select('bulkMaterial',data.good,Object.fromEntries(inputs.map(k=>[k,goods[k]])),'采购原料'))+
    field('询价吨数',input('orderSize',data.amount,20,5000))+
    '<div id="assessment" aria-live="polite">'+reviewOffer(q)+'</div>',
    actions(btn('go:freight:'+f.id+':orders','采购记录','guide'),btn('broker:'+f.id,'转交报价','depot','primary',disabled(!!q.why)))]
}
export function orderList(s,u,id){
  const a=Object.values(s.logistics.orders||{}).filter(o=>!id||o.buyer===id).reverse()
  return hint('常规调度保留最近 220 批。进行中的大宗采购和最近 12 笔已结采购可逐批核对。')+
    pages(a,u.page,10,o=>row(go('order',o.id),'#'+o.id+' '+goods[o.good]+' · '+weight(o.amount),firm(s,o.buyer).name+' · '+short(o.at),o.end?o.returned?'部分退运':'结单':o.finished+' / '+o.count+' 批','depot'),'暂无大宗采购。可在制造企业的经营页询价。')
}
export function orderPanel(s,u){
  const o=s.logistics.orders?.[+u.id]
  if(!o)return ['采购总账','depot',empty('订单明细已归档。')]
  const live=Object.values(s.logistics.cargo).filter(b=>b.order===o.id)
  const all=settledRows(s,o.id).concat(live).sort((a,b)=>a.index-b.index)
  const f=firm(s,o.buyer)
  return ['采购 #'+o.id,'depot',head(f.name+' · '+goods[o.good],tag(o.end?'已结束':'待交付'))+
    stats(['订单',weight(o.amount)],['已入库',weight(o.delivered)],['未交付',weight(tonnes(sum(live,b=>b.amount)))])+
    kv(['货站',nameOf(s,o.depot)],['预付货款',exact(o.value)],['已付运费',exact(o.haulage)],
      ['含铁路运输',weight(o.rail)],['公路及车渡',weight(o.roads)],o.returned&&['已退运',weight(o.returned)],
      ['下单时间',stamp(o.at,true)],o.end&&['全部结单',stamp(o.end,true)])+
    hint('按完成卸货的批次累计。投入生产后，仓库可用数量随消耗变化。退货按付款记录处理。')+
    head('运输批次',tag(o.finished+' / '+o.count+' 批'))+
    pages(all,u.page,12,b=>row(go('batch',b.id),'第 '+b.index+' 批 · '+weight(b.amount),'#'+b.id+' · '+(b.end?short(b.end)+' 结单':'最早 '+short(b.ready)+' 发车'),
      b.status==='delivered'?'已入库':b.end?'已退运':'查看在途','depot')),
    actions(btn('go:firm:'+f.id,'工厂库存','factory'),btn('go:freight:'+f.id+':orders','其他采购','guide'))]
}
