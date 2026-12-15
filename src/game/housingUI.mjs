import {familyRating} from './creditCycleUI.mjs'
import {challengeRow} from './landReviewUI.mjs'
import {day,project,household,money,sum} from '../sim/common.mjs'
import {titleAt,housingShare,valuation,buyQuote} from '../sim/housing.mjs'
import {assessment,commuteOf} from '../sim/landRights.mjs'
import {assemblyBudget} from '../sim/finance.mjs'
import {go,n,exact,moneyText,short,stamp,pct,pp,tag,btn,link,hint,head,actions,list,row,kv,stats,meter,select,field,pages,nameOf,disabled,tabs} from './ui.mjs'

export function propertyName(p){
  if(p.purchase?.approved)return '市政府 · 待清场'
  if(!p.housing)return p.owner
  const lessors=new Set(p.housing.units.map(t=>t.lessor))
  return lessors.size>1?'分户持有 · '+n(lessors.size)+' 方':[...lessors][0]
}
function moveRow(s,record){
  const h=household(s,record.family)
  const situation=h.local?h.home?nameOf(s,h.home):'自行找房中':'迁往城外'
  return row('go:family:'+h.id,h.name,(record.owner?'产权人':'租户')+' · '+situation,record.settled?'已签约':!h.local?'已离开':record.left?'过渡中':'未交地','people')
}
export function unitPanel(s,u){
  const p=project(s,+u.id),book=p?.housing
  if(!book)return ['住房登记','residence',hint('住宅交付后将按房号登记产权及租约。')]
  const a=p.purchase,owners=book.units.filter(t=>t.owner).length
  const tab=u.tab||'units'
  const publicHolding=p.finance.share>0
  const queued=p.motions.map(i=>s.motions[i-1]).find(m=>m.type==='sales'&&m.status==='queued')
  let body=head(p.name)+tabs(tab,{units:'分户',policy:'产权',trades:'交易',...(a?{impact:'搬迁'}:{})})
  if(tab==='units'){
    body+=stats(['自住',owners+' 户'],['出租',p.households.length-owners+' 户'],['空置',p.units-p.households.length+' 套'])+
      pages(book.units,u.page,16,t=>{
        const f=household(s,t.resident)
        return row(f?'go:family:'+f.id:'',t.unit+' 号 · '+(f?.name||'空置'),'产权人 '+t.lessor,t.owner?'自住':f?exact(f.rent)+'/月':'','residence')
      })
  }else if(tab==='policy'){
    body+=kv(['登记产权',propertyName(p)],['市府持有份额',pct(housingShare(p))],['单套估价',exact(valuation(s,p))],
      ['新售许可',book.sell?'可由住户申请':'只租不售'],['已售 / 允许出售',book.units.filter(t=>t.sold).length+' / '+(book.quota||0)+' 套'],
      ['非公产权累计房产税',moneyText(book.tax)],['非公产权累计养护费',moneyText(book.maintenance)])+
      hint('居民可在住满三个月后考虑买下现住房。家庭核对首付、应急存款与月供。发生持续断供时，银行会处置抵押住房。')
    if(publicHolding&&p.status==='open'&&!p.purchase){
      body+=head('公共住房处置')+hint('每栋由议会单独审议。开放购买后，最多出售 35% 的套数，独户住宅可出售整栋。停止新售不影响既有产权。')
      body+=queued?row('go:motion:'+queued.id,queued.title,'正在审议',short(queued.due),'vote'):actions(btn('sales:'+p.id,book.sell?'提议停止新售':'提议向承租户开放购买','vote','primary'))
    }else if(!publicHolding)body+=hint('开发商决定租售比例。公寓保留一半长租房源。')
  }else if(tab==='trades'){
    body+=kv(['开发商累计售房款',moneyText(book.receipts)],book.resaleReceipts&&['区域基金二手成交额',moneyText(book.resaleReceipts)],['非公租赁净收入',moneyText(p.privateRent||0)],['抵押拍卖',n(book.foreclosed)+' 次'])+
      head('产权变动')+pages(book.transactions.slice().reverse(),u.page,15,t=>row('go:family:'+t.family,t.unit+' 号 · '+t.text,stamp(t.at)+' · '+household(s,t.family)?.name,exact(t.value)),'暂时没有产权变动。')
  }else if(a){
    const moves=a.moves||[]
    body+=stats(['原住户',moves.length],['已重新签约',moves.filter(v=>v.settled).length],['迁往城外',moves.filter(v=>!household(s,v.family)?.local).length])+
      hint('进入原家庭档案的住房页，可核对补偿、去向、通勤与学位。')+
      pages(moves,u.page,18,m=>moveRow(s,m),'没有需要搬离的住户。')
  }
  return ['住房登记','residence',body,actions(btn('go:project:'+p.id,'工程档案',p.type),btn('go:land:'+p.id,'用地与征收','branch'))]
}
const minLabel=v=>v!=null?v+' 分钟':'暂无记录'
export function familyHousing(s,f,home){
  const t=titleAt(home,f),m=f.mortgage,prior=project(s,f.relocation?.project),x=prior?.purchase
  let body=home?head(home.name,tag(f.owner?'产权自住':'承租'))+
    kv(['房号',t?.unit||'—'],['当前产权人',t?.lessor||home.owner],['入住',stamp(f.leaseAt??f.at)],!f.owner&&['月租',exact(f.rent)])+
    link('go:units:'+home.id,'整栋住房登记','residence'):hint(f.local?'正在自行寻找住所。':'家庭已迁出本市。')
  body+=familyRating(s,f)
  if(f.owner&&m){
    body+=head('住房抵押贷款')+meter(m.paid,m.original)+kv(['成交价',exact(t.value)],['首付',exact(money(t.value-m.original))],
      ['贷款余额',exact(m.principal)],['固定年利率',pp(m.rate)],['月供',exact(m.instalment)],['已还本金',exact(m.paid)],['已付利息',exact(m.interest)],
      ['剩余期数',m.months+' 个月'],['连续未足额',m.missed+' 期'])
  }else if(f.owner)body+=hint('家庭持有本套产权，当前无住房贷款。')
  else if(t){
    const q=buyQuote(s,f,home)
    if(q&&!home.purchase)body+=head('家庭购房评估')+kv(['现住房估价',exact(q.price)],['拟付首款',exact(q.down)],['保留应急金',exact(q.buffer)],['稳定税后月薪',exact(q.net)],
      ['预计月供',exact(q.instalment)],['含税及维护月支出',exact(q.total)])+hint(q.reason||'具备购买能力，家人正在权衡储蓄和安家。')
  }
  const source=home?.purchase?home:prior
  const purchase=source?.purchase,award=purchase?.awards?.find(v=>v.family===f.id),record=purchase?.moves?.find(v=>v.family===f.id)
  if(record){
    body+=head('原住房 · '+source.name)+kv(['登记关系',record.owner?'产权人':'租户'],['产权补偿',award?.paid?exact(award.amount):award?'等候拨款':'无'],
      award?.paid&&['结清抵押',exact(award.loanPaid)],award?.paid&&['净得款',exact(award.net)],record.left&&[record.early?'搬出时间':'交地时间',stamp(record.left)])+
      hint(!record.owner?'按照征收制度，租住者自行寻找住所。':purchase.approved?'产权补偿已结算。':'待审批，补偿款尚未拨付。')
    const bill=s.motions[purchase.motion-1],claim=bill?.land?.claims.find(c=>c.family===f.id)
    if(claim)body+=row(go('objections',bill.id),claim.reason,claim.request?'曾申请延长找房期':'曾提出估值异议',bill.land.resolution?'已复核':'登记在案','people')
    if(record.search)body+=head('交地前的找房记录',tag(record.early?'提前搬迁':'自行寻找'))+
      kv(['首次看房',stamp(record.search.first)],['参与找房',record.search.days+' 天'],['看过的可租方案',n(record.search.offers)+' 次'],
        ['最后一轮',stamp(record.search.at)+' · 第 '+(record.search.order||'—')+' 顺位'],['结果',record.search.result])
    if(record.left){
      const settled=record.settled
      body+=head('搬迁之后')+kv(['签约用时',settled?Math.ceil((settled-record.left)/day)+' 天':f.local?'仍在找房':'已经迁出'],settled&&['首次新租约',nameOf(s,record.newHome)],
        !record.owner&&settled&&['月租变化',exact(record.rent)+' → '+exact(record.newRent)],['原通勤用时',minLabel(record.work)],['近期通勤',minLabel(commuteOf(s,f,record.left))],
        ['原学校 / 当前学校',nameOf(s,record.school)+' / '+nameOf(s,f.school)],['原日托 / 当前日托',nameOf(s,record.care)+' / '+nameOf(s,f.care)])
    }
    body+=link('go:land:'+source.id,'查看征收记录','branch')
  }
  return body
}
export function landPanel(s,u){
  const p=project(s,+u.id)
  if(!p)return ['土地与征收','branch',hint('找不到用地。')]
  const a=p.purchase,o=p.purchaseOffer,v=a||assessment(p,s)
  const final=!!a?.approved,commercial=assemblyBudget(s,v.amount,'商业开发')
  let body=head(p.name,tag(final?p.removedAt?'已拆除':'已付款':a?'待审议':'估价'))+
    kv(['产权补偿',exact(v.compensation)],['场地清理',exact(v.clearance)],['合计',exact(v.amount)],a&&['取得方式',a.description],
      a&&['用途',a.purpose],a&&['租赁家庭',a.tenantCount+' 户'],final&&['清场日期',stamp(a.clearAt,true)])+
    hint('只有登记产权人取得补偿。市府持有的产权份额不向自身支付补偿。抵押住房先结清贷款。')
  if(a?.motion)body+=challengeRow(s.motions[a.motion-1])+row('go:motion:'+a.motion,s.motions[a.motion-1].title,final?'拨款已执行':'等待表决',short(s.motions[a.motion-1].due),'vote')
  if(final&&a.source)body+=kv(['建设专户',moneyText(a.source.capital)],['一般预算',moneyText(a.source.cash)])
  if(!a&&p.lastPurchase?.motion)body+=challengeRow(s.motions[p.lastPurchase.motion-1])
  if(!a&&p.status==='open'){
    body+=head('取得土地')+hint('公共工程和城市更新可申请未占用的建设专款。商业开发只用一般预算。'+(!commercial.ok?'目前一般预算不足。':''))+
      field('用途',select('purpose','公共工程',{'公共工程':'公共工程','城市更新':'城市更新','商业开发':'商业开发'},'取得用途'))
    if(o)body+=hint(stamp(o.at)+' 征询，'+(o.all?'全体同意按评估价转让。变更估价后须重新征询。':o.buyers.filter(b=>!b.accept).length+' 方拒售，仍可提请征收。'))
    body+=actions(v.awards?.length&&btn('inquire:'+p.id,'询问产权人','meeting'),btn('acquire:'+p.id,'提请审议','vote','negative',disabled(!!p.order)))
  }
  const awards=v.awards||[]
  body+=head(final?'补偿去向':'拟补偿对象',tag(awards.length+' 方'))+
    pages(awards,u.page,16,v=>{
      const buyer=o?.buyers.find(b=>b.family===v.family&&b.name===v.name)
      return row(v.family?'go:family:'+v.family+':housing':'',v.name,v.paid?v.family?'抵押结清 '+exact(v.loanPaid):'已付给产权持有方':buyer?.reason||'按产权评估',moneyText(v.amount),'residence')
    },'没有需要补偿的外部产权人。')
  return ['土地与征收','branch',body,actions(p.housing&&btn('go:units:'+p.id+(a?':impact':''),a?'住户去向':'住房登记','people'),btn('go:ledger:'+p.id,'财政记录','finance'))]
}

