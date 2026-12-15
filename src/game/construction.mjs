import {responseProject} from './responseUI.mjs'
import {responsePlan} from '../sim/responsePlan.mjs'
import {facadePanel} from './facadeUI.mjs'
import {edition,themes} from '../sim/editions.mjs'
import {dockRow} from './handlingUI.mjs'
import {closuresRow} from './downtimeUI.mjs'
import {regionRow} from './outboundUI.mjs'
import {streetOptions,frontSummary,editFront} from './frontageUI.mjs'
import {mstatus} from './petitions.mjs'
import {parcelEffects,surveyEffects} from './climateUI.mjs'
import {ticket} from '../sim/network.mjs'
import {eligibleCampus} from '../sim/education.mjs'
import {nextTrain,railSeats,railWagons,metroSeats,railPassenger} from '../sim/rail.mjs'
import {tenant} from './companyUI.mjs'
import {installed,upgrades,canImprove,demandRatio} from '../sim/upgrades.mjs'
import {terms,permit} from './contractUI.mjs'
import {propertyName} from './housingUI.mjs'
import {catalog,designs,backgrounds,funding,sectors,statusNames,groups} from '../sim/defs.mjs'
import {alive,day,sum,project,firm,household,clamp} from '../sim/common.mjs'
import {layouts,initialPlan,recommendations,areas,areaPlan} from '../sim/plans.mjs'
import {quote} from '../sim/land.mjs'
import {available,fundingPlan,loanCapacity} from '../sim/finance.mjs'
import {urgentRepair,repairPrice} from '../sim/services.mjs'
import {forecast} from '../sim/council.mjs'
import {considerBlueprint,suggestFunding,acquisitionCost} from '../sim/projects.mjs'
import {icon} from './icons.mjs'
import {h,n,moneyText,exact,pct,pp,stamp,short,span,nameOf,tag,action,btn,sym,link,go,hint,para,head,empty,actions,list,entries,row,projectRow,projectState,kv,stats,meter,timeline,tabs,select,field,input,disabled,pages} from './ui.mjs'

