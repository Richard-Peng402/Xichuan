import {day,dayIndex,check,clamp,note,project,pushTail,sum,avg} from './common.mjs'
import {allOffices,parties} from './defs.mjs'
import {agencyOf} from './envelopes.mjs'
import {available,publicDeficit} from './finance.mjs'

// Reporting reacts to the same outcomes that households experience. Publishing
// changes issue salience, never the votes themselves or a council quorum.
const issues={
  education:['family','适龄居民没有学位','人'],health:['family','居民未分配门诊','户'],
  housing:['family','家庭等待安置','户'],transport:['green','出行迟到或受阻','人次 / 日'],
  economy:['industry','正在求职','人'],environment:['green','空气质量偏低区居民','人'],
  treasury:['fiscal','到期未付款项','元'],utilities:['green','断水或断电的已交付设施','处']
}
export function cityConcerns(s){
  const result=[]
  const add=(key,count,base)=>{
    const [axis,title,unit]=issues[key]
    count=Math.round(count)
    if(count>0)result.push({key,axis,title,count,unit,heat:clamp(Math.round(count*140/Math.max(1,base)),1,100)})
  }
  let students=0,miss=0,families=0,noClinic=0
  for(const a of s.people)if(a.local&&a.alive&&a.age>=6&&a.age<18){students++;if(!a.school)miss++}
  for(const h of s.families)if(h.local){families++;if(!h.clinic)noClinic++}
  const days=s.history.slice(-7)
  add('education',miss,students)
  add('health',noClinic,families)
  add('housing',s.unhoused.length,families*.2)
  add('transport',avg(days,q=>q.late+q.stranded,0),avg(days,q=>q.trips,0)*.25)
  add('economy',s.stats.jobseekers,s.population*.2)
  add('environment',s.services.readings?.at(-1)?.exposed||0,s.population*.3)
  add('treasury',publicDeficit(s),Math.max(10000,available(s).cash))
  add('utilities',sum(s.projects,p=>p.status==='open'&&!p.points&&(p.water&&!p.watered||p.kw&&!p.powered)?1:0),s.projects.length*.2)
  return result.sort((a,b)=>b.heat-a.heat)
}
export function reportDebate(s,initial=false){
  const c=s.council
  if(!c.expanded||!s.population||!initial&&dayIndex(s.now)%7!==0)return
  const recent=c.press.at(-1)
  if(recent&&s.now-recent.at<6*day)return
  const options=cityConcerns(s)
  if(!options.length)return
  const title=options.find(o=>o.key!==recent?.key&&o.heat>=options[0].heat*.6)||options[0]
  const source=title.axis==='industry'||title.axis==='fiscal'?'栖川财经':title.axis==='green'?'河岸观察':'街坊周刊'
  const increase=Math.min(100-c.pressure[title.axis],Math.ceil(title.heat/16))
  c.pressure[title.axis]+=increase
  const link=s.motions.findLast(m=>m.status==='queued'&&officeFor(s,m)===title.key)
  const line={...title,source,at:s.now,increase,motion:link?.id||0}
  pushTail(c.press,line,52)
  pushTail(c.issues,{at:s.now,axis:title.axis,source:source+' · '+title.title,amount:increase},80)
  if(title.heat>=60)note(s,'舆论',source+'关注'+title.title+'问题，涉及 '+title.count+title.unit+'。',0,link?{motion:link.id}:{})
}
const sponsors={education:'education',safety:'police',health:'health',clinicRule:'health',maintenance:'utilities',scrubber:'environment',
  businessTax:'economy',incomeTax:'treasury',propertyTax:'housing',rentIndex:'housing',housingGrant:'housing',careClose:'welfare',careFee:'welfare'}
function officeFor(s,m){
  const d=m.data
  if(m.department)return m.department
  if(d.response==='fire')return 'fire'
  if(d.response==='hospital')return 'health'
  if(m.type==='annual')return 'treasury'
  if(m.type==='relief')return 'economy'
  if(m.type==='policy'||m.type==='budget')return sponsors[d.key]||'transport'
  const p=d.spec||project(s,d.project)
  return p?agencyOf(p):null
}
export function consultation(s,m){
  const c=s.council
  if(!c.expanded||c.interim||!['annual','policy','budget','capital','relief','upgrade','appropriation','repair','acquire'].includes(m.type))return
  const key=officeFor(s,m)
  if(!key)return
  const d=m.data,prior=c.press.findLast(p=>p.key===key&&s.now-p.at<28*day)
  const cost=d.amount??d.publicCost??0
  const short=s.funds.crisis||publicDeficit(s)>0||cost>available(s).cash*.6
  const cut=d.key&&d.value<s.policy[d.key]
  const expense=cost>0||['safety','education','health','maintenance','housingGrant'].includes(d.key)&&!cut
  const lead=c.departments[key],head=lead?.candidates[lead.current]
  const co=key==='treasury'?'welfare':key==='economy'?'environment':key==='environment'?'economy':'treasury'
  const partner=c.departments[co],officer=partner?.candidates[partner.current]
  const leadVote=head?(head.stance==='审慎'&&expense&&short?-2:head.stance==='进取'?3:2):0
  const opposing=co==='treasury'?expense&&(short||officer?.stance==='审慎'):co==='economy'?!cut:co==='environment'?d.key==='businessTax'&&cut:
    d.envelope&&['welfare','education','health'].some(k=>d.envelope.lines[k]<d.envelope.need[k])
  const partnerVote=officer?(opposing?-4:officer.stance==='进取'?2:1):0
  const publicSide=prior?(cut&&expense===false&&['health','safety','education','maintenance','housingGrant'].includes(d.key)?-1:1)*Math.ceil(prior.heat/25):0
  const weights=parties.map(({axis})=>{
    const relates=co==='treasury'?'fiscal':co==='welfare'?'family':co==='environment'?'green':'industry'
    return Math.round(leadVote*(head?.ability||0)/100+partnerVote*(axis===relates?1:.45)+publicSide*(axis===prior?.axis?1:.3))
  })
  return {key,co,chief:head?.name||'',partner:officer?.name||'',leadVote,partnerVote,publicSide,article:prior?.source||'',weights}
}
export function verifyDebate(s){
  const c=s.council
  if(!c.expanded)return
  check(Array.isArray(c.press)&&c.press.length<=52&&c.press.every(r=>Object.hasOwn(issues,r.key)&&r.title===issues[r.key][1]&&r.count>0&&r.at<=s.now&&r.heat>=1&&r.heat<=100),'舆论记录无效')
  for(const key of Object.keys(allOffices)){
    const d=c.departments[key]
    check(d&&Number.isInteger(d.rank)&&d.rank>=0&&d.rank<=2&&d.candidates?.length===3&&Number.isInteger(d.current)&&d.current>=-1&&d.current<3&&Array.isArray(d.docket)&&Array.isArray(d.actions),'行政部门记录无效')
  }
  for(const m of s.motions)if(m.consulted){
    const r=m.consulted
    check(Object.hasOwn(allOffices,r.key)&&Object.hasOwn(allOffices,r.co)&&r.weights?.length===4&&r.weights.every(n=>Number.isInteger(n)&&Math.abs(n)<=12),'会签记录无效')
  }
}
