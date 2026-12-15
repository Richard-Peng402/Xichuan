import {day,dayStart,project,household,person} from '../sim/common.mjs'
import {vacantForMoves} from '../sim/landReview.mjs'
import {n,btn,actions,row,link,hint,tag,head,stats,kv,exact,go,pages,nameOf,tabs,stamp,short,projectState} from './ui.mjs'

const purchase=(p,m)=>p.purchase?.motion===m.id?p.purchase:p.lastPurchase?.motion===m.id?p.lastPurchase:null
const buildings=s=>s.projects.filter(p=>p.units&&p.status==='building')
const getBill=(s,u)=>s.motions[+u.id-1]
export function challengeRow(m){
  const info=m?.land
  if(!info)return ''
  const reviewed=info.resolution
  const notice=reviewed?.notice||7
  return row(go('objections',m.id),reviewed?'异议复核与迁居':'住户异议与迁居',
    '登记时 '+info.vacant+' 套可租 · '+info.claims.length+' 户异议',
    m.status==='denied'?'未通过':notice+' 天交地','residence')
}
export function moveMap(s,u){
  if(u.tab!=='map')return []
  const m=getBill(s,u)
  if(!m?.land)return []
  const p=project(s,m.data.project),a=purchase(p,m),bySite=new Map()
  const add=(home,label,color,count)=>{
    bySite.set(home,{home,label,color,count})
  }
  add(p.id,p.status==='removed'?'旧址':'原住宅','#bd6339',m.data.affected)
  for(const item of vacantForMoves(s,p.id))add(item.project,'可租','#277874',item.count)
  for(const q of buildings(s))add(q.id,'在建','#386caa',q.units)
  for(const t of a?.moves||[])if(t.settled){
    const last=bySite.get(t.newHome)
    add(t.newHome,'签约','#18754c',1+(last?.label==='签约'?last.count:0))
  }
  return [...bySite.values()]
}
function unitLabel(b){
  return b.label==='在建'||b.label==='可租'?' 套':' 户'
}
function siteRow(s,b){
  const p=project(s,b.home)
  return row(go('project',p.id),p.name,p.status==='building'?'施工进度 '+Math.round(100*p.progress)+'%':projectState(p),
    b.label+' '+n(b.count)+unitLabel(b),p.type)
}
function stepOptions(s,m,p,a){
  if(m.status==='queued')return actions(!m.hearing&&btn('hearing:'+m.id,'举行听证','people'),
    btn('until:motion:'+m.id,'推进至表决','fast','primary'))
  if(!a?.approved)return actions(btn(go('land',p.id),'查看用地','branch'))
  const at=dayStart(a.clearAt)+22*day+320
  return actions(s.now<a.clearAt&&btn('until:clearance:'+p.id,'推进至交地','fast','primary'),
    s.now<at&&btn('until:settled:'+p.id,'查看三周后','fast'))
}
function claimRow(s,r){
  const h=household(s,r.family),a=person(s,r.person)
  const context=r.owner?'产权人':'租户'
  return row(go('family',h.id)+':housing',h.name+' · '+context,a.name+'提出 · '+r.reason,
    r.correction?'核增 '+exact(r.correction):r.request?'申请延期':'复核估值','people')
}
function requestDetails(s,m){
  const r=m.land,v=r.resolution
  const source={receipt:'登记处核对成交凭证',planner:'规划者提请复核',department:'建设局依授权提请'}
  let out=head('登记当天',tag(stamp(m.submitted)))+
    kv(['自住 / 租住',(m.data.affected-m.data.tenants)+' / '+m.data.tenants+' 户'],['可租空房',n(r.vacant)+' 套'],
      ['单套评估价',exact(r.value)],['请求延长找房期',n(r.requests)+' 户'])
  if(v)out+=head('复核结果',tag('交地期 '+v.notice+' 天','good'))+
    kv(['启动方式',source[v.source]],['复核时间',stamp(v.at,true)],['表决顺延',short(v.previousDue)+' → '+short(v.proposedDue)],
      ['补偿调整',r.extra?'增加 '+exact(r.extra):'维持原估值'],['提交表决的总额',exact(v.amount)])+
    hint(v.notice===21?'延长找房期。获批后各户可在交地前自行看房签约，仍按期交地。':'没有查实需要延长交地期的住房困难。')
  else if(m.status==='queued'&&r.claims.length&&!m.reconsidered)out+=head('复核申请')+
    hint('复核会把表决顺延三天。若有房源短缺或通学困难，交地期可由 7 天延至 21 天。')+
    actions(btn('reviewLand:'+m.id,'提请复核异议','meeting','primary'))
  out+=hint('产权人可提交一年内的成交凭证。核定的补偿要经拨款表决，租户自行承担另租费用。')
  if(m.hearing)out+=kv(['听证赞成',m.hearing.yes+' / '+m.hearing.participants],['表决日期',stamp(m.due)])
  return out
}
function outcomes(s,a,u){
  const rows=a.moves
  const moved=rows.filter(t=>t.settled).length
  const gone=rows.filter(t=>!t.settled&&household(s,t.family)?.departed).length
  const searching=rows.filter(t=>t.left&&!t.settled&&household(s,t.family)?.local).length
  return stats(['已签约',n(moved)+' 户'],['过渡住宿',n(searching)+' 户'],['未签约迁出',n(gone)+' 户'])+
    kv(['交地日',stamp(a.clearAt,true)],['交地前签约',rows.filter(t=>t.early).length+' 户'],
      ['首次租约',moved?'按新租约登记地点统计':'暂无新租约'])+
    hint('交地当天未签约的家庭自行过渡。连续三周仍无可负担房源，下一次找房失败后会迁出。')+
    head('逐户去向')+pages(rows,u.page,14,t=>{
      const h=household(s,t.family)
      const label=t.settled?nameOf(s,t.newHome):h.departed?'迁往城外':!h.local?'结户':t.left?'自行找房中':'仍住原址'
      const stampAt=t.settled||h.departed
      return row(go('family',t.family)+':housing',h.name+' · '+label,(t.owner?'原产权人':'原租户')+
        (t.early?' · 提前签约':t.search?' · 已看 '+n(t.search.offers)+' 个可租方案':''),stampAt?short(stampAt):'','people')
    })
}
export function objectionsPanel(s,u){
  const m=getBill(s,u),r=m?.land
  if(!r)return ['住户异议','residence',hint('没有这项登记。')]
  const p=project(s,m.data.project),a=purchase(p,m),tab=u.tab||'filing'
  const move=a?.approved
  let body=head(p.name,tag(m.status==='queued'?'待表决':move?p.removedAt?'已交地':'已拨款':'未通过'))+
    tabs(tab,{filing:'复核',claims:'异议',map:'房源图',...(move?{settled:'去向'}:{})})
  if(tab==='claims'){
    body+=head('住户提交的意见',tag(n(r.claims.length)+' 户'))+
      hint('按登记时的家庭和房号列出。参与情况取决于家庭处境、联系人数、个人意愿和工作班次。')+
      pages(r.claims,u.page,14,c=>claimRow(s,c),'登记时没有住户提出异议。')
  }else if(tab==='map'){
    const list=moveMap(s,u)
    body+=head('当前房源',btn('pollFrame','查看全图','locate','small'))+
      hint('标出原址、已通水电的空房和在建住宅。有新租约的地块显示本次搬入户数。点击地图标签查看楼栋。')+
      pages(list,u.page,12,b=>siteRow(s,b))
  }else if(tab==='settled'&&move)body+=outcomes(s,a,u)
  else{
    body+=requestDetails(s,m)
    if(move)body+=row('tab:settled','查看各户去向','交地 '+stamp(a.clearAt)+' · 产权人和租户分列',n(a.moves.length)+' 户','people')
    body+=link('tab:claims','查看 '+n(r.claims.length)+' 户异议','people')+
      link('tab:map','核对现有空房和在建工程','locate')
  }
  body+=row(go('motion',m.id),'议案 #'+m.id,m.reason||'查看表决门槛与预估票数',stamp(m.votedAt||m.due),'vote')
  return ['住户异议与迁居','residence',body,stepOptions(s,m,p,a)]
}
export function moveBrief(s){
  const f=s.casefile,m=s.motions[f.motion-1],p=project(s,m.data.project),a=purchase(p,m),b=project(s,f.building)
  const v=a?.moves||[]
  return head('两个时间点')+
    row(go('motion',m.id),p.name+' · 征收拨款',m.reason||'查看议员立场，或举行听证',stamp(m.votedAt||m.due),'vote')+
    row(go('project',b.id),b.name+' · '+b.units+' 套',b.delivered?'交付于 '+stamp(b.delivered):'已完成 '+Math.round(100*b.progress)+'% · 查建材与施工',projectState(b),b.type)+
    head('住户与房源')+challengeRow(m)+
    (a?.approved?stats(['已签约',v.filter(t=>t.settled).length+' 户'],['待迁居',v.filter(t=>!t.settled&&household(s,t.family)?.local).length+' 户'],
      ['未签约迁出',v.filter(t=>!t.settled&&household(s,t.family)?.departed).length+' 户'])+
      link(go('objections',m.id)+':settled','核对每户的居住变化','people'):'')+
    link(go('units',p.id),'查看住房登记','residence')+
    hint('审批和复核只决定用地、补偿与期限。西浦新居按实际工期交付，家庭之间会竞争同一套空房。')
}
