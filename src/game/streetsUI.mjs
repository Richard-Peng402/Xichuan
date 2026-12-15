import {graph} from '../sim/network.mjs'
import {greenTimes,phaseAt,phasePlan} from '../sim/phase.mjs'
import {potential,spaces,usedSpaces} from '../sim/streetControl.mjs'
import {street} from '../sim/land.mjs'
import {clock,project,sum} from '../sim/common.mjs'
import {n,exact,moneyText,stats,field,input,head,hint,kv,actions,btn,tabs,pages,row,tag,go,meter} from './ui.mjs'

export function streetCommand(op,arg,get){
  const c={kind:'streets',op}
  if(op==='signal')Object.assign(c,{at:arg,cycle:get('lightPeriod'),east:get('eastShare'),offset:get('lightOffset')})
  if(op==='spaces')Object.assign(c,{id:Number(arg),spaces:get('publicSpaces')})
  return c
}
const delay=t=>t?.ew||t?.ns?n(t.delay/(t.ew+t.ns),1)+' 秒':'暂无车流'
const title=(s,j)=>[...new Set(j.next.filter(e=>e.type!=='rail').map(e=>project(s,e.pid).name))].join(' × ')
function phaseBar(plan,east){
  const [ew,ns]=greenTimes(plan)
  const offset=east?0:ew+3,green=east?ew:ns,x=v=>v*300/plan.cycle
  return '<svg aria-hidden="true" viewBox="0 0 300 8" width="100%" style="display:block;margin-bottom:5px;border-radius:3px"><rect width="300" height="8" fill="#bb6855"/><rect x="'+x(offset)+'" width="'+x(green)+'" height="8" fill="#17876b"/><rect x="'+x(offset+green)+'" width="'+x(2)+'" height="8" fill="#ffcc57"/></svg>'
}
function signals(s,u){
  const totals=s.traffic.streets.totals,nodes=graph(s).index.filter(j=>j.junction)
  let body=stats(['运行路口',n(nodes.length)],['今日折算车次',n(s.stats.signalFlow||0)],['均等候',s.stats.signalFlow?n(s.stats.signalDelay/s.stats.signalFlow,1)+' 秒':'—'])
  const j=nodes.find(j=>j.key===u.id)
  if(j){
    const plan=phasePlan(s,j.key),t=totals[j.key],green=greenTimes(plan)
    const lamp=east=>{
      const p=phaseAt(plan,east,s.now*60)
      return ['红灯','黄灯','绿灯'][p.aspect]+' · '+Math.ceil(p.change)+' 秒后切换'
    }
    body+=head(title(s,j),tag(clock(s.now)))+
      kv(['路口坐标',j.key],['东西 / 南北车次',n(t?.ew||0)+' / '+n(t?.ns||0)],['平均等候',delay(t)])+
      head('东西绿灯 '+green[0]+' 秒',tag(lamp(true)))+phaseBar(plan,true)+
      head('南北绿灯 '+green[1]+' 秒',tag(lamp(false)))+phaseBar(plan,false)+
      hint('两次换向各留 2 秒黄灯和 1 秒全红。提前量让相邻信号错峰，便于连续通行。')+
      field('周期（60 至 180 秒）',input('lightPeriod',plan.cycle,60,180))+
      field('东西绿灯占比（25% 至 75%）',input('eastShare',plan.east,25,75))+
      field('提前秒数（小于周期）',input('lightOffset',plan.offset,0,179))+
      actions(btn('streetSet:signal:'+j.key,'应用配时','time','primary'))+
      hint('从下一段新出发的车流生效。已进入路段的车辆沿用原配时。')
  }
  nodes.sort((a,b)=>(totals[b.key]?.delay||0)-(totals[a.key]?.delay||0))
  return body+head('各路口平均等候')+hint('按今日累计等候时间排序。公交与货车按两辆小型车折算。')+
    pages(nodes,u.page,12,r=>row('go:streets:'+r.key+':signals',title(s,r),r.key+' · 周期 '+phasePlan(s,r.key).cycle+' 秒',delay(totals[r.key]),'road'),
      '街道交付后，三岔口和十字路口自动配置信号灯。')
}
function stalls(s,u){
  const lots=s.projects.filter(p=>p.status==='open'&&potential(p))
  const p=lots.find(p=>p.id===+u.id),used=sum(lots,p=>usedSpaces(s,p.id)),total=sum(lots.filter(p=>p.on),p=>spaces(s,p))
  let body=stats(['开放泊位',n(total)],['已约及在停',n(used)],['今日停放',n(s.stats.parked||0)])+
    meter(used,total)+hint('自驾出发时预约目的地沿街或步行 180 米内的泊位，满位会改选交通方式。回家停在自有车位。')
  if(p){
    const max=potential(p)
    body+=head(p.name,tag(street(p)?'路边停车':'配套停车场'))+
      kv(['在停及已约',n(usedSpaces(s,p.id))],['开放 / 容量',n(spaces(s,p))+' / '+n(max)],['运营',p.on?'可停放':'暂停使用'])+
      field('开放泊位（个）',input('publicSpaces',spaces(s,p),usedSpaces(s,p.id),max))+
      actions(btn('locate:'+p.id,'定位','locate'),btn('streetSet:spaces:'+p.id,'应用泊位数','check','primary'))
  }
  const entry=p=>row('go:streets:'+p.id+':spaces',p.name,(p.on?'已约及在停 '+n(usedSpaces(s,p.id)):'暂停使用')+' · 共 '+n(potential(p))+' 位','开放 '+n(spaces(s,p)),p.type)
  return body+head('公有配套停车场')+hint('按现有场地的配建车位开放。首次默认不对外开放。')+
    pages(lots.filter(p=>!street(p)),u.page,10,entry,'市府自建的换乘站、货站、诊所等可开放配套停车场。')+
    head('路边停车')+hint('公有普通街道每 20 米折算一个车位。公交优先段、连续弯道和立交不设泊位。下次驾车时释放，停满 24 小时的旧预约在午夜清理。')+
    pages(lots.filter(street),u.page,12,entry,'尚无可设泊位的公有街道。')
}
function pricing(s,u){
  const fare=s.policy.parkingFare
  const pending=s.motions.find(m=>m.status==='queued'&&m.data.key==='parkingFare')
  return stats(['单次收费',exact(fare)],['今日入账',moneyText(s.stats.parkingFees||0)],['今日停放',n(s.stats.parked||0)])+
    hint('调整公营停车费需要议会批准。市民决定出行方式时会考虑费用，预约锁价，抵达后从家庭交通支出扣款。回家停车免费。')+
    (pending?row(go('motion',pending.id),pending.title,'等待表决','','meeting'):
      field('拟议单价（0 至 40 元）',input('policy-parkingFare',fare,0,40))+actions(btn('policy:parkingFare','提交议案','meeting','primary')))+
    head('最近停放')+pages(s.traffic.past.filter(r=>r.parking).reverse(),u.page,14,r=>row('journey:'+r.person+':'+r.id,project(s,r.parking).name,
      clock(r.at)+' · 步行 '+n(r.parkingWalk)+' 米',exact(r.parkingFee),'road'),'近期还没有公营停车记录。')
}
export function streetsPanel(s,u){
  const tab=u.tab||'signals'
  const body=!s.traffic.streets?
    head('启用信号与停车')+hint('这座城市仍沿用原交通规则。启用后信号灯按相位放行，公共泊位上限和费用将影响居民通勤，原有工程和既成行程保留。')+
      actions(btn('streetSet:enable','启用管理','road','primary')):
    tabs(tab,{signals:'路口配时',spaces:'公共泊位',pricing:'停车费'})+
    (tab==='spaces'?stalls(s,u):tab==='pricing'?pricing(s,u):signals(s,u))
  return ['信号与停车','road',body,actions(btn('go:traffic','交通运行','road'),btn('until:peak','早高峰','fast','primary'))]
}
