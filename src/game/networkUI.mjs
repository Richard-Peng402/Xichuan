import {firmRating} from './creditCycleUI.mjs'
import {clinicLine} from './clinicUI.mjs'
import {dockRow,slotRow} from './handlingUI.mjs'
import {recruitRow} from './hiringUI.mjs'
import {regionRow} from './outboundUI.mjs'
import {shopBook} from './retailUI.mjs'
import {dailyOutput} from '../sim/business.mjs'
import {casesOf,clientBook,commissionBook,serviceMarket} from './businessUI.mjs'
import {stackPanel} from './climateUI.mjs'
import {marketLink,orderList} from './orderUI.mjs'
import {settledRows,batchRecord} from '../sim/orders.mjs'
import {transportRow} from './shiftUI.mjs'
import {rackLayout,rackCount} from '../models/stockyard.mjs'
import {liquidation} from './companyUI.mjs'
import {installed} from '../sim/upgrades.mjs'
import {transitSummary} from './transitUI.mjs'
import {catalog,goods,sectors} from '../sim/defs.mjs'
import {sum,avg,project,firm,person,clock,day,calendar} from '../sim/common.mjs'
import {worksToday,capacities,reliefNames} from '../sim/economy.mjs'
import {icon} from './icons.mjs'
import {h,n,moneyText,exact,pct,pp,stamp,short,span,nameOf,tag,action,btn,sym,link,go,hint,para,head,empty,actions,list,entries,row,projectRow,kv,stats,meter,timeline,tabs,select,field,input,disabled,pages,partyMark,partyName,cashClass} from './ui.mjs'
import {motionRow} from './construction.mjs'
import {travelMode,personRow,tripRow,routeSteps} from './people.mjs'

const operating={active:'运营',bankrupt:'破产清算',closed:'停业'}
const credit={bank:'银行贷款',municipal:'市政贷款',guarantee:'担保贷款'}
const cargo={loading:'备货',waiting:'待转运',transit:'在途',unloading:'卸货',delivered:'已交付',cancelled:'撤单',lost:'核销',returned:'退运'}
const trade={import:'外购',export:'外销',domestic:'本地',works:'建材'}
const orderStatus={dispatch:'调度',external:'外援',travelling:'在途',repair:'现场作业',done:'完成',cancelled:'取消'}
const sectorName=f=>sectors[f.sector]?.name||'公共服务'
const companyRow=(s,f)=>row(go('firm',f.id),f.name,sectorName(f)+' · '+operating[f.status],f.workers.length+' / '+f.target+' 人',project(s,f.project).type)
const quantity=x=>n(x,3)+' 吨'
export function economyPanel(s,u){
  const m=s.market,tab=u.tab||'business'
  const firms=s.firms.filter(f=>f.status==='active')
  let body=row('go:cycle','信贷与楼市','金融周期、成交、家庭与企业信用','','finance')+tabs(tab,{business:'企业',jobs:'劳动力',market:'区域市场',services:'公营机构'})
  if(tab==='business'||tab==='services'){
    const service=tab==='services',arr=tab==='services'?s.firms.filter(f=>f.service):s.firms.filter(f=>!f.service)
    body+=stats(['运营中',arr.filter(f=>f.status==='active').length+' 家'],['本地雇员',n(sum(arr,f=>f.workers.length))],['今日外聘',n(sum(arr,f=>f.external))])+
      pages(arr,u.page,24,f=>companyRow(s,f),service?'公共设施建成后开始按岗位招聘。':'工业、零售或商务设施交付后，企业会招聘和经营。')
    if(!service)body+=head('今日生产与贸易')+kv(['实物产出',quantity(s.stats.output)],s.market.consulting&&['商务交付',casesOf(s.stats.consulting||0)],['进口 / 出口',quantity(s.stats.imports)+' / '+quantity(s.stats.exports)],['累计外销',quantity(s.milestones.exports)])
  }else if(tab==='jobs'){
    body+=stats(['本地受雇',n(sum(firms,f=>f.workers.length))],['今日外聘',n(sum(firms,f=>f.external))],['求职中',n(s.stats.jobseekers)])+
      kv(['今日未满足岗位',n(s.stats.unfilled)],['到岗 / 外聘迟到',n(s.stats.external)+' / '+n(s.stats.externalLate)])+
      row('go:labour','本地招聘','按单位或求职人查看申请与录用线','','people')+regionRow(s)+head('外地雇员进城')+hint('跨城雇员按行业形成供给池，考虑薪资、通勤耗时和费用，从城际货站进城，乘车占用真实运力。')+
      list([...Object.keys(sectors),'public'],k=>row('',sectors[k]?.name||'公共服务','月薪基准 '+exact(m.wages[k]),n(m.external[k]||0)+' / '+n(m.employment[k]||0)+' 人'))
  }else{
    body+=stats(['景气指数',n(m.heat*100)],['基准利率',pp(m.interest)])+
    hint('统一市场给出到岸价格和可吸收的外销量。本地订单先比较可达供货商，尚未卸车的原料不能投产。')+
    list(Object.entries(goods),([k,t])=>row('',t,m.demand[k]!==undefined?k==='services'?'待承接 '+casesOf(m.demand[k]):'可外销 '+quantity(m.demand[k]):'外部供应',exact(m.prices[k])))+
    serviceMarket(s)+head('近期市场')+list(m.records.slice(-5).reverse(),r=>row('',stamp(r.at),'利率 '+pp(r.interest),'景气 '+n(r.heat*100)))
  }
  return ['产业与就业','economy',body,actions(btn('go:population','居民','people'),btn('go:freight','货运批次','depot','primary'))]
}
const shiftLine=(r,cap,title)=>head(title,tag('排班 '+(r.signed+r.external)+' / '+cap))+
  meter(r.arrived,Math.max(1,r.signed+r.external))+kv(['本地签约 / 外聘',n(r.signed)+' / '+n(r.external)],['实际到岗 / 迟到',n(r.arrived)+' / '+n(r.late)],['开班时到岗',n(r.effective)])
