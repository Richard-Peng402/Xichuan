import {clinicRules,clinicReason,projectClinics} from '../sim/clinics.mjs'
import {dayStart,day,project,household} from '../sim/common.mjs'
import {installed} from '../sim/upgrades.mjs'
import {nameOf,n,stamp,head,hint,para,list,row,btn,actions,go,stats,tag,kv,empty,pages,tabs,link,meter} from './ui.mjs'

const methods=['original','need','waiting']
const guides=[
  '按家庭登记先后安排。较早登记的家庭更容易持续使用原诊所，新住户可能长时间轮候。',
  '优先照顾有成员健康值低于 48 的家庭，其次是低于 65 的家庭。同组先保留已分到名额的家庭，再按轮候天数排序。',
  '连续等待天数多的家庭靠前。有名额后等待天数归零。下个月可能要换诊所，或重新等待。'
]
const names=['重点','次优先','一般']
const latest=s=>s.motions.findLast(m=>m.clinics)
const status=m=>({queued:'待表决',passed:m.clinics.actual?'已登记':'待登记',denied:'未通过',expired:'已失效'})[m.status]||'已结案'
const previewCache=new WeakMap()
function preview(s,mode){
  const prev=previewCache.get(s)
  if(prev?.now===s.now&&prev.revision===s.revision&&prev.q.mode===mode)return prev.q
  const q=projectClinics(s,mode)
  previewCache.set(s,{q,now:s.now,revision:s.revision})
  return q
}
const access=(s,h)=>!h.local?'不再单独在本市居住':!h.home?'暂无住所':!h.clinic?'暂无门诊':nameOf(s,h.clinic)
const familyLink=(s,id,detail)=>{
  const h=household(s,id)
  return row(go('clinicFamily',id),h.name,detail||access(s,h),'查登记','people')
}
export function clinicLine(s,f){
  if(f&&!f.medical)return ''
  if(f){
    const r=f.medical
    return row(go('clinicFamily',f.id),'门诊登记记录',stamp(r.at)+' · '+clinicRules[r.mode],
      r.clinic?'第 '+n(r.rank)+' 户':'等候 '+n(r.wait)+' 天','clinic')
  }
  const d=s.services.clinics
  return row('go:clinics','门诊名额与轮候',clinicRules[s.policy.clinicRule??0]+'，比较不同规则对家庭的影响',d?n(d.families-d.assigned)+' 户等待':'查看','clinic')
}
function overview(q){
  return stats(['获得名额',n(q.gained.length)+' 户'],['失去名额',n(q.lost.length)+' 户'],['服务人数',n(q.served)])+
    kv(['获得服务的家庭',n(q.assigned)+' / '+n(q.families)],['重点家庭总数',n(q.urgent)+' 户'],
      ['重点家庭覆盖',n(q.nowUrgent)+' 户 → '+n(q.nextUrgent)+' 户'],q.moved&&['更换诊所',n(q.moved)+' 户'])
}
export function clinicMotionLine(m){
  const z=m.clinics,d=z.actual||z.proposal
  return row('go:clinicResult:'+m.id,z.actual?'首日登记结果':'门诊名额测算',
    n(d.gained.length)+' 户获得名额，'+n(d.lost.length)+' 户失去名额',status(m),'clinic')
}
function reviewLinks(q,id,prefix='preview'){
  return actions(q.gained.length&&btn('go:clinicChanges:'+id+':'+prefix+'Gain','获得名额','people'),
    q.lost.length&&btn('go:clinicChanges:'+id+':'+prefix+'Loss','失去名额','people'))
}
export function clinicsPanel(s,u){
  const d=s.services.clinics,current=s.policy.clinicRule??0
  const tab=u.tab||'today',mode=methods.indexOf(tab)
  const m=latest(s)
  let body=tabs(tab,{today:'今天',original:'按登记',need:'按需求',waiting:'按轮候'})
  const main=btn('go:siting:clinic','增设选址','pin')
  if(mode<0){
    body+=head('本轮登记',tag(d?clinicRules[d.mode]:'等待登记'))+
      (d?stats(['登记家庭',n(d.families)],['已分配',n(d.assigned)],['待分配',n(d.families-d.assigned)])+
        meter(d.served,d.people)+kv(['服务人数',n(d.served)+' / '+n(d.people)],['重点家庭',n(d.nextUrgent)+' / '+n(d.urgent)+' 户'],
          ['最近登记',stamp(d.at,true)]):empty('有住户迁入后，每天清晨登记。'))+
      (m?clinicMotionLine(m):'')+
      hint('一户必须在同一所诊所安排名额。按路网时耗选择 50 分钟内有空位的最近诊所。重点家庭有成员健康值低于 48。')+
      head('服务人数与可用名额')+
      list(s.projects.filter(p=>p.type==='clinic'&&p.status==='open'),p=>row(go('project',p.id),p.name,
        (p.on?'运行中':'暂停服务')+' · 设计 '+installed(p)+' 人',n(p.enrolled||0)+' / '+n(p.capacity||0),'clinic'),'还没有交付的诊所。')
    const queue=s.families.filter(h=>h.local&&h.medical?.wait&&h.home===h.medical.home)
      .sort((a,b)=>b.medical.wait-a.medical.wait||a.id-b.id)
    body+=head('连续轮候',tag(n(queue.length)+' 户'))+
      pages(queue,u.page,12,h=>familyLink(s,h.id,n(h.medical.wait)+' 天 · '+clinicReason[h.medical.reason]),'没有需要轮候的家庭。')
    return ['门诊名额','clinic',body,actions(main,btn('tab:need','比较办法','branch','primary'))]
  }
  body+=head(clinicRules[mode],tag(current===mode?'现行办法':'试算'))+para(guides[mode])
  const q=preview(s,mode)
  body+=(q.families?overview(q)+reviewLinks(q,'rule'+mode):empty('目前没有已入住的家庭。'))+
    hint('按目前名额和住户试算。新规通过后的首个清晨按新次序登记，之后每月一日复核。月中新住户排在已有住户之后。')+
    hint('排序相同的家庭按登记先后安排。增设设施、停用、职员变动、财政和家庭搬迁都会影响实际结果。')
  if(m)body+=clinicMotionLine(m)
  const pending=m?.status==='queued'||m?.status==='passed'&&!m.clinics.actual
  const offer=pending?btn(go('motion',m.id),'查看议案','vote'):current!==mode&&q.families?btn('clinicBill:'+mode,'提请表决','vote','primary'):null
  return ['门诊名额','clinic',body,actions(main,offer)]
}
export function clinicResultPanel(s,u){
  const m=s.motions[+u.id-1],r=m?.clinics
  if(!r)return ['门诊登记','clinic',empty()]
  const actual=r.actual
  const tab=u.tab||(actual?'actual':'proposal')
  const done=actual&&tab==='actual',q=done?actual:r.proposal
  let body=(actual?tabs(tab,{actual:'执行首日',proposal:'提案测算'}):'')+
    head(m.title,tag(status(m)))+kv(['原办法',clinicRules[r.before]],[done?'核对时间':'测算时间',stamp(q.at,true)])+
    overview(q)+reviewLinks(q,'m'+m.id,done?'actual':'proposal')
  if(done)body+=hint('首日名册会保留。原测算有 '+r.proposal.gained.length+' 户获得名额，'+r.proposal.lost.length+' 户失去名额。之后的登记可在门诊页查看。')
  else if(m.status==='denied')body+=hint('此案未获通过，没有按提案更改次序。')
  else body+=hint('提案当天根据可用名额与家庭情况测算。若议案通过，实际分配从下一个登记日开始。')
  let next=null
  if(!actual&&m.status==='passed'){
    const t=dayStart(s.now)+320
    const wake=t<=s.now?t+day:t
    next=btn('until:date:'+wake,'到首次登记','fast','primary')
  }
  return ['门诊登记','clinic',body,actions(btn(go('motion',m.id),'查表决','vote'),next||btn('go:clinics','当前名册','clinic'))]
}
export function clinicChangesPanel(s,u){
  const tab=u.tab||'proposalGain',kind=tab.replace(/(Gain|Loss)$/,'')
  const m=u.id[0]==='m'?s.motions[Number(u.id.slice(1))-1]:null
  const q=m?m.clinics?.[kind]:preview(s,Number(u.id.slice(4)))
  if(!q)return ['分配变化','clinic',empty()]
  const loss=tab.endsWith('Loss'),arr=loss?q.lost:q.gained
  const body=tabs(tab,{[kind+'Gain']:'获得名额',[kind+'Loss']:'失去名额'})+
    head(clinicRules[q.mode],tag(n(arr.length)+' 户'))+
    hint(stamp(q.at,true)+' · '+(kind==='actual'?'首日实录':'方案测算')+'。下方每户显示最新服务状态。')+
    pages(arr,u.page,15,id=>familyLink(s,id),'本栏没有家庭。')
  return ['分配变化','clinic',body,actions(btn('back','返回','back'),btn('go:clinics','全市登记','clinic'))]
}
export function clinicFamilyPanel(s,u){
  const h=household(s,+u.id),r=h?.medical
  if(!h)return ['门诊登记','clinic',empty()]
  const now=r&&h.local&&h.home===r.home&&h.clinic===r.clinic
  const body=head(h.name,tag(now?'最近登记':'历史记录'))+
    (!r?empty('该家庭尚未登记。'):kv(['登记日',stamp(r.at,true)],['当时的住所',nameOf(s,r.home)],['全户人数',n(r.count)],
      ['结果',clinicReason[r.reason]],r.clinic&&['路网时耗',n(r.minutes)+' 分钟'],r.wait&&['连续轮候',n(r.wait)+' 天'])+
      (r.clinic?row(go('project',r.clinic),nameOf(s,r.clinic),project(s,r.clinic)?.on?'正在运营':'目前停用','查设施','clinic'):'')+
      head(clinicRules[r.mode],tag('第 '+n(r.rank)+' 户'))+
      kv(['排序日',stamp(r.orderAt)],['排序时分组',names[r.group]],['排序前连续等待',n(r.priorWait)+' 天'],['登记时最低健康值',n(r.lowest,2)])+
      hint(guides[r.mode])+
      hint('一家人合并申请。排位靠前也可能因路程过长或剩余名额容纳不了全户而继续轮候。'))
  return ['家庭门诊','clinic',body,actions(btn(go('family',h.id),'家庭档案','people'),btn('go:clinics','门诊名额','clinic','primary'))]
}
