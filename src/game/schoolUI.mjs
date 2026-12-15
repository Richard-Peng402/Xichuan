import {stageName,stageOf,eligibleCampus,programsBySite,degrees,inCollege} from '../sim/education.mjs'
import {assessment,graduationRate,interruption,lesson,scheduled,seatIssue} from '../sim/school.mjs'
import {calendar,clock,day,dayStart,person,project,sum} from '../sim/common.mjs'
import {nameOf,n,pct,stamp,head,hint,list,row,btn,actions,go,stats,tag,kv,empty,pages,tabs,link,meter,field,select} from './ui.mjs'

const when=q=>q.arrived?clock(q.arrived)+' 到校':!q.school?seatIssue[q.issue]:q.failed||((q.done||q.planned===scheduled)?'未抵达':'待到校')
const issue=q=>!q.school||q.failed||q.travel||q.late||q.shut
const result=q=>!q.school?'无学位':q.failed?'未到校':q.shut?'停课 '+q.shut+' 分':q.late?'迟到 '+q.late+' 分':q.taught+' 分'
const ratio=t=>t.days?pct(t.taught/(t.days*scheduled)):'—'
function courseTime(s){
  const base=dayStart(s.now)
  if(calendar(base).work){
    if(s.now<base+510)return [base+510,'到上课']
    if(s.now<base+950)return [base+950,'到放学']
    if(s.now<base+1420)return [base+1420,'结算今日课时']
  }
  let next=base+day
  while(!calendar(next).work)next+=day
  return [next+510,'下次上课']
}
export function studentRow(s,a){
  if(a.degree)return degreeRow(s,a)
  const r=a.studies
  if(!r)return a.local&&a.age>=6&&a.age<18?row('go:schools','等待入学登记','工作日清晨分配学位','','school'):''
  const q=lesson(s,r.recent)
  const text=r.outcome?'毕业课时 · '+stamp(r.outcome.at):stamp(q.at)+' · '+when(q)
  return row(go('student',a.id),'学业档案',text,r.outcome?ratio(r.outcome):result(q),'school')
}
function pupil(s,a){
  const r=a.studies,o=r?.outcome
  const q=r&&lesson(s,r.recent)
  const school=q?.school?nameOf(s,q.school)+' · ':''
  return row(go(r?'student':'person',a.id),a.name+' · '+a.age+' 岁',o?stamp(o.at)+' · '+a.education:
    q?school+when(q):'尚未到分配日',o?ratio(o):q?result(q):'','person',!o&&q&&issue(q)?'negative':'')
}
export function schoolsPanel(s,u){
  const p=project(s,+u.id)
  if(u.tab==='programs')return campusPanel(s,u,p)
  if(p&&p.type!=='school')return ['学校','school',empty()]
  const tab=u.tab||'pupils'
  const settled=[],kids=[],affected=[]
  let arrived=0,registered=0,lost=0,unplaced=0
  for(const a of s.people){
    const r=a.studies
    if(r?.outcome&&(!p||r.lastSchool===p.id))settled.push(a)
    if(!a.local||!a.alive||a.age<6||a.age>=18||p&&(r?r.recent.school:a.school)!==p.id)continue
    kids.push(a)
    if(!r)continue
    const q=lesson(s,r.recent)
    registered++
    if(q.arrived)arrived++
    if(!q.school)unplaced++
    if(issue(q))affected.push(a)
    lost+=q.planned-q.taught
  }
  const [at,label]=courseTime(s)
  const schools=s.projects.filter(t=>t.status==='open'&&t.type==='school')
  const last=kids.find(a=>a.studies)?.studies.recent.at
  const room=t=>Object.hasOwn(degrees,t.campus)?0:t.bell?.capacity??t.capacity??0
  const capacity=p?room(p):sum(schools,room)
  const hasDate=last!==undefined
  let body=row('go:schools:'+(p?.id||'')+':programs','学段与升学','托幼、分级学校、职校与大学','','school')+head(p?p.name:'全市入学',hasDate?tag(stamp(last)):'')+
    stats([p?'分配到校':'学龄儿童',n(kids.length)],['已到校',n(arrived)],['未分配',n(unplaced),unplaced?'bad':''])+
    kv(['中小学学位上限',n(capacity)+' 个'],['已登记 / 待登记',n(registered)+' / '+n(kids.length-registered)],['已损失课时合计',n(lost)+' 人分钟'])+
    hint('最近一个登记日。08:20 点名，08:30 至 11:40、13:10 至 15:50 上课。23:40 结算。')
  if(p){
    const outages=interruption(p.bell,s.now)
    body+=link(go('project',p.id),'校舍、经费与临时停用','school')
    if(outages.length)body+=head('停课时段')+list(outages,t=>row('',t.reason,clock(t.start)+' 至 '+(t.ongoing?'现在':clock(t.end)),t.lost+' 分','time'))
    else if(p.bell&&s.now>=p.bell.at+510)body+=hint('该登记日尚无停课。')
  }else{
    body+=list(schools,t=>row(go('schools',t.id),t.name,'分配 '+n(t.enrolled||0)+' 人 · 核定 '+n(t.capacity||0)+' 席',t.on?'开门':'停用','school'),'尚无交付的学校。')+
      link('go:siting:school','比较学校选址','pin')
  }
  body+=tabs(tab,{pupils:'名册',lost:'缺课与迟到',alumni:'毕业'})+
    pages(tab==='lost'?affected:tab==='alumni'?settled.sort((a,b)=>b.studies.outcome.at-a.studies.outcome.at):kids,u.page,12,a=>pupil(s,a),
      tab==='lost'?'登记日暂无异常。':tab==='alumni'?'尚无在本市完成学龄阶段的学生。':'暂无学龄儿童。')
  return [p?'学位与到校记录':'入学与毕业','school',body,actions(p?btn('go:schools','全市学校','list'):btn('go:policy::social','教育经费','meeting'),btn('until:date:'+at,label,'fast','primary'))]
}
export function studentPanel(s,u){
  const a=person(s,+u.id),r=a?.studies
  if(a?.degree&&(!r||u.tab!=='secondary'))return degreePanel(s,a)
  if(!r)return ['学业档案','school',empty()]
  const q=lesson(s,r.recent),o=r.outcome
  const v=assessment(r,o?.at??q.at)
  const course=q.school?nameOf(s,q.school):seatIssue[q.issue]
  const inLog=q.trip&&a.journeys.some(t=>t.id===q.trip)
  const annual=r.years.slice().reverse()
  const body=head(a.name+' · '+a.age+' 岁',tag(a.education))+
    (a.degree?degreeRow(s,a):'')+
    row(go('person',a.id),'个人档案','自 '+stamp(r.since)+' 在本市登记','转学 '+r.transfers+' 次','person')+
    kv(['学段',o?(o.trade?'中职':'高中阶段已结束'):q.trade?'中职':stageName[stageOf(a)]],r.tradeMinutes&&['实训累计',n(r.tradeMinutes)+' 分钟'])+
    (r.promotions?.length?list(r.promotions,e=>row('',stamp(e.at)+' · 升入'+stageName[e.stage],'阶段课时完成率',pct(e.rate),'school')):'')+
    head(o?'毕业评定':'毕业进度',tag(ratio(v),v.pass?'good':'warm'))+
    meter(v.rate||0,1,v.pass?'':'warning')+
    kv(['近三年已结算',n(v.days)+' 天'],['实学 / 应学',n(v.taught)+' / '+n(v.days*scheduled)+' 分'],o&&['毕业 / 初始技能',stamp(o.at)+' · '+(o.trade?2:o.pass?1:0)+' 级'])+
    hint('满 18 岁时，取当年和前两年在本市登记的上课日。完成 '+pct(graduationRate)+' 课时可获高中学历、初始技能 1 级。中职实训再满 400 个整课日可获中职学历、技能 2 级。未达标以基础教育、技能 0 级求职。')+
    head('最近上课日',tag(stamp(q.at)))+
    row(q.school?go('schools',q.school):'go:schools',course,when(q),q.done?'已结算':'登记中','school')+
    stats(['实学',q.taught+' 分'],['应学',q.planned+' 分'],['全日',scheduled+' 分'])+
    (q.school?kv(['点名迟到',q.late+' 分'],['未到校损失',q.travel+' 分'],['校内停课',q.shut+' 分'],q.reason&&['起因',q.reason]):hint('未获学位的登记日计入应学课时。','warn'))+
    (inLog?link('journey:'+a.id+':'+q.trip,'查看这次上学路线','road'):'')+
    head('历年出勤')+list(annual,y=>row('',y.year+' 年 · '+y.days+' 天','无学位 '+y.unplaced+' 天 · 未到 '+y.absent+' 天 · 迟到 '+y.late+' 天',ratio(y),'time'),'首日还未结算。')+
    (annual.length?kv(['历年未到校损失',n(sum(annual,y=>y.travel))+' 分'],['历年在校停课',n(sum(annual,y=>y.shut))+' 分'],['历年缺少学位',n(sum(annual,y=>y.unplaced*scheduled))+' 分']):'')
  return ['学业档案','school',body,actions(btn(go('family',a.family),'家庭档案','people'),btn(o?'go:person:'+a.id+':work':'go:schools',o?'职业发展':'全市学校',o?'factory':'school','primary'))]
}

