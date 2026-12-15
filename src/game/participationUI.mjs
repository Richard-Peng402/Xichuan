import {person,project,household} from '../sim/common.mjs'
import {offices,ranks} from '../sim/defs.mjs'
import {policyInfo} from '../sim/council.mjs'
import {reconsideration} from '../sim/civic.mjs'
import {circumstance,reviewPaths} from '../sim/participation.mjs'
import {n,stamp,pp,pct,nameOf,kv,tag,head,para,hint,actions,row,btn,link,empty,go,tabs,pages,list,stats,meter} from './ui.mjs'

const filing=(s,u)=>s.community.cases.find(r=>r.id===+u.id)
const notFound=()=>['社会诉求','people',empty('已不在近期诉求记录中。'),actions(btn('go:community','社会诉求','people'))]
const homeTitle=(s,id)=>id?nameOf(s,id):'当时无固定住所'
const reports=new WeakMap()
function homeGroups(r){
  if(!r?.roll)return []
  if(reports.has(r.roll))return reports.get(r.roll)
  const blocks=new Map()
  for(const t of r.roll){
    const id=t[1]
    if(!blocks.has(id))blocks.set(id,{home:id,voices:0,total:0,loss:0,entries:[]})
    const b=blocks.get(id)
    b.total++;b.loss+=t[3]/100;b.entries.push(t)
    if(t[0]>0)b.voices++
  }
  const data=Array.from(blocks.values()).sort((a,b)=>b.total-a.total||a.home-b.home)
  for(const b of data)b.color=!b.voices?'#526873':b.voices*2>=b.total?'#147258':'#a65a23'
  reports.set(r.roll,data)
  return data
}
export function signatureMap(s,u){
  const data=homeGroups(filing(s,u))
  return data.filter(b=>b.home&&project(s,b.home)&&(u.view!=='voiceHome'||b.home===+u.tab))
}
export function reviewRow(r){
  if(!r.reviewPath)return ''
  const left=r.members-r.voices
  return row(go('voices',r.id),'谁在发声',reviewPaths[r.reviewPath.route],n(left)+' 人未联署','people')
}
function resultText(r){
  const a=r.reviewPath
  switch(a.route){
    case 'silent':return '这批居民没有公开签名。部门记录了困难，议员没有收到集体请求。'
    case 'relief':return '先核对误班名单。社会服务局和议员可以提出救助，市议会须另行表决。'
    case 'limit':return ({
      wages:'工资税调整仅在财政危机中评估。仍有工资未付的企业可能出现停工。',
      housing:'市有住房的租金已降到部门本轮愿意提出的下限。其他补贴需要另行讨论。',
      commute:'本轮没有提出更晚的末班车或更密的班次。可在交通运行中检查线路和换乘。',
      medical:'本轮调高医疗经费的方案已用尽。还可调查门诊分布和服务容量。',
      fumes:'工业废气削减要求已到上限。可继续追查具体工厂和受影响住区。',
      water:'本轮未提出更高的养护拨款。可检查供水、供电和维护欠款。',
      care:'继续延长托育开放时间已超出部门本轮的调整范围。'
    })[r.topic]||'没有形成具体方案。'
    case 'concurrent':return '同一政策正在议会审议。部门没有把相同事项再次排入议程。'
    case 'limited':return '当时的关注度低于部门受理线 33。居民虽然联署，主管部门没有推动提案。'
    case 'unsupported':return '议会里没有相应立场的代表，关注度也未达到由社区联席会出面的 68。'
    case 'delegated':return '属于例行运营调整，主管部门按当时授权直接办理。'
    case 'approval':return '属于例行运营调整。当时选择了逐项报批，须先得到你的答复。'
    case 'major':return '涉及运营变更，已有媒体报道，关注度达到 86 分以上。议会通过后仍要由你终审。'
    default:return r.action?.text?(r.recognised>=65?'关注度达到 65，超出了部门直接调整的范围，改由议会讨论。':
      '距离上次运营调整未超过 17 天，改由议会讨论。'):'这项政策不能由主管部门直接实施，已送交议会。'
  }
}
function medicalAccess(s,r){
  const families=new Set(r.roll.map(t=>t[2]))
  const here=[...families].map(id=>household(s,id)).filter(h=>h.local)
  const withCare=here.filter(h=>h.clinic&&project(s,h.clinic)?.on).length
  const clinics=s.projects.filter(p=>p.status==='open'&&p.type==='clinic')
  return head('这些家庭现在有门诊吗',tag(n(families.size)+' 户'))+
    stats(['分到门诊',n(withCare)],['暂无服务',n(here.length-withCare)],['已迁出或合户',n(families.size-here.length)])+
    hint('经费可以恢复服务，名额仍受人员和设施容量限制。扩容和新建需要单独申请。')+
    list(clinics.slice(0,4),p=>row(go('project',p.id),p.name,p.on?'服务人数 / 今日容量':'暂停服务',n(p.enrolled||0)+' / '+n(p.capacity||0),'clinic'),'本市尚未交付诊所。')+
    row('go:clinics::need','比较门诊分配','先看哪些家庭能获得名额，哪些会失去名额','试算','branch')+
    link('go:siting:clinic','比较增设诊所的位置','pin')
}
function routePanel(s,r){
  const a=r.reviewPath,o=a.offer,d=o&&policyInfo[o.policy]
  const min=Math.ceil(Math.max(2,Math.sqrt(a.population)*.36)),review=reconsideration(s,r)
  const prior=a.other?s.motions[a.other-1]:null
  const motion=r.motion&&s.motions[r.motion-1]
  const follow=motion?row(go('motion',motion.id),motion.title,motion.sponsor+' · '+stamp(motion.submitted),'议案 #'+motion.id,'vote'):''
  const coverage=a.population>0?r.voices/Math.sqrt(a.population)*34:0
  const seatWeight=r.representatives.length/Math.max(1,a.seats)*24
  const officer=a.loss*a.ability*.0041+(a.stance==='进取'?6:-3)
  const score=x=>x>0?'+'+n(x,2):n(x,2)
  return head(reviewPaths[a.route],tag(stamp(r.at)))+para(resultText(r))+
    (d?kv(['当时方案',d[0]],['建议调整',o.before+d[3]+' → '+o.value+d[3]]):'')+
    (prior?row(go('motion',prior.id),prior.title,'立案时已有同类议案','议案 #'+prior.id,'vote'):'')+
    (r.forum?row(go('forumRecord',r.forum.hall+':'+r.forum.session),'居民再次提议','多次联署后，议事廊形成了公开建议。','会议记录','meeting'):'')+
    (r.submitted?hint('规划者于 '+stamp(r.submitted,true)+' 补提议案，原先的处理记录保留。'):'')+follow+
    (r.response&&!motion?hint(r.response):'')+
    (review?review.reason?hint(review.reason):actions(btn('presentPetition:'+r.id,'以规划者名义提案','vote','primary')):'')+
    (r.topic==='medical'&&r.roll?medicalAccess(s,r):'')+
    head('发声与报道',tag(r.published?'已报道':'未报道'))+
    stats(['受影响',n(r.members)],['公开联署',n(r.voices)],['未联署',n(r.members-r.voices)])+
    meter(r.voices,r.members)+
    kv(['联署占比',pct(r.voices/r.members)],['人均影响评分',n(a.loss,2)],['报道条件','至少 '+n(min)+' 人联署且影响超过 28'])+
    head('当时的部门判断',tag(r.recognised+' / 100'))+
    kv(['经办人',offices[r.key].name+' · '+a.officer],['授权',ranks[a.rank]],['相关议席',r.representatives.length+' / '+a.seats],
      ['联署规模',score(coverage)],['议会代表',score(seatWeight)],['媒体报道',score(r.published?17:0)],['主管评估',score(officer)])+
    hint('联署分量随城市规模变化。主管评估受影响程度、任职能力和办事风格影响。合计四舍五入，最高记 100 分。')
}
const entryRow=(s,r,t)=>{
  const a=person(s,Math.abs(t[0])),info=circumstance(t)
  return row('go:testimony:'+r.id+':'+a.id,a.name,homeTitle(s,info.home)+' · 影响 '+n(info.loss,1),
    info.signed?'已联署':'未联署','person')
}
export function voicesPanel(s,u){
  const r=filing(s,u)
  if(!r?.reviewPath)return notFound()
  const tab=u.tab||'path'
  let body=tabs(tab,{path:'上报经过',map:'住区',signed:'联署人',quiet:'未联署'})
  if(tab==='path')body+=routePanel(s,r)
  else if(!r.roll)body+=hint('分户资料已归档。公开联署人和处理结果仍在原诉求记录中。')
  else if(tab==='map'){
    const all=homeGroups(r)
    body+=head('事发时的住所',tag(n(all.length)+' 组'))+
      hint('地图显示联署人数和受影响人数。绿色表示至少半数联署，棕色表示不足半数，蓝灰色表示没有联署。')+
      pages(all,u.page,12,b=>row('go:voiceHome:'+r.id+':'+b.home,homeTitle(s,b.home),n(b.total)+' 人受影响 · '+n(b.voices)+' 人联署',pct(b.voices/b.total),'residence'))
  }else{
    const members=r.roll.filter(t=>(t[0]>0)===(tab==='signed'))
    body+=head(tab==='signed'?'公开联署人':'受影响但未联署',tag(n(members.length)+' 人'))+
      pages(members,u.page,12,t=>entryRow(s,r,t),'本组没有居民。')
  }
  return ['谁在发声','people',body,actions(btn(go('community',r.id),'原诉求','people'),
    tab==='map'?btn('pollFrame','看全图','locate'):btn('go:admin::'+r.key,'部门授权','settings'))]
}
export function voiceHomePanel(s,u){
  const r=filing(s,u),b=homeGroups(r).find(b=>b.home===+u.tab)
  if(!b)return notFound()
  return [homeTitle(s,b.home),'residence',head(r.title,tag(stamp(r.at)))+
    stats(['受影响',n(b.total)],['已联署',n(b.voices)],['未联署',n(b.total-b.voices)])+
    meter(b.voices,b.total)+kv(['联署占比',pct(b.voices/b.total)],['人均影响',n(b.loss/b.total,1)])+
    head('当时住在这里的人')+pages(b.entries,u.page,15,t=>entryRow(s,r,t)),
    actions(btn('go:voices:'+r.id+':map','其他住区','people'),b.home&&btn(go('project',b.home),'查看地块','locate'))]
}
export function testimonyPanel(s,u){
  const r=filing(s,u),t=r?.roll?.find(t=>Math.abs(t[0])===+u.tab)
  if(!t)return notFound()
  const info=circumstance(t),a=person(s,info.id),f=household(s,info.family)
  const add=x=>'+'+n(x,2)
  return [a.name,'person',head(info.signed?'参加了联署':'未参加联署',tag(stamp(r.at)))+para(r.title)+
    kv(['当时的住所',homeTitle(s,info.home)],['当时的家庭',f.name],['受影响程度',n(info.loss,2)+' / 100'],
      ['社交联系',info.contacts+' 人'],['夜班 / 欠薪',(info.night?'有':'无')+' / '+(info.arrears?'有':'无')])+
    head('公开联署的可能性',tag(n(info.odds,2)+'%'))+meter(info.odds,100)+
    kv(['基础意愿','8'],['公共参与倾向',add(info.civic*.47)],['切身影响',add(info.loss*.4)],
       ['社交联系',add(info.contacts*1.2)],info.night&&['夜班不便','−14'],info.arrears&&['欠薪压力','−5'])+
    hint('各项按百分点计算，上限为 98%。实际选择还受个人当日意愿影响。未联署的居民也会计入受影响人数。')+
    row(go('person',a.id)+':social','个人档案','查看目前的政治倾向和公开参与','','person')+
    row('go:voiceHome:'+r.id+':'+info.home,'同住区的选择','按事发时的住处核对，之后搬家不会改动记录。','','residence'),
    actions(btn(go('community',r.id),'原诉求','people'),btn(go('family',info.family),'家庭档案','people'))]
}
