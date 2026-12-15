import {petitionRow} from './petitions.mjs'
import {project,sum,firm} from '../sim/common.mjs'
import {catchments,designRain} from '../sim/drainage.mjs'
import {wind,liveability,predictSite,treatmentCost} from '../sim/environment.mjs'
import {n,pp,pct,moneyText,exact,nameOf,stamp,tag,btn,go,link,head,hint,actions,list,row,kv,stats,tabs,empty} from './ui.mjs'
const m3=n0=>n(n0)+' m³'
const linkTo=(p,title,text)=>row(go('project',p.id),p.name,title,text,p.type)
const status=t=>t.flood?'可能封路':t.risk>31?'关注':'平稳'
const streetRow=(s,t)=>linkTo(project(s,t.id),'残余径流 '+m3(t.net)+' · 最低点 '+n(t.low,2)+' m',status(t)+' '+t.risk)
const measure=(x,unit)=>n(x)+' '+unit
const mapButtons=(u,k,t)=>btn('lens:'+(u.analysis===k?'normal':k),u.analysis===k?'关闭图层':t,'layers',u.analysis===k?'primary':'')
function impact(q){
  return stats(['空气',q.air],['噪声',q.noise],['绿地影响',q.shade])
}
export function surveyEffects(s,p,mm=designRain){
  if(p.type==='basin'||p.type==='park'){
    const base=catchments(s,mm),after=catchments(s,mm,p)
    const t=base.rows[0],d=after.devices.find(v=>v.id===s.projects.length+1)
    if(!d||!t)return ''
    const a=after.rows.find(u=>u.id===t.id)
    return head('调蓄试算',tag(mm+' 毫米'))+kv(['本项目预计拦蓄',m3(d.used)+' / '+m3(d.rated)],
      ['全市残余径流',m3(base.net)+' → '+m3(after.net)],['重点路段',nameOf(s,t.id)],
      ['积水风险',status(t)+' '+t.risk+' → '+status(a)+' '+a.risk])+
      hint('按满员、正常运行试算。投用后由实际到岗、供电和维护状态决定。')
  }
  if(!p.units)return ''
  const q=predictSite(s,p)
  return head('地块环境预估')+impact(q)+hint('取当前风向及今日已发生的生产与车流。夜间结算后可查看完整记录。')
}
export function parcelEffects(s,p){
  if(p.type==='road'||p.type==='avenue'||p.type==='park'||p.type==='basin'){
    const a=catchments(s),r=a.rows.find(t=>t.id===p.id),d=a.devices.find(t=>t.id===p.id)
    if(!r&&!d)return ''
    const data=r?kv(['低点 / 积水风险',n(r.low,2)+' m / '+r.risk],['径流 / 拦蓄',m3(r.gross)+' / '+m3(r.storage)],
      ['剩余径流',m3(r.net)],p.closureReason==='低洼路段积水'&&p.pondDepth&&['路面积水深度','约 '+p.pondDepth+' 厘米'],['累计积水封路',n(p.floods||0)+' 次'],p.lastFlood&&['最近一次',stamp(p.lastFlood)])+
      (r.devices.length?list(r.devices,t=>linkTo(project(s,t.id),'为此路段调蓄',m3(t.amount))):''):
      kv(['可用 / 额定容量',m3(d.capacity)+' / '+m3(d.rated)],['预计拦蓄',m3(d.used)],['可抵达路段',d.links.length+' 条'])+
      list(d.allocations,t=>linkTo(project(s,t.id),'拦蓄径流',m3(t.amount)),'当前无可收集的径流。')
    return head('降雨试算',tag(a.mm+' 毫米'))+data+link('go:climate::water','查看全市积水风险','storm')
  }
  const q=p.environment
  if(!q)return ''
  const cases=s.community.cases.filter(r=>r.samples?.some(t=>t.home===p.id||t.source===p.id)).reverse()
  return head('周边环境',tag(stamp(q.at)))+impact(q)+
    (p.units?kv(['满意度目标变化',(liveability(p)<0?'+':'')+n(-liveability(p),1)+' 分'],p.lastFlood&&['邻近道路积水',stamp(p.lastFlood)]):'')+
    list([['主要排放源',q.polluter],['主要噪声源',q.source],['邻近公园',q.green]].filter(v=>v[1]),([name,id])=>
      row(go('project',id),nameOf(s,id),name,'',project(s,id)?.type),'近期没有显著的外部影响源。')+
    (cases.length?head('相关居民诉求')+list(cases.slice(0,5),r=>petitionRow(s,r)):'')+
    link('go:climate','全市环境与调蓄','park')
}
export function stackPanel(s,f){
  const d=f.stack||{fees:0,raw:0,retained:0}
  return head('工业废气',tag('削减要求 '+pp(s.policy.scrubber)))+
    kv(['今日产生 / 削减',n(d.raw,2)+' / '+n(d.retained,2)+' 点'],['今日处理费',exact(d.fees)],['本月累计处理费',exact(f.month.treatment||0)])+
    hint('按每班投产时的标准支付，已计入经营成本。')+link('go:policy::green','审议减排标准','meeting')
}
export function impactOfStandard(s,level){
  const list=s.firms.filter(f=>f.status==='active'&&project(s,f.project)?.type==='factory')
  return sum(list,f=>treatmentCost(f.sector,f.outputToday||f.lastProduction||0,level))
}
export function climatePanel(s,u){
  const tab=u.tab||'district',v=s.services,mm=u.rainTest||designRain
  const w=wind(s)
  let body=tabs(tab,{district:'街区',water:'积水',history:'降雨记录'})
  if(tab==='district'){
    const nearby=s.projects.filter(p=>p.units&&p.status==='open'&&p.environment).sort((a,b)=>liveability(b)-liveability(a))
    body+=head('居住环境',tag(v.sampled?stamp(v.sampled):'等待首日结算'))+
      stats(['平均空气',v.sampled?v.air:'—'],['平均噪声',v.noise??'—'],['近公园',measure(v.park||0,'人')])+
      kv(['当前风向',w.from+' → '+w.to],v.wind&&['上次采样风向',v.wind+' → '+v.downwind],['空气受影响',n(v.exposed||0)+' 人'],['噪声受影响',n(v.disturbed||0)+' 人'])+
      hint('每晚按实际居住人数加权。空气低于 72 或噪声达到 40 计入受影响人口。分数为游戏内相对指标。')+
      actions(mapButtons(u,'air','空气图层'),mapButtons(u,'noise','噪声图层'))+
      head('废气联署记录',link('go:community','全部诉求'))+list(s.community.cases.filter(r=>r.topic==='fumes').reverse().slice(0,8),r=>petitionRow(s,r),'尚无有关工业废气的诉求。')+
      head('住宅受影响程度')+list(nearby.slice(0,18),p=>linkTo(p,'空气 '+p.environment.air+' · 噪声 '+p.environment.noise,
        p.households.length+' 户'),'住宅投用后，每晚更新环境情况。')+
      head('工厂排放',tag('现行削减要求 '+pp(s.policy.scrubber)))+
      list(s.projects.filter(p=>p.type==='factory'&&p.firm&&p.status==='open'),p=>{
        const f=firm(s,p.firm),d=f.stack
        return row(go('firm',f.id),p.name,'今日处理 '+exact(d?.fees||0),n(d?d.raw-d.retained:0,2)+' 点','factory')
      },'尚无投产工厂。')+
      hint('工厂排放随产量和风向变化。车流、铁路、货站、施工和绿地也会影响各户的居住感受、健康与迁居选择。')
  }else if(tab==='water'){
    const data=catchments(s,mm),count=data.rows.filter(r=>r.flood).length
    body+=head('两日累计降雨量',tag('试算'))+
      actions(...[30,46,75,105].map(q=>btn('stressRain:'+q,q+' mm','',q===mm?'small primary':'small')))+
      stats(['产流量',m3(data.gross)],['拦蓄量',m3(data.held)],['剩余',m3(data.net)])+
      hint('预计 '+count+' 条路有积水封路风险。每块屋面只汇入一处，调蓄设施按风险分配容量。试算不会改变当前天气。')+
      actions(mapButtons(u,'flood','积水图层'))+
      head('低洼路段',tag('风险 0–99'))+list(data.rows.slice(0,12),t=>streetRow(s,t),'先修建街道，再评估径流。')+
      head('调蓄设施')+list(data.devices,d=>linkTo(project(s,d.id),'预计拦蓄 / 可用',n(d.used)+' / '+m3(d.capacity)),'可在同岸建泵站或沿街增设花园。')+
      hint('泵站服务半径 245 米，公园 88 米。地势和道路连通性限制汇流。停电、缺员和失修会降低可用容量。')
  }else{
    body+=head('近 '+(v.storms?.length||0)+' 场强降雨')+list((v.storms||[]).slice().reverse(),t=>
      row(t.road?go('project',t.road):'',stamp(t.at)+' · '+t.mm+' mm',
        (t.road?nameOf(s,t.road)+' 封路 '+t.minutes+' 分钟 · 邻近 '+t.households+' 户':'未因积水封路')+
        ' · 拦蓄 '+m3(t.held)+(t.protected.length?' · '+t.protected.length+' 条路避开积水':''),m3(t.net),'storm'),
      '尚未出现强降雨。')+hint('右侧为剩余径流量。每场雨在开始时根据当时的设施、地势与人手结算，最严重的路段将暂时封闭。')
  }
  return ['环境与排水','park',body,tab==='district'?actions(btn('go:community','居民诉求','people'),btn('go:policy::green','减排标准','meeting','primary')):
    tab==='water'?actions(btn('floodSite:park','选址建花园','park'),btn('floodSite:basin','选址建泵站','basin','primary')):actions(btn('tab:water','积水试算','storm','primary'))]
}
