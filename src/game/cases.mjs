import {themes} from '../sim/editions.mjs'
import {paintPlan,streetLots} from '../sim/beauty.mjs'
import {forumBrief as forum} from './forumUI.mjs'
import {moveBrief as move} from './landReviewUI.mjs'
import {monthlyPension,pensionGap} from '../sim/pension.mjs'
import {closuresRow} from './downtimeUI.mjs'
import {currentSeats} from './coalitionUI.mjs'
import {catchments} from '../sim/drainage.mjs'
import {settledRows} from '../sim/orders.mjs'
import {readArchive} from '../sim/archive.mjs'
import {project,person,check,sum,clock} from '../sim/common.mjs'
import {available,publicDeficit,principal} from '../sim/finance.mjs'
import {n,stamp,exact,moneyText,head,para,hint,list,row,link,btn,actions,go,stats,tag,kv,projectRow,projectState,empty} from './ui.mjs'

// Only the starting file and the suggested links are supplied by the case.
// There is no mission controller modifying the simulation during play.
const cases={
  civic:{name:'青麓新政',icon:'hall',summary:'十二部门、医院消防、升学与楼市，接手运行中的新城',lead:'学校、应急与年末预算',
    intro:'综合学园、医院和消防站已经投入使用。看一看学位和应急出勤，再打开年度预算，决定不同部门能分到多少经费。'},
  subway:{name:'双岸地铁',icon:'rail',summary:'西汀线列车将发车，查看候车乘客和接驳',lead:'地铁发车前一分钟',
    intro:'镜头停在西汀线地面入口。乘客正等车前往对岸。点击地铁查看运营记录，或暂停一处供电设施，观察出行如何改道。'},
  junction:{name:'云桥立交',icon:'road',summary:'四条圆弧连接线、一座跨线桥，沿路巡视',lead:'体验双层道路',
    intro:'上层主路跨过下层街道，四个方向各有弧形连接线。你可以进入街景、封闭一段匝道，或沿街建设。'},
  city:{name:'接手青麓',icon:'hall',summary:'从已建成的两岸城区开始，处理空铺与财政',lead:'接手后的第一份月报',
    intro:'第二届议会刚刚产生。私人资本建成了两条跨岸通道，市府仍在偿还学校等工程的贷款。几间店铺已停业，能否招到新经营者取决于客源、库存和行情。'},
  chengpu:{name:'澄浦早高峰',icon:'station',summary:'近万人大城，三座车站满员，安排检修与通勤',lead:'4,320 人预约跨城班车',
    intro:'今天有 4,320 人预约了跨城班车，三座货站都排满了。第三站何时检修，关系到接下来 19 班车的乘客能否领到今天的工资。'},
  forum:{name:'谁能到场',icon:'meeting',summary:'选择议事廊的开放时段，听六次联署后的意见',lead:'医护经费与居民议事会',
    intro:'青麓的市政厅刚启用广场议事廊。六次就医诉求都被搁置了。会议开在工作日还是周末，会影响哪些家庭有机会当面发言。'},
  move:{name:'交地与交房',icon:'residence',summary:'十六户要搬家，西浦新居还在施工',lead:'汀兰公寓的交地日期',
    intro:'汀兰公寓的征收规划已经获批，拨款还要表决。登记时有 4 户自住、12 户租住，别处只有 2 套空房。西浦新居能否赶在住户迁出前交付？'},
  south:{name:'南洲的空铺',icon:'shop',summary:'接手九年老城，比较商圈、签约预期与实际客源',lead:'商铺和写字楼',
    intro:'一座河岛与两个工业片区共用南洲的供应链。四间商铺已经清算，另有公寓因空置率过高而搁置。先比较铺位，再看投资人是否愿意承租。'},
  commute:{name:'渡口的早班车',icon:'station',summary:'跟着曹一帆坐渡轮赶班车，核对车票与跨城工资',lead:'07:50 的跨城班车',
    intro:'观澜的住宅和城际货站隔着一道峡湾。今天有 33 名居民签了市外日班，云岭渡是他们去月台的必经之路。检修安排在清晨还是发车后，关系到这些家庭当天的收入。'},
  election:{name:'换届前两周',icon:'vote',summary:'从居民的家门口追到计票、承诺与夜渡班次',lead:'换届与兑现',
    intro:'青麓即将举行第二届选举。四个党团已公布政纲，托育、夜航、税负和候车时间都在讨论中。议员和市长分别选出。先查看候选人，再看选民如何取舍。'},
  pension:{name:'退休后的第二笔钱',icon:'finance',summary:'常青进入第十五年，两户人家等着新预算',lead:'养老补差与家庭账本',
    intro:'梅珂已经领到区域养老金。张安澜明年一月退休，她最后几个月的工资还会改变退休待遇。常青的市议会即将审议新一年的家庭补助，能留给这两户人家多少钱？'},
  parliament:{name:'关键的一席',icon:'meeting',summary:'在云汀试试取消减排协议，观察执政联盟的反应',lead:'四席、四席与一张关键票',
    intro:'社区联盟和实业同盟各占四席。河谷绿党以唯一一席支持顾砚舟就任，换取 20% 的工业废气削减要求。工厂希望减轻成本，你可以提议变更政策。'},
  budget:{name:'预算被否决之后',icon:'finance',summary:'在岬湾重新分配民生经费，追到每一户回单',lead:'预算修订与家庭到账',
    intro:'市议会刚否决了把 40 万元全部转入应急储备的提案。你可以根据家庭实付金额另拟预算，或等财政局提交新稿。只有获得表决通过的科目才能支用。'},
  ferry:{name:'赶去接孩子',icon:'ferry',summary:'跟拍林岚下班，看看能否按时接到林禾',lead:'通勤与家庭账本',
    intro:'林岚从河湾轻工下班，正在坐西汀渡回江心洲接孩子。试着跟拍她，等本程结束后查看到达时间、交通开支和托育记录。'},
  bridge:{name:'一座桥，谁出钱',icon:'bridge',summary:'桥位已批，决定如何争取拨款或招商',lead:'听证、筹资与通车',
    intro:'大桥的位置已获规划批准。现在可以申请公共拨款，也可以与投资人谈经营期和收费。先另存一个分支，比较直接表决和举行听证的结果。'},
  night:{name:'最后一张车票',icon:'station',summary:'跟随夜班工人过河，比较班车与自行回家',lead:'十个座位，十一名工人',
    intro:'河湾轻工把夜班提前了 8 分钟。十名工人搭上企业包车，另一人没能上车。两种方式都依赖西汀渡，谁先到家，分别由谁付费？'},
  vote:{name:'最后一道审批',icon:'vote',summary:'议会支持公交优先，路权调整等你终审',lead:'规划终审与专项拨款',
    intro:'河西路正面临公交优先改造。议会已表达支持，改变道路结构仍需要你同意。通过规划后，建设资金还须另行表决。'},
  rain:{name:'暴雨前一夜',icon:'storm',summary:'决定洲东配电所的检修时间，观察积水和停运',lead:'配电所与调蓄泵站',
    intro:'江心洲的新泵站刚投用，夜间将有强降雨。若现在停电检修 8 小时，泵站能否赶在雨来之前恢复？也可以推迟检修，等到午夜查看调蓄记录。'},
  steel:{name:'钢材改道',icon:'rail',summary:'600 吨货分 30 批，铁路检修时谁来接手',lead:'跟踪钢材交付',
    intro:'城外供应商接受了工厂的 600 吨钢材订单，已按市价预付。首批货物在站等待，桥刚恢复通车。可以维持铁路运营，或在高架线安排一天检修，比较第十批卸货时的库存。'}
}
export function caseMenu(){
  return hint('选择一座暂停中的城市。可继续自由规划，也可以随时另存为新分支。')+
    list(Object.keys(cases),key=>{
      const t=cases[key]
      return row('beginCase:'+key,t.name,t.summary,'',t.icon)
    })
}
export async function readCase(key,notify){
  check(Object.hasOwn(cases,key),'没有这个情景')
  check(typeof DecompressionStream!=='undefined','此浏览器没有内置解压功能。请'+(key==='chengpu'?'先在本机解压 examples 中的 .gz 文件，再导入其中的 JSON 存档。':'从 examples 目录手动导入 '+key+'.qichuan.json。'))
  const el=document.getElementById('world-'+key)
  check(el,'找不到情景存档，请重新构建')
  notify?.('解压城市资料',.02)
  let bytes
  if(typeof Uint8Array.fromBase64==='function')bytes=Uint8Array.fromBase64(el.textContent)
  else{
    const raw=atob(el.textContent.trim())
    bytes=new Uint8Array(raw.length)
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
  }
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const record=await readArchive(await new Response(stream).text(),notify)
  check(record.s.casefile?.key===key,'情景标识不匹配')
  return record
}
// The tour starts from a fresh copy of the normal Qinglu save. All five
// streets share a single reversible cosmetic action.
const tourRoads=[1,24,3,36,42]
const tourTitle={name:'青麓五街',lead:'切换街景与建筑风格',icon:'library',
  intro:'五条街共享同一座城市的交通、住房与财政。选择一条街查看近景，也可以直接进入整街美化。'}
