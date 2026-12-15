import {platformOf} from '../models/coachYard.mjs'
import {currentDispatch,throughTime,regionalFare,returnMinutes,outsidePositions} from '../sim/outbound.mjs'
import {project,clock} from '../sim/common.mjs'
import {actions,btn,exact,go,head,hint,kv,link,list,meter,moneyText,n,nameOf,pages,row,stamp,stats,tabs,tag} from './ui.mjs'

const state={waiting:'待发车',gate:'站内候车',outside:'市外工作',due:'等待接驳',missed:'误班',off:'休息日',homeward:'已返市'}
export function commuterJob(s,a){
  const j=a.regional
  return head(j.name,tag(state[j.stage],j.stage==='missed'?'warm':'good'))+
    row(go('outbound',j.hub),nameOf(s,j.hub),stamp(j.at)+' 开始跨城通勤','班表','station')+
    kv(['月薪 / 预计到手',exact(j.wage)+' / '+exact(j.net)],['技能 / 市外出勤',a.skill+' 级 / '+j.worked+' 天'],
       ['市内接驳去 / 回',j.minutes+' / '+j.back+' 分钟'],['跨城单程',throughTime+' 分钟'],
       j.stage!=='off'&&['计划离家 / 发车',clock(j.leave)+' / '+clock(j.depart)],
       j.stage!=='off'&&['预计返站',clock(j.due)],j.arrival&&['实际到站',clock(j.arrival)],
       j.margin&&['因以往误班提前',j.margin+' 分钟'],['本次受聘后误班',n(j.misses)+' 次'])+
    (j.problem?hint(j.problem+(j.stage==='missed'?'。本班未收跨城票款，也没有当日跨城工资。':''),'warn'):'')+
    hint('预计到手按每月 22 个工作日扣除税款与往返交通。实际工资按出勤结算。')+
    (j.depart>s.now&&['waiting','gate'].includes(j.stage)?actions(btn('until:date:'+j.depart,'推进到发车','fast')):j.stage==='outside'&&j.due>s.now?actions(btn('until:date:'+j.due,'推进到返站','fast')):'')
}
export function paySlip(s,a){
  const p=a.coachPay
  if(!p)return ''
  const previous=a.regional&&p.depart!==a.regional.depart
  const legs=[['去程',p.feeder,p.outCost],['返程',p.homeTrip,p.homeCost]]
  return head(previous?'上次跨城工资':'最近一笔跨城工资',tag(stamp(p.at,true)))+
    kv(['早班 → 返站',clock(p.depart)+' → '+clock(p.at)],['税前 / 工资税',exact(p.wage)+' / '+exact(p.tax)],
       ['跨城往返票',exact(p.ticket)],['扣税与跨城票后',exact(p.net)],
       p.homeCost!=null&&p.outCost!=null&&['再扣市内两程交通',exact(p.net-p.homeCost-p.outCost),'good'])+
    legs.filter(([,id])=>id).map(([name,id,cost])=>a.journeys?.some(q=>q.id===id)?
      row('journey:'+a.id+':'+id,'市内'+name+'接驳',name==='返程'&&!p.homeOK?'中途受阻':'查看路线与车费',exact(cost||0),'road'):'').join('')+
    link('go:family:'+a.family+':money','核对市内车费和家庭收入','finance')
}
export function regionRow(s,p){
  const d=s.outbound?.days.at(-1)
  const live=p?currentDispatch(s,p.id):d
  return row(go('outbound',p?.id||''),p?'跨城班表与乘客':'居民到市外工作',live?
    (d.work?'已上车 '+n(live.boarded)+' 人，误班 '+n(live.missed)+' 人':'休息日 · 保留岗位'):'城际货站可以申请增设通勤月台',
    live?n(live.booked)+' 份合同':'查看','station')
}