export function firmPanel(s,u,f){
  if(!f)return ['用工单位','factory',empty()]
  const p=project(s,f.project),def=sectors[f.sector],caps=capacities(f)
  const office=f.sector==='services'
  const tab=u.tab||(f.service?'staff':'business')
  let body=tabs(tab,f.service?{staff:'用工',records:'记录'}:{business:'经营',staff:'员工',books:'财务',relief:'救助',records:'决策'})
  if(tab==='business'){
    body+=head(sectorName(f)+' · '+operating[f.status],tag('市府持股 '+pct(f.publicEquity)))+
      stats(['现金',moneyText(f.cash)],['应收',moneyText(f.receivable+f.supplierCredit.lent)],[office?'今日交付':'今日产出',office?casesOf(f.outputToday):n(f.outputToday,2)])+
      kv(['产品',def.product],[office?'报价 / 市价':'出厂价 / 市价',moneyText(f.price,2)+' / '+moneyText(s.market.prices[f.sector],2)],
        office?['累计交付',casesOf(f.sold)]:['累计生产 / 售出',n(f.produced,2)+' / '+n(f.sold,2)],['满产日能力',office?casesOf(dailyOutput(f)):n(dailyOutput(f),2)],['预期需求',pct(f.forecast)])+
      (f.lease?kv(['场地月租',exact(f.lease.rent)],['已支付租金',exact(f.lease.paid)])+link('go:firm:'+f.lease.former,'上家企业清算记录','finance'):'')+
      (f.estate?liquidation(s,f):'')+
      (office?commissionBook(f,s):(p.type==='factory'?stackPanel(s,f):'')+head('存货与原料')+list([f.sector,...Object.keys(def.inputs)],g=>row('',goods[g],g===f.sector?'可交付成品':'每单位需 '+n(def.inputs[g],2)+' · 在途 '+n(f.pending[g]||0,3),n(f.stock[g]||0,3)))+
      hint('单位按吨折算。材料到厂、班次出勤和仓储空间共同约束生产。')+shopBook(s,f)+clientBook(f,s))+
      (rackLayout[f.sector]&&f.status==='active'?row('locate:'+p.id,'查看成品堆场',rackLayout[f.sector].label+'每组约 '+rackLayout[f.sector].unit+' 吨，其余留在库内',rackCount(f)+' / '+rackLayout[f.sector].count,'locate'):'')+
      marketLink(s,f)+actions(!office&&btn('go:freight:'+f.id,'相关货运','depot'),btn('tab:staff','查看出勤','people'))+
      head('最新决策')+timeline(f.decisions,3)
  }
  if(tab==='staff'){
    body+=stats(['本地员工',n(f.workers.length)],['目标岗位',n(f.target)],['外聘',f.external])+
      kv(['月薪基准',exact(f.wage)],['最低技能',n(f.skill)+' 级'],['本轮申请 / 未录用',n(f.applied)+' / '+n(f.refused)+' 份'])+recruitRow(f)+
      (worksToday(s,f)?shiftLine(f.day.day,caps.day,'日班')+(caps.night?shiftLine(f.day.night,caps.night,'夜班'):''):hint('今日例休。'))+
      transportRow(s,f)+head('职工名册')+pages(f.workers,u.page,16,id=>personRow(s,person(s,id)))
  }
  if(tab==='books'){
    const r=f.records.at(-1),m=f.month
    body+=row('go:credit:'+f.id,'企业往来','应收 '+moneyText(f.supplierCredit.lent)+' · 应付 '+moneyText(f.supplierCredit.owed),f.supplierCredit.late?'逾期':'账期','finance')+
      firmRating(s,f)+liquidation(s,f)+head('本月经营')+kv(['营业收入',exact(m.revenue)],['进货与运营',exact(m.cost)],['薪资',exact(m.wages)],!office&&['库存量',quantity(sum(Object.values(f.stock)))],['欠薪',exact(f.unpaid)])+
      (r?head('最近结算')+kv(['结算日',stamp(r.at)],['利润',exact(r.profit),cashClass(r.profit)],['纳税',exact(r.tax)],['分红',exact(r.dividend)],['结余现金',exact(r.cash)]):empty('下月初结算。'))+
      head('贷款与担保')+list(f.loans,l=>row('',credit[l.kind]||'贷款',pp(l.rate)+' 年息 · '+l.term+' 个月','余 '+moneyText(l.principal)))+
      head('历次利润')+list(f.records.slice(-10).reverse(),r=>row('',stamp(r.at)+' 结算','纳税 '+moneyText(r.tax),moneyText(r.profit),'',cashClass(r.profit)))
  }
  if(tab==='relief'){
    const method=u.method||'grant'
    const pending=s.motions.filter(r=>r.type==='relief'&&r.data.firm===f.id).reverse()
    body+=stats(['现金',moneyText(f.cash)],['欠薪',moneyText(f.unpaid)],['贷款',moneyText(sum(f.loans,l=>l.principal))])+
      hint('救助须经议会表决。资金来自一般预算，经营失败可能产生损失、继续失业或触发担保代偿。')+
      (f.status==='active'?field('救助方式',select('reliefType',method,reliefNames,'救助方式'))+
        (method==='tax'?hint('减税期间可能减少市府收入。'):method==='purchase'?kv(['买入剩余股权',exact(Math.ceil(f.capital*(1-f.publicEquity)))]):
        field('救助金额（元）',input('amount',Math.min(300000,Math.max(50000,Math.floor(f.capital*.3))),1000,Math.floor(Math.max(50000,f.capital*2)))))+
        (method==='guarantee'?hint('企业违约时，市府承担扣除追偿款后净损失的 60%。','warn'):'')+
        actions(btn('relief:'+f.id,'提交救助议案','meeting','primary',disabled(pending.some(m=>m.status==='queued')))):hint('企业已退出经营。'))+
        head('救助记录')+list(pending,motionRow)
  }
  if(tab==='records')body+=head('经营档案')+kv(['开业',stamp(f.opened)],['当前状态',operating[f.status]],['招聘上限',f.max+' 人'],['重组经历',f.restructured?'有':'无'])+timeline(f.decisions,32)
  return [f.name,p.type,body,actions(btn('go:project:'+p.id,'查看设施',p.type),btn('go:economy','产业与就业','economy')),sym('locate:'+p.id,'locate','定位')]
}
export const batchBy=batchRecord
const destination=(s,x)=>x?nameOf(s,x):'区域直达'
export function freightPanel(s,u){
  const l=s.logistics,t=+u.id,tab=u.tab||'active'
  const relevant=b=>!t||t===b.seller||t===b.buyer
  const active=Object.values(l.cargo).filter(relevant),old=l.closed.filter(relevant).reverse()
  const items=tab==='active'?active:tab==='closed'?old:tab==='issue'?[...active,...old].filter(b=>b.retries||b.reason):[...active,...old].filter(b=>b.kind==='works')
  const body=(t?hint(firm(s,t)?.name+' 相关货物'):'')+
    stats(['未完成',active.length+' 批'],['在途',quantity(sum(active.filter(b=>b.status==='transit'),b=>b.amount))],['全市已交付',n(l.arrived/1000,2)+' 千吨'])+
    dockRow(s)+tabs(tab,{active:'进行中',closed:'已结束',issue:'延误',works:'建材',orders:'采购'})+
    (tab==='orders'?orderList(s,u,t):
    hint('单批上限 20 吨。城际货站每小时可装卸 30 吨，公路、渡轮与铁路按实际行程占用运力。')+
    pages(items,u.page,22,b=>row(go('batch',b.id),'#'+b.id+'　'+goods[b.good]+' · '+quantity(b.amount),destination(s,b.from)+' → '+destination(s,b.to),cargo[b.status]||'结束',b.kind==='works'?'build':'depot'),tab==='active'?'目前没有未完成的批次，可查看已结束的货单。':'暂无货单。'))
  return ['货运批次','depot',body,actions(btn('go:economy','产业','economy'),btn('go:traffic','实际通行','road'))]
}
export function batchSteps(s,b){
  return b?[...(b.route||[]),...(s.traffic.trips[b.trip]?.steps||[])]:[]
}
function consignment(s,b){
  if(!b.order)return ''
  const same=r=>r.order===b.order
  const moving=Object.values(s.logistics.cargo).filter(same)
  const done=settledRows(s,b.order)
  const r=[...done,...moving].sort((a,b)=>a.index-b.index)
  const next=r.find(q=>q.index===10&&s.logistics.cargo[q.id])
  const onHand=sum(done.filter(q=>q.status==='delivered'),q=>q.amount)
  return (s.logistics.orders?.[b.order]?row(go('order',b.order),'采购总账 #'+b.order,'企业采购与逐批到货记录','','guide'):'')+head('同一订单',tag('第 '+b.index+' / '+b.orderCount+' 批'))+
    kv(['下单',quantity(b.orderAmount)],['尚待交付',quantity(sum(moving,x=>x.amount))],
      [r.length===b.orderCount?'已经卸货':'近期记录内已卸货',quantity(onHand)])+
    actions(b.index>1&&r.some(q=>q.index===b.index-1)&&btn('go:batch:'+(b.id-1),'上一批','back'),
      b.index<b.orderCount&&btn('go:batch:'+(b.id+1),'下一批','next'),
      b.orderCount>=10&&next&&next.id!==b.id&&btn('go:batch:'+next.id,'第 10 批','depot'))
}
export function batchPanel(s,u,b){
  if(!b)return ['货运单','depot',empty('该批货物已计入运输总量。')]
  const steps=batchSteps(s,b),trip=s.traffic.trips[b.trip],run=s.traffic.runs[trip?.run]
  return ['货运 #'+b.id,'depot',head(trade[b.kind]+' · '+goods[b.good],tag(cargo[b.status]||'结束'))+
    kv(['重量',quantity(b.amount)],['货值',exact(b.value)],b.credit&&['其中赊销',exact(b.credit)],b.invoice&&['往来发票','#'+b.invoice],['在途费用',exact(b.transitCost+(trip?.cost||0))],['发运端',destination(s,b.from)],['卸货端',destination(s,b.to)],['下单',stamp(b.at,true)],['可发运',stamp(b.ready,true)],b.depart&&['发车',stamp(b.depart,true)],b.arrival&&['抵达',stamp(b.arrival,true)],b.end&&['结单',stamp(b.end,true)],['重发 / 改道',n(b.retries)+' / '+n(steps.filter(r=>r.denied&&r.start&&r.reason?.includes('寻路')).length)])+
    slotRow(s,b)+(run?row('go:project:'+run.project,run.label,'正等待装运',short(run.at),'time'):'')+
    (b.reason?hint(b.reason,'warn'):'')+consignment(s,b)+head('实际运输')+(b.direct?hint('货站投用前的场外建材直供。'):routeSteps(s,steps))+
    list([b.from,b.to].filter(Boolean),id=>projectRow(project(s,id))),actions(steps.some(r=>r.via?.length)&&btn('route','查看路线','pin'),s.logistics.cargo[b.id]&&btn('until:batch:'+b.id,'等待卸货','fast','primary'),btn('go:freight','所有批次','depot'))]
}
export function trafficPanel(s,u){
  const t=s.traffic,st=s.stats,tab=u.tab||'now'
  const active=Object.values(t.trips).filter(v=>v.kind!=='shuttle'),recent=t.past.slice().reverse()
  let body=row('go:streets','信号与停车','路口配时、路边泊位与公共停车场','','road')+stats(['今日行程',n(st.trips)],['迟到',n(st.late)],['满员滞留',n(st.denied)])+tabs(tab,{now:'实时',lines:'班次',recent:'行程',lost:'中断',data:'日计'})
  if(tab==='now'){
    const vehicles=t.vehicles.filter(v=>v.start<=s.now&&v.end>s.now)
    body+=kv(['在途含等候',n(active.length)+' 次'],['当下移动车辆',n(vehicles.length)],['今日登乘',n(st.boardings)],st.charterDenied&&['班车满员未上',n(st.charterDenied)+' 人'],['今日轮渡 / 桥梁',n(st.viaFerry)+' / '+n(st.viaBridge)],s.projects.some(p=>p.type==='rail'&&p.status==='open')&&['轨道客货',n(st.railPassengers)+' 人次 / '+n(st.railTonnes,3)+' 吨'])+
      head('正在出行')+pages(active,u.page,20,r=>row(r.person?go('person',r.person)+':trips':r.kind==='freight'?go('batch',r.ref.id):'',r.person?person(s,r.person)?.name:r.kind==='freight'?'货运':r.kind==='external'?'跨城雇员':'市政服务',destination(s,r.from)+' → '+destination(s,r.to),clock(r.start)+' 出发','road'),'此刻无在途记录。可推进至早高峰。')
  }else if(tab==='lines'){
    const lines=s.projects.filter(p=>p.underground&&!['cancelled','removed'].includes(p.status))
    body+=head('地铁',tag(lines.filter(p=>p.on).length+' 条运行'))+
      list(lines,p=>row(go('project',p.id),p.name,p.issue||('站距 '+p.length+' 米 · '+(p.on?'运行中':'待投运')),n(p.passengers)+' 人次','rail'),'在两处街道节点间开通地下客运，地表建筑可保留。')+
      actions(btn('metroTool','新建地铁','rail'))+transitSummary(s,u)
  }
  else if(tab==='recent'||tab==='lost')body+=pages(tab==='recent'?recent:t.lost.slice().reverse(),u.page,18,r=>tripRow(s,r,r.person?person(s,r.person)?.name+' · ':''),'暂无对应记录。')
  else body+=kv(['平均在途',st.trips?n(st.minutes/st.trips,1)+' 分钟':'—'],['换乘次数',n(st.transfers)],['未到达',n(st.stranded)],['接园迟到',n(st.pickupLate)],['跨城到岗',n(st.external)],['货物运抵',quantity(st.delivered)])+
    head('近期记录')+list(s.history.slice(-10).reverse(),r=>row('',stamp(r.at),'迟到 '+r.late+' · 受阻 '+r.stranded+' · 轮渡 '+r.viaFerry,r.trips+' 次'))
  return ['交通运行','road',body,actions(btn('go:compare','通行对照','branch'),btn('go:policy','调整班次','time'),btn('until:peak','早高峰','fast','primary'))]
}
function serviceItem(label,total,used,want,unit){
  return head(label,tag(n(total)+' '+unit))+meter(used,total,total<want?'warning':'')+
    kv(['供应 / 需求',n(used)+' / '+n(want)+' '+unit,total<want?'bad':''])
}
export function servicesPanel(s,u){
  const t=s.service,v=s.services,tab=u.tab||'utilities'
  let body=row('go:response','医疗与公共安全','综合医院、公安、消防与应急演练','','health')+row('go:downtime','停用日历','预约、复通和换乘影响','','time')+row('go:climate','环境与排水','空气、噪声、泵站与降雨试算','','park')+tabs(tab,{utilities:'水电',social:'民生',waste:'环卫',work:'养护'})
  if(tab==='utilities'){
    body+=serviceItem('电网',t.power,t.powerUsed,t.powerDemand,'千瓦')+serviceItem('供水',t.water,t.waterUsed,t.waterDemand,'吨')+
      hint('水电按相连管网分配，多个孤立片区的供需不能相互抵扣。')+
      list(t.grids,g=>row('grid:'+g.id,'管网 '+g.id+' · '+g.sites.length+' 处用地','用电 '+n(g.kwUsed)+' / '+n(g.kw)+' 千瓦','水 '+n(g.waterUsed)+' / '+n(g.water)+' 吨','power'))+
      head('待恢复设施')+list(s.projects.filter(p=>p.status==='open'&&!p.on),projectRow,'当前无停用设施。')
  }else if(tab==='social'){
    body+=clinicLine(s)+row('go:schools','入学与毕业','学段设置、职校、大学和课时记录','','school')+kv(['教育经费',pp(s.policy.education)],['医疗经费',pp(s.policy.health)],['巡逻经费',pp(s.policy.safety)],['托育闭园',s.policy.careClose+' 时'])+
      head('服务分配')+list(s.projects.filter(p=>catalog[p.type].seats&&p.response!=='fire'&&p.status==='open'),p=>{
        const homes=s.families.filter(f=>f.local&&f[p.type]===p.id)
        return row(go('project',p.id),p.name,homes.length+' 户已匹配 · 设计 '+installed(p)+' 人',pct(firm(s,p.firm)?.workforce),p.type)
      })+hint('设施显示今日匹配家庭数与人员到岗比例。家庭按真实交通可达性和空余容量分配。')
  }else if(tab==='waste'){
    body+=stats(['空气质量',n(v.air)],['积压地块',v.dirty],['地表径流',n(v.runoff)])+kv(['垃圾累计产生',n(v.generated)+' 千克'],['待清运 / 车载',n(v.waiting)+' / '+n(v.loaded)+' 千克'],['场内待处理',n(v.received)+' 千克'],['日处理能力',n(v.capacity)+' 千克'],['累计回收 / 填埋',n(v.recovered)+' / '+n(v.landfill)+' 千克'])+
      head('清运车次')+list(v.routes.slice(-12).reverse(),b=>row(go('project',b.origin),nameOf(s,b.origin),short(b.created)+' → '+nameOf(s,b.plant),n(b.amount)+' 千克','recycle'))
  }else body+=kv(['养护经费',pp(s.policy.maintenance)],['施工中',v.work.filter(w=>!w.end).length+' 单'])+
    head('调度记录')+list(v.work.slice(-10).reverse(),w=>row(go('project',w.project),nameOf(s,w.project),stamp(w.at)+' · '+w.crew+' 人 / 零件 '+w.parts,orderStatus[w.state],'settings'))+
    head('完好率最低的设施')+list(s.projects.filter(p=>p.status==='open').sort((a,b)=>a.condition-b.condition).slice(0,10),p=>row(go('project',p.id),p.name,'日养护 '+exact(p.dailyCost),pp(p.condition),p.type))
  return ['公共服务','health',body,actions(btn('go:policy::social','调整经费','meeting'),btn('go:layers','管网图层','layers','primary'))]
}