export function tourChanges(s){
  const changes=new Map()
  for(const [theme,road] of tourRoads.entries()){
    const rows=paintPlan(s,{road,theme,include:[18],picks:{18:56}})
    for(const {p,next} of rows)if(next)changes.set(p.id,next)
  }
  return [...changes].map(([id,next])=>({id,next}))
}
export function tourSites(s,theme){
  const id=tourRoads[theme]
  return streetLots(s,id).map(r=>r.p)
}
function tour(s){
  return list(tourRoads,(id,i)=>{
    const p=project(s,id)
    if(!p||p.status!=='open')return hint(themes[i]+'样板街已拆除。')
    return row('tourLook:'+i,themes[i]+' · '+p.name,tourSites(s,i).length+' 栋可用建筑','查看','locate')
  })+actions(btn('library','打开建筑库','library','primary'))+
    hint('以上为开局风格。点击街道可以重新美化，按 V 能走进街区。你也可以照常经营这座城市并另存进度。')
}
export function caseTitle(s){
  const key=s.casefile?.key
  if(key==='city'&&s.casefile.showcase)return tourTitle
  return Object.hasOwn(cases,key)?cases[key]:null
}
function bridge(s){
  const p=project(s,s.casefile.project),m=p&&s.motions[p.motions.at(-1)-1]
  return head('跨岸工程',tag(projectState(p)))+projectRow(p)+kv(['勘测总价',moneyText(p.cost)],['已付公共建设款',moneyText(p.finance?.spent||0)],['累计通行',n(p.lifetimeUsers)+' 人次'])+
    (m?row(go('motion',m.id),m.title,m.status==='queued'?'预计 '+stamp(m.due)+' 表决':m.reason,m.votedAt?m.yes+' / '+m.votes.length:'待议','vote'):'')+
    (p.issue?hint(p.issue,'warn'):'')+
    head('交通变化')+row('go:compare','通行对照','查看跨岸时间、夜班到岗和财政变化','','branch')
}
function ferry(s){
  const a=person(s,1),h=s.families[a.family-1],j=s.casefile.journey
  const t=s.traffic.trips[j],r=a.journeys.find(q=>q.id===j)
  return head('接送进度',tag(t?'行程中':r?.ok?'已到达':r?'行程中断':'已结束'))+
    (r?row('journey:1:'+j,'本次接园',stamp(r.at,true),r.ok?r.late?'迟到 '+r.late+' 分钟':'准时':'中断','people'):'')+
    row('go:person:1',a.name,t?'行程进行中，可在个人档案查看换乘':'查看近期行程和生活经历','','person')+
    row('go:family:'+h.id,h.name,'查看收支、家庭讨论与托育费用','','residence')+
    (a.local&&a.alive?actions(btn('follow:1','跟拍林岚','person','primary'),t&&btn('until:ride:1','推进到站','fast')):'')
}
function night(s){
  const c=s.casefile,f=s.firms[c.firm-1],x=f.transport,b=x.history.find(v=>v.number===c.number)
  const commuter=(id,j,role)=>{
    const a=person(s,id),r=a.journeys.find(v=>v.id===j),live=s.traffic.trips[j]
    return row(r?'journey:'+id+':'+j:go('person',id)+':trips',a.name+' · '+role,
      r?r.ok?stamp(r.at,true)+' 到家，个人支付 '+exact(r.cost):r.why:live?'正在赶回汀兰公寓':'查看近期记录',
      live?'途中':r?.ok?r.minutes+' 分钟':'个人档案','person')+
      (live?actions(btn('follow:'+id,'跟拍'+a.name,'camera'),btn('until:ride:'+id,'到站停','fast')):'')
  }
  return head('这次夜班的回程')+commuter(c.rider,c.journey,'企业包车')+commuter(c.other,c.independent,'自行返家')+
    head('包车的代价')+(b?kv(['载客',b.boarded+' / 10 人'],['包车费',exact(b.charge)],['桥渡费',b.arrival?exact(b.toll):'到站结算']):'')+
    row(go('shift',f.id),'企业排班与班车账目',f.name,'查看','factory')+
    row('go:policy','夜间班次','提出班次调整，由议会审议','','time')
}
function steel(s){
  const {first}=s.casefile,p=project(s,s.casefile.project)
  const moving=Object.values(s.logistics.cargo).filter(b=>b.order===first)
  const done=settledRows(s,first)
  const tons=sum(done.filter(b=>b.status==='delivered'),b=>b.amount)
  const all=done.concat(moving).sort((a,b)=>a.index-b.index)
  return head('高架线状态')+projectRow(p)+
    (all[0]?.from?row(go('dock',all[0].from),project(s,all[0].from).name,'查看装车排期，比较停站和停运铁路','看货台','depot'):'')+
    head('钢材订单',tag('共 30 批'))+
    stats(['已卸货',all.length===30?n(tons)+' 吨':'已归档'],['尚待交付',n(sum(moving,b=>b.amount))+' 吨'])+
    list(all.filter(b=>[1,10,30].includes(b.index)),b=>row(go('batch',b.id),'第 '+b.index+' 批','货运 #'+b.id,b.status==='delivered'?'已卸货':b.end?'已退运':'跟踪','depot'),'本单已移出近期记录。')+
    (s.logistics.orders?.[first]?row(go('order',first),'采购总账','查看实付金额与运输方式','','finance'):'')+
    (moving.length?actions(btn(go('batch',moving[0].id),'跟踪在途货物','depot','primary')):hint('本单已结束。货物卸车后会随生产逐日消耗。'))
}
function rain(s){
  const c=s.casefile,p=project(s,c.project),power=project(s,c.power),road=project(s,c.street)
  const storm=s.services.storms?.find(r=>r.at===c.rainAt)
  const d=catchments(s,c.rain)
  const street=d.rows.find(t=>t.id===road.id),pump=d.devices.find(t=>t.id===p.id)
  const outcome=storm?head('实际降雨',tag(storm.mm+' 毫米'))+
    kv(['实际拦蓄',n(storm.held)+' m³'],['剩余径流',n(storm.net)+' m³'],
      ['道路情况',storm.road?project(s,storm.road).name+'封路 '+n(storm.minutes)+' 分钟':'未因积水封路'],
      storm.road&&['路段附近',storm.households+' 户']):s.now<c.rainAt?
    head('交接时的降雨预报',tag(c.rain+' 毫米'))+
    kv(['预计开始',stamp(c.rainAt,true)],['泵站预计调蓄',n(pump?.used||0)+' m³'],
      ['洲上街预计剩余径流',n(street?.net||0)+' m³'],['此刻设施状态下',street?.flood?'可能封路':'可通车'])+
    actions(btn('until:date:'+c.rainAt,'推进至午夜','fast','primary')):hint('可到降雨记录查看近期天气。')
  return outcome+head('关联设施')+list([p,power,road],projectRow)+row('go:climate::history','降雨记录','查看拦蓄量和道路关闭情况','','storm')+
    row('go:climate::water','积水试算','按当前设施状况比较不同雨量','','layers')
}
function vote(s){
  const d=s.pending.find(v=>v.id===s.casefile.review)
  const p=s.projects.find(v=>v.name==='河西路')
  const m=s.motions.findLast(v=>v.data.project===p?.id&&v.type==='priorityBudget')
  return head('当前决定')+(d?row('review',d.title,'市政时间暂停，等待终审','','vote'):
    m?row(go('motion',m.id),m.title,m.reason||stamp(m.due)+' 表决','','vote'):hint('本轮道路改造未进入拨款程序，现有道路继续运营。'))+
    (p?projectRow(p):'')+row('go:admin','分级授权','查看交通局在现有授权下能作出的调整','','settings')+
    row('go:community','居民如何评价','查看受影响人数、组织行动和公开诉求','','people')
}
function election(s){
  const term=s.casefile.term,c=s.council,e=c.elections.find(t=>t.term===term)
  if(!e)return head('投票日',tag(stamp(c.nextElection)))+
    row('go:ballot:'+term,'候选人与政纲','查看各党方案和本地候选人的职业、家庭与社会关系','','vote')+
    actions(btn('until:election','等待开票','fast','primary'))+
    hint('选举后，住区计票按投票当日的住处归档。可点住宅查看居民的选择。')
  const bills=s.motions.filter(m=>m.data.platform?.term===term)
  return head('第 '+term+' 届开票',tag(e.ballots+' 人投票'))+
    row('go:ballot:'+term+':precincts','住区计票','按住宅查看投票率、各党得票与个人档案',e.precincts.length+' 处','people')+
    row('go:ballot:'+term,'竞选承诺','核对当选时的目标和当前执行情况',bills.length+' 项提案','vote')+
    list(bills,m=>row(go('motion',m.id),m.title,m.sponsor,m.votedAt?m.yes+' 票支持':'待审议','meeting'),'当选后约一个月，首项政纲将按程序提交。')+
    actions(btn('go:traffic::lines','核对班次','ferry'),btn('go:jump','继续推进','fast'))
}
function pension(s){
  const {year,retiree,worker}=s.casefile
  const q=s.budgets?.find(b=>b.year===year)
  const m=s.motions.findLast(t=>t.type==='annual'&&t.data.year===year)
  const queued=m?.status==='queued'
  const receipt=q?.months.at(-1)?.lines.senior
  return head('两份个人记录')+[retiree,worker].map(id=>{
    const a=person(s,id)
    const state=!a.local?'已离城':a.pension?.paidMonths?'区域月额':a.age>=65?'待发放':'暂计月额'
    return row(go('pension',id),a.name+' · '+a.age+' 岁',state+' '+exact(monthlyPension(a)),'差额 '+exact(pensionGap(a)),'person')
  }).join('')+link('go:pensions','查看区域发放与本市差额','finance')+
    head(year+' 年养老补差')+kv(['一般可用',exact(available(s).cash)],
      q&&['已批准 / 已执行',exact(q.lines.senior||0)+' / '+exact(q.spent.senior||0)],
      receipt&&['最近月结 · 应补 / 实付',exact(receipt.eligible)+' / '+exact(receipt.paid)])+
    (m?row(go('motion',m.id),m.title,m.sponsor,queued?'表决中':q?'通过':'未通过','vote'):'')+
    actions(btn(go('annual',year)+(q||queued?'':':draft'),q?'查看月度执行':queued?'查看分项':'起草养老补差','calendar','primary'))+
    hint('可将养老补差保留为财政局建议的 100 元或改为 3,000 元。通过后，推进到次年 3 月 1 日，分别查看两户人家 1 月和 2 月的回单。')
}
function budget(s){
  const {year,original}=s.casefile
  const first=s.motions[original-1],latest=s.motions.findLast(m=>m.type==='annual'&&m.data.year===year)
  const q=s.budgets?.find(v=>v.year===year)
  const active=latest.status==='queued',m=q?.months.at(-1)
  return head('首份提案',tag('未通过','warm'))+
    row(go('motion',first.id),'查看首轮表决',stamp(first.votedAt)+' · 门槛 '+first.needed+' 票',first.yes+' 票赞成','vote')+
    head(year+' 年民生预算')+kv(['一般可用',moneyText(available(s).cash)],['应急储备',moneyText(s.funds.reserve)],
      q&&['已获批准',exact(q.amount)],m&&['最近月结',stamp(m.at)])+
    (active?row(go('motion',latest.id),'审议修订稿','可以听证、会商或等待表决',stamp(latest.due),'meeting'):'')+
    actions(btn(go('annual',year)+(q||active?'':':draft'),q?'检查家庭到账':active?'查看分项':'起草修订案','finance','primary'))+
    hint('11 月起草下一年预算。年底没有新拨款时，基本服务继续。租金、通勤和托育补助按月末核算的实际负担结算。')
}
function parliament(s){
  const g=s.council.investitures[s.casefile.government-1],q=g.clauses[0]
  const m=s.motions.findLast(m=>m.type==='policy'&&m.data.key==='scrubber')
  return head('首届组阁',tag(g.ended?'已交接':q.stage==='dispute'?'协商中':q.stage==='withdrawn'?'已退盟':'查阅协议'))+
    row(go('investiture',g.id),g.name+'政府','逐席信任票、组阁条件与履约记录',g.yes+' 票','meeting')+
    (g.ended?head('继任政府')+currentSeats(s):'')+
    (g.challenge?row(go('motion',g.challenge),'行政长官不信任案','核对各席立场与是否更替长官','#'+g.challenge,'vote'):'')+
    (q.stage==='dispute'&&!g.ended?hint('河谷绿党要求在 '+stamp(q.review,true)+' 前恢复约定政策。提交议案与实际生效之间需要时间。','warn'):'')+
    head('工厂废气处理')+
    row('go:policy::green','提议调整削减要求','查看预计日处理费，修改后送交审议','现行 '+s.policy.scrubber+'%','factory')+
    (m?row(go('motion',m.id),m.title,'最近一次相关提案','#'+m.id,'vote'):'')+
    hint('试着把削减要求改为 0% 并送审。若提案通过，可在 30 天协商期内提议恢复，或保留新规。议员决定是否继续支持政府。')
}
function commute(s){
  const c=s.casefile,a=person(s,c.rider),j=a.regional
  const hub=project(s,c.hub),ferry=project(s,c.ferry)
  const d=s.outbound?.days.find(q=>q.at<=c.start&&c.start<q.at+1440)
  const pay=a.coachPay?.depart===c.depart?a.coachPay:null
  const origin=j?.depart===c.depart
  const upcoming=c.depart>s.now
  const until=origin&&j.leave>s.now?j.leave:upcoming?c.depart:origin&&j.stage==='outside'&&s.now<j.due?j.due:0
  return head('接手当天 · '+clock(c.depart)+' 发车',tag(upcoming?'还剩 '+(c.depart-s.now)+' 分钟':'已发车'))+
    (d?stats(['预约',n(d.booked)],['上车 / 误班',n(d.boarded)+' / '+n(d.missed)],['领薪',n(d.paid)]):'')+
    (d&&d.paid?kv(['区域工资',exact(d.wages)],['工资税 / 跨城票',exact(d.tax)+' / '+exact(d.fees)]):'')+
    row(go('outbound',hub.id),hub.name,'查班次、乘客与跨城工资','班表','station')+
    row('go:person:'+a.id+':work',a.name,origin&&j.stage==='missed'?j.problem+'，未领当日工资':pay?'核对工资单和两程接驳费':origin?'计划 '+clock(j.leave)+' 离家，'+clock(j.due)+' 返站':'查看职业与生活经历','个人档案','person')+
    actions(a.local&&a.alive&&btn('follow:'+a.id,'跟拍'+a.name,'camera'),until&&btn('until:date:'+until,'到 '+clock(until)+(until===c.depart?' 发车':until===j?.leave?' 出门':' 返站'),'fast','primary'))+
    head('渡轮检修')+projectRow(ferry)+closuresRow(s,ferry)+
    (upcoming&&ferry.on?actions(btn('shutdown:'+c.ferry,'安排临时停渡','pause')):'')+
    hint('可先另存分支。试试立即停渡 8 小时，再比较 08:00 至 16:00 停渡。发车前 2 分钟停止检票，只有实际登车的乘客才支付往返票款。')
}
function chengpu(s){
  const c=s.casefile,a=person(s,c.rider),hub=project(s,c.hub)
  const d=s.outbound?.days.find(day=>day.at<=c.start&&c.start<day.at+1440)
  const end=c.start-c.start%1440+19*60+30
  const first=s.now<c.lastRun,until=first?c.lastRun:end
  const pay=a.coachPay?.depart===c.depart?a.coachPay:null
  const j=a.regional?.depart===c.depart?a.regional:null
  return head('接手当天 · 三站合计',tag(clock(c.lastRun)+' 末班'))+
    (d?stats(['登车',n(d.boarded)],['误班',n(d.missed)],['领薪',n(d.paid)])+
      kv(['区域工资',exact(d.wages)],['本市工资税',exact(d.tax)]):hint('接手日已超出 31 天的班次记录。'))+
    row('go:outbound','全市班表与误班名单','逐站核对座位、票款和误班原因','班表','station')+
    row('go:person:'+a.id+':work',a.name+' · '+clock(c.depart),pay?'核对当日工资和车票':j?.stage==='missed'?j.problem:j?'计划 '+clock(j.leave)+' 出门，'+clock(j.due)+' 返站':'查看职业与生活经历','个人档案','person')+
    actions(a.local&&a.alive&&btn('follow:'+a.id,'跟拍','camera'),s.now<until&&btn('until:date:'+until,'到 '+clock(until)+(first?' 末班':' 结算后'),'fast','primary'))+
    head('第三站的检修窗口')+
    row(go('outbound',hub.id),hub.name,'查看月台、乘客与班次','本站','depot')+
    (first&&hub.on?actions(btn('shutdown:'+hub.id,'安排检修','pause')):'')+closuresRow(s,hub)+
    hint('可以先另存，比较即刻检修与末班发车后检修。澄浦是规模样本，初始房屋和住户按区分配，此后已连续模拟 90 天。')
}
function south(s){
  const shops=s.projects.filter(p=>p.type==='shop'&&p.status==='open')
  const offices=s.firms.filter(f=>f.sector==='services'&&f.status==='active')
  const employer=offices.find(f=>f.consulting?.clients.length)
  const vacancies=shops.filter(p=>p.vacant)
  const renewals=shops.filter(p=>!p.vacant&&s.firms[p.firm-1]?.lease)
  const active=shops.filter(p=>!p.vacant&&!s.firms[p.firm-1]?.lease)
  const unbuilt=s.projects.filter(p=>p.status==='plan'&&p.units)
  const operator=p=>{
    const f=s.firms[p.firm-1]
    return row(go('firm',f.id),p.name,f.name+' · 到岗及成交记录',f.workers.length+' 名员工','shop')+
      (f.lease?link(go('project',p.id),'回到'+p.name+'查看铺面','locate'):'')
  }
  return head('零售铺位',tag(n(vacancies.length)+' 间空置'))+
    list(vacancies,projectRow,'现有商铺均已找到经营者。')+
    hint('在空铺的客源测算中比较三档报价。签约后有 15 天筹备期，员工、货源和实际成交仍有变数。')+
    (renewals.length?head('新承租人')+list(renewals,operator):'')+
    (active.length?head('在营商店')+list(active,operator):'')+
    head('商务委托',tag(offices.length+' 家在营'))+
    (employer?row(go('firm',employer.id),employer.name,'查看客户、可用工时与上次回款',n(employer.workers.length)+' 名雇员','office'):'')+
    row('go:economy::market','区域市场','外包、回头客与闲置工时','','finance')+
    (unbuilt.length?head('住宅储备')+list(unbuilt,projectRow):'')
}
function city(s){
  const clinic=s.community.cases.findLast(r=>r.at<=s.casefile.start&&r.topic==='medical'&&r.reviewPath?.route==='limited')
  const applicant=s.people.find(a=>a.local&&a.search?.hired&&a.search.applications.length>=3)
  const properties=s.projects.filter(p=>p.vacant&&p.status==='open'),a=available(s)
  const recent=s.funds.months.at(-2)
  return head('一般预算',tag(s.funds.crisis?'财政协商中':'第 '+s.council.term+' 届议会'))+
    kv(['一般预算可用',moneyText(a.cash)],['上月运营收支差额',recent?moneyText(recent.income-recent.expense):'—'],
      ['在偿本金',moneyText(principal(s))],['到期未清偿',moneyText(publicDeficit(s))])+
    actions(btn('go:finance','核对财政','finance'),btn('go:council::elections','选举结果','vote'))+
    (clinic?row(go('community',clinic.id),'搁置的就医诉求',clinic.members+' 人就医困难，'+clinic.voices+' 人联署。查看住区和上报经过。',clinic.motion?'已提案':'查阅','clinic'):'')+
    (applicant?row(go('hiring',applicant.id),'追踪一次求职',applicant.name+' · '+applicant.search.applications.length+' 份申请','查看录用线','people'):'')+
    head('空置经营场所',tag(properties.length+' 处'))+
    list(properties,projectRow,'空置物业已全部处理。')+
    hint('可进入物业查看破产经过。若周边消费和市场条件允许，可以按原用途招租。')+
    head('巡视城区')+list(s.projects.filter(p=>p.on&&['hall','rail','factory','recycle'].includes(p.type)),projectRow)
}
function civic(s){
  const stations=s.projects.filter(p=>p.response&&p.status==='open')
  return (stations.length?head('巡视应急设施')+list(stations,projectRow):'')+
    head('日常运营')+
    row('go:schools:20:programs','洲上综合学园','查看招生、升学和毕业记录','','school')+
    row('go:response','应急联动','调度班组、病床和出勤演练',n(s.services.response?.count||0)+' 宗','health')+
    row('go:streets','信号与停车','配时、路边泊位和收费','','road')+
    row('go:society','人生与消费','家庭分层和休闲消费','','people')+
    row('go:cycle','信贷与楼市','家庭和企业的评级变化','','economy')+
    head('谁来做决定')+
    row('go:admin','行政授权','查看部门权限和负责人','','settings')+
    row('go:press','舆论周报','本期社会压力与报道','','news')+
    row('go:annual','综合预算','起草、表决和执行','','finance')
}
function subway(s){
  const line=s.projects.find(p=>p.underground)
  return (line?projectRow(line)+(line.on?actions(btn('until:train:'+line.id,'等到下一班发车','rail')):''):'')+
    row('go:traffic::lines','交通班次','客运班次和换乘','','rail')
}
function junction(s){
  return actions(btn('home','立交全景','home'),btn('walk','进入街景','walk'))+list(s.projects.filter(p=>p.shape),projectRow)
}
export function casePanel(s){
  const info=caseTitle(s)
  if(!info)return ['城市情景','hall',empty('当前为自由建城。')]
  const section=({civic,subway,junction,city,chengpu,forum,move,south,parliament,commute,pension,bridge,steel,ferry,night,vote,rain,budget,election})[s.casefile.key]
  return [info.name,info.icon,hint('接手日期　'+stamp(s.casefile.start,true))+link('lessonStart','跟着教学熟悉城市','guide')+para(info.intro)+(info===tourTitle?tour(s):section(s)),
    actions(btn('save','另存分支','save'),btn('go:jump','推进日历','fast','primary'))]
}
