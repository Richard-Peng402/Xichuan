import {phaseName,firmCredit,familyCredit,resaleAsk} from '../sim/creditCycle.mjs'
import {valuation} from '../sim/housing.mjs'
import {project,sum,money} from '../sim/common.mjs'
import {n,pct,pp,exact,moneyText,stamp,head,tabs,hint,actions,btn,row,go,kv,stats,pages,tag,meter} from './ui.mjs'

const colour=q=>q.score<43?'negative':''
function trend(history){
  const list=history.slice(-24)
  if(list.length<2)return hint('每月 1 日关账后更新。两次结算后可查看趋势。')
  const line=(key,color)=>'<polyline stroke="'+color+'" stroke-width="2.3" stroke-linejoin="round" fill="none" points="'+list.map((q,i)=>(6+i*288/(list.length-1))+','+(70-(q[key]-1)*100)).join(' ')+'"/>'
  return '<svg role="img" aria-label="近 24 个结算月的楼价与需求指数，虚线为基准 100" viewBox="0 0 300 134" width="100%">'+
    '<path d="M6 70H294" stroke="#8b928f" stroke-dasharray="3 4"/>'+
    line('houses','#138477')+line('demand','#cf7436')+
    '<g fill="currentColor" font-size="10"><text x="6" y="15" fill="#138477">楼价 '+n(list.at(-1).houses*100,1)+'</text><text x="111" y="15" fill="#c1622c">需求 '+n(list.at(-1).demand*100,1)+'</text><text x="294" y="15" text-anchor="end">基准 100</text><text x="6" y="132">'+stamp(list[0].at-1).slice(0,7)+'</text><text text-anchor="end" x="294" y="132">'+stamp(list.at(-1).at-1).slice(0,7)+'</text></g></svg>'
}
function indicators(s,u,c){
  const m=c.history.at(-1)
  return head('本地信贷',tag(phaseName(c),c.pressure>=.22?'warm':'good'))+
    stats(['风险压力',pct(c.pressure)],['信用利差',pp(c.spread)],['现行基准',pp(s.market.interest)])+
    trend(c.history)+hint('断供、企业欠薪与供应商坏账会推高信用利差，银行缩减新增授信。楼价和需求回落又会影响招商与就业。既有按揭仍按签约利率偿付。')+
    (m?head(stamp(m.at-1).slice(0,7)+' 结算')+
      kv(['周转困难家庭',n(m.short)+' / '+n(m.families)+' 户'],['未就业 / 欠薪',n(m.seeking)+' / '+n(m.wagesLate)+' 人'],['企业承压 / 清算',n(m.distress)+' / '+n(m.bankrupt)+' 家'],
        ['供应商核销',moneyText(m.writeOff)],['银行企业贷款损失',moneyText(m.loanLoss)],['企业所得税',moneyText(m.tax)])+
      head('过去结算')+pages(c.history.slice().reverse(),u.page,12,q=>row('',stamp(q.at-1).slice(0,7)+' · '+q.phase,'企业税 '+moneyText(q.tax)+' · 断供 '+n(q.late)+' 户','利差 '+pp(q.spread))):'')
}
function property(s,u,c){
  const sites=s.projects.filter(p=>p.status==='open'&&p.housing),units=sum(sites,p=>p.units),occupied=sum(sites,p=>p.households.length)
  const f=c.flow,listed=[]
  for(const p of sites)for(const t of p.housing.units)if(t.resale)listed.push({p,t})
  return stats(['楼价指数',n(c.houses*100,1)],['空置率',units?pct(1-occupied/units):'—'],['二手存量',n(listed.length)+' 套'])+
    kv(['本期购买 / 其中二手',n(f.sales)+' / '+n(f.resales)+' 套'],['成交额 / 抵押拍卖',moneyText(f.turnover)+' / '+n(f.auctions)+' 套'],['新增按揭',n(f.originations)+' 户'])+
    hint('区域住房基金接收搬迁出售与抵押拍卖的住房。具备出售许可时，新承租人可买入。挂牌越久折价越大，公有产权出售仍须议会表决。')+
    head('二手住房')+pages(listed,u.page,8,({p,t})=>row('go:units:'+p.id+':trades',p.name+' '+t.unit+' 号',stamp(t.resale.at)+(t.resale.auction?' · 抵押拍卖':' · 搬迁出售')+(p.housing.sell?'':' · 暂停出售'),moneyText(resaleAsk(s,t,valuation(s,p))),'residence'),'暂无二手住房。')+
    head('分栋估价')+pages(sites,u.page,8,p=>row('go:units:'+p.id+':policy',p.name,'已入住 '+n(p.households.length)+' / '+n(p.units)+' 套',moneyText(valuation(s,p)),'residence'),'住宅交付后可查看。')+
    head('按月成交')+pages(c.history.slice().reverse(),u.page,8,q=>row('',stamp(q.at-1).slice(0,7)+' · '+q.sales+' 套','二手 '+q.resales+' 套 · 拍卖 '+q.auctions+' 套',moneyText(q.turnover)))
}
export function familyRating(s,h){
  if(!s.market.credit||!h.local)return ''
  const a=familyCredit(s,h)
  return head('家庭信用',tag(a.grade+' 级 · '+a.score+' 分'))+
    kv(['周转额度 / 已借',moneyText(a.limit)+' / '+moneyText(h.debt)],['新按揭最低首付',a.eligible?pct(a.down):'暂停新增按揭'],
      ['个人风险加息',pp(a.premium)])+
    hint('评估考虑现金缓冲、债务、工资拖欠与房贷履约。信用变化不会提前追缴已借本金。')
}
export function firmRating(s,f){
  if(!s.market.credit||f.service||f.status!=='active')return ''
  const a=firmCredit(s,f),active=f.loans.some(l=>l.kind==='bank'&&l.principal>0)
  return head('企业信用',tag(a.grade+' 级 · '+a.score+' 分'))+
    kv(['抵押折算比例',pct(a.ltv)],['授信余量',moneyText(a.limit)],['新周转贷款年息',pp(money(s.market.interest+1.95+f.losses*.34+a.premium))])+
    hint(active?'银行贷款尚未清偿，不能追加。':'抵押品、负债、连续亏损和逾期影响评估。授信余量不足 1.5 万元时不会放款。')
}
function borrowers(s,u,corporate){
  const rows=[]
  const items=corporate?s.firms:s.families,grade=corporate?firmCredit:familyCredit
  const totals={A:0,B:0,C:0,D:0}
  let late=0,principal=0
  for(const x of items){
    if(corporate?x.service||x.status!=='active':!x.local)continue
    const q=grade(s,x)
    totals[q.grade]++
    const due=corporate?sum(x.loans,l=>l.unpaid)+x.supplierCredit.late:x.mortgage?.missed
    if(due)late++
    principal+=corporate?sum(x.loans,l=>l.principal):x.mortgage?.principal||0
    rows.push({x,q,due})
  }
  rows.sort((a,b)=>a.q.score-b.q.score||a.x.id-b.x.id)
  const type=corporate?'企业':'家庭'
  return stats([type+'数量',n(rows.length)],[corporate?'贷款本金':'按揭本金',moneyText(principal)],[corporate?'贷款或赊销逾期':'断供',n(late)])+
    head('信用分布')+Object.entries(totals).map(([label,amount])=>kv([label+' 级',n(amount)])+meter(amount,rows.length)).join('')+
    hint('从低分到高分排列。点击查看授信条件和还款记录。')+
    pages(rows,u.page,14,({x,q,due})=>row(go(corporate?'firm':'family',x.id)+(corporate?':books':':housing'),x.name,
      due?(corporate?'逾期 '+exact(due):'连续 '+due+' 期未足额还贷'):corporate?'授信余量 '+moneyText(q.limit):'周转额度 '+moneyText(q.limit),
      q.grade+' · '+q.score,corporate?project(s,x.project).type:'people',colour(q)),'暂无'+type+'评级。')
}
export function creditCyclePanel(s,u){
  const tab=u.tab||'cycle',c=s.market.credit
  const body=c?tabs(tab,{cycle:'周期',homes:'楼市',families:'家庭',firms:'企业'})+
    (tab==='homes'?property(s,u,c):tab==='cycle'?indicators(s,u,c):borrowers(s,u,tab==='firms')):
    head('本地信贷与楼市')+hint('这座城市沿用原市场规则。启用后，按月评估居民与企业风险，实际交易和违约将影响楼价、授信与需求。既有按揭和企业贷款保留签约利率。')+
    actions(btn('enableCycle','启用本地信贷','finance','primary'))
  return ['信贷与楼市','finance',body,actions(btn('go:economy','产业与就业','economy'),btn('go:finance','市政财政','finance'))]
}
