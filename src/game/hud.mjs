import {lessonStep,lessonCard} from './tutorial.mjs'
import {completeServices} from '../sim/current.mjs'
import {solarArc,skyAt,seasonAt} from './sky.mjs'
import {caseTitle} from './cases.mjs'
import {followPosition} from './follow.mjs'
import {catalog,backgrounds,systems,groups,parties} from '../sim/defs.mjs'
import {day,clock,calendar,alive,sum,avg,project,person,firm,pad,clamp} from '../sim/common.mjs'
import {available,principal,publicDeficit} from '../sim/finance.mjs'
import {layouts,initialPlan} from '../sim/plans.mjs'
import {regions} from '../mapPicker.mjs'
import {h,n,moneyText,exact,pct,pp,stamp,short,span,nameOf,tag,action,btn,sym,link,go,hint,para,head,empty,actions,list,entries,row,projectRow,kv,stats,meter,timeline,tabs,select,field,input,disabled,pages,partyMark,partyName,cashClass} from './ui.mjs'
import {icon,seal} from './icons.mjs'
import {designTools} from './construction.mjs'
import {beforeAndAfter} from '../sim/observatory.mjs'

const categories=['road','hall','residence','factory','care']
const offices=[['council','hall','议会'],['admin','settings','行政授权'],['population','people','居民档案'],['economy','economy','产业与就业'],['traffic','road','交通运行'],['services','health','公共服务']]
const lights={day:'日间',auto:'跟随时钟',dawn:'晨光',sunset:'夕照',night:'夜景',rain:'雨天'}
const lenses={normal:'自然景观',access:'道路接入',utility:'供水供电',housing:'住房容量',jobs:'就业缺口',condition:'设施完好',flow:'交通流量',air:'空气质量',noise:'噪声影响',flood:'积水风险'}
const legend={air:'空气低于 72 为红色，低于 88 为橙色。蓝色为公园。',noise:'噪声达到 40 为红色，高于 25 为橙色。蓝色为公园。',flood:'红色路段有积水封路风险，橙色需关注，蓝色为调蓄设施。',access:'绿为接入，蓝为渡线，橙为独立路段。',utility:'橙为配电所，蓝为净水站，绿为运行中。',housing:'绿色有空房，橙色已住满。',jobs:'橙色缺少本地员工，绿色人员充足。',condition:'橙色低于 76%，红色低于 40%。',flow:'按今日各段经过车辆，绿色不超过 75，橙色 76 至 200，红色超过 200。'}
const speedOptions=[.25,1,4,16,64]
const $=id=>document.getElementById(id)
export function render(id,html){
  const target=$(id)
  if(target._value!==html){
    target.innerHTML=html
    target._value=html
  }
}
function chip(a,i,l,v,title){
  return action('open:'+a,icon(i,20)+'<span><small>'+l+'</small><strong>'+h(v)+'</strong></span>','chip','title="'+h(title)+'"')
}
function top(s,u){
  const a=available(s)
  const gps=action('open:city',seal(34)+'<span><strong>'+h(s.name)+'</strong><small>'+regions[s.map].name+'</small></span>','cityBtn')
  return '<div class="identity">'+gps+sym('open:jump',s.weather.storm?'storm':skyAt(s,u.light,u.speed).name==='night'?'moon':'sun',s.weather.storm?'强降雨':'时间与天气','weather')+'</div>'+
    '<div class="prosperity">'+chip('finance','finance','可用资金',moneyText(a.total),exact(a.total)+' · 建设专户及一般预算可用余额')+
    chip('population','people','常住人口',n(s.population),'居民和家庭')+chip('community','mood','满意度',s.population?n(s.council.mood):'—','社会诉求')+'</div>'+
    '<div class="appMenu">'+sym('open:register','search','全城检索与关注 · ⌘K')+sym('save','save','另存分支 · ⌘S')+sym('pauseMenu','menu','游戏菜单')+'</div>'
}
function timebar(s,u){
  const c=calendar(s.now)
  return action('open:jump','<strong>'+c.year+'.'+pad(c.month)+'.'+pad(c.date)+'</strong><small>'+clock(s.now)+'　周'+'日一二三四五六'[c.dow]+(c.focus?' · 代表日':'')+'</small>','clock','title="推进日历"')+
    '<div class="speed">'+sym('pause',u.speed?'pause':'play',u.speed?'暂停 · 空格':'继续 · 空格','toggleTime '+(u.speed?'':'paused'),20)+
    action('speed','<b>'+((u.speed||u.lastSpeed)==='watch'?'慢放':((u.speed||u.lastSpeed)===.25?'¼':u.speed||u.lastSpeed)+'×')+'</b>','multiplier','title="切换速度 · 1 至 4"')+
    sym('open:jump','fast','推进日历')+'</div>'
}
function tools(s,u){
  return action('open:blueprint',icon('blueprint',23)+'<small>蓝图</small>','shortcut '+(u.view==='blueprint'?'selected':''),'title="用地蓝图 · B"')+
    action('library',icon('library',23)+'<small>建筑库</small>','libShortcut','title="建筑库 · J"')+
    groups.map((g,i)=>action('group:'+i,icon(categories[i],23)+'<small>'+g+'</small>','category '+(u.group===g?'selected':''),'aria-pressed="'+(u.group===g)+'"')).join('')
}
function tray(u){
  if(!u.group)return ''
  if(u.design?.edition)return designTools(u.tool,u.design)
  const current=u.design?.underground?'metro':u.tool
  const subway=action('metroTool',icon('rail',22)+'<small>地铁</small>',current==='metro'?'selected':'','title="地下客运专线 · 两站接入街道，可穿越已建地块" aria-pressed="'+(current==='metro')+'"')
  return designTools(u.tool,u.design)+'<div class="kit">'+entries(catalog,(k,t)=>t.group===u.group?
    action('tool:'+k,icon(k,22)+'<small>'+t.name+'</small>',k===current?'selected':'',`title="${h(t.desc)}" aria-pressed="${k===current}"`)+(k==='rail'?subway:''):'')+sym('clear','close','关闭建设工具')+'</div>'
}
function objective(s,u){
  if(u.follow){
    const a=person(s,u.follow),pos=followPosition(s,u.follow)
    return action('go:person:'+a.id,icon('person',20)+'<span><b>'+h(a.name)+' · 跟拍</b><small>'+h(pos?.caption||'已离开')+'</small></span>','task')+
      action('watchPlay',icon(u.speed==='watch'?'pause':'play',16)+(u.speed==='watch'?'暂停':'慢放'),'ridePlay','title="慢放时每秒经过一个游戏分钟"')+
      action('until:ride:'+a.id,icon('fast',16)+(a.trip?'到站停':'下一程'),'rideNext','title="'+(a.trip?'本程结束时暂停':'推进至下一次出发')+'"')+
      sym('endFollow','close','结束跟拍','subtle',16)
  }
  if(u.resume&&!s.pending.length)return action('resumeJump',icon('fast',21)+'<span><b>继续快进</b><small>'+h(u.resume.watch?u.resume.title:stamp(u.resume.at,true))+'</small></span>'+icon('chevron',15),'task')+sym('dropJump','close','取消推进目标','subtle',14)
  const b=backgrounds[s.background],projects=s.projects.filter(alive)
  const terms=projects.find(p=>p.status==='terms'),bridge=projects.find(v=>v.type==='bridge')
  const inCouncil=s.motions.filter(m=>m.status==='queued').length
  let a='open:city',i='goal',title=b.goal,desc=stamp(s.milestones.deadline)+' 前'
  const episode=caseTitle(s)
  if(episode){
    i=episode.icon;a='open:case';title=episode.name;desc=episode.lead
  }else if(!projects.length){
    i='blueprint';a='open:blueprint';title='规划第一片街区';desc='预览开局蓝图，或在下方铺路'
  }else if(terms){
    a='open:project:'+terms.id;i='meeting';title='确认经营条款';desc=terms.name+' · '+span(s,terms.offer.until)+'截止'
  }else if(bridge&&bridge.status==='plan'){
    a='open:project:'+bridge.id;i='bridge';title=bridge.name+' · 待出资';desc=bridge.issue||'选择投资方式，提请审议'
  }else if(bridge&&['review','bid','building'].includes(bridge.status)){
    a='open:project:'+bridge.id;i='bridge';title=bridge.name;desc=bridge.status==='review'?'查看表决和听证':bridge.status==='bid'?'等待招商报价':'施工 '+pct(bridge.progress)
  }else if(!s.population){
    if(inCouncil){i='vote';a='open:council';title=inCouncil+' 项议案待表决';desc='查看票向，或快进到表决日'}
    else if(projects.some(p=>p.status==='building')){i='build';a='open:jump';title=projects.filter(p=>p.status==='building').length+' 项工程在建';desc='推进至交付或首批家庭迁入'}
    else if(projects.some(p=>p.status==='plan'||p.status==='bid')){i='build';a='open:projects';title='检查待办工程';desc='查看投资与审批状态'}
    else{i='people';a='open:city';title='迎接首批家庭';desc='查看住房、水电和就业条件'}
  }else if(s.funds.crisis){
    i='finance';a='open:finance';title='财政协商';desc='核对到期欠款和应急储备'
  }else if(s.milestones.reported&&s.population>0&&projects.filter(v=>v.units&&v.on).every(v=>v.households.length>=v.units*.84)){
    i='residence';a='open:blueprint';title='住房趋紧';desc='在用地方案中选择扩建街区'
  }else if(bridge?.status==='open'){
    i='branch';a='open:compare';title='通车后的生活';desc='对照通勤、工厂夜班与财政'
  }else if(!bridge){
    i='people';a='open:compare';title='跟踪跨岸通勤';desc='查看家庭行程，研究桥位'
  }else if(s.milestones.reported){title='建城协议';desc=s.milestones.met?'已获得第二期建设款':'首期已结算'}
  return action(a,icon(i,23)+'<span><b>'+h(title)+'</b><small>'+h(desc)+'</small></span>'+icon('chevron',15),'task')+sym('minimise','close','收起提示','subtle',14)
}
function hotKeys(s,u){
  return offices.map(([a,i,t])=>action('open:'+a,icon(i,20)+'<span>'+t+'</span>',u.view===a?'selected':'','title="'+t+'" aria-label="'+t+'"')).join('')+
    sym('more','more','更多城市管理','more')
}
function cameras(s,u){
  return sym('open:layers','layers','图层与日照 · L',u.view==='layers'||u.analysis?'selected':'')+sym('home','home','恢复全景 · Home')+sym('north','compass','朝向正北 · N')+
    sym('flat','expand','正上方俯视 · T')+sym('zoomIn','plus','靠近')+sym('zoomOut','minus','远离')+sym('snapshot','camera','保存城市照片')
}
function reports(s,u){
  const work=s.projects.filter(p=>['terms','plan','shelved'].includes(p.status)).length
  const no=s.news.filter(e=>e.level&&e.id>u.lastSeen).length
  const make=(a,i,t,count)=>action('open:'+a,icon(i,21)+'<span>'+t+'</span>'+(count?'<i>'+Math.min(count,99)+'</i>':''),u.view===a?'selected':'','title="'+t+'" aria-label="'+t+'"')
  return make('projects','build','工程簿',work)+make('news','news','城报',no)
}
export function hud(s,u){
  const game=$('game')
  game.classList.toggle('withPanel',!!u.view)
  game.classList.toggle('withKit',!!u.group)
  game.classList.toggle('inBuild',!!u.tool)
  game.classList.toggle('withDraft',u.view==='blueprint')
  game.classList.toggle('photo',u.photo)
  game.classList.toggle('busy',!!u.jump)
  game.classList.toggle('tracking',!!u.follow)
  // A pending contract, a bridge application or an interrupted long trip must
  // remain reachable in the normal objective slot, even mid-tutorial.
  const otherGoal=u.lesson&&!u.view&&!u.goalHidden&&s.population&&(
    s.funds.crisis||s.projects.some(p=>p.status==='terms'||p.type==='bridge'&&['plan','bid','review','building'].includes(p.status)))
  const resuming=u.resume&&(s.population||!['first','pilot','motion','bid'].includes(u.resume.kind))
  const teaching=u.lesson&&!otherGoal&&!resuming&&!u.tool&&!u.group&&!u.jump&&!u.follow&&!s.pending.length&&!u.photo
  const lesson=teaching?lessonStep(s,u):null
  game.dataset.coach=lesson?.target||''
  render('coach',lessonCard(lesson))
  game.classList.toggle('hasGoal',!teaching&&(!u.goalHidden||u.follow)&&!u.tool&&!u.view&&!u.jump)
  render('top',top(s,u))
  render('time',timebar(s,u))
  render('tools',tools(s,u))
  render('choices',tray(u))
  render('objective',objective(s,u))
  render('govern',hotKeys(s,u))
  render('camera',cameras(s,u))
  render('report',reports(s,u))
  render('alerts',s.pending.length?action('review',icon('warning',18)+'待终审 · '+h(s.pending[0].title),'critical'):u.notice?action('notice',icon('news',17)+'<span>'+h(u.notice.text)+'</span>'+icon('chevron',16),'flash'):'')
}
export function jumpPanel(s,u){
  const c=calendar(s.now),next=s.motions.filter(m=>m.status==='queued').sort((a,b)=>a.due-b.due)[0]
  const bid=s.projects.filter(p=>p.status==='bid').sort((a,b)=>a.bidDue-b.bidDue)[0]
  const live=s.projects.some(p=>p.status==='building')
  const b=s.projects.find(p=>p.type==='bridge'&&p.status==='building')
  const pilot=s.families.find(f=>f.pilot)||s.families.find(f=>f.local)
  let body=stats(['城市日期',stamp(s.now)],['本地时间',clock(s.now)],['天气',s.weather.storm?'强降雨':'晴'])+
    (u.resume?head('暂停的快进',link('dropJump','取消目标'))+row('resumeJump','继续快进',u.resume.title,stamp(u.resume.at,true),'fast'):'')+
    head('持续运行',u.speed?tag('运行中','good'):tag('暂停'))+
    '<div class="tabs">'+action('pauseNow','暂停',!u.speed?'active':'')+speedOptions.map(v=>action('speed:'+v,(v===.25?'¼':v)+'×',u.speed===v?'active':'')).join('')+'</div>'+
    hint('按 0 键慢放，常速两小时一年。代表日每个四分钟，其他日期连续推进，仍计算每次出行和交易。')+
    head('推进后暂停')+'<div class="jumps">'+[1,7,30,90,180,365].map(d=>btn('jump:'+d,d+' 天','','')).join('')+'</div>'+
    head('推进至下一件事')+'<div class="list">'+
    (next?row('until:motion:'+next.id,'下一次表决',next.title,span(s,next.due),'vote'):'')+
    (bid?row('until:bid:'+bid.id,'招商回复',bid.name,span(s,bid.bidDue),'meeting'):'')+
    (live?row('until:first','下一个交付项目','施工进度受运力和天气影响','','build'):'')+
    (!s.population&&s.projects.length?row('until:pilot','首批居民迁入','停在迁入日傍晚，最长一年','','people'):'')+
    (s.projects.length&&s.now<138*day+980&&!s.projects.some(p=>p.type==='bridge'&&alive(p))?row('until:study','跨岸交通调研','观察首期工程与家庭通勤',short(138*day+980),'bridge'):'')+
    (b?row('until:delivery:'+b.id,b.name+'交付','抵达竣工验收日','','bridge'):'')+
    (s.council.nextElection?row('until:election','下次选举',stamp(s.council.nextElection),'','hall'):'')+
    row('until:peak','工作日早高峰','在上班和上学途中观察城市','07:52','time')+
    row('until:focus','下一个代表日','早上 06:00 开始','','sun')+'</div>'+
    head('指定日期')+field('推进至',`<input id="date" type="date" min="${stamp(s.now)}" value="${stamp(s.now+day)}">`)+field('时刻',`<input id="hour" type="time" value="${clock(s.now)}">`)+
    actions(btn('skip','推进至指定时刻','fast','primary'))+hint('快进保留实际事件顺序。遇到重大争议会减速，终审事项会强制暂停。')
  return ['城市日历','calendar',body]
}
export function cityPanel(s,u){
  const b=backgrounds[s.background],m=s.milestones,layout=layouts[s.map]
  const homes=sum(s.projects.filter(p=>p.on),p=>p.units||0),jobs=sum(s.firms,f=>f.target)
  const items=s.projects.filter(alive),done=items.filter(p=>p.status==='open')
  const progress=s.background==='public'?s.population/60:s.background==='company'?m.exports/100:homes/30
  const progressText=s.background==='public'?n(s.population)+' / 60 人':s.background==='company'?n(m.exports,2)+' / 100 吨':homes+' / 30 套'
  return [s.name,'home',head(b.name,tag(s.council.interim?'筹建期':systems[s.council.system].name))+
    (!completeServices(s)&&!s.pending.length?row('connectAll','启用全部新系统','沿用这座城市和当前进度','查看','settings'):'')+
    (caseTitle(s)?row('go:case',caseTitle(s).name,'查看接手时的事项和最新进展','',caseTitle(s).icon):'')+
    kv(['建城地',regions[s.map].name],['初始出资',b.authority],['当前负责人',s.council.head.name],['时间',stamp(s.now,true)])+
    head('建城协议',tag(!m.reported?'待结算':m.met?'已达成':'已到期'))+hint(b.goal+'。'+(m.reported?(m.met?'第二期 480 万建设款已发放。':'未达到条件，城市可继续发展。'):stamp(m.deadline)+' 结算，达成可取得 480 万建设款。'))+
    meter(progress)+kv(['当前进度',progressText],['已交付 / 规划中',done.length+' / '+(items.length-done.length)])+
    head(s.population?'城市承载能力':'首批迁入条件')+
    list([['路网接入',done.filter(p=>['road','avenue'].includes(p.type)&&p.on).length+' 条','road','projects'],['可入住住房',homes+' 套','residence','population'],['供电能力',n(s.service.power)+' 千瓦','power','services'],['供水能力',n(s.service.water)+' 吨/日','water','services'],['工作岗位',n(jobs)+' 个','economy','economy'],['外部货运',done.filter(p=>p.type==='depot'&&p.on).length+' 站','depot','freight']],([name,v,i,d])=>row(go(d),name,'',v,i))+
    head(layout.name)+hint(layout.text)+actions(btn('go:blueprint','用地蓝图','blueprint'),btn('go:compare','通行对照','branch'))+
    districtMap(s)+head('城市管理')+row('go:register','全城检索与关注','按名称、单位、住址或编号查找','','search')+offices.map(([a,i,t])=>row(go(a),t,'','',i)).join('')+row('go:climate','环境与排水','','','park')+row('go:finance','市府财政','','','finance')+row('go:community','社会动态','','','people')+row('go:policy','公共政策','','','meeting'),
    actions(btn('help','游玩指南','guide'),btn('go:jump','推进日历','fast','primary'))]
}
function districtMap(s){
  const cells=Array.from({length:9},()=>0)
  const axis=x=>clamp(Math.floor((x+1500)/1000),0,2)
  for(const p of s.projects)if(alive(p))cells[axis(p.z)*3+axis(p.x)]++
  return head('分区定位',tag('3 × 3 公里'))+'<div class="lens">'+
    ['西北','北部','东北','西部','中心','东部','西南','南部','东南'].map((name,i)=>btn('district:'+i,name+' · '+cells[i])).join('')+
    '</div>'+hint('每区 1 平方公里。数字为区内工程数，跨区按起点统计。点击定位，Home 返回已建城区。')
}
export function layerPanel(s,u){
  const lens=u.analysis||'normal',arc=solarArc(s)
  const body=head('环境光照')+'<div class="lens">'+entries(lights,(k,name)=>btn('light:'+k,name,k==='night'?'moon':k==='rain'?'storm':'sun',k===u.light?'primary':''))+'</div>'
  return ['图层与视角','layers',body+kv(['草木与山色',seasonAt(s).label],['日出 / 日落',clock(arc.rise)+' / '+clock(arc.set)],['实际天气',s.weather.storm?'强降雨':'晴朗'])+hint(u.light==='auto'?'太阳随季节和时间移动。快速翻日时保持稳定光照，暂停或慢放可看当时的日夜景色。':'已固定光照，施工、天气和班次仍按城市时钟运行。')+
    head('规划图层',link('go:siting:school','选址比较','pin'))+'<div class="lens">'+entries(lenses,(k,name)=>btn('lens:'+k,name,'',k===lens?'primary':''))+'</div>'+
    (legend[lens]?hint(legend[lens]+' 红色也表示停运。'):'')+
    (['air','noise','flood'].includes(lens)?link(lens==='flood'?'go:climate::water':'go:climate',lens==='flood'?u.rainTest+' 毫米降雨试算 · 查看积水风险':'分区环境与居民影响','park'):'')+
    districtMap(s)+head('地图显示')+actions(btn('plants',u.showPlants?'隐藏树木':'显示树木','park'),btn('labels',u.labels?'隐藏名称':'显示名称','pin'),btn('photo','纯净视图','expand'))+
    head('镜头')+actions(btn('walk','街景 · V','walk'),btn('home','全景','home'),btn('north','向北','compass'),btn('flat','俯视','layers'),btn('snapshot','保存照片','camera'))+
    hint('左键拖动旋转，右键拖动平移，选中建筑后按 V 进入门前街景。按 H 隐藏或恢复界面。')]
}
export function newsPanel(s,u){
  const tab=u.tab||'major'
  const items=(tab==='major'?s.chronicle:tab==='all'?s.news:s.news.filter(v=>tab==='works'?v.project:v.motion||v.family||v.person)).slice().reverse()
  return ['城报','news',tabs(tab,{major:'大事记',all:'全部',works:'工程',society:'社会'})+pages(items,u.page,32,v=>{
    const a=v.motion?'go:motion:'+v.motion:v.firm?'go:firm:'+v.firm:v.person?'go:person:'+v.person:v.family?'go:family:'+v.family:v.project?'go:project:'+v.project:v.case?'go:community':''
    const body='<div>'+dateSmall(v.at)+tag(v.topic,v.level>=2?'warm':'')+'</div><p>'+h(v.text)+'</p>'
    return a?action(a,body+icon('chevron',14),'newsItem'):'<div class="newsItem">'+body+'</div>'
  })]
}
function dateSmall(t){return '<time>'+stamp(t,true)+'</time>'}

