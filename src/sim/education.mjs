// Programmes reuse a delivered, staffed campus. Changing its remit never
// manufactures seats or credentials. The old single-school plan remains valid.
import {edition} from './editions.mjs'
import {day,dayStart,calendar,household,person,project,schedule,check,note,pushTail} from './common.mjs'
import {findRoute} from './network.mjs'
import {scheduled,lesson,registration,openRoll,assessment} from './school.mjs'

export const stageName={nursery:'托育',kinder:'幼儿园',primary:'小学',junior:'初中',senior:'高中'}
export const programsBySite={
  care:{all:'托幼合设',nursery:'托育中心',kinder:'幼儿园'},
  school:{all:'小学至高中',primary:'小学',junior:'初中',senior:'高中',trade:'中等职业学校',academy:'综合学园',vocational:'高等职业学校',university:'大学'},
  venue:{all:'公开课',vocational:'高等职业学校与公开课',university:'大学与公开课'}
}
export const degrees={
  vocational:{name:'高职',credential:'职业学校',years:2,days:400,skill:2},
  university:{name:'大学',credential:'大学',years:4,days:800,skill:3}
}
export const advanced=p=>p.campus==='academy'||Object.hasOwn(degrees,p.campus)
export const inCollege=a=>a.degree?.state==='active'
export const eligibleCampus=p=>p?.type==='school'||p?.type==='care'||p?.type==='venue'&&edition(p.edition)?.use==='college'
export const stageOf=a=>a.age<3?'nursery':a.age<6?'kinder':a.age<12?'primary':a.age<15?'junior':'senior'
export function accepts(p,stage){
  return !p.campus||p.campus==='all'||p.campus==='academy'||p.campus===stage||stage==='senior'&&p.campus==='trade'
}
export function setCampus(s,id,mode){
  const p=project(s,id)
  check(eligibleCampus(p)&&p.status==='open'&&!p.purchase,'请先选择已交付且未征收的校园')
  check(typeof mode==='string'&&Object.hasOwn(programsBySite[p.type],mode),'该校舍不支持这个学段')
  check((p.nextCampus??p.campus??'all')!==mode,'当前已经采用此招生方案')
  if((p.campus??'all')===mode)delete p.nextCampus
  else p.nextCampus=mode
  note(s,'教育',p.name+'将在下一次晨间登记时执行「'+programsBySite[p.type][mode]+'」。',0,{project:p.id})
  return p
}
export function prepareCampus(s,p){
  if(p.nextCampus){p.campus=p.nextCampus;delete p.nextCampus}
  if(advanced(p)){
    // A college landmark has 110 public lecture seats and 40 training
    // places in its 150-seat building. Staff and outages affect both uses.
    p.higherCapacity=p.type==='venue'?Math.floor(p.capacity*40/150):p.campus==='academy'?Math.floor(p.capacity/3):p.capacity
    if(p.type==='venue')openRoll(s,p)
  }else if(p.higherCapacity!==undefined){
    delete p.higherCapacity
    if(p.type==='venue')delete p.bell
  }
}
function history(a,at,text){pushTail(a.life,{at,text},28)}
function endStudy(s,a,reason){
  const d=a.degree
  d.state='left';d.end=s.now;d.reason=reason
  a.school=0;a.jobReason=''
  history(a,s.now,reason+'，中止'+degrees[d.track].name+'学业。')
}
export function exitCollege(s,a,reason){
  if(inCollege(a))endStudy(s,a,reason)
}
function admission(s,a,h){
  if(!a.alive||!a.local||a.age<18||a.age>24||a.degree||a.education==='大学'||a.regional||a.outsideUntil||a.trip||!h?.home||h.cash<0||h.debt>=15000)return null
  if(h.memberIds.some(id=>person(s,id).age<6))return null
  if(a.job&&(a.age>20||a.temper!=='进取'||h.cash<15000||!h.memberIds.some(id=>id!==a.id&&person(s,id).job)))return null
  const o=a.studies?.outcome,rate=o?o.taught/(o.days*scheduled):.80
  const high=['高中','职业学校','中职'].includes(a.education)
  const track=high&&rate>=.8?'university':'vocational'
  if(track==='vocational'&&a.education==='职业学校')return null
  return {a,h,track,score:Math.round(rate*1000)+Math.min(4,a.skill)*10+(a.temper==='进取'?12:0)}
}
function route(s,home,p,table){
  let dest=table.get(home.id)
  if(!dest)table.set(home.id,dest=new Map())
  if(!dest.has(p.id))dest.set(p.id,findRoute(s,home,p,'walk')?.minutes??Infinity)
  return dest.get(p.id)
}
function pickCampus(s,item,list,table){
  const {a,h,track}=item,home=project(s,h.home)
  if(!home)return null
  let best,low=Infinity
  for(const p of list){
    if(!p.on||p.enrolled>=p.higherCapacity)continue
    let course=track
    if(p.campus!==track&&p.campus!=='academy'){
      if(a.degree||p.campus!=='vocational'||a.education==='职业学校')continue
      course='vocational'
    }
    const walk=route(s,home,p,table)
    const score=walk+(course===track?0:51)-(a.degree?.school===p.id?51:0)
    if(walk<=50&&score<low){low=score;best={p,course}}
  }
  return best
}
export function* admissionRound(s,resign){
  const sites=s.projects.filter(p=>p.status==='open'&&advanced(p))
  if(!calendar(s.now).work||(!sites.length&&!s.hasDegrees))return
  const base=dayStart(s.now),pool=[],table=new Map()
  let batch=0
  for(const a of s.people){
    if(++batch%320===0)yield
    if(!a.local||!a.alive)continue
    const h=household(s,a.family)
    if(inCollege(a))pool.push({a,h,track:a.degree.track,score:2000-a.degree.start/(day*365000)})
    else if(sites.length){
      const item=admission(s,a,h)
      if(item)pool.push(item)
    }
  }
  pool.sort((a,b)=>b.score-a.score||a.a.id-b.a.id)
  for(const item of pool){
    if(++batch%100===0)yield
    const {a,h}=item
    if(a.degree&&(h.cash<0||h.debt>=15000)){
      endStudy(s,a,'家庭周转困难')
      continue
    }
    // Two employed siblings may both have met the income test before
    // offers were accepted. Keep a wage earner after the first resignation.
    if(!a.degree&&a.job&&!h.memberIds.some(id=>id!==a.id&&person(s,id).job))continue
    const seat=pickCampus(s,item,sites,table)
    if(!seat){
      if(!a.degree)continue
      const d=a.degree
      a.school=0
      d.paused++
      if(d.paused>=20)endStudy(s,a,'连续 20 个上课日没有可用学位')
      continue
    }
    const {p,course}=seat
    p.enrolled++
    if(!a.degree){
      if(a.job)resign(s,a,'决定全日制升学。')
      s.hasDegrees=true
      a.degree={state:'active',track:course,school:p.id,start:base,days:0,taught:0,lost:0,paused:0,previous:a.education,score:item.score}
      history(a,s.now,'进入'+p.name+'攻读'+degrees[course].name+'课程。')
    }
    const d=a.degree
    d.paused=0;d.school=p.id
    a.school=p.id;a.schedule=null;a.jobReason=degrees[course].name+'在读'
    d.recent={at:base,school:p.id,issue:''}
    schedule(s,base+445+a.id%20,'personDepart',{person:a.id,purpose:'school',to:p.id,deadline:base+registration},5)
  }
}
function completed(d,at){
  const course=degrees[d.track]
  return at-d.start>=course.years*365*day&&d.taught>=course.days*scheduled&&d.taught*5>=d.days*scheduled*4
}
export function settleDegree(s,a){
  const d=a.degree,v=d?.recent
  if(!inCollege(a)||!v||v.at!==dayStart(s.now)||v.done)return
  const r=lesson(s,v)
  if(r.planned!==scheduled)return
  d.days++;d.taught+=r.taught;d.lost+=scheduled-r.taught
  d.recent={...r,done:true}
  if(!completed(d,s.now))return
  d.state='graduated';d.end=s.now
  const spec=degrees[d.track]
  a.education=spec.credential;a.skill=Math.max(spec.skill,a.skill);a.jobReason='';a.school=0
  history(a,s.now,spec.name+'毕业，取得'+a.education+'学历，技能 '+a.skill+' 级。')
  note(s,'教育',a.name+'从'+project(s,d.school).name+'毕业，开始求职。',0,{person:a.id,project:d.school})
}
export function promotion(s,a){
  const r=a.studies
  if(!r||![12,15].includes(a.age))return
  // Older cities replay their original school history until a player
  // activates the expanded city or explicitly changes a campus programme.
  if(!s.council.expanded&&!s.projects.some(p=>p.campus))return
  const result=assessment(r,s.now)
  if(!result.days)return
  const name=stageName[stageOf(a)]
  const msg='升入'+name+'，前一阶段近三年课时完成 '+Math.round(result.rate*100)+'%。'+(result.pass?'':'需补习。')
  history(a,s.now,msg)
  const rows=r.promotions??=[]
  rows.push({stage:stageOf(a),at:s.now,rate:result.rate})
}
export function verifyEducation(s){
  const valid=n=>Number.isSafeInteger(n)&&n>=0
  for(const p of s.projects){
    if(p.campus!==undefined||p.nextCampus!==undefined){
      check(eligibleCampus(p)&&[p.campus,p.nextCampus].every(m=>m===undefined||typeof m==='string'&&Object.hasOwn(programsBySite[p.type],m)),'校舍学段异常')
    }
    if(p.higherCapacity!==undefined)check(advanced(p)&&valid(p.higherCapacity)&&p.higherCapacity<=p.capacity,'高教学位异常')
  }
  for(const a of s.people){
    if(a.studies?.promotions)check(a.studies.promotions.length<=2&&a.studies.promotions.every(r=>
      ['junior','senior'].includes(r.stage)&&valid(r.at)&&r.at<=s.now&&r.rate>=0&&r.rate<=1),'升学记录异常')
    const d=a.degree
    if(!d)continue
    const v=d.recent,school=project(s,d.school)
    check(s.hasDegrees===true&&a.age>=18&&['active','left','graduated'].includes(d.state)&&Object.hasOwn(degrees,d.track)&&
      eligibleCampus(school)&&school.type!=='care'&&v?.school===d.school&&valid(d.start)&&d.start%day===0&&v.at>=d.start&&v.at<=s.now&&
      valid(v.at)&&v.at%day===0&&calendar(v.at).work&&valid(d.paused)&&d.paused<=20&&valid(d.score)&&valid(d.taught)&&valid(d.days)&&
      valid(d.lost)&&d.lost+d.taught===d.days*scheduled&&d.days<=1+(v.at-d.start)/day&&
      (d.state==='active'?a.local&&a.alive&&!a.job&&!a.regional&&!d.end:valid(d.end)&&d.end>=v.at&&d.end<=s.now),'高等教育学籍异常')
    check((v.trip===undefined||valid(v.trip)&&v.trip<=s.traffic.counter)&&
      (v.arrived===undefined||valid(v.arrived)&&v.arrived>=v.at&&v.arrived<=s.now&&v.trip&&!v.failed)&&
      (!v.failed||typeof v.failed==='string'&&v.trip),'高等教育行程异常')
    if(v.done)check(v.done===true&&v.planned===scheduled&&[v.taught,v.travel,v.shut].every(valid)&&v.taught+v.travel+v.shut===scheduled&&d.days>0,'高等教育课时异常')
    if(d.state==='graduated')check(completed(d,d.end)&&a.education===degrees[d.track].credential&&a.skill>=degrees[d.track].skill,'高等教育学历异常')
    else check(a.education===d.previous,'原学历不符')
  }
}