export function outboundPanel(s,u){
  const p=project(s,+u.id),hubs=s.projects.filter(p=>p.type==='depot'&&p.status==='open')
  const d=s.outbound?.days.at(-1),live=p?currentDispatch(s,p.id):d
  const tab=u.tab||'gate'
  const back=p?btn(go('project',p.id),'货站工程','depot'):btn('go:economy::jobs','劳动力市场','people')
  const status=!p?'全市':p.upgrade?'已扩容':'需要月台'
  let body=head(p?p.name:'区域通勤',tag(status))+
    tabs(tab,{gate:'班车',people:'乘客',miss:'误班',days:'全市记录'})
  if(tab==='days'){
    const series=s.outbound?.days.slice().reverse()||[]
    body+=head('近 31 天')+hint('工作日按实际登车与发薪统计，休息日仍保留岗位。票款由区域承运方收取，本市只取得工资税。')+
      pages(series,u.page,12,q=>row('',stamp(q.at),q.work?'预约 '+n(q.booked)+' 人，误班 '+n(q.missed)+' 人，已付 '+moneyText(q.wages):'休息 · '+n(q.booked)+' 个岗位',q.work?n(q.boarded)+' 人出发':'','time'))
  }else if(tab==='people'||tab==='miss'){
    const arr=s.people.filter(a=>a.regional&&a.local&&(!p||a.regional.hub===p.id)&&(tab!=='miss'||a.regional.stage==='missed'))
    body+=head(tab==='people'?'本轮接受岗位':'未按时换乘',tag(n(arr.length)+' 人'))+
      pages(arr,u.page,15,a=>{
        const j=a.regional
        return row('go:person:'+a.id+':work',a.name+' · '+j.name,j.problem||nameOf(s,j.hub)+' · 预计到手 '+moneyText(j.net),j.stage==='off'?'休息':clock(j.depart)+' '+state[j.stage],'person')
      },tab==='miss'?'本轮还没有误班记录。':'本轮没有签约的居民。')
  }else{
    if(live){
      const total=p?live.seats:d.scheduled??d.capacity
      body+=head(stamp(d.at)+' · '+(d.work?'工作日':'休息日'),tag(n(total)+' 座'))+
        stats(['已预约',n(live.booked)],['已上车',n(live.boarded)],['已误班',n(live.missed)])+
        meter(live.booked,Math.max(1,total))+
        kv(['已领薪 / 待结算',n(live.paid)+' / '+n(live.boarded-live.paid)],['跨城票款',exact(live.fees)],['区域工资',moneyText(live.wages)],['本市工资税',exact(live.tax)])
    }
    if(p){
      if(!p.upgrade)body+=hint('需在货站工程中申请通勤月台。拨款通过并完成施工后，下一轮招聘可使用新席位。')
      else if(!live)body+=hint('已交付。明晨开始分配跨城岗位与席位。')
      else if(!d.work)body+=hint('今天休息。下一工作日按市场需求、可用席位和员工到岗情况编班。')
      else body+=head('工作日发车 · 每班 48 座')+
        pages(live.runs,u.page,10,r=>row(r.at>s.now&&r.booked?'until:date:'+r.at:'',clock(r.at)+' → '+clock(r.at+returnMinutes)+' 返站',
          platformOf(live,r)+' 号台 · 预约 '+r.booked+' · '+(r.departed?'上车 '+r.boarded+' · 误班 '+(r.booked-r.boarded):r.booked?'点此推进至发车':'空班'),r.departed?'已发车':r.booked?'待发':'','station'),'当前没有可用的班次。')
      body+=link('go:outbound','查看全部货站与区域岗位','people')
    }else{
      body+=head('市外岗位')+
        kv(['市场需求',n(d?.openings??outsidePositions(s))+' 人'],d&&['最大运力',n(d.capacity)+' 座'],d&&['报名 / 未匹配',n(d.eligible)+' / '+n(d.unfilled)],d&&['留在市内照看家庭',n(d.care)+' 人'],d?.sick&&['因病休息',n(d.sick)+' 人'])+
        list(hubs,q=>{
          const hub=currentDispatch(s,q.id)
          return row(go('outbound',q.id),q.name,hub?n(hub.booked)+' 人签约 · '+n(hub.missed)+' 人误班':q.upgrade?'等待下一轮排班':'查看月台扩容条件',hub?n(hub.seats)+' 座':'查看','depot')
        },'需要先交付城际货站，再申请通勤月台。')
    }
    body+=head('换乘与结算')+hint('暂未在本地找到岗位的居民可以应聘。市内接驳走实际路网，发车前 2 分钟停止检票。跨城单程 '+throughTime+' 分钟，往返 '+regionalFare+' 元。误班不收跨城票，也不发当天工资。')
  }
  return ['跨城就业','station',body,actions(back,p&&p.status==='open'&&btn('locate:'+p.id,'定位','locate'),p?.upgrade&&p.status==='open'&&btn('walk:'+p.id,'看月台','walk','primary'))]
}