const funds=Object.fromEntries(Object.entries(funding).map(([k,v])=>[k,v.name]))
const directions=['南','东','北','西']
const roadForms={grid:'直线 / 折线',curve:'圆弧弯道',flyover:'上跨立交'}
const roadTips={curve:'东西和南北各留 60 米以上 · R 切换弯向',flyover:'直线跨过已有街道 · 两侧各留至少 120 米'}
const roadDetails={curve:'弯道两端与普通街道相接，弧线和引道中段不设路口及建筑入口。',flyover:'坡道从两端接入路网，桥下街道独立通行。可从坡脚另接圆弧弯道到桥下街道，形成互通。'}
const industries=Object.fromEntries(Object.entries(sectors).filter(([k])=>!['retail','services'].includes(k)).map(([k,v])=>[k,v.name]))
const zoning={residence:'公寓',villa:'庭院住宅',shop:'商铺',office:'商务办公'}
export const names=['青瓦','浅石','暖陶','棕砖','海蓝','砂岩']
export const titleOf=m=>m.status==='queued'?(m.reconsidered?'复议':'表决')+' · '+short(m.due):mstatus[m.status]
export const motionRow=m=>row(go('motion',m.id),m.title,m.sponsor+' · '+titleOf(m),m.status==='queued'?'待议':m.votes.length?m.yes+' / '+m.votes.length:'','vote',m.status==='denied'?'negative':'')
export function createDraft(s,area='start'){
  if(area!=='start')return areaPlan(s,+area).map(a=>({...a,include:!a.existing,extension:false}))
  const normal=initialPlan(s).length
  return recommendations(s,true).map(({i,spec,project})=>({spec:{...spec},mode:suggestFunding(s,spec),existing:project?.id,include:i<normal&&!project,extension:i>=normal}))
}
export function recalc(s,draft){
  const chosen=draft.filter(a=>a.include&&!a.existing)
  return considerBlueprint(s,chosen)
}
function draftList(s,draft,result,extension){
  return '<div class="draft">'+draft.map((a,i)=>{
    if(a.extension!==extension)return ''
    const p=a.spec,t=catalog[p.type],actual=project(s,a.existing)
    if(actual)return projectRow(actual)
    const q=result.items.find(j=>j.spec===p)
    const mode=p.type==='zone'?tag('市场选型'):select('mode'+i,a.mode,funds,p.label+'投资方式','data-mode="'+i+'"')
    const use=p.type==='zone'?zoning[p.landUse]+' · 限高 '+p.cap+' 层':p.type==='factory'?industries[p.sector]:t.name+(p.floors?' '+p.floors+' 层':'')
    return `<div class="draftItem ${a.include?'':'omit'}">
    <label><input type="checkbox" data-choose="${i}" ${a.include?'checked':''}>${icon(p.type,16)}<span>${h(p.label)}<small>${h(use)}${q&&q.site.cost?' · '+moneyText(q.site.cost):''}</small></span></label>
    ${a.include?mode:link('suggest:'+i,'单项选址','pin')}
    </div>${editFront(a,i)}`
  }).join('')+'</div>'
}
export function blueprintPanel(s,u){
  const {draft,result,draftArea='start'}=u
  const baseCount=draft.filter(a=>!a.extension&&!a.existing).length
  const a=available(s),plan=layouts[s.map],groups=areas(s.map),area=groups[draftArea]
  const options=Object.fromEntries([['start',plan.name+' · 首期与扩建'],...groups.map((x,i)=>[i,x.name])])
  const along=draftArea==='street'
  let body=field('用地方案',select('draftArea',draftArea,streetOptions(s,options),'用地方案'))+(along?frontSummary(s,u):para((area||plan).text))
  if(!along&&s.projects.some(p=>p.on&&p.type==='depot'))body+=link('go:siting:'+(s.projects.some(p=>p.type==='school'&&p.on)?'clinic':'school'),'选址比较 · 步行 15 分钟覆盖','pin')
  const count=draft.filter(a=>a.include).length
  const built=result.items.some(q=>q.site.type!=='zone')
  if(built)body+=tabs(u.renderPlan||'ghost',{ghost:'规划',actual:'建成预览',off:'现状'},'renderPlan')
  if(built&&u.renderPlan==='actual')body+=hint('仅预览建成效果。委托用地保留蓝色边界，尚未拨款或施工。')
  if(result.ok&&count){
    body+=stats(['公共出资',moneyText(result.publicCost)],['市场出资',moneyText(result.privateCost)],['可用资金',moneyText(a.total)])
    if(!result.affordable)body+=hint('公共出资超出可用资金，议会可能拒绝拨款。可改招商或减少本期项目。','warn')
    else if(result.publicCost>a.capital)body+=hint('用完建设专户后，预计还需占用一般预算 '+moneyText(result.publicCost-a.capital)+'，请为日常运营留出资金。','warn')
    if(area){
      const add=k=>sum(result.items,q=>q.site[k]||0)
      const lots=result.items.filter(q=>q.site.type==='zone').length
      body+=hint('建成可提供 '+add('units')+' 套住房、'+add('jobs')+' 个岗位。'+(lots?'另有 '+lots+' 块委托用地，开发商按需求决定是否进场。':''))
    }
  }else if(!result.ok)body+=hint(result.error,'bad')
  for(const [i,item] of draft.entries()){
    if(item.spec.type!=='factory'||!item.include)continue
    const title=area||along?item.spec.label+' · 行业':'本地生产行业'
    body+=field(title,select(area||along?'industry'+i:'draftIndustry',item.spec.sector,industries,title,'data-industry="'+i+'"'))
  }
  if(baseCount)body+=head(along?'沿街地块':area?'本期工程':'首期工程',link('draftToggle',draft.some(a=>a.include&&!a.extension)?'取消本期':'选中本期'))+draftList(s,draft,result,false)
  if(!area&&!along)body+=head('后续扩建')+hint('建议入住后再议跨岸工程。未选中的项目可单独查看选址、申请贷款或先保留规划。')+draftList(s,draft,result,true)
  if(!baseCount&&!along)body+=head(area?'已规划项目':'首期工程')+draftList(s,draft,result,false)
  const footer=(count?hint('每项独立审议或招商，获批后按施工进度付款。'):'')+actions(btn('framing','看全图','compass'),count?btn('blueSubmit','提交 '+count+' 项工程','check','primary',disabled(!result.ok)):btn('go:projects','查看工程簿','list','primary'))
  return [along?'沿街规划':baseCount&&!area?'开局蓝图':'扩建蓝图','blueprint',body,footer]
}
export function defaultDesign(t){
  const def=catalog[t]
  if(def.linear)return {bend:false}
  const design={turn:null,skin:0}
  if(def.levels){design.floors=def.levels[2];design.style=0}
  if(t==='factory')design.sector=def.sector
  if(t==='zone'){design.landUse='residence';design.cap=7}
  return design
}
export function designTools(t,design){
  const def=catalog[t]
  if(!t)return ''
  const level=def?.levels||catalog[design.landUse]?.levels
  const street=t==='road'||t==='avenue'
  const chooseLevel=level?'<label>'+ (t==='zone'?'限高':'楼层')+select(t==='zone'?'cap':'floors',design.floors??design.cap,Object.fromEntries(Array.from({length:level[1]-level[0]+1},(_,i)=>[i+level[0],(i+level[0])+' 层'])),'楼层')+'</label>':''
  const style=designs[t]?select('style',design.style??0,designs[t],'建筑样式'):''
  const skin=def?.levels?select('skin',design.skin,Object.fromEntries(names.map((v,i)=>[i,v])),'建筑配色'):''
  const role=t==='clinic'?'hospital':t==='safety'?'fire':''
  const extra=role?select('response',design.response||'',{'':def.name,[role]:responsePlan[role].name},'服务类型'):street?select('shape',design.shape||'grid',roadForms,'道路线形'):t==='factory'?select('sector',design.sector,industries,'生产行业'):t==='zone'?select('landUse',design.landUse,zoning,'用地'):''
  const turn=!def.linear?btn('rotate',design.turn===null?'自动朝向':'朝'+directions[design.turn],'rotate','small','title="切换朝向 · R"'):street&&design.shape!=='flyover'?btn('rotate',design.bend?'先南北':'先东西','rotate','small','title="切换转弯方向 · R"'):''
  const e=edition(design.edition)
  if(e)return '<div class="design">'+btn('library',e.name,'library','small libSelected')+turn+sym('clear','close','退出选址')+'</div>'
  const preview=def.levels||t==='factory'?sym('inspect','cube','预览与调整建筑方案'):''
  return turn||extra||chooseLevel||skin?'<div class="design">'+turn+extra+chooseLevel+style+skin+preview+'</div>':''
}
export function surveyLine(t,anchor,locked,site,design={}){
  const info=catalog[t]
  if(locked)return ''
  const bridge=t==='ferry'||t==='bridge'
  const title=t==='monument'?'自由摆放':info.linear?(anchor?'选取终点':'选取起点'):'靠近道路选址'
  const instructions=t==='monument'?'选择平整空地 · 无需临街':t==='rail'?'在同一直线上选两处街道节点 · 至少 120 米':info.linear?(bridge?'两岸各选一个路网节点':'每格 20 米 · 可直行或折转'):'入口朝向人行道 · 自动贴街'
  const guide=design.underground?'任意两处街道节点 · 站距至少 120 米，可穿越地块':roadTips[design.shape]||instructions
  let text=site?.q.error||guide
  if(site?.q.ok){
    const {spec,q}=site
    text=q.site?([q.site.length?n(q.site.length)+' 米':q.site.w+' × '+q.site.d+' 米',moneyText(q.site.cost),q.site.days+' 天'].join('　')):'('+spec.x+', '+spec.z+')　'+guide
  }
  return '<div class="siteReadout">'+icon(t,21)+'<div><b>'+(design.underground?'地铁':responsePlan[design.response]?.name||info.name)+' · '+title+'</b><small class="'+(site&&!site.q.ok?'errorText':'')+'">'+h(text)+'</small></div>'+sym('back','close','返回 · Esc')+'</div>'
}
function financeUI(s,u,p){
  const mode=u.mode||'city'
  const pre=fundingPlan(s,p,mode)
  const max=pre.longTerm?Math.min(loanCapacity(s),pre.publicCost):0
  const loan=clamp(u.loan||0,0,max)
  const f=fundingPlan(s,p,mode,Math.round(loan))
  return head('出资方式')+tabs(mode,funds,'mode')+hint(funding[mode].text)+
    (max?field('专项建设贷款（万元）',input('loan',loan/10000,0,max/10000,.01))+hint('可借 '+moneyText(max,2)+'，预计年利率 '+pp(f.rate)+'。'):'')+
    kv(['公共出资',exact(f.publicCost)],['私人出资',exact(f.privateCost)],f.publicCost&&['自有资金需求',exact(f.publicCost-loan)])+
    (f.reason?hint('预审提示 · '+f.reason,'warn'):'')
}
function measurements(p){
  const e=edition(p.edition)
  return kv(p.points?['长度 / 最大坡度',p.length+' 米 / '+pct(p.grade)]:['用地 / 入口',p.w+' × '+p.d+' 米 / '+directions[p.turn]+'向'],
    e?['建筑外观',themes[e.theme]+' · '+e.name]:designs[p.type]&&['样式 / 配色',designs[p.type][p.style||0]+' · '+names[p.skin]],
    ['坐标（米）',p.x+'，'+p.z+(p.points?' 至 '+p.endX+'，'+p.endZ:'')],
    p.shape==='curve'&&['圆弧半径 / 方向',p.radius+' 米 · '+(p.bend?'先南北':'先东西')],
    p.shape==='flyover'&&['跨越 / 净空',p.crossings+' 处 · '+p.clearance+' 米'],
    p.underground?['双线隧道 / 最大井深','2 站 · '+p.depth+' 米']:p.type==='rail'&&['轨道 / 桥墩','双线 · '+p.piers.length+' 排桥墩'],
    ['标高 / 土方量',n(p.y+5,2)+' 米 / '+n(p.excavation)+' 立方米'],
    p.sector&&['行业',sectors[p.sector].name],p.landUse&&['允许用途',zoning[p.landUse]+' · 最高 '+p.cap+' 层'],
    p.units&&['住宅',p.units+' 套'],p.jobs&&['设计岗位',p.jobs+' 个'],p.kw&&['负荷 / 用水',p.kw+' 千瓦 / '+p.water+' 吨'],
    p.tonnes&&['建材 / 基本工期',n(p.tonnes)+' 吨 / '+n(p.days)+' 天'],p.upkeep&&['每日基准养护',exact(p.upkeep)])
}
export function sitePanel(s,u){
  const {spec,q}=u.selectedSite
  const def=catalog[spec.type],p=q.site,zone=p.type==='zone'
  const title=spec.label||responsePlan[p.response]?.name||roadForms[p.shape]||(p.underground?'地铁':def.name)
  let body=hint(p.response?responsePlan[p.response].description:p.underground?'地下双线客运，可从楼宇与河道下方通过。两站均须通电，每列 '+metroSeats+' 人。与已有地铁共用街道节点即可换乘，换乘重新候车购票。':def.desc)+field('工程命名',`<input id="siteName" maxlength="18" value="${h(u.siteName)}" placeholder="${h(title)}" autocomplete="off">`)
  if(p.shape)body+=hint(roadDetails[p.shape])
  if(p.type==='monument')return [title,p.type,body+head('勘测记录')+measurements(p),actions(btn('back','换位置','back'),btn('place','免费摆放','check','primary'))]
  if(!zone)body+=stats(['勘测总价',moneyText(p.cost,2)],['可用资金',moneyText(available(s).total)])+financeUI(s,u,p)
  body+=surveyEffects(s,p,u.rainTest)+head('勘测记录')+measurements(p)
  return [title,spec.type,body,actions(btn('back',u.tool?'换位置':'返回','back'),!zone&&previewOnly(),btn(zone?'plan':'place',zone?'批准用途':submitLabel(u.mode),'check','primary'))]
}
const previewOnly=()=>btn('plan','只批规划')
const submitLabel=mode=>mode==='city'?'申请拨款':'发起招商'
function expansion(s,p){
  const u=upgrades[p.type]
  if(!u)return ''
  if(p.upgrade)return head(u.name,tag('已投用','good'))+kv(['扩容交付',stamp(p.upgrade.at)],['核定规模',n(installed(p))+' '+u.unit],['扩容支出',exact(p.upgrade.paid)],['提案方',p.upgrade.by])
  if(p.contract?.operation)return hint('经营合同期内不直接改变运营设备与维护责任。')
  if(!canImprove(s,p))return ''
  const intro=u.planning?head('改建东花园',tag('需审批'))+hint('把市政厅东花园改为可容纳 24 人的议事廊。工期 12 天，交付后居民可以讨论反复搁置的诉求，议员可向议会提案。'):
    head('原址扩容',tag('当前负荷 '+pct(demandRatio(s,p))))+hint(u.name+'。在原地块内施工 '+u.days+' 天，设计容量从 '+n(u.base)+' 增至 '+n(u.base+u.extra)+' '+u.unit+'。')
  return intro+
    kv(['新增岗位',u.jobs+' 人'],['每日新增养护',exact(u.upkeep)],['追加用电 / 用水',u.kw+' 千瓦 / '+u.water+' 吨'])+
    actions(btn('upgrade:'+p.id,'申请扩容拨款 '+moneyText(u.amount),'build'))
}
function timetable(s,p){
  const runs=Object.values(s.traffic.runs).filter(r=>r.project===p.id)
  const queued=kind=>sum(runs.filter(r=>r.part.mode===kind),r=>r.ids.length)
  const next=kind=>p.on?short(nextTrain(s,kind,s.now+1,p.underground)):'停运'
  if(p.underground){
    const transfers=s.projects.filter(q=>q.underground&&q.id!==p.id&&q.on&&q.points.some(a=>p.points.some(b=>a[0]===b[0]&&a[1]===b[1])))
    return head('地铁运营',tag(p.powered?'两站已接电':'未送电',p.powered?'good':'warm'))+
      kv(['下一班 / 间隔',next('rail')+' / '+railPassenger(s,true)+' 分钟'],['客票 / 定员',exact(ticket(s,p,'rail'))+' / '+metroSeats+' 人'],
        ['正在等候',queued('rail')+' 人'],['今日 / 累计客流',n(p.dailyUsers)+' / '+n(p.passengers)+' 人次'])+
      hint('每日 05:00 至 23:00 按需发车，间隔为市域客列的一半，向上取整。每站需要 '+p.kw/2+' 千瓦。乘客可步行到站，也可同站换乘，按段购票。')+
      (transfers.length?head('同站换乘')+list(transfers,projectRow):'')+
      actions(p.on&&btn('until:train:'+p.id,'等到发车','rail','primary'),btn('go:traffic::lines','班次记录','list'))
  }
  return head('铁路运营',tag(p.powered?'两端已接电':'未送电',p.powered?'good':'warm'))+
    kv(['客车下一班',next('rail')],['货列下一班',next('railCargo')],
      ['客票 / 每批货费',exact(ticket(s,p,'rail'))+' / '+exact(ticket(s,p,'truck'))],
      ['正在等候',queued('rail')+' 人 · '+queued('railCargo')+' 批'],
      ['累计客流',n(p.passengers)+' 人次'],['累计货量',n(p.loads)+' 批 · '+n(p.railGoods,3)+' 吨'])+
    hint('客车每日 05:00 至 23:00，间隔 '+s.policy.railHeadway+' 分钟，定员 '+railSeats+' 人。货列昼夜交错开行，每 '+2*s.policy.railHeadway+' 分钟一班，每班 '+railWagons+' 批。两端按需发车。')+
    actions(p.on&&btn('until:train:'+p.id,'等到发车','rail','primary'),p.on&&btn('watchPlay',s.traffic.vehicles.some(v=>v.links[0]===p.id&&v.start<=s.now&&v.end>s.now)?'观察列车':'慢放 / 暂停','play'),btn('go:traffic::lines','班次记录','list'))
}
function operation(s,p){
  const d=catalog[p.type],company=firm(s,p.firm),urgent=urgentRepair(p)
  const housing=p.units?head('住户',tag(p.households.length+' / '+p.units+' 户'))+list(p.households.slice(0,6),id=>{
    const home=household(s,id)
    return row(go('family',id),home.name,home.owner?'产权人':'租住',home.memberIds.length+' 人','people')
  },'等待家庭入住。')+(p.households.length>6?link('go:tenants:'+p.id,'查看全部住户','list'):''):''
  const business=company?row(go('firm',company.id),company.name,'招聘与经营',company.workers.length+' / '+company.target+' 人','economy'):''
  return head('运营')+meter(p.condition,100,p.condition<50?'warning':'')+kv(['完好率',pp(p.condition)],['运行状态',p.on?'可用':p.broken?'故障':p.closureReason||'缺少服务或接入'],
    ['产权人',propertyName(p)],['运营方',p.operator],['市府每日维护',p.dailyCost==null?'等待首日结算':exact(p.dailyCost)],p.points&&p.type!=='rail'&&['今日使用 / 累计',n(p.dailyUsers)+' / '+n(p.lifetimeUsers)],
    p.busPriority&&['公交优先','已实施'],p.publicFees&&['市府累计收费',exact(p.publicFees)],
    !p.points&&['供电 / 供水',(p.powered?'已通':'无')+' / '+(p.watered?'已通':'无')],
    d.supply&&['设计供给',n(installed(p))+(p.type==='power'?' 千瓦':' 吨/日')],d.seats&&p.response!=='fire'&&['服务容量',n(installed(p))+' 人'],p.closedUntil>s.now&&['预计恢复',stamp(p.closedUntil,true)])+
    (p.type==='rail'?timetable(s,p):'')+business+tenant(s,p)+housing+(p.housing?actions(btn('go:units:'+p.id,'住房登记','residence'),btn('go:units:'+p.id+':policy','产权政策','vote')):'')+permit(s,p)+parcelEffects(s,p)+expansion(s,p)+head('设施管理')+
    (p.order?hint('正在执行维修或改造任务，进度见公共服务。'):'')+
    actions(p.type==='bridge'&&btn('go:compare','通行对照','branch'),btn('go:services','公共服务','health'),
      p.on&&['road','avenue'].includes(p.type)&&!p.busPriority&&!p.busPriorityPlan&&!p.order&&!p.purchase&&btn('priority:'+p.id,'提议公交优先','station'),
      urgent&&btn('urgent:'+p.id,'抢修至 '+urgent.target+'% · '+moneyText(urgent.amount),'settings'),
      !p.order&&(p.condition<98||p.broken)&&btn('repair:'+p.id,'大修 '+moneyText(repairPrice(p)),'settings'),
      p.on&&btn('shutdown:'+p.id,'临时停用','pause'))+
    (p.purchase?hint(p.purchase.approved?'补偿已结算，'+stamp(p.purchase.clearAt)+' 交地。':'已进入征收程序，补偿与清场预算 '+moneyText(p.purchase.amount)+'。','warn'):'')+
    row('go:land:'+p.id,'土地与征收',p.purchase?'审批、补偿与住户去向':'征询产权人或启动征收',moneyText(p.purchase?.amount??acquisitionCost(p,s)),'branch')
}
export function projectPanel(s,u,p){
  if(!p)return ['找不到工程','build',empty()]
  const def=catalog[p.type],f=p.finance
  const meetings=p.motions.map(id=>s.motions[id-1]).filter(Boolean).reverse()
  const vote=meetings.find(m=>m.status==='queued')
  const title=(p.response?responsePlan[p.response].name:p.underground?'地铁':def.name)+(p.shape?' · '+roadForms[p.shape]:def.levels?' · '+p.floors+' 层':'')
  let body='<div class="projectTitle">'+tag(title)+tag(projectState(p),p.on?'good':'warm')+(p.fund?tag(funding[p.fund].name):'')+'</div>'
  let foot=''
  body+=facadePanel(s,p)
  if(p.type==='monument')return [p.name,p.type,body+hint(def.desc)+measurements(p),p.status==='open'?actions(btn('rename:'+p.id,'更名','pencil'),btn('removeScenery:'+p.id,'移除地标','delete','negative')):'',sym('locate:'+p.id,'locate','定位地标')]
  if(p.status==='open'&&(p.walk||['road','avenue','bridge'].includes(p.type)))body+=link('walk:'+p.id,'从街道查看 · V','walk')
  if(p.forum)body+=row(go('forum',p.id),'广场议事廊','查看议题、报名家庭与开放时段','24 席','meeting')+
    (p.on&&!p.purchase?link('walk:'+p.id+':forum','进入议事廊','walk'):'')
  if(p.status==='open'&&p.type==='depot')body+=regionRow(s,p)+dockRow(s,p)
  if(p.status==='open'&&p.type!=='school'&&eligibleCampus(p))body+=row('go:schools:'+p.id+':programs','学段与升学','设置招生方案并查看名册','','school')
  if(p.status==='open'&&p.type==='school')body+=row(go('schools',p.id),'学位与到校记录','当日课程、停课时段和学生名册',n(p.enrolled||0)+' 人','school')
  if(p.status==='open'&&(p.type==='safety'||p.type==='clinic'))body+=responseProject(s,p)
  body+=closuresRow(s,p)
  if(alive(p))body+=link('rename:'+p.id,'更名','pencil')
  if(p.shape)body+=hint(roadDetails[p.shape])
  else if(['road','avenue'].includes(p.type)&&alive(p)&&!p.purchase)body+=row('go:blueprint:'+p.id,'沿街规划','选择用途、两侧间距与投资方式','选址','blueprint')
  const issue=p.issue||p.closureReason||''
  if(issue)body+=hint(issue,'warn')
  if(p.status==='building')body+=meter(p.progress)+kv(['已运抵 / 需要',n(p.totalSupply)+' / '+n(p.tonnes)+' 吨'],['在途建材',p.incoming+' 吨'],['上次验收',[0,10,40,75,100][p.nextPhase]+'%'])+
    actions(btn('until:delivery:'+p.id,'推进至交付','fast','primary'),btn('go:freight','建材运输','depot'))
  if(p.status==='bid')body+=hint('报价截止 '+stamp(p.bidDue,true)+'，企业将自行评估项目收益。')+actions(btn('until:bid:'+p.id,'等待报价','fast','primary'))
  if(vote){
    const expected=forecast(s,vote)
    body+=head('待审议事项')+motionRow(vote)+hint('当前预计 '+expected.yes+' / '+expected.total+' 票支持，通过须 '+expected.needed+' 票。'+(expected.block||''))+
      actions(!vote.hearing&&btn('hearing:'+vote.id,'举行听证','people'),btn('until:motion:'+vote.id,'推进至表决','fast','primary'))
  }
  if(p.status==='terms'&&!u.refinance)body+=terms(s,p)
  if(['plan','shelved'].includes(p.status)||p.status==='terms'&&u.refinance){
    body+=stats(['预算',moneyText(p.cost,2)],['可用资金',moneyText(available(s).total)])+financeUI(s,u,p)
    foot=actions(btn('save','另存分支','save'),btn('fund:'+p.id,submitLabel(u.mode),'meeting','primary'))
    if(p.status==='terms')body+=link('refinance','返回合同谈判','back')
  }
  if(p.status==='zone')body+=hint('开发商自行评估需求、地价和配套，就绪时提出投资。')
  if(p.status==='open')body+=operation(s,p)
  if(p.status==='removed'&&p.purchase)body+=actions(btn('go:land:'+p.id,'征收与补偿','branch'),p.housing&&btn('go:units:'+p.id+':impact','住户去向','people'))
  if(p.status==='clearing')body+=hint('产权人已获补偿，预计 '+stamp(p.purchase.clearAt)+' 交地。','warn')
  if(p.status!=='open')body+=permit(s,p)
  if(f)body+=head('工程财务')+kv(['核准造价',exact(p.cost)],['公共已付 / 核准',moneyText(f.spent)+' / '+moneyText(f.publicCost)],
    ['市场已付 / 承诺',moneyText(f.privateSpent)+' / '+moneyText(f.privateCost)],f.loan&&['贷款已提 / 获批',moneyText(f.drawn)+' / '+moneyText(f.loan)])+link('go:ledger:'+p.id,'查看相关流水','finance')
  if(meetings.length)body+=head('审议记录')+list(meetings,motionRow)
  body+=head('工程档案')+hint(p.response?responsePlan[p.response].description:p.underground?'两站间地下双线客运。地表建筑可保留，两端接驳街道与供电都须畅通。':def.desc)+measurements(p)+kv(['规划日期',stamp(p.planned)],p.delivered&&['交付日期',stamp(p.delivered)])+timeline(p.history,12)
  if(['plan','zone','bid','terms','review','shelved'].includes(p.status))body+=actions(btn('cancel:'+p.id,'撤回未施工规划','undo','negative'))
  return [p.name,p.type,body,foot,sym('locate:'+p.id,'locate','工程正面 · F')]
}
export function projectsPanel(s,u){
  const mode=u.tab||'all',waiting=p=>['plan','terms','shelved'].includes(p.status)
  const pending=p=>['building','bid','review','zone','clearing'].includes(p.status)
  const all=s.projects.filter(alive),done=all.filter(p=>p.status==='open')
  const order=s.projects.filter(p=>mode==='past'?!alive(p):mode==='all'?alive(p):mode==='hold'?waiting(p):mode==='work'?pending(p):p.status==='open')
    .sort((a,b)=>Number(waiting(b))-Number(waiting(a))||Number(!!b.issue)-Number(!!a.issue)||b.id-a.id)
  const body=stats(['待处理',all.filter(waiting).length],['审议与施工',all.filter(pending).length],['已交付',done.length])+
    tabs(mode,{all:'全部',hold:'待办',work:'在建',open:'投用',past:'历史'})+
    pages(order,u.page,35,projectRow,!all.length?'没有工程。铺设街道或查看开局蓝图。':'暂无此类工程。')
  return ['工程簿','build',body,actions(btn('go:blueprint',all.length?'用地蓝图':'开局蓝图','blueprint'),btn(all.some(p=>p.status==='building')?'until:first':'go:jump',all.some(p=>p.status==='building')?'下次交付':'推进日历','fast','primary'))]
}
