import {edition} from '../sim/editions.mjs'
import {responsePlan} from '../sim/responsePlan.mjs'
import {icon,seal,wordmark} from './icons.mjs'
import {backgrounds,systems,catalog,statusNames,parties} from '../sim/defs.mjs'
import {clamp,day,dayStart,calendar,clock,pad,project} from '../sim/common.mjs'
import {regions,relief} from '../mapPicker.mjs'

const escapes={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}
export const h=t=>String(t??'').replace(/[&<>"']/g,c=>escapes[c])
const integers=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:0})
const decimals=new Map()
export function n(x,k=0){
  if(!Number.isFinite(x))return '—'
  if(!k)return integers.format(x)
  if(!decimals.has(k))decimals.set(k,new Intl.NumberFormat('zh-CN',{maximumFractionDigits:k,minimumFractionDigits:0}))
  return decimals.get(k).format(x)
}
export const moneyText=(x,d=1)=>Number.isFinite(x)?(x<0?'−':'')+'¥'+(Math.abs(x)>=1e8?n(Math.abs(x)/1e8,2)+' 亿':Math.abs(x)>=1e4?n(Math.abs(x)/1e4,d)+' 万':n(Math.abs(x),2)):'—'
export const exact=x=>Number.isFinite(x)?'¥'+n(x,2):'—'
export const pp=x=>Number.isFinite(x)?n(x,1)+'%':'—'
export const pct=x=>pp(x*100)
export const stamp=(t,time=false)=>Number.isFinite(t)?calendar(t).stamp+(time?' '+clock(t):''):'—'
export const short=t=>Number.isFinite(t)?calendar(t).stamp.slice(5).replace('-','/')+' '+clock(t):'—'
export const span=(s,at)=>!(at>s.now)?'已到期':at-s.now<60?n(at-s.now)+' 分钟后':at-s.now<day?Math.ceil((at-s.now)/60)+' 小时后':Math.ceil((at-s.now)/day)+' 天后'
export const dateTag=t=>'<time>'+h(short(t))+'</time>'
export const nameOf=(s,id)=>project(s,id)?.name||'无'
export const partyName=i=>parties[i]?.name||'独立'
export const partyMark=i=>'<i class="party" style="background:'+ (parties[i]?.color||'#517877')+'"></i>'
export const projectState=p=>p.status==='building'?'施工 '+Math.floor(p.progress*100)+'%':p.status==='open'&&!p.on?'暂停运营':p.status==='open'&&p.vacant?'空置待租':statusNames[p.status]||p.status
export const cashClass=x=>x<-.001?'bad':x>.001?'good':''
export const tag=(val,css='')=>'<span class="tag '+css+'">'+h(val)+'</span>'
export const action=(a,body,cls='',attr='')=>`<button type="button" data-a="${h(a)}" class="${cls}" ${attr}>${body}</button>`
export const btn=(a,t,i='',css='',attr='')=>action(a,icon(i,17)+'<span>'+h(t)+'</span>','btn '+css,attr)
export const sym=(a,i,t,css='',size=19)=>action(a,icon(i,size),'sym '+css,`title="${h(t)}" aria-label="${h(t)}"`)
export const link=(a,t,i='',css='')=>action(a,icon(i,15)+h(t),'link '+css)
export const go=(panel,id='')=>'go:'+panel+(id!==''?':'+id:'')
export const hint=(t,css='')=>'<p class="hint '+css+'">'+h(t)+'</p>'
export const para=t=>'<p>'+h(t)+'</p>'
export const head=(t,right='')=>'<h3>'+h(t)+right+'</h3>'
export const empty=(t='这里暂时没有记录。')=>'<p class="empty">'+h(t)+'</p>'
export const actions=(...items)=>'<div class="actions">'+items.filter(Boolean).join('')+'</div>'
export const list=(a,fn,t)=>a?.length?'<div class="list">'+a.map(fn).join('')+'</div>':empty(t)
export const entries=(a,fn)=>Object.entries(a).map(([key,v],i)=>fn(key,v,i)).join('')
export const row=(a,t,sub='',right='',i='',cls='')=>{
  const body=icon(i,19)+'<span class="rowTitle"><b>'+h(t)+'</b>'+(sub!==''?'<small>'+h(sub)+'</small>':'')+'</span>'+(right?'<div class="rowValue">'+h(right)+'</div>':'')+(a?icon('chevron',14):'')
  return a?action(a,body,'line '+cls):'<div class="line '+cls+'">'+body+'</div>'
}
export const projectRow=p=>row(go('project',p.id),p.name,p.issue||responsePlan[p.response]?.name||(p.underground?'地铁':catalog[p.type].name),projectState(p),p.type)
export const kv=(...pairs)=>'<dl>'+pairs.filter(Boolean).map(([l,v,c])=>'<dt>'+h(l)+'</dt><dd class="'+(c||'')+'">'+h(v)+'</dd>').join('')+'</dl>'
export const stats=(...pairs)=>'<div class="stats">'+pairs.filter(Boolean).map(([l,v,c])=>'<div><small>'+h(l)+'</small><strong class="'+(c||'')+'">'+h(v)+'</strong></div>').join('')+'</div>'
export const meter=(value,max=1,css='')=>'<div class="bar '+css+'"><i style="width:'+clamp(max?value/max*100:0,0,100)+'%"></i></div>'
export const timeline=(items,lim=15)=>items.length?'<ol class="timeline">'+items.slice(-lim).reverse().map(v=>'<li>'+dateTag(v.at)+h(v.text)+'</li>').join('')+'</ol>':empty()
export const tabs=(current,options,key='tab',cls='')=>'<div class="tabs '+cls+'">'+entries(options,(v,t)=>action(key+':'+v,h(t),String(current)===v?'active':'','aria-pressed="'+(String(current)===v)+'"'))+'</div>'
export const select=(key,current,opts,label,extra='')=>`<select id="${key}" aria-label="${h(label)}" ${extra}>${entries(opts,(v,t)=>'<option value="'+h(v)+'"'+(String(current)===v?' selected':'')+'>'+h(t)+'</option>')}</select>`
export const field=(label,control)=>'<label class="field"><span>'+h(label)+'</span>'+control+'</label>'
export const input=(key,value,min,max,step=1)=>`<input type="number" id="${key}" value="${h(value)}" min="${min}" max="${max}" step="${step}">`
export const disabled=condition=>condition?'disabled':''
export const pages=(items,page,size,fn,fallback)=>{
  const count=Math.ceil(items.length/size)
  page=clamp(page||0,0,Math.max(0,count-1))
  return list(items.slice(page*size,(page+1)*size),fn,fallback)+(count>1?actions(btn('page:'+(page-1),'上页','back','',disabled(!page)),tag((page+1)+' / '+count),btn('page:'+(page+1),'下页','next','',disabled(page>=count-1))):'')
}
export const panelBox=(title,i,body,footer='',back=false,extra='')=>`<div class="panelHead">${back?sym('back','back','返回'):icon(i,22)}<h2>${h(title)}</h2>${extra}${sym('dismiss','close','关闭面板 · Esc')}</div><div class="scroll" tabindex="-1">${body}</div>${footer?'<div class="panelFoot">'+footer+'</div>':''}`
export const modalBox=(title,body,foot='',canClose=true)=>`<div class="panelHead"><h2 id="dialogTitle">${h(title)}</h2>${canClose?sym('dialogClose','close','关闭'):''}</div><div class="scroll">${body}</div>${foot?'<div class="panelFoot">'+foot+'</div>':''}`
export const yesNo=(t='确认',a='yes',warn=false)=>actions(btn('dialogClose','取消'),btn(a,t,'',warn?'danger':'primary'))

