import {pendingNotice} from './handlingUI.mjs'
import {day,dayStart,epoch,clock,project,person} from '../sim/common.mjs'
import {closureSurvey,nextClosure,activeClosure} from '../sim/downtime.mjs'
import {head,hint,tag,row,btn,link,go,actions,field,select,para,stats,kv,pages,stamp,short,n,exact,projectRow} from './ui.mjs'

function windowNote(r){
  if(!r)return ''
  return kv(['在册学生',n(r.pupils)+' 人'],['与课程重叠',r.lost?r.days+' 天 · '+n(r.lost)+' 分钟':'无',r.lost?'bad':''])+
    hint(r.lost?'按上课表计算。临时分流、停电和个人到校时间会改变实际损失。':'午休和周末不安排课程。校外行程仍可能受影响。')
}
function nextHour(s,hour){
  const t=dayStart(s.now)+hour*60
  return t>s.now?t:t+day
}
export function closureForm(s,p){
  const next=nextClosure(p),t=nextHour(s,8)
  const windows={now:'立即停用'}
  if(!next&&!p.purchase){
    for(const at of [8,12,17,22,1].map(hour=>nextHour(s,hour)).sort((a,b)=>a-b))windows['m'+at]=stamp(at,true)
    windows.date='指定日期和时间'
  }
  return para(p.name+'暂停运营期间，居民和货物可能需要改道。此操作只安排停用，维修工程需要单独申请。')+
    field('开始时间',select('stopWhen','now',windows,'停用开始时间'))+
    '<div id="stopCustom" hidden>'+field('日期','<input type="date" id="stopDate" value="'+stamp(t)+'" min="'+stamp(s.now)+'" max="'+stamp(s.now+365*day)+'">')+
    field('时间','<input type="time" id="stopHour" value="'+clock(t)+'">')+'</div>'+
    field('停用时长',select('stopTime','480',{60:'1 小时',120:'2 小时',240:'4 小时',480:'8 小时',1440:'1 天',4320:'3 天',10080:'7 天'},'停用时长'))+
    (next?hint('已预约 '+stamp(next.at,true)+' 停用。如需改期，请在设施页撤销原预约。可单独立即停用。','warn'):'')+
    '<div id="closureReadout" data-project="'+p.id+'" aria-live="polite"></div>'
}
export function readWindow(s,get){
  const key=get('stopWhen').value
  const at=key==='now'?s.now:key==='date'?
    (Date.parse(get('stopDate').value+'T'+get('stopHour').value+':00Z')-epoch)/60000:Number(key.slice(1))
  const minutes=Number(get('stopTime').value)
  return {key,at,minutes}
}
export function renderWindow(s,get){
  const {key,at,minutes}=readWindow(s,get),el=get('closureReadout')
  const p=project(s,+el.dataset.project)
  const send=document.querySelector('#dialog [data-a="stop:'+p.id+'"]')
  get('stopCustom').hidden=key!=='date'
  send.querySelector('span').textContent=key==='now'?'确定停用':'确认预约'
  const bad=!Number.isSafeInteger(at)||key!=='now'&&(at<=s.now||at>s.now+365*day)
  send.disabled=bad
  if(bad){
    el.innerHTML=hint('请填写未来 365 天内的日期和时间。','warn')
    return
  }
  const r=closureSurvey(s,p,at,minutes)
  el.innerHTML=head('预计恢复',tag(stamp(at+minutes,true)))+
    (r.sample!=null?kv(['对照'+(r.work?'工作日':'休息日'),stamp(r.sample)],['同期途经或到访',n(r.people)+' 人 · '+n(r.trips)+' 程']):hint('还没有可供对照的完整日期。'))+
    (s.outbound&&at<dayStart(s.now)+day?kv(['本轮跨城接驳重叠',n(r.booked)+' 人',r.booked?'bad':''],r.booked&&['对应税前日薪',exact(r.wages)]):'')+
    windowNote(r.lessons)+pendingNotice(r.apron)+
    (p.type==='depot'?hint('货台按当前排期试算，已装卸的部分会保留。新增订货和复通时的水电状况可能改变结果。'):'')+
    hint('对照取最近一个同类日期的留存行程，最多比较前 24 小时。跨城只核对本轮已预约的乘客，能否赶上班车以实际换乘为准。')
}
const state=(s,r)=>({planned:'已预约',cancelled:'已撤销',started:s.now>=r.end?'时段结束':'停用中',skipped:'未执行'})[r.state]
const withdrawal=(p,r)=>btn('cancelClosure:'+p.id+':'+r.id,'撤销预约','close')
export function closuresRow(s,p){
  if(!p.shutdowns?.length)return ''
  const r=nextClosure(p)||activeClosure(s,p)||p.shutdowns.at(-1)
  const recent=s.community.cases.findLast(q=>q.project===p.id&&q.topic==='suspension')
  return (recent?row(go('community',recent.id),'误班家庭与救助',recent.members+' 人误班 · '+recent.voices+' 人联署',recent.paidAt?'已付':recent.motion?'议案':'查阅','people'):'')+
    row(go('downtime',p.id),'停用安排与记录',short(r.at)+' 至 '+short(r.end),state(s,r),'time')+
    (r.state==='planned'?actions(btn('until:date:'+r.at,'推进到停用','fast'),withdrawal(p,r)):'')
}
export function closuresPanel(s,u){
  const p=project(s,+u.id)
  if(!p){
    const records=s.projects.flatMap(q=>(q.shutdowns||[]).map(r=>({q,r})))
    const current=records.filter(({r})=>r.state==='planned'||r.state==='started'&&r.end>s.now).sort((a,b)=>a.r.at-b.r.at)
    const previous=records.filter(({r})=>r.state==='cancelled'||r.state==='skipped'||r.state==='started'&&r.end<=s.now).sort((a,b)=>b.r.at-a.r.at)
    const item=({q,r})=>row(go('downtime',q.id),q.name,short(r.at)+' 至 '+short(r.end),state(s,r),q.type)
    return ['停用日历','time',head('当前与预约',tag(current.length+' 项'))+current.map(item).join('')+
      (!current.length?hint('在设施的运营页选择临时停用，可立即执行或预约时间。'):'')+
      head('历史时段')+pages(previous,u.page,12,item,'没有历史记录。'),actions(btn('go:services','公共服务','health'))]
  }
  const items=(p.shutdowns||[]).slice().reverse()
  let body=projectRow(p)
  for(const r of items){
    const q=r.actual||r.forecast
    body+=head(short(r.at)+' 开始',tag(state(s,r)))+
      kv(['安排于',stamp(r.ordered,true)],['时段结束',stamp(r.end,true)],q?.sample!=null&&['此前同期留存行程',n(q.people)+' 人 · '+n(q.trips)+' 程'])
    if(q?.lessons)body+=windowNote(q.lessons)+link(go('schools',p.id),'查看到校和停课记录','school')
    if(q?.apron)body+=pendingNotice(q.apron)+link(go('dock',p.id),'核对货台实际进度','depot')
    if(r.state==='planned')body+=actions(btn('until:date:'+r.at,'推进到停用','fast'),withdrawal(p,r))
    if(r.state==='started'&&r.end>s.now)body+=actions(btn('until:date:'+r.end,'推进到时段结束','fast'))
    if(r.actual?.booked){
      if(r.petition&&s.community.cases.some(x=>x.id===r.petition))body+=link(go('community',r.petition),'误班联署、提案与拨款','people')
      body+=stats(['重叠预约',n(q.booked)],['赶上班车',n(r.boarded)],['误班',n(r.missed)])+
        kv(['误班对应税前日薪',exact(r.lost)])+
        r.examples.map(id=>row('go:person:'+id+':work',person(s,id).name,'查看最近的出勤与工资单','职业','person')).join('')
    }
  }
  body+=hint('只统计停用开始时已预约且预计经过此处的跨城乘客。同行程可涉及多处停用，误班也可能有其他原因。')
  return ['停用记录','time',body,actions(btn('go:downtime','全市日历','time'),p.on&&btn('shutdown:'+p.id,'安排停用','pause','primary'))]
}
