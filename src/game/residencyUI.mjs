import {day,dayIndex,person,sum} from '../sim/common.mjs'
import {exitReason} from '../sim/residency.mjs'
import {n,stamp,exact,head,hint,list,row,btn,actions,go,stats,tag,kv,pages,tabs} from './ui.mjs'

const stages={pending:'正在商量',stay:'决定留下',left:'整户迁出',ended:'已结户'}
const waiting=h=>h.local&&h.review?.stage==='pending'
const order=(a,b)=>b.departed-a.departed||a.id-b.id
const reason=h=>exitReason[h.exit?.reason]||h.discussion.at(-1)?.text||'整户迁出'
const members=(s,h)=>h.exit?.count??h.memberIds.filter(id=>person(s,id).alive).length
const decision=h=>'go:family:'+h.id+':decision'
const exitRow=(s,h)=>row(decision(h),h.name,stamp(h.departed)+' · '+reason(h),members(s,h)+' 人','people')
export function exitSummary(s){
  const pending=s.families.filter(waiting)
  const departed=s.families.filter(h=>h.departed).sort(order)
  const last=departed.filter(h=>h.departed>s.now-30*day)
  return row('go:residency','家庭去留',n(pending.length)+' 户正在商量 · 近 30 天迁出 '+n(sum(last,h=>members(s,h)))+' 人','查看原因','people')+
    head('最近迁出')+list(departed.slice(0,6),h=>exitRow(s,h),'还没有家庭迁出。')
}
export function residencyPanel(s,u){
  const open=s.families.filter(waiting).sort((a,b)=>a.review.until-b.review.until||b.stress-a.stress||a.id-b.id)
  const left=s.families.filter(h=>h.departed).sort(order)
  const stay=s.families.filter(h=>h.local&&h.review?.stage==='stay').sort((a,b)=>b.review.end-a.review.end)
  const tab=u.tab||(open.length?'open':left.length?'left':'stay')
  let body=stats(['商议中',n(open.length)+' 户'],['留下',n(stay.length)+' 户'],['累计迁出',n(s.census.emigrated)+' 人'])+
    tabs(tab,{open:'商议中',stay:'留下',left:'已迁出'})
  if(tab==='open')body+=hint('家庭压力达到 72 且困难仍在时开始商量。观察期满还会复核生活状况。')+
    pages(open,u.page,18,h=>row(decision(h),h.name,(exitReason[h.review.reason]||'生活好转')+' · 压力 '+n(h.stress,1),
      h.review.until<=s.now?'每日复核':stamp(h.review.until),'people'),'当前没有家庭在考虑外迁。')
  if(tab==='stay')body+=hint('列出最近一次考虑外迁后决定留下、目前仍在本地生活的家庭。')+
    pages(stay,u.page,18,h=>row(decision(h),h.name,exitReason[h.review.issue]+' · 压力 '+n(h.stress,1),stamp(h.review.end),'people'),'还没有家庭撤回外迁打算。')
  if(tab==='left'){
    const recent=left.filter(h=>h.departed>s.now-30*day)
    const groups=new Map()
    for(const h of recent){
      const name=reason(h)
      groups.set(name,(groups.get(name)||0)+members(s,h))
    }
    body+=head('近 30 天',tag(n(recent.length)+' 户'))+
      (groups.size?kv(...[...groups].sort((a,b)=>b[1]-a[1]).map(([k,v])=>[k,n(v)+' 人'])):hint('最近没有家庭迁出。'))+
      head('历次迁出')+pages(left,u.page,18,h=>exitRow(s,h),'还没有迁出记录。')
  }
  return ['家庭去留','people',body,actions(btn('go:labour','本地招聘','factory'),btn('go:population::census','人口变动','people'))]
}
export function familyReview(s,h){
  const r=h.review,x=h.exit
  let body=''
  if(x)body+=head('迁出本市',tag(stamp(h.departed)))+
    kv(['迁出原因',reason(h)],['迁出人数 / 在城天数',x.count+' 人 / '+n(x.tenure)+' 天'],['离开前现金 / 压力',exact(x.cash)+' / '+n(x.stress,2)])
  if(!r)return body
  body+=head('是否留在本市',tag(stages[r.stage],r.stage==='stay'?'good':'warm'))+
    hint(stamp(r.at)+'，'+exitReason[r.issue]+'。当时压力 '+n(r.pressure,1)+'，家人商量再等 '+n(dayIndex(r.until-r.at))+' 天。')+
    kv(['估计每日基本支出',exact(r.daily)],['存款预计可支撑',r.reserves===3650?'至少 10 年':n(r.reserves)+' 天'],
      ['自有住房 / 子女在校',(r.owner?'有':'无')+' / '+(r.school?'有':'无')],
      ['首次复核日期',stamp(r.until)],r.end&&['商议结束',stamp(r.end)])+
    list(r.opinions,v=>row(go('person',v.id),person(s,v.id).name,
      person(s,v.id).temper+' · '+v.localTies+' 位本地联系人计入考虑'+(v.income?' · 有工作':''),'愿等 '+v.days+' 天','people'))
  if(waiting(h))body+=hint((r.reason?'当前困难为'+exitReason[r.reason]:'生活好转已持续 '+r.calm+' 天')+'。如果压力回落到 55 以下或困难连续消除 7 天，全家就会留下。')+
      hint('到了复核日，只有压力仍达 91 且困难持续，家庭才会迁出。严重透支或被征收后长期找不到住房，另按紧急情况处理。')+
      actions(btn('go:labour','查看招聘','factory'),btn('go:services','公共服务','health'))
  return body
}