export function startScreen(recent,storage,teach=false){
  return `<div class="cover">
    <div class="titleMain">
      <div class="brand" aria-label="栖川 · 城市规划与治理">${wordmark}<div class="subtitle">城市规划与治理</div></div>
      <nav class="startLinks" aria-label="开始游戏">
        ${recent?action('resume',icon('play',21)+'<span>继续建设<small>'+h(recent.name)+'　'+h(recent.stamp)+'</small></span>'+icon('chevron',17),'start primary') : ''}
        ${action('new',icon('new',21)+'<span>新建城市'+(teach?'<small>含新手教学</small>':'')+'</span>'+icon('chevron',17),recent?'start':'start primary')}
        ${action('cases',icon('hall',21)+'<span>接手城市</span>'+icon('chevron',17),'start')}
        ${action('files',icon('folder',21)+'<span>载入存档</span>','start')}
        ${action('library',icon('library',21)+'<span>建筑库</span><small>300 款</small>','start')}
        ${action('studio',icon('cube',21)+'<span>模型展厅</span>','start')}
      </nav>
      ${storage==='memory'?'<p class="memory">当前浏览器仅提供临时存储。离开前请导出城市。</p>':''}
    </div>
    <div class="titleFoot">${action('help',icon('guide',18)+'游玩指南','simpleBtn')}${action('options',icon('settings',18)+'画面设置','simpleBtn')}</div>
  </div>`
}
const reliefs={}
function thumbnail(map){
  if(!reliefs[map]){
    const c=document.createElement('canvas')
    relief(map,c);reliefs[map]=c.toDataURL('image/png')
  }
  return '<img alt="" src="'+reliefs[map]+'">'
}
export function setupScreen(state){
  const b=backgrounds[state.background],r=regions[state.map]
  return `<div class="setupMap"><div class="regionName">${seal(37)}<div><h1>${r.name}</h1><span>${r.tag}　9 km²　中心区水面 ${r.water}</span></div></div>
     ${sym('mapHome','compass','恢复视角')}</div>
    <div class="setupForm">
      <div class="panelHead">${sym('menu','back','返回主菜单')}<h2>新建城市</h2>${sym('help','help','游玩指南')}</div>
      <div class="scroll">
        <label class="nameField"><span>城市名称</span><input id="cityName" type="text" maxlength="14" value="${h(state.name)}" autocomplete="off" placeholder="为城市命名" required></label>
        ${state.edition?hint('已选「'+edition(state.edition).name+'」。建城后进入选址，可按 Esc 退出。'):''}
        ${head('开局地形')}
        <div class="terrains">${entries(regions,(key,m)=>action('map:'+key,thumbnail(key)+'<span>'+m.name+'</span>'+(key===state.map?icon('check',16):''),key===state.map?'active':'','aria-pressed="'+(key===state.map)+'"'))}</div>
        ${hint(r.desc)}
        ${head('建城背景')+tabs(state.background,Object.fromEntries(Object.keys(backgrounds).map(k=>[k,backgrounds[k].name])),'background')}
        ${kv(['建设专户',moneyText(b.capital)],['一般预算 / 储备',moneyText(b.cash)+' / '+moneyText(b.reserve)])}
        ${hint(b.description+' '+b.goal+'。')}
        ${head('市政制度')+tabs(state.system,Object.fromEntries(Object.keys(systems).map(k=>[k,systems[k].name])),'system')}
        ${hint(systems[state.system].text)}
      </div><div class="panelFoot"><label class="teachToggle"><input type="checkbox" id="teach" ${state.teach?'checked':''}>新手教学<small>可随时跳过</small></label>${btn('create','在这里建城','next','primary wide')}</div>
    </div>`
}
export function guidePage(tab='start'){
  const links=tabs(tab,{start:'建城',city:'治理',time:'时间',keys:'操作'},'help')
  if(tab==='start')return links+head('第一次玩')+para('新建城市时勾选「新手教学」，跟着提示送审第一片街区。想直接体验治理，在「接手城市」选择青麓新政。点左上角城名可查看建城目标和分区定位。')+
    head('从一条街开始')+para('新城只有自然地貌。选「开局蓝图」可以预览与地形匹配的用地，逐项修改投资后送审。也可以从下方工具栏选街道，在地面点击起点和终点。')+
    head('让居民住进来')+para('在路边安排城际货站、配电所、净水站、公寓和工作岗位。房屋和工作地点需要可通行的路，管线能沿桥梁通行，渡轮只能载客货。')+
    head('等候交付')+para('使用日历快进。每项公共建设都要先表决，建材运到后按进度付款。交付后家庭才会考虑搬来。打开工程簿可以查看缺失条件和施工记录。')+
    head('建筑库与整街美化')+para('按 J 打开建筑库。日常建筑和功能地标沿街选址，观赏地标可在空地上免费摆放。选中旧楼点「更换外观」，或选中街道点「整街美化」。看过原貌与预览后确认，名称、住户、房租与工作都不变。建筑库可撤销最近一次美化。')+
    head('沿街扩建')+para('按 B 选择沿街规划，切换路段、街侧、用途和密度。可逐块指定投资方式，委托开发商，或保留空地。用建成预览看天际线，提交后才会产生真实工程。')+
    head('选址比较')+para('街道与货站投用后，按 L 打开选址比较。点地图上的候选位置查看步行覆盖、现有缺口与水电余量。选中一处可以继续申请建设。')+
    head('检索与追踪')+para('打开顶栏的放大镜，按名字、门牌项目或编号查找。点击档案标题旁的书签，以今天为起点对照工资、房租、经营状况或表决进度。')
  if(tab==='city')return links+head('规划与预算')+para('你始终保留规划终审权，能任免行政官员并调整部门授权。公款须经制度规定的程序批准，民选官员通过选举或罢免更替。市民能推动制度改革。')+
    head('交通与公共服务')+para('在交通运行里调整信号配时和公共泊位。建地铁时，选两个接电的街道节点。公共服务里可以调整招生学段，把诊所改为综合医院，或安排急救、消防和警务演练。')+
    head('居民与经济')+para('打开常住人口，看「人生与消费」里的家庭目标和休闲支出。在产业与就业里打开「信贷与楼市」，对照企业、家庭评级和住房交易。')+
    head('一座桥的三种结果')+para('先观察乘渡轮上班的家庭，再给跨河桥选址。只批规划、申请公共拨款或公开招商，都能生成可追踪的工程记录。听证会改变民意与投票，但不保证通过。')+
    head('观察同一批人')+para('在拨款前另存分支。通车后打开「通行对照」，核对同一家庭的费用、早晚行程和工厂的夜班到岗。也可以读取以前的分支重做决定。')+
    head('换届与履约')+para('从议会的选举页进入政纲。投票后点地图上的住宅可查住区计票和居民选择。当选党团提出的政策仍须过会。')+
    head('市府的钱花在哪里')+para('打开财政的年度综合预算，对照各部门申请与核定额，追查租金、通勤、托育补助的实际到账记录。在议会查看舆论周报和表决倾向。经营合同的代修页会列出应追偿和已追回的维修费。')
  if(tab==='time')return links+head('一年用时两小时')+para('正常速度下，每月第一个周二和周六是代表日，各持续四分钟。其余日期合计两分钟，日历连续前进。日照可在图层中跟随时钟或固定。')+
    head('每次到站都算数')+para('快进跳过中间画面，保留个人排队、班次、货物与表决结果。重要事件使快进结束，必须由你终审的事项会暂停时间。切到其他标签页时自动暂停。')+
    head('存档')+para('工程、家庭、合同和途中车辆随存档保留。浏览器可能清除本地数据，建议定期导出独立文件。')
  return links+kv(['左键拖动 / 右键拖动','旋转 / 平移'],['滚轮 / 双指缩放','靠近光标'],['单击 / 双击','查看 / 定位'],['右键 / Esc','撤回一步'],['空格','暂停或继续'],['1 · 2 · 3 · 4','1× · 4× · 16× · 64×'],['R','建筑转向 / 道路转折'],['B','用地蓝图'],['J','建筑库与整街美化'],['⌘ K 或 /','全城检索与关注'],['F','当前工程正面'],['N / T / Home','正北 / 俯视 / 全景'],['L','图层与日照'],['H','隐藏或恢复界面'],['⌘ S / Ctrl S','另存分支'],['?','游玩指南'])+hint('支持触控，单指旋转，双指平移或缩放。')
}
