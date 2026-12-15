import {transportRow} from './shiftUI.mjs'
import {railway,nextTrain} from '../sim/rail.mjs'
import {lineSeats,previewTrunk} from '../sim/transit.mjs'
import {departures,patterns} from '../sim/timetable.mjs'
import {busMap,stopName,scheduled,lineFare} from '../sim/transit.mjs'
import {address,graph} from '../sim/network.mjs'
import {clock,dayStart,project,sum} from '../sim/common.mjs'
import {h,n,moneyText,exact,short,tag,btn,link,hint,head,actions,list,row,kv,stats,meter,select,field,disabled,pages,nameOf} from './ui.mjs'

function stops(s,line){
  const table=busMap(s),map=graph(s),points=[]
  for(let i=0;i<line.nodes.length;i++){
    const key=line.nodes[i],node=map.nodes.get(key),sites=table.sites.get(key)
    const dock=node.next.find(e=>e.type==='ferry'||e.type==='rail')
    const change=[...new Set(node.next.map(e=>table.via.get(e.key)?.service.route).filter(c=>c&&c!==line.route))]
    if(i&&i<line.nodes.length-1&&!sites&&!change.length&&!dock)continue
    const title=sites?sites.map(id=>nameOf(s,id)).join(' · '):dock?project(s,dock.pid).name+(dock.type==='rail'?'站':'码头'):stopName(s,key)
    points.push({key,title,sites,dock,index:i,offset:line.offsets[i],change})
  }
  return points
}
function label(pts){
  const named=pts.filter(p=>p.sites||p.dock)
  const display=named.length>1?named:pts
  return display[0].title.split(' · ')[0]+' → '+display.at(-1).title.split(' · ')[0]
}
export function transitSummary(s,u){
  const lines=busMap(s).lines,t=s.traffic
  const running=Object.values(t.runs).filter(r=>r.uid),past=t.services||[]
  const queued=sum(running,r=>r.ids.length)
  const rail=s.projects.filter(p=>p.type==='rail'&&!p.underground&&p.status==='open')
  const pref=t.trunk
  const settings=pref?routeName(s,pref):'按住房和就业规模选主线'
  return kv(['公交间隔',s.policy.bus?s.policy.headway+' 分钟':'暂停运营'],['今日公交上车',n(s.stats.passengers)+' 人次'],['当前候车',n(queued)+' 人'],['直达优先',settings])+
    (busMap(s).reason?hint(busMap(s).reason,'warn'):'')+
    actions(btn('go:trunk','安排直达','station','',disabled(!lines.length&&!pref)),btn('go:policy','票价和班次','time'))+
    (rail.length?head('市域铁路',tag(rail.length+' 条 · '+n(s.stats.railTonnes,2)+' 吨'))+
      list(rail,p=>row('go:project:'+p.id,p.name,p.on?'客车 '+short(nextTrain(s,'rail',s.now+1))+' · 货列 '+short(nextTrain(s,'railCargo',s.now+1)):p.issue,p.on?'运营':'停运','rail')):'')+
    head('公交线路',tag(lines.length+' 条'))+
    pages(lines,u.page,12,({directions:[line],label:title})=>{
      const next=scheduled(s,'bus',s.now+1,0,line),sub=label(stops(s,line))
      return row('go:line:'+line.uid,title+(line.pattern?' · '+patterns[line.pattern]:''),sub,s.policy.bus?clock(next)+' 发车':'暂停','station','busLabel')
    },'公交换乘站供水、通电并连上街道后，交通局会安排线路。')+
    s.firms.map(f=>transportRow(s,f)).join('')+
    head('近期发车')+list(past.slice(-12).reverse(),r=>railway(r.mode)?
      row('go:project:'+r.project,r.label+' · '+short(r.at),
        r.mode==='railCargo'?r.peak+' / '+r.capacity+' 批 · 滞留 '+r.rejected+' 批':r.peak+' / '+r.capacity+' 座 · 滞留 '+r.rejected+' 人',
        r.mode==='railCargo'?n(r.tonnes,3)+' 吨':r.passengers+' 人次','rail'):
      row(busMap(s).byId.has(r.uid)?'go:line:'+r.uid:r.project?'go:project:'+r.project:'',r.label+' · '+short(r.at),
      '区间峰值 '+r.peak+' / '+r.capacity+' 座'+(r.pcu?' · 车位 '+r.pcu+' / 8':'')+(r.rejected?' · 满载未上 '+r.rejected+' 人':''),r.passengers+' 人次',r.uid?'station':'ferry'),'尚无载客记录。')+
    hint('车辆按需派出。同一班车在途中共用座位，下车后可供下一站乘客使用。换乘公交不重复收基础票款。轮渡与铁路另计。')
}
export function linePanel(s,u){
  const table=busMap(s),service=table.byId.get(u.id)
  if(!service)return ['公交线路','station',hint('原线路已调整或停运。'),actions(btn('go:traffic::lines','当前线路','station'))]
  const pts=stops(s,service),cap=lineSeats(s,service.nodes[0]),reverse=table.lines[service.route-1].directions[1-service.branch]
  const today=(s.traffic.services||[]).filter(r=>r.uid===service.uid&&r.at>=dayStart(s.now))
  const waiting=Object.values(s.traffic.runs).filter(r=>r.uid===service.uid)
  const on=s.policy.bus,first=on?scheduled(s,'bus',s.now+1,0,service):0
  const boarding=waiting.flatMap(r=>r.ids.map(id=>s.traffic.trips[id])).filter(Boolean)
  const body=head(label(pts))+
    stats(['线路长度',n(service.length)+' 米'],['全程约',n(service.offsets.at(-1))+' 分'],['基础票价',exact(lineFare(s,service.nodes[0]))])+
    kv(['发车间隔',on?range(s,service.pattern):'停运'],['单车座位数',n(cap)],['此方向候车',n(boarding.length)+' 人'],['近日载客峰值',Math.max(0,...(s.traffic.services||[]).filter(x=>x.uid===service.uid).map(r=>r.peak))+' 人'])+
    (on?tablePreview(s,service.pattern,service.pattern?'优先线路':'始发站'):'')+
    head(on?'下一班沿途时刻':'沿途站点',link('go:line:'+reverse.uid,'反向'))+
    '<ol class="busStops">'+pts.map(p=>{
      const here=boarding.filter(t=>t.node===p.key).length
      const info=[here&&here+' 人等待',p.dock&&(p.dock.type==='rail'?'铁路换乘':'轮渡换乘'),p.change.length&&'可换乘 '+p.change.join('、')+' 路'].filter(Boolean).join(' · ')
      const to=p.sites?.[0]||p.dock?.pid
      return '<li><time>'+ (on?clock(first+p.offset):'—')+'</time><div>'+(to?link('go:project:'+to,p.title):'<b>'+h(p.title)+'</b>')+(info?'<small>'+h(info)+'</small>':'')+'</div></li>'
    }).join('')+'</ol>'+
    head('今日已完班次')+list(today.slice(-6).reverse(),r=>row('',clock(r.at)+' – '+clock(r.until),
      '峰值 '+r.peak+' / '+cap+' · 滞留 '+r.rejected,r.passengers+' 人次'),'该方向今天还没有完成载客。')
  return [service.label+'公交','station',body,actions(btn('lineMap','地图跟线','pin','primary'),btn('go:trunk','安排直达','station'))]
}
const routeName=(s,p)=>[p.from,...p.via||[],p.to].map(id=>nameOf(s,id)).join(' → ')
function range(s,pattern){
  const t=departures(s.policy,pattern)
  const spans=t.slice(1).map((m,i)=>m-t[i])
  const min=Math.min(...spans),max=Math.max(...spans)
  return (min===max?min:min+'–'+max)+' 分钟'
}
const dayTime=m=>(m>=1440?'次日 ':'')+clock(m)
function tablePreview(s,pattern,label){
  const times=departures(s.policy,pattern),rows=[]
  for(let i=0;i<times.length;i+=9)rows.push(times.slice(i,i+9).map(dayTime).join('　'))
  return '<details><summary>'+h(label+' · '+patterns[pattern||'even'])+tag(times.length+' 班 / 日')+'</summary>'+
    hint('始发站发车时刻。中途各站按行驶时间顺延，拥堵时以实际到站时间为准。')+
    rows.map(r=>'<p class="departures">'+h(r)+'</p>').join('')+'</details>'
}
export function trunkDraft(s,u){
  const grid=p=>graph(s).nodes.get(address(p))?.pipes
  const bus=busMap(s)
  const candidates=s.projects.filter(p=>p.on&&p.access&&bus.stations.has(graph(s).nodes.get(address(p))?.component))
  const groups=new Map()
  for(const p of candidates){
    const id=grid(p)
    if(!groups.has(id))groups.set(id,new Set())
    groups.get(id).add(address(p))
  }
  const live=candidates.filter(p=>groups.get(grid(p)).size>1)
  const pref=u.entry||s.traffic.trunk||{}
  const from=live.find(p=>p.id===pref.from)||live.find(p=>p.units)||live[0]
  if(!from)return {}
  const other=live.filter(p=>grid(p)===grid(from)&&address(p)!==address(from))
  const to=other.find(p=>p.id===pref.to)||other.slice().sort((a,b)=>b.jobs-a.jobs)[0]
  const mid=other.filter(p=>address(p)!==address(to))
  const via=(pref.via||[]).filter(id=>mid.some(p=>p.id===id))
  const plan={from:from.id,to:to.id,via,out:pref.out||'even',back:pref.back||'even'}
  const options=lots=>Object.fromEntries(lots.map(p=>[p.id,p.name]))
  let result
  try{result=previewTrunk(s,plan)}
  catch(e){result={error:e.message}}
  return {plan,result,origins:options(live),ends:options(other),mid:{0:'不指定',...options(mid)}}
}
export function trunkPanel(s,u){
  const {plan,result,origins,ends,mid}=trunkDraft(s,u),pref=s.traffic.trunk
  const reset=btn('trunk:auto','恢复自动调度','','',disabled(!pref))
  if(!plan)return ['公交直达优先','station',hint('至少需要一座可用的公交换乘站和两个有陆路相连的不同出入口。'),actions(reset)]
  const d=departures(s.policy),ok=!!result.keys
  const along=ok?s.projects.filter(p=>p.on&&p.access&&result.nodes.has(address(p))):[]
  const sites=sum(along,p=>p.households?.length||0),jobs=sum(along,p=>p.jobs||0)
  return ['公交直达优先','station',
    (busMap(s).reason?hint(busMap(s).reason,'warn'):'')+
    head('双向直达',tag(ok?n(result.length)+' 米':'待调整',ok?'good':'warm'))+
    field('出发站',select('trunkFrom',plan.from,origins,'出发站'))+
    [0,1,2].slice(0,plan.via.length+1).map(i=>field('途经站 '+(i+1),select('trunkVia'+i,plan.via[i]||0,mid,'途经站 '+(i+1)))).join('')+
    field('到达站',select('trunkTo',plan.to,ends,'到达站'))+
    (ok?stats(['沿线住户',sites+' 户'],['岗位容量',jobs+' 个'],['每日班次',d.length+' 班 / 向'])+
      hint('沿线出入口均可上下车。支线随之调整，可能增加其他乘客的换乘次数。'):
      hint(result.error,'warn'))+
    head('分向排班',tag(s.policy.bus?dayTime(d[0])+' – '+dayTime(d.at(-1)):'常规公交停运'))+
    field('去程',select('trunkOut',plan.out,patterns,'去程调度'))+
    field('回程',select('trunkBack',plan.back,patterns,'回程调度'))+
    hint('通勤加密 06:30–09:00 和 16:30–19:00，夜班加密 14:00–16:30 和 22:00–次日 00:30。只重排现有班次，超过末班的时段须另行审议。')+
    tablePreview(s,plan.out,'去程')+tablePreview(s,plan.back,'回程')+
    kv(['当前方案',pref?routeName(s,pref):'按住房和就业调度'],['去程间隔',range(s,plan.out)],['回程间隔',range(s,plan.back)],['单车座位',lineSeats(s,address(project(s,plan.from)))+' 座'])+
    hint('调整立即生效。断路时临时改线，恢复通车后回到指定线路。')+link('go:policy','申请调整每日班次或末班时间','vote'),
    actions(btn('trunk','确定直达','station','primary',disabled(!ok)),reset)]
}