const degreeState={active:'在读',graduated:'毕业',left:'中止'}
function degreeRow(s,a){
  const d=a.degree,course=degrees[d.track]
  return row(go('student',a.id),a.name+' · '+course.name+degreeState[d.state],nameOf(s,d.school)+' · '+n(d.days)+' 个登记日',pct(Math.min(1,d.taught/(course.days*scheduled))),'school')
}
function degreePanel(s,a){
  const d=a.degree,c=degrees[d.track],q=lesson(s,d.recent)
  const body=head(a.name+' · '+c.name,tag(degreeState[d.state],inCollege(a)?'good':''))+
    row(go('person',a.id),'个人档案',d.previous+'入学 · 录取分 '+d.score,'技能 '+a.skill+' 级','person')+
    row('go:schools:'+d.school+':programs',nameOf(s,d.school),stamp(d.start)+' 入学',d.end?stamp(d.end)+' 结束':'学制 '+c.years+' 年','school')+
    head('学业进度',tag(n(d.taught)+' / '+n(c.days*scheduled)+' 分钟'))+meter(d.taught,c.days*scheduled)+
    kv(['已结算 / 实学率',n(d.days)+' 天 · '+ratio(d)],['未完成课时',n(d.lost)+' 分钟'],d.paused&&['学位中断',d.paused+' 个上课日'],d.reason&&['中止原因',d.reason])+
    hint(c.years+' 年期满且实学达到 '+c.days+' 个整课日、完成率至少 80% 才能毕业。毕业后技能至少 '+c.skill+' 级，'+(d.track==='university'?'高技能岗位':'生产技术岗位')+'面试加 4 分。')+
    head('最近上课日',tag(stamp(q.at)))+
    kv(['到校',when(q)],['实学 / 应学',q.taught+' / '+q.planned+' 分钟'],['通勤损失 / 校内停课',q.travel+' / '+q.shut+' 分钟'],q.reason&&['起因',q.reason])+
    (q.trip&&a.journeys.some(t=>t.id===q.trip)?link('journey:'+a.id+':'+q.trip,'查看这次上学路线','road'):'')+
    (a.studies?link('go:student:'+a.id+':secondary','查看中小学成绩','school'):'')
  return ['高等教育档案','school',body,actions(btn('go:schools::programs','学段与升学','school'),btn('go:person:'+a.id+':work','职业发展','factory','primary'))]
}
const currentProgram=p=>programsBySite[p.type][p.campus||'all']
const modeNotes={
  school:'小学面向 6 至 11 岁，初中 12 至 14 岁，高中或中职 15 至 17 岁。综合学园保留基础学段，晨间优先分出三分之一学位招收高职和大学生，剩余空位可回补基础学段。',
  care:'托育中心接收 0 至 2 岁，幼儿园接收 3 至 5 岁。不同年龄段的幼儿需由同一位家长接送，请为这些家庭保留托幼合设园。',
  venue:'书院、大学堂在公开课之外最多可提供 40 个全日制学位，实际招生仍受人员配备、经费和供电影响。'
}
function campusPanel(s,u,p){
  if(p&&!eligibleCampus(p))return ['校舍','school',empty('这处设施不能招生。')]
  const sites=s.projects.filter(q=>eligibleCampus(q)&&q.status==='open')
  const higher=[],counts=Object.fromEntries(Object.keys(stageName).map(k=>[k,{total:0,placed:0}]))
  for(const a of s.people){
    if(a.degree&&(!p||a.degree.school===p.id))higher.push(a)
    if(!a.alive||!a.local||a.age>=18)continue
    const school=a.age<6?a.care:a.school
    if(p&&school!==p.id)continue
    const row=counts[stageOf(a)]
    row.total++;if(school)row.placed++
  }
  const enrolled=higher.filter(inCollege)
  let body=''
  if(p){
    const options=programsBySite[p.type]
    body=head(p.name,tag(currentProgram(p)))+
      kv(['实际招生上限',n(p.capacity||0)+' 人'],['上次分配',n(p.enrolled||0)+' 人'],p.higherCapacity!=null&&['高教学位上限',p.higherCapacity+' 人'])+
      (p.status==='open'&&!p.purchase?
        field('招生方案',select('campusMode',p.nextCampus||p.campus||'all',options,'招生方案'))+
        actions(btn('setCampus:'+p.id,'调整学段','school','primary'),btn(go('project',p.id),'查看校舍','pin'))+
        (p.nextCampus?hint('下次晨间登记改为「'+options[p.nextCampus]+'」。','warn'):''):hint('校舍无法调整招生。'))+
      hint(modeNotes[p.type])
  }else{
    body=head('校舍与招生',tag(sites.length+' 处'))+
      list(sites,q=>row('go:schools:'+q.id+':programs',q.name,currentProgram(q)+(q.nextCampus?' → '+programsBySite[q.type][q.nextCampus]:''),
        q.on?n(q.enrolled||0)+' / '+n(q.capacity||0):'停用',q.type),'建设社区学校或托育园后，在这里设置学段。')+
      hint('点选校舍调整学段。只有一所学校时，综合学园能保留中小学并开设高职和大学课程。')
  }
  const totals=Object.entries(counts).filter(([,v])=>!p||v.total)
  if(totals.length)body+=head(p?'分配到本校':'各学段分配 / 需求')+kv(...totals.map(([k,v])=>[stageName[k],p?n(v.placed)+' 人':n(v.placed)+' / '+n(v.total)+' 人',v.total>v.placed?'bad':'']))
  if(p?.type!=='care'){
    body+=head('高职与大学',tag(enrolled.length+' 人在读'))+
      hint('18 至 24 岁可申请全日制升学，优先保留在读名额，再看出勤、技能与意愿。高中或职业学历可申请大学。学生暂停工作，毕业后重新求职。连续 20 个上课日无学位或家庭周转困难会中止学业。')+
      pages(higher,u.page,10,a=>degreeRow(s,a),'尚无全日制高职或大学生。')
  }
  return ['学段与升学','school',body,actions(btn(p?'go:schools::programs':'go:schools',p?'全市学段':'中小学名册','list'),btn('go:policy::social','教育经费','meeting'))]
}
