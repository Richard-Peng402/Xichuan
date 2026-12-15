import {person,firm,sum} from '../sim/common.mjs'
import {applicationLimit} from '../sim/hiring.mjs'
import {n,stamp,exact,head,hint,list,row,btn,actions,go,stats,tag,kv,empty,pages,tabs} from './ui.mjs'

const label=q=>q.shift==='night'?'夜班':'日班'
const total=h=>(h?.day?.applied||0)+(h?.night?.applied||0)
const result=r=>r.hired?'获录用':'均未录用'
const latest=(s,r)=>r.hired?firm(s,r.applications.at(-1).firm).name:result(r)
export function hiringRow(s,a){
  const r=a.search
  return r?row(go('hiring',a.id),'上次求职 · '+r.applications.length+' 份申请',stamp(r.at),latest(s,r),'factory'):''
}
export function recruitRow(f){
  const r=f.lastHiring
  return r?row(go('recruit',f.id),'最近收到的申请',stamp(r.at)+' · '+n(total(r))+' 份申请','录用 '+n(r.signed)+' 人','people'):
    f.hires?.open?row(go('recruit',f.id),'待招岗位',stamp(f.hires.at),'空缺 '+n(f.hires.open),'people'):''
}
function verdict(r,q,won){
  if(won)return q.rank===q.cutoff?'达到录用线':'高于录用线 '+n(q.rank-q.cutoff)+' 分'
  if(q.rank<q.cutoff)return '差 '+n(q.cutoff-q.rank)+' 分'
  if(q.cutDays>r.days)return '同分，少 '+n(q.cutDays-r.days)+' 天经验'
  return '同分同工龄，名额已满'
}
function application(s,r,q,i){
  const f=firm(s,q.firm),won=r.hired&&i===r.applications.length-1
  const withScores=q.takeHome!==undefined
  const competition=q.applied?label(q)+' · '+n(q.applied)+' 份申请争取 '+n(q.offered)+' 席':label(q)
  return head('第 '+(i+1)+' 志愿',tag((won?'录用 · ':'落选 · ')+verdict(r,q,won),won?'good':'warm'))+
    row('go:firm:'+f.id+':staff',f.name,competition,exact(q.wage)+' / 月','factory')+
    stats(['本人意愿',n(q.score)],['企业评分',n(q.rank)+' 分',won?'good':''],['最低录用',n(q.cutoff)+' 分'])+
    kv(withScores&&['预计税后 / 通勤负担',exact(q.takeHome)+' / '+n(q.takeHome+q.preference-q.score)+' 分'],
      q.preference&&['班次与行业偏好',(q.preference>0?'+':'')+n(q.preference)+' 分'],
      ['预计去程 / 返程',n(q.minutes)+' / '+n(q.back)+' 分钟'],
      ['技能匹配 / 经验',q.skill+' / '+q.experience+' 分'],
      ['守时 / 路程',q.punctuality+' / '+q.routeFit+' 分'])
}
export function hiringPanel(s,u){
  const a=person(s,+u.id),r=a?.search
  if(!r)return ['求职记录','factory',empty('尚未提交本地申请。')]
  const slots=r.applications
  return [a.name+'的求职记录','people',
    head(stamp(r.at),tag(n(slots.length)+' 份申请'))+
    row('go:person:'+a.id+':work',a.name,'当时技能 '+r.level+' 级 · 已出勤 '+n(r.days)+' 天',latest(s,r),'people')+
    slots.map((q,i)=>application(s,r,q,i)).join('')+
    hint('意愿分按预计税后收入加偏好、减去票价和时间负担计算。每人按意愿顺序最多申请 '+applicationLimit+' 个班次。')+
    hint('企业把技能、经验、守时和路程四项分数相加，按名额排出录用线。同分先看出勤天数，再按居民编号排序。这里保留求职当天的条件。'),
    actions(btn('go:person:'+a.id+':work','职业履历','people'),btn('go:labour','全城招聘','factory'))]
}
function sample(s,r,rows,title){
  if(!rows?.length)return ''
  return head(title,tag('列出 '+rows.length+' 份'))+
    list(rows,q=>{
      const a=person(s,q.person),same=a.search?.at===r.at
      return row(same?go('hiring',a.id):'go:person:'+a.id+':work',a.name,
        label(q)+' · 第 '+q.index+' 志愿'+(same?'':' · 已有新履历'),q.rank+' 分','people')
    })
}
export function recruitPanel(s,u){
  const f=firm(s,+u.id),h=f?.hires,last=f?.lastHiring
  if(!(h||last))return ['岗位招聘','factory',empty('尚无招聘记录。')]
  const both=h&&last&&last.at!==h.at
  const r=both&&u.tab==='now'?h:last||h
  return [f.name+'招聘','factory',
    (both?tabs(u.tab||'latest',{latest:'最近收到申请',now:'本轮岗位'}):'')+
    head(stamp(r.at),tag(n(r.open)+' 个空缺'))+
    stats(['申请',n(total(r))+' 份'],['录用',n(r.signed)+' 人','good'],['未录用',n(total(r)-r.signed)+' 份'])+
    (r.open?['day','night'].map(shift=>{
      const q=r[shift]
      return q?head(label({shift}),tag('录用 '+q.signed+' 人'))+
        kv(['空缺 / 申请',q.offered+' / '+q.applied],['最低录用',q.signed?q.cutoff+' 分':'无人申请']):''
    }).join(''):empty('这一轮没有发布空缺。'))+
    sample(s,r,r.selected,'获录用')+sample(s,r,r.rejected,'未录用')+
    hint('日班、夜班分别按申请计数。同一人可先后申请不同班次，最终只签一份合同。每类最多展示六份申请。'),
    actions(btn('go:firm:'+f.id+':staff','查看员工','people'),btn('go:labour','全城招聘','factory'))]
}
export function labourPanel(s,u){
  const arr=s.firms.filter(f=>f.hires)
  const tab=u.tab||'firms'
  let body=stats(['本轮空缺',n(sum(arr,f=>f.hires.open))],['申请',n(sum(arr,f=>f.applied))+' 份'],['录用',n(sum(arr,f=>f.hires.signed))+' 人'])+
    tabs(tab,{firms:'招聘单位',again:'多次申请',none:'未录用'})
  if(tab==='firms'){
    const employers=arr.filter(f=>f.hires.open||f.lastHiring)
    employers.sort((a,b)=>(b.lastHiring?.at||0)-(a.lastHiring?.at||0)||b.applied-a.applied||a.id-b.id)
    body+=hint('按最近收到申请的日期排列。进入单位可核对当时的岗位数和录用线。')+
      pages(employers,u.page,18,f=>row(go('recruit',f.id),f.name,
        f.lastHiring?stamp(f.lastHiring.at)+' · '+total(f.lastHiring)+' 份申请':'本轮尚无申请',
        f.lastHiring?'录用 '+f.lastHiring.signed+' 人':f.hires.open+' 个空缺','factory'),'还没有单位发布空缺。')
  }else{
    const applicants=s.people.filter(a=>a.local&&a.search&&(tab==='again'?a.search.applications.length>1:!a.search.hired))
    applicants.sort((a,b)=>b.search.at-a.search.at||b.search.applications.length-a.search.applications.length||a.id-b.id)
    body+=hint('按本地居民最近一次求职记录排列。应聘落选后，居民仍可能保留原职或接受跨城日班。')+
      pages(applicants,u.page,18,a=>row(go('hiring',a.id),a.name,stamp(a.search.at)+' · '+a.search.applications.length+' 份申请',latest(s,a.search),'people'),'没有符合条件的求职记录。')
  }
  return ['本地招聘','factory',body]
}
