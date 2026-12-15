import {dockSlot,dockPlan} from '../sim/handling.mjs'
import {project,sum} from '../sim/common.mjs'
import {goods} from '../sim/defs.mjs'
import {n,stamp,short,btn,row,kv,tag,stats,hint,head,go,tabs,actions,pages,empty,meter,link} from './ui.mjs'

const weight=x=>n(x,3)+' 吨'
const operation=j=>j.load?'装车':'卸货'
const door=j=>j.door+' 号货台'
const status=(j,s)=>!j.live?j.b.status==='returned'&&j.done<j.work?'退运':'已完成':j.paused!=null?'暂缓':j.start>s.now?'候场':j.done===j.work?'待放行':operation(j)+'中'
const title=j=>goods[j.b.good]+' '+weight(j.b.amount)+' · #'+j.b.id
export function pendingNotice(q){
  return q?kv(['现有排期推迟',n(q.affected)+' 批 · '+weight(q.volume),'bad'],['最长推迟',n(q.delay)+' 分钟'],['末批预计完工',stamp(q.end,true)]):''
}
export function slotRow(s,b){
  const j=dockSlot(s,b)
  if(!j)return ''
  return row(go('dock',j.p.id),j.p.name+' · '+door(j),operation(j)+' '+short(j.start)+' · '+status(j,s),
    j.delay?'延后 '+n(j.delay)+' 分钟':'查排期','depot')
}
export function dockRow(s,p){
  if(!p)return row('go:dock','全市货台','装卸排期、停用影响与现场','查看','depot')
  const plan=dockPlan(s,p),first=plan.jobs[0]
  return row(go('dock',p.id),'货台作业簿',first?door(first)+' · '+title(first):'轮换货台与装卸历史',
    p.on?n(plan.jobs.length)+' 批':'暂停','depot')
}
export function dockPanel(s,u){
  const p=project(s,+u.id),tab=u.tab||'wait'
  if(!p){
    const locations=s.projects.filter(q=>q.type==='depot'&&q.status==='open')
    return ['全市货台','depot',head('城际货站',tag(n(locations.length)+' 座'))+
      pages(locations,u.page,12,q=>{
        const jobs=dockPlan(s,q).jobs
        return row(go('dock',q.id),q.name,jobs.length?n(jobs.length)+' 批 · '+weight(sum(jobs,j=>j.b.amount)):'暂无已排批次',
          q.on?jobs[0]?.start<=s.now?'作业中':'空闲':'停用','depot')
      },'城际货站交付后可查看排期。'),actions(btn('go:freight','所有批次','depot'))]
  }
  if(p.type!=='depot'||p.status!=='open')return ['货台作业簿','depot',empty('这座货站没有在运营。')]
  const until=p.closedUntil>s.now?p.closedUntil:0
  const {jobs}=dockPlan(s,p,s.now,until||s.now),first=jobs[0]
  const occupied=first&&(first.paused==null?first.start<=s.now:first.done>0)
  const running=p.on&&occupied
  const backlog=sum(jobs,j=>j.work-j.done)
  const held=jobs.filter(j=>j.paused!=null)
  const end=jobs.at(-1)?.finish
  let body=head(p.name,tag(!p.on?'暂停':running?'作业中':'空闲',!p.on?'warm':running?'good':''))+
    stats(['已排',n(jobs.length)+' 批'],['整批货重',weight(sum(jobs,j=>j.b.amount))],['剩余作业',n(backlog)+' 分钟'])
  if(!p.on){
    body+=hint((p.issue||'货站暂停')+'。'+(until?'预计 '+stamp(until,true)+' 恢复。':'复通时间未定。')+
      (held.length?'已暂停的批次保留进度，复通后按原顺序装卸。':''),'warn')
  }
  if(first){
    const next=occupied?first.end:first.start
    body+=head(door(first)+' · '+operation(first),tag(status(first,s)))+
      row(go('batch',first.b.id),title(first),first.b.order?'订单 #'+first.b.order+' · 第 '+first.b.index+' 批':'查看货单','查货单','depot')+
      meter(first.done,first.work,first.paused!=null?'warning':'')+
      kv(['完成 / 需时',n(first.done)+' / '+n(first.work)+' 分钟'],
        (p.on||until)&&['本批预计完成',short(first.finish)],
        (first.delay||first.extra)&&['较原定推迟',n(first.delay+first.extra)+' 分钟','bad'],
        jobs.length>1&&(p.on||until)&&['末批排至',short(end)])+
      (p.on&&next>s.now?actions(btn('until:date:'+next,occupied?'推进到本批完成':'推进到开工','fast')):'')
  }
  if(until)body+=actions(btn('until:date:'+until,'推进到复通','fast'))
  if(p.shutdowns?.length)body+=link(go('downtime',p.id),'停用日历和影响记录','time')
  body+=tabs(tab,{wait:'排期',done:'结束',late:'延后'})
  const history=tab==='wait'?[]:s.logistics.closed.concat(Object.values(s.logistics.cargo))
    .map(b=>dockSlot(s,b)).filter(j=>j&&!j.live&&j.p.id===p.id)
    .sort((a,b)=>b.end-a.end||b.b.id-a.b.id)
  const rows=tab==='wait'?jobs:tab==='late'?[...jobs,...history].filter(j=>j.delay||j.extra||j.paused!=null).sort((a,b)=>Math.abs(a.end-s.now)-Math.abs(b.end-s.now)):history
  body+=pages(rows,u.page,10,j=>{
    const end=j.finish||j.end,delay=j.delay+(j.extra||0)
    const when=j.paused!=null&&!until?'暂停':short(end)
    return row(go('batch',j.b.id),title(j),door(j)+' · '+operation(j)+' · '+when,
      delay?'+'+n(delay)+' 分钟':status(j,s),'depot')
  },tab==='late'?'暂无受影响的批次。':'暂无货单。')+
    hint('一组人员轮流在 1 至 3 号货台装卸，每小时 30 吨。4 号位供叉车周转。表中列出作业结束时间，卸货完成后才入库。'+
      (tab==='wait'?'':'历史含已发出的在途货物和全市最近 220 笔结单。'))+
    link('go:dock','比较各货站排期','depot')
  return ['货台作业簿','depot',body,actions(btn(go('project',p.id),'货站','depot'),
    p.on&&btn('shutdown:'+p.id,'停用安排','time'),btn('walk:'+p.id+':cargo','看货台','pin','primary'))]
}
