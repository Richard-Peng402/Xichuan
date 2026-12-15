import {calendar,clock,dayStart,project,person,household,money,sum} from '../sim/common.mjs'
import {policyInfo} from '../sim/council.mjs'
import {sessions,nextForum,currentForum,forumTopics} from '../sim/forum.mjs'
import {modeNames} from '../sim/traffic.mjs'
import {actions,btn,empty,exact,go,head,hint,kv,link,list,n,nameOf,pages,row,short,stamp,stats,tabs,tag} from './ui.mjs'

const when=t=>calendar(t).label+' '+clock(t)
const held=p=>p.purchase||!p.on||!p.connected||p.status!=='open'
const caption=m=>({passed:'通过',denied:'未通过',queued:'待表决',expired:'失效'})[m.status]||m.status
const suggestion=r=>{
  const [name,,,unit]=policyInfo[r.policy]
  return name+'　'+r.before+unit+' → '+r.value+unit
}
const came=q=>q.vote!==undefined||q.status==='到场'
const which=(s,u)=>project(s,+u.id)
const voteName=q=>q.vote===undefined?q.status:q.vote?'赞成':'反对'
const recordLink=(p,r)=>go('forumRecord',p.id+':'+r.id)
const seatLink=(p,r,q)=>go('speaker',p.id+':'+r.id+'-'+q.id)
const labels=Object.fromEntries(Object.entries(sessions).map(([k,v])=>[k,v.name]))
function contribution(s,p,r){
  const m=s.motions[(r.motion||r.related)-1]
  if(!m)return ''
  return row(go('motion',m.id),m.title,r.motion?m.sponsor+'提案 · '+short(m.due):'在审的同类议案',caption(m),'vote')
}
function scheduleBox(s,p){
  const f=p.forum
  if(held(p))return hint('场地停用。已存会议记录仍可查看。','warn')
  if(s.council.interim)return hint('常设议会成立后，居民可以在议事廊组织讨论。')
  const next=nextForum(s,p)
  return head('开放时段',tag('24 席'))+tabs(f.slot,labels,'forumHours:'+p.id)+
    kv(['最早开会',when(next)],['报名截止',short(dayStart(next)+320)])+
    hint('同一场地两次会议至少相隔四周。居民自行提议，报名截止后不能更换时段。')
}
function agenda(s,p){
  const options=forumTopics(s,p)
  const topic=options[0]
  const recent=topic&&s.community.cases.find(v=>v.id===topic.records.at(-1))
  return scheduleBox(s,p)+(topic?
    head('居民拟议 · '+topic.title,tag(topic.records.length+' 次联署'))+
    stats(['联署人',topic.members.size+' 人'],['当前政策',topic.before+policyInfo[topic.policy][3]],['建议',topic.value+policyInfo[topic.policy][3]])+
    (recent?row(go('community',recent.id),'查看最近一次诉求',stamp(recent.at)+' · '+recent.voices+' 人联署','第 '+recent.id+' 号','people'):'')+
    hint('出席须覆盖至少三户，且有原联署人陈述。多数赞成后，仍需议员愿意提案。'):
    head('等待居民提议')+hint('近 126 天内，同一调整建议至少两次未获处理、仍有两名本地联署人，才会进入候选议程。'))+
    link(go('project',p.id),p.name+' · 场地与开支','hall')
}
function attendance(s,p,r){
  const original=r.guests.filter(q=>q.signed)
  const signs=original.filter(came).length
  const count=r.guests.filter(came).length
  const work=r.guests.filter(q=>q.status==='工作冲突').length
  const care=r.guests.filter(q=>q.status==='需要照护').length
  const inTransit=r.guests.filter(q=>q.status==='在途').length
  return head(r.title,tag(r.finished?'已散会':s.now<r.at?'已报名':'议事中',r.finished?'':'good'))+
    hint(suggestion(r))+
    (r.finished?stats(['到场',n(r.total)+' 人'],['赞成',r.yes+' 票','good'],['反对',r.total-r.yes+' 票'])+
      hint(r.outcome,r.motion?'':'warn')+contribution(s,p,r):
      stats(['报名',r.guests.length+' 人'],['在途',inTransit+' 人'],['已到场',count+' 人']))+
    kv(['开会时间',stamp(r.at,true)],['签到截止 / 散会',clock(r.cutoff)+' / '+clock(r.end)],
      ['原联署人到场',signs+' / '+original.length+' 人'],['工作冲突 / 照护',work+' / '+care+' 人'],
      ['收到通知 / 申请',r.readers+' / '+r.applicants+' 人'],['入选 / 席位',r.guests.length+' / '+r.seats+' 人'],
      r.finished&&['在场户数',r.households+' 户'],['到场单程实付',exact(money(sum(r.guests.filter(came),q=>q.paid||0)))])+
    hint('一半席位优先留给原联署人，余位向所有申请人抽签。家庭负担、排班和实际出行会影响到场。')
}
function guests(s,u,p,r){
  const participants=r.guests.slice().sort((a,b)=>Number(!a.signed)-Number(!b.signed)||b.signed-a.signed||a.id-b.id)
  return head('报名名单',tag(participants.length+' 人'))+pages(participants,u.page,12,q=>{
    const a=person(s,q.id)
    const role=q.signed?'联署 '+q.signed+' 次':q.publicNotice?'看过公告':'亲友邀请'
    return row(seatLink(p,r,q),String(r.guests.indexOf(q)+1).padStart(2,'0')+'　'+a.name+' · '+role,nameOf(s,q.home)+' · '+(q.vote!==undefined?q.minutes+' 分钟':q.status==='报名'?clock(q.leave)+' 准备出发':q.argument),voteName(q),'person')
  },'暂无居民报名。')
}
function footer(s,p,r){
  if(r&&!r.finished){
    const leave=r.guests.length?Math.min(...r.guests.map(q=>q.leave)):r.at
    return actions(s.now<leave&&btn('until:date:'+leave,'看首人出发','walk'),
      s.now>=leave&&s.now<r.cutoff&&btn('until:date:'+r.cutoff,'签到截止','time'),
      btn('until:date:'+r.end,'推进至散会','fast','primary'))
  }
  if(r?.motion){
    const m=s.motions[r.motion-1]
    if(m?.status==='queued')return actions(btn(go('motion',m.id),'查看议案','vote'),btn('until:motion:'+m.id,'推进至表决','fast','primary'))
  }
  const next=!held(p)&&!s.council.interim&&nextForum(s,p)
  return actions(btn('locate:'+p.id,'定位','locate'),next&&btn('until:date:'+(dayStart(next)+320),'推进至报名','fast','primary'))
}
export function forumMap(s,u){
  const p=which(s,u),r=currentForum(p)
  if(!r||u.tab!=='map')return []
  const byHome=new Map()
  for(const q of r.guests){
    if(!byHome.has(q.home))byHome.set(q.home,{home:q.home,total:0,count:0})
    const v=byHome.get(q.home)
    v.total++
    if(came(q))v.count++
  }
  const rows=[{home:p.id,label:'会场',color:'#346e94',count:r.guests.filter(came).length,total:r.seats}]
  for(const v of byHome.values())rows.push({...v,label:'到场',color:v.count?'#1c7356':'#b4633d'})
  return rows
}
export function forumPanel(s,u){
  const p=which(s,u),f=p?.forum
  if(!f)return ['议事廊','meeting',empty('议事廊尚未建成。')]
  const r=currentForum(p)
  const tab=u.tab||'agenda'
  let body=tabs(tab,{agenda:'议程',guests:'报名人',map:'住区',history:'历次'})
  if(tab==='history'){
    body+=pages([...f.history].reverse(),u.page,10,q=>row(recordLink(p,q),q.title,stamp(q.at,true),q.finished?q.yes+' / '+q.total+' 赞成':'进行中','meeting'),'还没有会议记录。')
  }else if(tab==='agenda'){
    if(!held(p))body+=link('walk:'+p.id+':forum','走进议事廊 · 查看座席','walk')
    if(r)body+=attendance(s,p,r)
    if(!r||r.finished)body+=agenda(s,p)
  }else if(!r)body+=hint('开放当天 05:20 确认报名名单。可先回到议程，选择其他开放时段。')
  else if(tab==='guests')body+=guests(s,u,p,r)
  else{
    const boxes=forumMap(s,u)
    body+=head('从家门到议事廊')+hint('地图显示各楼报名人中已到场的人数。点击住区可以查看住宅。')+
      list(boxes,b=>row(go('project',b.home),nameOf(s,b.home),b.home===p.id?'到场 / 席位':'到场 / 报名',b.count+' / '+b.total,b.home===p.id?'hall':'residence'))
  }
  return ['广场议事廊','meeting',body,footer(s,p,r)]
}
export function forumRecord(s,u){
  const p=which(s,u),r=p?.forum?.history.find(v=>v.id===+u.tab)
  if(!r)return ['会议记录','meeting',hint('此场会议已移出最近 36 场记录。')]
  return ['会议记录','meeting',attendance(s,p,r)+guests(s,u,p,r),actions(btn(go('forum',p.id),'返回议事廊','meeting'))]
}
export function speakerPanel(s,u){
  const p=which(s,u),[session,id]=String(u.tab).split('-').map(Number)
  const r=p?.forum?.history.find(v=>v.id===session),q=r?.guests.find(v=>v.id===id)
  if(!q)return ['报名记录','person',hint('此场会议已移出最近 36 场记录。')]
  const a=person(s,q.id),h=household(s,q.family)
  const trip=a.journeys.find(v=>v.id===q.journey)
  const travel=q.journey?kv(['到达或中断',stamp(q.arrival,true)],['交通方式',modeNames[q.mode]||q.mode],['单程用时',q.minutes+' 分钟'],['实付路费',exact(q.paid)]):''
  const role=q.signed?'本人联署 '+q.signed+' 次':q.publicNotice?'议事廊公告':person(s,q.invitedBy).name+' 邀请'
  const body=head(a.name+' · '+r.title,tag(voteName(q),came(q)?'good':'warm'))+
    kv(['席位',r.guests.indexOf(q)+1+' 号'],['通知来源',role],['报名时住址',nameOf(s,q.home)],['计划出发',stamp(q.leave,true)],['签到截止',clock(r.cutoff)],
      ['出席情况',q.status],['报名时的判断',q.argument],['现场表态',q.vote===undefined?'未投票':voteName(q)])+travel+
    (trip?row('journey:'+q.id+':'+trip.id,'查阅当次行程',nameOf(s,q.home)+' → '+p.name,q.minutes+' 分钟','walk'):'')+
    row(go('family',q.family),h.name,'家庭成员与交通支出','账本','people')+
    row(go('person',q.id),a.name,'职业、通勤与社会关系','个人档案','person')
  return ['报名记录','person',body,actions(btn(recordLink(p,r),'会议记录','meeting'),
    !r.finished&&s.now<q.leave?btn('until:date:'+q.leave,'推进至出发','fast','primary'):
    a.local&&a.alive&&btn('follow:'+q.id,'跟拍','camera','primary'))]
}
export function forumBrief(s){
  const f=s.casefile,p=project(s,f.hall),r=currentForum(p),a=person(s,f.organiser)
  return head('市政厅东花园')+
    row(go('forum',p.id),'广场议事廊',r?r.title+' · '+stamp(r.at):'选择开放时段，等待居民报名',r?.finished?'查看结果':'议程','meeting')+
    (r?contribution(s,p,r):'')+
    row(go('person',a.id),a.name,'这位原联署人需要照看孩子和安排工作。','个人档案','person')+
    hint('先另存分支，再比较周三午间和晚间。相同议题的抽签顺序保持不变，谁能到场由当天的生活安排决定。')
}

