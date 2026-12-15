import {serviceFactor} from './envelopes.mjs'
import {registerClinics} from './clinics.mjs'
import {pensionsMonth,retire,verifyPensions} from './pension.mjs'
import {stageOf,accepts,prepareCampus,promotion,admissionRound,settleDegree,exitCollege,inCollege} from './education.mjs'
import {openRoll,registration,rollCall,registerArrival,closeRoll,graduate,updateRoll,verifySchools} from './school.mjs'
import {exitDecision,exitReason,settleReview,departure,verifyReview} from './residency.mjs'
import {matchChunks,interview,verifyHiring} from './hiring.mjs'
import {endOutsideJob,planOutboundChunks,reachCoach,vacantOutside,quoteOutside} from './outbound.mjs'
import {openTills,buyBasket} from './retail.mjs'
import {dailyExposure,liveability} from './environment.mjs'
import {workHours,joinCharter} from './shifts.mjs'
import {deliberate,independentHome,censusMonth,housingSurvey} from './householdChoices.mjs'
import {receiveWage} from './invoices.mjs'
import {installed} from './upgrades.mjs'
import {outingResult} from './society.mjs'
import {ambition} from './lifePlans.mjs'
import {familyCredit} from './creditCycle.mjs'
import {familyEntry,assignUnit,vacate,housingMonth,rentDay,ensureHousing,titleAt} from './housing.mjs'
import {limit,catalog,backgrounds} from './defs.mjs'
import {day,dayIndex,dayStart,calendar,toMinute,project,person,household,firm,alive,open,clamp,sum,avg,number,check,money,note,choose,random,chance,mixSeed,pushTail,schedule,drain} from './common.mjs'
import {humanName,raise} from './council.mjs'
import {revenue,operatingPayment,addClaim} from './finance.mjs'
import {serviceable,findRoute,connected} from './network.mjs'
import {effectiveShare} from './projects.mjs'
import {chooseTrip,startTrip,commuteSurvey} from './traffic.mjs'
import {capacities,employed,worksToday} from './economy.mjs'

export const local=a=>a?.alive&&a.local
export const workingAge=a=>local(a)&&a.age>=18&&a.age<65
export const room=(s,count)=>Number.isInteger(count)&&count>0&&s.population+s.expected+count<=limit
export const rentAt=(s,p,t=null)=>Math.round((catalog[p.type]?.rent||0)*(1+((p.skin||0)%3)*.06)*
  (1+.11*p.households.length/Math.max(1,p.units))*((t?.share??p.housing?.units.find(v=>!v.resident)?.share??p.finance?.share??1)===1?s.policy.rentIndex/100:(.76+.26*s.market.heat)*(.6+.4*(s.market.credit?.houses??1))))
export function remember(s,a,text){
  pushTail(a.life,{at:s.now,text},28)
}
function discuss(s,h,text){
  pushTail(h.discussion,{at:s.now,text},26)
}
function applicant(s,i,age,extra={}){
  const seed=mixSeed(s.seed+i*721+(1+s.seq)*227)
  const color=[0,1,2,3].map(j=>Math.round(24+chance(seed+29*j)*46))
  const child=age<18
  return {name:humanName(seed),age,birthday:1+Math.floor(chance(seed+6)*365),alive:true,local:false,job:null,trip:0,
    location:0,skill:child?0:Math.floor(chance(seed+7)*3),learning:0,education:age<6?'学龄前':age<18?'在学':choose(s,['中学','职业学校','大学']),
    car:age>=18&&chance(seed+8)>.65,prefer:choose(s,['walk','bus','bus','car']),value:choose(s,[.3,.48,.74,1.05]),
    civic:Math.round(chance(seed+29)*100)/100,lean:color,temper:choose(s,['稳健','进取','顾家','独立']),
    health:Math.round(72+chance(seed+1)*25),happiness:64,life:[],journeys:[],contacts:[],parentIds:[],partner:0,children:[],
    availableAt:0,workDays:0,lateDays:0,sickDays:0,payDue:0,interests:[],...extra}
}
export function newApplicant(s){
  const pilot=s.census.immigrated===0&&!s.candidates.length
  const n=1+Math.floor(random(s)*3)
  const family=pilot?[
    applicant(s,0,32,{name:'林岚',skill:2,prefer:'bus',car:false,temper:'顾家',value:.74}),
    applicant(s,1,34,{name:'沈舟',skill:2,prefer:'bus',car:false,temper:'进取',value:.74}),
    applicant(s,2,4,{name:'林禾',car:false})
  ]:[applicant(s,0,21+Math.floor(random(s)*32))]
  if(!pilot&&n>=2)family.push(applicant(s,1,Math.max(20,family[0].age+Math.floor(random(s)*10)-5)))
  if(!pilot&&n===3)family.push(applicant(s,2,1+Math.floor(random(s)*Math.min(15,family[0].age-18))))
  const id=++s.seq
  return {id,pilot,name:family[0].name+'家',at:s.now,group:family,source:backgrounds[s.background].welcome,
    cash:Math.round(28000+random(s)*78000),reason:'等待住房和岗位报价',attempts:0}
}
function allocFamily(s,name,cash,source){
  const h={id:s.families.length+1,name,source,home:0,local:true,memberIds:[],cash,debt:0,arrears:0,rent:0,owner:false,
    ledger:[],discussion:[],month:{income:0,cost:0},accounts:[],at:s.now,stress:0,cohesion:78,departed:0,
    care:0,school:0,clinic:0,caregiver:0,lateFees:0,lastBirth:0,birthDue:0,expected:0,homeSearch:0}
  s.families.push(h);return h
}
function enter(s,h,a){
  a.id=s.people.length+1;a.family=h.id;a.local=h.local;a.location=h.home
  h.memberIds.push(a.id);s.people.push(a)
  if(a.local){s.population++;s.census.local++}
  return a
}
function place(s,h,p){
  const old=project(s,h.home)
  if(old)vacate(s,h,old)
  h.care=h.school=h.clinic=h.safety=0
  assignUnit(s,h,p)
  h.home=p.id;h.rent=rentAt(s,p,titleAt(p,h));h.homeSearch=0;p.households.push(h.id)
  for(const id of h.memberIds){
    const a=person(s,id)
    if(!a.trip&&!a.outsideUntil&&!a.inCare)a.location=p.id
    if(a.age<18){a.school=0;a.care=0}
  }
  s.unhoused=s.unhoused.filter(id=>id!==h.id)
  if(h.relocation&&!h.relocation.settled){
    const record=project(s,h.relocation.project)?.purchase?.moves?.find(v=>v.family===h.id)
    if(record)Object.assign(record,{settled:s.now,newHome:p.id,newRent:h.rent})
    h.relocation.settled=s.now
  }
  discuss(s,h,'入住'+p.name+'，租约 '+h.rent+' 元 / 月。')
}
export function resign(s,a,reason){
  if(!a.job)return
  const f=firm(s,a.job.firm)
  if(f)f.workers=f.workers.filter(id=>id!==a.id)
  remember(s,a,'离开'+(f?.name||'原单位')+'。'+reason)
  a.previousJob=a.job;a.job=null
}
function leave(s,h,reason,code){
  if(!h.local)return
  departure(s,h,code)
  const home=project(s,h.home)
  if(home)vacate(s,h,home)
  h.local=false;h.departed=s.now;h.previousHome=h.home;h.home=0
  s.unhoused=s.unhoused.filter(id=>id!==h.id)
  let count=0
  for(const id of h.memberIds){
    const a=person(s,id)
    if(!local(a))continue
    exitCollege(s,a,'迁出本市');resign(s,a,'整户迁出。');endOutsideJob(s,a,'整户迁出。');a.local=false
    remember(s,a,reason);count++
  }
  s.expected-=h.expected;h.expected=0
  s.population-=count;s.census.local-=count;s.census.emigrated+=count;s.stats.departures+=count
  discuss(s,h,reason)
  note(s,'人口',h.name+'迁往城外，'+reason,1,{family:h.id})
}
export function reserveBirth(s,h,count,due){
  check(h?.local&&household(s,h.id)===h&&!h.birthDue&&!h.expected&&count>=1&&count<=4&&Number.isInteger(count)&&Number.isSafeInteger(due)&&due>s.now&&due<=525960000,'待产登记无效')
  const adults=h.memberIds.map(id=>person(s,id)).filter(a=>local(a)&&a.age>=18)
  check(adults.length,'登记待产需要成年家属')
  const first=adults.find(a=>a.partner)||adults[0]
  h.birthParents=[first.id,first.partner].filter(Boolean)
  h.expected=count;h.birthDue=due;h.birthCount=count;s.expected+=count
  discuss(s,h,'预计新增 '+count+' 名家庭成员，预留迁入名额。')
  schedule(s,due,'birth',{family:h.id,count},1)
}
export function deliverBirth(s,familyId,count){
  const h=household(s,familyId)
  if(!h||!h.birthDue||h.birthDue!==s.now)return
  check(Number.isInteger(count)&&count>=1&&count<=4&&count===(h.birthCount||h.expected||count),'出生登记人数不符')
  s.expected-=h.expected;h.expected=0;h.birthDue=0;h.lastBirth=s.now
  if(h.local&&s.population+count>limit){
    const willing=s.families.filter(f=>f.local&&f.id!==h.id&&f.stress>=72&&!f.expected).sort((a,b)=>b.stress-a.stress)
    for(const other of willing){
      if(s.population+count<=limit)break
      leave(s,other,'已在寻找异地住房，整户迁出。','space')
    }
    if(s.population+count>limit)leave(s,h,'常住人口已满，整户转至外部居住。','space')
  }
  const parents=h.birthParents?.map(id=>person(s,id))||h.memberIds.map(id=>person(s,id)).filter(a=>a.alive&&a.age>=18).slice(0,2)
  const d=calendar(s.now),birthday=(dayStart(s.now)-toMinute(d.year,1,1))/day+1
  h.birthParents=null;h.birthCount=0
  for(let i=0;i<count;i++){
    const baby=enter(s,h,applicant(s,i,0,{birthday,bornAt:s.now,parentIds:parents.map(a=>a.id)}))
    if(parents.length)baby.name=parents[0].name[0]+baby.name.slice(1)
    for(const a of parents)a.children.push(baby.id)
    remember(s,baby,h.local?'出生并登记在本市。':'在城外出生，保留家庭关系。')
    if(h.local){s.census.born++;s.stats.births++}
    else s.census.bornOutside=(s.census.bornOutside||0)+1
  }
  discuss(s,h,'家庭迎来 '+count+' 个新成员。')
}
export function findHomes(s,count=1){
  return s.projects.filter(p=>p.units&&serviceable(p)&&!p.purchase&&p.households.length<p.units&&count>0)
}
function movingScore(s,c,p){
  const careNeeded=c.group.some(a=>a.age<6)
  const care=careNeeded&&s.projects.some(q=>q.type==='care'&&q.on&&connected(s,p,q))
  const jobs=[]
  for(const f of s.firms){
    if(f.status!=='active'||f.target<=f.workers.length||!serviceable(project(s,f.project)))continue
    const site=project(s,f.project)
    if(!c.group.some(a=>a.age>=18&&a.age<65&&a.skill>=f.skill))continue
    const r=chooseTrip(s,p,site,c.group[0],dayStart(s.now)+450)
    if(!r||r.minutes>80)continue
    const hasLate=capacities(f).night>0
    const back=chooseTrip(s,site,p,c.group[1]||c.group[0],dayStart(s.now)+(hasLate?1390:1035))
    if(!back)continue
    const net=f.wage*(1-s.policy.incomeTax/100)-(r.cost+back.cost)*24
    const value=net-(r.minutes+back.minutes)*9+(site.type==='factory'&&c.pilot?1850:0)
    jobs.push({firm:f.id,wage:f.wage,net,value,minutes:r.minutes,home:back.minutes,night:hasLate,mode:back.mode})
  }
  const external=quoteOutside(s,c,p,chooseTrip)
  if(external)jobs.push(external)
  if(!jobs.length)return null
  jobs.sort((a,b)=>b.value-a.value)
  const job=jobs[0],rent=rentAt(s,p)
  const income=job.net+(c.group.filter(a=>a.age>=18).length>=2&&jobs[1]?jobs[1].net*.52:0)
  const after=income-rent-(careNeeded?(care?18*s.policy.careFee:1240):0)-c.group.length*910
  return {value:after+job.value*.12+(care?420:0),after:Math.round(after),rent,job,care,home:p.id}
}
export function admit(s,c,offer){
  const p=project(s,offer.home)
  check(room(s,c.group.length)&&c.group.every(a=>!a.id&&a.alive&&!a.local)&&new Set(c.group).size===c.group.length&&serviceable(p)&&!p.purchase&&p.units>p.households.length,'该家庭尚不符合迁入条件')
  const h=allocFamily(s,c.name,c.cash,c.source)
  h.pilot=c.pilot;h.offer=offer
  const people=c.group.map(a=>enter(s,h,a))
  if(people.length>=2){
    people[0].partner=people[1].id;people[1].partner=people[0].id
    for(const child of people.slice(2)){
      child.parentIds=[people[0].id,people[1].id];people[0].children.push(child.id);people[1].children.push(child.id)
    }
  }
  discuss(s,h,'比较工资、租金、接送和回程后，预计每月可余 '+offer.after+' 元。')
  place(s,h,p)
  for(const a of people)remember(s,a,'随家庭迁入'+s.name+'，住在'+p.name+'。')
  const n=people.length
  s.stats.arrivals+=n;s.census.immigrated+=n;s.milestones.settled+=n
  if(c.pilot||s.population<=15)note(s,'迁入',c.name+'共 '+n+' 人入住'+p.name+'。',1,{family:h.id,project:p.id})
  return h
}
// A longer statutory notice gives the family time to look while it
// still occupies the old address. Already homeless households search
// first. Every agreement consumes an actual unit at the then-current rent.
function seekBeforeClearance(s){
  const ready=[]
  for(const p of s.projects){
    const a=p.purchase
    if(!(a?.notice>7&&a.approved&&p.status==='open'&&s.now<a.clearAt))continue
    for(const r of a.moves){
      const h=household(s,r.family)
      if(r.left||!h.local||h.home!==p.id)continue
      const people=h.memberIds.map(id=>person(s,id)).filter(local)
      const contacts=Math.max(0,...people.map(w=>w.contacts.length))
      const busy=people.some(w=>w.trip||w.outsideUntil)
      const duty=people.some(w=>w.job?.shift==='night')
      const search=r.search??={days:0,first:s.now,offers:0}
      search.days++;search.at=s.now
      if(busy){search.result='家人尚未回家';continue}
      // Referrals help people learn about a vacancy sooner. Each day
      // rotates the search order without changing any other random stream.
      const priority=chance(s.initialSeed+dayIndex(s.now)*2039+h.id*151)+contacts*.022-(duty?.14:0)
      ready.push({p,h,r,people,priority})
    }
  }
  if(!ready.length)return
  const homes=findHomes(s),survey=housingSurvey(s,rentAt)
  ready.sort((a,b)=>b.priority-a.priority||a.h.id-b.h.id)
  for(const [index,{p,h,r,people}] of ready.entries()){
    const search=r.search
    search.order=index+1
    const limit=Math.max(2900,h.cash*.21)
    let best=null,open=false
    for(const q of homes){
      if(q.households.length>=q.units)continue
      open=true
      const rent=survey.rent(s,q)
      if(rent>=limit)continue
      let minutes=0
      for(const w of people){
        if(w.age<18){
          const kind=w.age<6?'care':'school'
          minutes+=survey.minutes(q,project(s,w[kind]),kind).minutes
        }else if(w.job||w.regional){
          const hub=project(s,w.regional?.hub||firm(s,w.job.firm)?.project)
          const route=hub&&survey.travel(s,q,hub,w,w.regional?.depart||s.now+115)
          minutes+=route?.minutes??180
        }
      }
      const score=rent+minutes*8
      search.offers++
      if(!best||score<best.score)best={q,score}
    }
    if(!best){search.result=open?'现有房租超出预算':'轮到本户时暂无空房';continue}
    r.early=true;r.left=s.now
    h.previousHome=p.id
    h.relocation={project:p.id,at:s.now}
    place(s,h,best.q)
    search.result='已自行签约'
    discuss(s,h,'交地前自行签约，提前搬出'+p.name+'。')
    for(const person of people)remember(s,person,'在原住房交地前搬到'+best.q.name+'。')
  }
}
function rehouse(s){
  for(const hid of [...s.unhoused]){
    const h=household(s,hid)
    if(!h.local)continue
    const homes=findHomes(s,h.memberIds.length).filter(p=>rentAt(s,p)<Math.max(2900,h.cash*.21))
    const job=person(s,h.memberIds[0])?.job
    const target=job&&project(s,firm(s,job.firm).project)
    const cost=p=>rentAt(s,p)+(target?(findRoute(s,p,target,'walk')?.minutes??180)*8:0)
    homes.sort((a,b)=>cost(a)-cost(b))
    if(homes.length){place(s,h,homes[0]);discuss(s,h,'重新签约，重新核对通勤与学位。')}
    else if(s.now-h.homeSearch>21*day)leave(s,h,'三周内未找到负担得起的住房。','housing')
    else familyEntry(s,h,-135,'过渡住宿')
  }
}
// Fractional applications accrue only while homes are available. At scale
// a single daily slot would artificially flatten growth. Slots are interviews,
// never an instruction to turn opportunities into population.
export function arrivalRate(s,slots,vacancies){
  const n=s.population,heat=clamp(s.market.heat,.4,1.4)
  if(!slots||!vacancies)return 0
  if(n<120)return 1/Math.max(1,Math.ceil((n<=12?1:n<60?3:8)/heat))
  const expanding=slots>Math.max(3,n*.026)&&vacancies>Math.max(4,n*.03)
  const rate=expanding?.028+Math.min(.35,110/n):.012
  return Math.min(slots,vacancies,n*rate*heat/(365*2))
}
function considerArrival(s,homes){
  const c=s.candidates[0]
  if(!homes.length){c.reason='等待空置、已交付并且通水电和城际道路的住房';return false}
  if(!room(s,c.group.length)){
    c.reason='剩余名额不足以接纳全家'
    if(++c.attempts>6&&!c.pilot)s.candidates.shift()
    return false
  }
  if(c.pilot&&s.projects.some(p=>p.type==='factory'&&alive(p)&&p.status!=='shelved')&&
     !s.projects.some(p=>p.type==='factory'&&serviceable(p))&&s.now-c.at<230*day){
    c.reason='等待首家制造工厂提供确定岗位';return false
  }
  const best=homes.map(p=>movingScore(s,c,p)).filter(Boolean).sort((a,b)=>b.value-a.value)[0]
  c.attempts++;s.nextMigration=s.now+day
  if(!best||best.after<0){
    c.reason=!best?'没有适合技能且可往返的空缺岗位':'扣除房租、通勤和生活成本后收不抵支'
    if(c.attempts>6&&!c.pilot)s.candidates.shift()
    return false
  }
  admit(s,c,best);s.candidates.shift()
  return true
}
export function migration(s){
  rehouse(s)
  seekBeforeClearance(s)
  if(!room(s,1))return
  if(!s.candidates.length)s.candidates.push(newApplicant(s))
  let homes=findHomes(s)
  if(!homes.length){considerArrival(s,homes);return}
  if(s.nextMigration>s.now)return
  if(s.population<120){
    s.applicationBalance=0
    if(considerArrival(s,homes)){
      const rate=s.population>=120?1:arrivalRate(s,1,1)
      s.nextMigration=s.now+day*Math.max(1,Math.round(1/rate))
    }
    return
  }
  const slots=sum(homes,q=>q.units-q.households.length)
  const vacancies=vacantOutside(s)+sum(s.firms.filter(f=>f.status==='active'),f=>Math.max(0,f.target-f.workers.length))
  const rate=arrivalRate(s,slots,vacancies)
  const credit=(s.applicationBalance||0)+rate
  s.applicationBalance=credit-Math.floor(credit)
  s.nextMigration=s.now+day
  if(!rate)s.candidates[0].reason='等待本地企业或公共服务岗位开放'
  else if(credit<1)s.candidates[0].reason='已登记，等候下一轮住房与岗位匹配'
  for(let i=0;i<Math.floor(credit)&&homes.length&&room(s,1);i++){
    if(!s.candidates.length)s.candidates.push(newApplicant(s))
    if(!considerArrival(s,homes))break
    homes=homes.filter(p=>p.households.length<p.units)
  }
}
export function displace(s,p){
  for(const id of [...p.households]){
    const h=household(s,id)
    const award=p.purchase?.awards?.find(a=>a.family===h.id)
    const impact=p.purchase?.moves?.find(a=>a.family===h.id)
    if(impact){
      impact.left=s.now
      h.relocation={project:p.id,at:s.now}
    }
    vacate(s,h,p)
    h.home=0;h.previousHome=p.id;h.homeSearch=s.now;h.stress=clamp(h.stress+15,0,100)
    h.care=0;h.school=0;h.safety=0;h.clinic=0
    for(const id of h.memberIds){const a=person(s,id);a.care=0;a.school=0}
    if(!s.unhoused.includes(id))s.unhoused.push(id)
    discuss(s,h,award?'原自住房交地，已收到产权补偿，开始寻找新住所。':'租赁住房被征收，产权补偿支付给产权人，家庭开始自行找房。')
    for(const aid of h.memberIds)remember(s,person(s,aid),'原住房拆迁。')
  }
  p.households=[]
  const f=firm(s,p.firm)
  if(f){
    for(const id of [...f.workers])resign(s,person(s,id),'经营场地被征收。')
    f.status='closed';f.target=0
  }
}
function sign(s,a,h,offer){
  const f=firm(s,offer.firm)
  if(a.job)resign(s,a,'重新比较到手工资和通勤后换岗。')
  a.job={...offer,at:s.now,level:0};a.jobReason=''
  f.workers.push(a.id)
  const reason=f.name+(offer.shift==='night'?'夜班':'日班')+'入职，月薪 '+offer.wage+' 元，预计单程 '+offer.minutes+' 分钟。'
  remember(s,a,reason)
  discuss(s,h,a.name+'选择'+reason)
}
// Only the ordering of candidate facilities is shared. Applications are
// considered in the original order, together, and consume real seats.
function allocate(s,byHome,home,kind,n,stage=''){
  const table=byHome[home.id]??=Object.create(null)
  let places=table[kind]
  if(!places){
    places=table[kind]=[]
    if(kind==='school')table.issue='missing'
    for(const p of s.projects){
      if(p.type!==kind||!open(p))continue
      if(kind==='school'){
        if(table.issue==='missing')table.issue='offline'
        if(p.on&&table.issue==='offline')table.issue='far'
      }
      if(!p.on||kind!=='school'&&p.enrolled>=p.capacity)continue
      const r=findRoute(s,home,p,'walk')
      if(r&&r.minutes<=50)places.push({p,minutes:r.minutes})
    }
    places.sort((a,b)=>a.minutes-b.minutes)
    if(kind==='school'&&places.length)table.issue='full'
  }
  for(const {p} of places)if(p.enrolled+n<=p.capacity&&(!stage||accepts(p,stage))){
    p.enrolled+=n
    return p.id
  }
  return 0
}
function assignPupils(s,byHome,home,pupils,split){
  if(!pupils.length)return 0
  if(!split){
    const school=allocate(s,byHome,home,'school',pupils.length)
    for(const a of pupils)a.school=school
    return school
  }
  const groups=new Map()
  for(const a of pupils){
    const stage=stageOf(a)
    if(!groups.has(stage))groups.set(stage,[])
    groups.get(stage).push(a)
  }
  for(const [stage,group] of groups){
    const school=allocate(s,byHome,home,'school',group.length,stage)
    for(const a of group)a.school=school
  }
  return pupils.find(a=>a.school)?.school||0
}
function prepareServices(s){
  for(const p of s.projects){
    const c=catalog[p.type]
    if(!c?.seats||!open(p))continue
    const f=firm(s,p.firm)
    const budget=p.type==='clinic'?s.policy.health:p.type==='safety'?s.policy.safety:s.policy.education
    const actual=clamp(Math.min((f?.workforce??0)*1.25,budget*serviceFactor(s,p)/100,s.funds.coverage),0,1)
    p.capacity=p.on?Math.floor(installed(p)*actual):0
    p.enrolled=0
    if(p.campus||p.nextCampus)prepareCampus(s,p)
    if(p.type==='school')openRoll(s,p)
  }
}
export function planPeople(s){
  return drain(planPeopleChunks(s))
}
export function* planPeopleChunks(s){
  let batch=0
  prepareServices(s)
  yield* admissionRound(s,resign)
  const splitSchools=s.projects.some(p=>p.type==='school'&&p.campus&&p.campus!=='all'&&p.status==='open')
  registerClinics(s)
  yield
  const base=dayStart(s.now),date=calendar(s.now)
  const market={travel:commuteSurvey(s),offers:[],roles:[]}
  for(const f of s.firms){
    const p=project(s,f.project)
    f.applied=0;f.refused=0
    f.hires={at:s.now,declined:0,signed:0,open:0}
    const taking=f.status==='active'&&serviceable(p)
    market.roles[f.id]=capacities(f)
    for(const shift of ['day','night']){
      const target=market.roles[f.id][shift]
      const list=f.workers.map(id=>person(s,id)).filter(a=>a.job?.shift===shift)
      list.sort((a,b)=>b.skill-a.skill||b.workDays-a.workDays)
      for(const a of list.slice(target))resign(s,a,'订单减少，企业缩减岗位。')
      market.roles[f.id][shift]-=Math.min(list.length,target)
      if(taking&&target){
        const [start,end]=workHours(f,shift)
        market.offers.push({f,p,shift,candidates:[],vacant:0,departure:base+start-35,release:base+end})
      }
    }
  }
  const rows=[],applicants=[],byHome=[]
  for(const h of s.families){
    if(++batch%160===0)yield
    if(!h.local)continue
    const home=project(s,h.home)
    if(!home){
      if(date.work)for(const id of h.memberIds){
        const a=person(s,id)
        if(local(a)&&a.age>=6&&a.age<18)rollCall(s,a,0,'home')
      }
      continue
    }
    const members=h.memberIds.map(id=>person(s,id)).filter(local)
    const children=members.filter(a=>a.age<6),pupils=members.filter(a=>a.age>=6&&a.age<18)
    const adults=members.filter(a=>workingAge(a)&&!inCollege(a))
    const group=children.length&&children.every(a=>stageOf(a)===stageOf(children[0]))?stageOf(children[0]):'mixed'
    h.care=children.length?allocate(s,byHome,home,'care',children.length,group):0
    h.school=assignPupils(s,byHome,home,pupils,splitSchools)
    h.safety=allocate(s,byHome,home,'safety',members.length)
    for(const a of children)a.care=h.care
    h.caregiver=children.length?(adults.find(a=>a.temper==='顾家')||adults[0])?.id||0:0
    if(s.society)for(const a of members)if(!a.aim){a.aim=ambition(a,h);a.aimSince=s.now}
    const candidates=[]
    rows.push({h,home,candidates,pupils})
    for(const a of adults){
      a.schedule=null
      if(a.outsideUntil)continue
      const previous=a.job
      const pickup=h.caregiver===a.id
      if(pickup&&!h.care&&adults.length>1){
        if(a.job){
          market.roles[a.job.firm][a.job.shift]++
          resign(s,a,'没有可达的日托名额，留家照看孩子。')
        }
        a.jobReason='在家照看孩子'
        continue
      }
      if(previous){
        const f=firm(s,previous.firm)
        if(!f||f.status!=='active'||!serviceable(project(s,f.project))&&f.stressDays>16){
          resign(s,a,'原单位停止招聘或经营。')
          if(f)market.roles[f.id][previous.shift]++
        }
      }
      candidates.push(a)
    }
  }
  market.open=[];market.incumbents=[]
  for(const post of market.offers){
    post.vacant=market.roles[post.f.id][post.shift]
    post.routes=new Map();post.applied=0
    if(post.vacant)market.open.push(post)
    const shifts=market.incumbents[post.f.id]??={}
    shifts[post.shift]=post
  }
  // Jobs are not awarded during interviews. Share the address lookup
  // between neighbours, then submit in the original household order.
  // School seats, matching ties, hiring records and trips retain that order.
  const blocks=new Map()
  for(const row of rows){
    if(!row.candidates.length)continue
    let block=blocks.get(row.home.id)
    if(!block)blocks.set(row.home.id,block=[])
    block.push(row)
  }
  for(const block of blocks.values()){
    for(const {h,candidates} of block)for(const a of candidates){
      if(++batch%48===0)yield
      const request=interview(s,a,h,h.caregiver===a.id,market)
      if(request)applicants.push(request)
    }
    for(const post of market.offers)post.routes.clear()
    if(market.open.length>50)yield
  }
  blocks.clear()
  // Family ids are assigned in strict, append-only admission order.
  applicants.sort((a,b)=>a.h.id-b.h.id)
  yield* matchChunks(s,applicants,sign,market.open)
  applicants.length=0
  for(const {h,home,candidates,pupils} of rows){
    if(++batch%128===0)yield
    for(const a of pupils){
      a.care=0
      if(date.work){
        const table=byHome[home.id]
        const issue=splitSchools&&table.school.length&&!table.school.some(({p})=>accepts(p,stageOf(a)))?'stage':table.issue
        const old=rollCall(s,a,a.school,a.school?'':issue)
        if(old){
          const text='从'+project(s,old).name+'转入'+project(s,a.school).name+'。'
          remember(s,a,text)
          discuss(s,h,a.name+text)
        }
        if(a.school)schedule(s,base+445+a.id%20,'personDepart',{person:a.id,purpose:'school',to:a.school,deadline:base+registration},5)
      }
    }
    for(const a of candidates){
      const pickup=h.caregiver===a.id
      if(!a.job){s.stats.jobseekers++;continue}
      const j=a.job,f=firm(s,j.firm),dest=project(s,f.project)
      if(!dest.on||!serviceable(home))continue
      const shift=j.shift
      const calendarOpen=worksToday(s,f)
      if(!calendarOpen){
        if(!s.society&&!date.work&&a.id%3===dayIndex(s.now)%3){
          const park=s.projects.find(p=>p.on&&!p.vacant&&['park','shop'].includes(p.type)&&connected(s,home,p))
          if(park)schedule(s,base+660+a.id%60,'personDepart',{person:a.id,purpose:'leisure',to:park.id,deadline:0},5)
        }
        continue
      }
      f.day[shift].signed++;s.stats.active++
      const [start,end]=workHours(f,shift)
      if(a.strikeUntil>s.now&&a.payDue>0){a.reason='因欠薪参加集体停工';continue}
      if(a.inCare)continue
      if(a.health<32){
        a.sickDays++;a.health=clamp(a.health+5,0,100)
        if(h.clinic)schedule(s,base+545+a.id%100,'personDepart',{person:a.id,purpose:'clinic',to:h.clinic,deadline:0},5)
        continue
      }
      const nursery=pickup&&h.care&&date.work?h.care:0
      const deadline=base+start,release=base+end
      const ready=deadline-(a.temper==='稳健'?38:29)-(nursery?9:0)-(a.id*7%9)
      a.schedule={firm:f.id,shift,deadline,release,nursery,arrived:0,worked:false}
      schedule(s,Math.max(s.now,ready),'personDepart',{person:a.id,purpose:nursery?'drop':'work',to:nursery||f.project,deadline},5)
      schedule(s,release,'leaveWork',{person:a.id,firm:f.id,deadline},6)
    }
  }
  yield* planOutboundChunks(s,market.travel)
}
export function personDepart(s,d){
  const a=person(s,d.person)
  if(!local(a)||a.outsideUntil||a.inCare)return
  if(d.purpose==='connector'&&(a.regional?.depart!==d.depart||a.regional.stage!=='waiting'||s.now>=d.depart))return
  const h=household(s,a.family)
  if(!h.home)return
  if(d.activity&&(a.trip||a.location!==d.from||h.home!==d.from||!project(s,d.to)?.on))return
  if(d.purpose==='visit'&&(a.trip||a.location!==d.from||h.home!==d.from||!project(s,d.to)?.on))return
  if(d.afterVisit){
    if(a.location!==d.from||a.trip)return
    d.to=h.home
  }
  const from=project(s,a.location)?.status==='open'?a.location:h.home
  if(['work','drop'].includes(d.purpose)&&d.deadline!==a.schedule?.deadline)return
  if(a.trip){
    if(s.now<(d.deadline||s.now)+15&&(!d.retry||d.retry<6))schedule(s,s.now+5,'personDepart',{...d,retry:(d.retry||0)+1},5)
    return
  }
  startTrip(s,{kind:'person',person:a.id,from,to:d.to,deadline:d.deadline,purpose:d.purpose,ref:{...d,family:h.id}})
}
export function personArrival(s,d,r){
  const a=person(s,d.person)
  if(!a)return
  const h=household(s,d.family)
  if(r.cost){
    const refs={person:a.id,trip:r.id}
    if(!r.employer&&['work','return','drop','pickup','school','connector'].includes(r.purpose)){
      const ticket=money(sum(r.steps||[],leg=>['bus','rail','ferry'].includes(leg.mode)&&!leg.denied?leg.cost||0:0))
      if(ticket>0)Object.assign(refs,{eligible:'tickets',eligibleAmount:Math.min(ticket,r.cost)})
    }
    familyEntry(s,h,-r.cost,({visit:'场馆活动',forum:'广场议事',work:'上班',connector:'跨城接驳',return:'回家',leisure:'外出',drop:'送托',pickup:'接园',school:'上学',clinic:'就医'})[r.purpose]+'交通',refs)
  }
  if(!local(a))return
  if(d.coach&&a.coachPay?.depart===d.coach){
    Object.assign(a.coachPay,{homeTrip:r.id,homeCost:r.cost,homeOK:r.ok})
  }
  if(r.purpose==='connector'){reachCoach(s,a,d,r);return}
  if(r.purpose==='school')registerArrival(s,a,r)
  if(!r.ok){
    a.happiness=Math.max(0,a.happiness-4)
    a.reason=r.why
    if(r.purpose==='pickup')chargeCare(s,h,a,60)
    if(r.purpose==='school')a.schoolAbsent=(a.schoolAbsent||0)+1
    return
  }
  const sc=a.schedule
  if(r.purpose==='drop'&&sc&&sc.deadline===d.deadline){
    sc.dropped=true
    for(const id of h.memberIds){
      const child=person(s,id)
      if(local(child)&&child.age<6){child.location=r.to;child.guardian=a.id}
    }
    const dest=firm(s,sc.firm)
    schedule(s,s.now+4,'personDepart',{person:a.id,to:dest.project,purpose:'work',deadline:sc.deadline},5)
  }else if(r.purpose==='work'&&sc&&sc.deadline===d.deadline&&a.job?.firm===sc.firm){
    const f=firm(s,sc.firm)
    if(s.now>=sc.release||!project(s,f.project).on)return
    sc.arrived=s.now;sc.worked=true;a.workDays++;a.reason=''
    const attendance=f.day[sc.shift]
    if(s.now>sc.deadline){
      attendance.late++;attendance.lateArrived=(attendance.lateArrived||0)+1
      a.lateDays++;a.happiness=Math.max(0,a.happiness-2)
    }else{attendance.arrived++;s.stats.localOnSite++}
    updateRoll(s,f)
  }else if(r.purpose==='school'&&h.home){
    a.schoolDays=(a.schoolDays||0)+1
    a.schoolLate=(a.schoolLate||0)+(r.late?1:0)
    schedule(s,Math.max(s.now+30,dayStart(s.now)+955+a.id%12),'personDepart',{person:a.id,to:h.home,purpose:'return',deadline:0},5)
  }else if(r.purpose==='clinic'&&h.home){
    if(project(s,r.to)?.on){
      a.health=clamp(a.health+19,0,100)
      a.visits=(a.visits||0)+1
      familyEntry(s,h,-35,'门诊自付',{person:a.id,project:r.to})
      revenue(s,35,'医疗收入','普通门诊',{person:a.id,project:r.to})
    }
    schedule(s,s.now+58,'personDepart',{person:a.id,to:h.home,purpose:'return',deadline:0},5)
  }else if(r.purpose==='pickup'){
    if(sc)sc.collected=true
    if(r.late)chargeCare(s,h,a,r.late)
    if(h.home)schedule(s,s.now+4,'personDepart',{person:a.id,to:h.home,purpose:'return',deadline:0},5)
  }else if(r.purpose==='return'&&h.home){
    for(const id of h.memberIds){
      const child=person(s,id)
      if(child.guardian===a.id){child.location=h.home;child.guardian=0}
    }
  }else if(r.purpose==='leisure'&&h.home){
    const stay=outingResult(s,a,h,d,r)
    if(!d.activity)a.happiness=Math.min(100,a.happiness+1)
    schedule(s,s.now+stay,'personDepart',{person:a.id,to:h.home,purpose:'return',deadline:0},5)
  }
}
function chargeCare(s,h,a,late){
  const amount=18*Math.ceil(late/15)
  familyEntry(s,h,-amount,'延时托管 '+late+' 分钟',{person:a.id})
  h.lateFees+=amount;s.stats.pickupLate++
  h.stress=clamp(h.stress+5,0,100)
  revenue(s,amount,'托育收入','延时托管',{family:h.id})
  raise(s,'family',4,a.name+'晚接 '+late+' 分钟，家庭增加 '+amount+' 元支出。',{family:h.id})
  if(h.pilot)note(s,'家庭',a.name+'晚接孩子 '+late+' 分钟，多付 '+amount+' 元。',1,{family:h.id,person:a.id})
}
// Public and private arrears remain owed by their original employer even if
// the worker changes jobs. Repayments are posted on both ledgers together.
export function repayWage(s,claim,paid){
  if(claim.kind!=='欠薪'||!claim.person)return
  const a=person(s,claim.person),f=firm(s,claim.firm)
  a.payDue=money(Math.max(0,a.payDue-paid))
  receiveWage(s,a,paid,f,'补发工资')
}
export function repayStaff(s){
  for(const f of s.firms){
    if(f.service||!f.unpaid||f.cash<=0)continue
    for(const [worker,balance] of Object.entries(f.dueWages)){
      const paid=money(Math.min(balance,f.cash))
      if(!paid)break
      f.cash=money(f.cash-paid);f.unpaid=money(f.unpaid-paid)
      if(paid===balance)delete f.dueWages[worker]
      else f.dueWages[worker]=money(balance-paid)
      repayWage(s,{kind:'欠薪',person:+worker,firm:f.id},paid)
    }
  }
}
export function leaveWork(s,d){
  const a=person(s,d.person),sc=a?.schedule
  if(!local(a)||!sc||sc.deadline!==d.deadline||d.firm!==a.job?.firm)return
  const h=household(s,a.family),f=firm(s,d.firm)
  if(sc.worked){
    const rate=clamp((sc.release-Math.max(sc.arrived,sc.deadline))/(sc.release-sc.deadline),0,1)
    const due=money(a.job.wage/(f.service?22:26)*rate)
    let paid
    if(f.service){
      paid=operatingPayment(s,due,'公共服务工资',f.name,{person:a.id,firm:f.id},true)
      addClaim(s,'欠薪',money(due-paid),f.name+' · '+a.name,{firm:f.id,person:a.id})
    }else{
      paid=money(Math.max(0,Math.min(f.cash,due)))
      f.cash=money(f.cash-paid);f.month.wages=money(f.month.wages+due)
      f.unpaid=money(f.unpaid+due-paid)
      if(due>paid)f.dueWages[a.id]=money((f.dueWages[a.id]||0)+due-paid)
    }
    a.payDue=money(Math.max(0,a.payDue+due-paid))
    receiveWage(s,a,paid,f,'工资')
    if(a.workDays%70===0&&a.skill<4){
      a.skill++;a.learning++
      remember(s,a,'通过在岗培训，技能提升至 '+a.skill+' 级。')
    }
    if(a.workDays%130===0&&a.job.level<4&&a.lateDays/a.workDays<.14){
      a.job.level++;a.job.wage=Math.round(a.job.wage*1.065)
      remember(s,a,'晋升至 '+a.job.level+' 级岗，月薪调整为 '+a.job.wage+' 元。')
    }
  }
  if(!h.home||a.trip)return
  const pickup=sc.dropped&&sc.nursery&&h.caregiver===a.id
  const to=pickup?sc.nursery:h.home
  const deadline=pickup?dayStart(s.now)+s.policy.careClose*60:0
  if(a.location===to&&!pickup)return
  if(!pickup&&joinCharter(s,f,a,h))return
  personDepart(s,{person:a.id,purpose:pickup?'pickup':'return',to,deadline})
}
function costOfLiving(s,h,home,tills){
  const members=h.memberIds.map(id=>person(s,id)).filter(local)
  const count=members.length
  if(!count)return
  const d=calendar(s.now)
  const rent=money(h.rent/d.days),child=members.filter(a=>a.age<6).length
  if(rent&&!h.owner)rentDay(s,h,home,rent)
  if(h.care&&d.work&&child&&person(s,h.caregiver)?.schedule?.dropped){
    const fee=money(s.policy.careFee*child)
    familyEntry(s,h,-fee,'日间托育',{project:h.care,eligible:'daycare'})
    revenue(s,fee,'托育收入','日托服务',{family:h.id})
  }
  const total=buyBasket(s,home,h,count,tills)
  familyEntry(s,h,-total,'家庭食品与日用品',h.basket.shop?{shop:h.basket.shop}:{})
  const util=money(count*((home.powered?2.5:0)+(home.watered?1.1:0)))
  familyEntry(s,h,-util,'水电费')
  revenue(s,util,'水电收入','按户结算',{family:h.id})
  if(d.date===1&&s.policy.housingGrant&&!h.owner){
    const amount=operatingPayment(s,s.policy.housingGrant,'住房补贴',h.name,{family:h.id})
    familyEntry(s,h,amount,'住房补贴',{eligible:'grantReceived'})
  }
  if(h.cash<0){
    const limit=s.market.credit?familyCredit(s,h).limit:15000
    const credit=money(Math.max(0,Math.min(limit-h.debt,-h.cash)))
    if(credit){h.debt=money(h.debt+credit);familyEntry(s,h,credit,'家庭周转贷款')}
  }
  const shortage=!home.on||!home.connected
  const jobless=members.filter(a=>workingAge(a)&&!inCollege(a)&&!a.job&&(!a.regional||a.regional.stage==='missed')).length
  const pressure=(h.cash<0?5:0)+(shortage?3:0)+(jobless===members.filter(a=>workingAge(a)&&!inCollege(a)).length&&jobless>0?1.5:0)+
    (child&&!h.care?.7:0)-.59
  h.stress=clamp(money(h.stress+pressure),0,100)
  for(const a of members){
    const late=a.schedule?.arrived>a.schedule?.deadline
    const social=a.contacts.length>2?2:0
    dailyExposure(s,a,home)
    const target=clamp(70+social-(home.waste>200?9:0)-liveability(home)-h.stress*.55-(shortage?28:0)-(late?20:0)-(a.payDue?23:0)-
      (a.age<18&&!a.care&&!a.school?10:0)+(h.clinic?3:-3)+(h.safety?1:-1),10,96)
    a.happiness=Math.round((a.happiness*.91+target*.09)*10)/10
    if(a.age>=18&&dayIndex(s.now)%7===0){
      // A sustained pressure can shape political views, while its effect
      // fades after a career change or a move. Never erase a voter's baseline.
      a.values??=a.lean.slice()
      const events=[a.payDue||late||child&&!h.care?1:0,(a.job||a.regional)?.wage>=7600?.3:0,
        s.funds.crisis?1:0,s.weather.storm||home.environment?.load>=10?1:0]
      for(let i=0;i<4;i++)a.lean[i]=clamp(money(a.lean[i]+(a.values[i]-a.lean[i])*.023+events[i]),0,94)
    }
  }
}
function relativeBirthday(s,a){
  const d=calendar(s.now)
  // Immigrants carry the calendar day corresponding to their existing
  // anniversary in the start year. A leap birthday falls on 28 February in
  // shorter years. Newborns cannot age on their first evening.
  const birth=calendar(a.bornAt??(a.birthday-1)*day)
  return (a.bornAt==null||d.year>birth.year)&&d.month===birth.month&&d.date===Math.min(birth.date,d.days)
}
function losePerson(s,h,a){
  exitCollege(s,a,'身故');resign(s,a,'身故。');endOutsideJob(s,a,'身故。')
  a.alive=false;a.local=false;a.death=s.now
  if(a.partner){const b=person(s,a.partner);b.partner=0;remember(s,b,'伴侣离世。')}
  a.partner=0
  s.census.died++;s.census.local--;s.population--;s.stats.deaths++
  discuss(s,h,a.name+'离世，家人重新安排生活。')
  const remaining=h.memberIds.map(id=>person(s,id)).filter(local)
  if(remaining.length&&!remaining.some(a=>a.age>=18)){
    const adults=new Set()
    for(const child of remaining){
      for(const id of child.parentIds){
        const parent=person(s,id)
        if(parent)for(const member of [parent,...parent.parentIds.map(id=>person(s,id)),...parent.children.map(id=>person(s,id))]){
          if(local(member)&&member.age>=18&&member.family!==h.id&&household(s,member.family)?.home)adults.add(member)
        }
      }
    }
    const guardian=adults.values().next().value
    if(!guardian||h.expected){
      leave(s,h,'未成年成员由城外亲属照护。','kin')
      return
    }
    const home=project(s,h.home)
    if(home)vacate(s,h,home)
    const other=household(s,guardian.family)
    const share=h.cash
    familyEntry(s,h,-share,'结清监护家庭资产')
    familyEntry(s,other,share,'接收受监护人财产')
    other.debt=money(h.debt+other.debt);h.debt=0
    for(const child of remaining){
      child.family=other.id;child.custodian=guardian.id;child.school=0;child.care=0
      if(!child.trip)child.location=other.home
      other.memberIds.push(child.id)
      remember(s,child,'由亲属'+guardian.name+'照护，保留原亲属档案。')
      discuss(s,other,guardian.name+'接来'+child.name+'共同生活。')
    }
    h.memberIds=h.memberIds.filter(id=>!person(s,id).local)
    settleReview(s,h,'ended')
    h.local=false;h.previousHome=h.home;h.home=0;h.mergedInto=other.id
    s.unhoused=s.unhoused.filter(id=>id!==h.id)
    return
  }
  if(!remaining.length){
    const p=project(s,h.home)
    if(p)vacate(s,h,p)
    settleReview(s,h,'ended')
    h.home=0;h.local=false
    s.expected-=h.expected;h.expected=0
    s.unhoused=s.unhoused.filter(id=>id!==h.id)
  }
}
export function householdDay(s){
  return drain(householdDayChunks(s))
}
export function* householdDayChunks(s){
  let batch=0
  const tills=openTills(s)
  for(const h of s.families){
    if(++batch%80===0)yield
    if(!h.local)continue
    const home=project(s,h.home)
    const adult=person(s,h.caregiver),sc=adult?.schedule
    if(home&&sc?.dropped&&!sc.collected&&dayStart(sc.deadline)===dayStart(s.now)&&!adult.trip){
      // A nominated escort covers a missed pick-up. The household pays for it
      // once; a parent stuck at work does not teleport to the nursery.
      for(const id of h.memberIds){
        const a=person(s,id)
        if(a.guardian===adult.id){a.location=h.home;a.guardian=0}
      }
      familyEntry(s,h,-70,'临时接送服务',{person:adult.id})
      discuss(s,h,adult.name+'未能按时接园，支付临时接送费用。')
      sc.collected=true
    }
    if(home)costOfLiving(s,h,home,tills)
    for(const id of h.memberIds){
      const a=person(s,id)
      if(!local(a))continue
      if(a.studies&&!a.studies.outcome)closeRoll(s,a)
      if(inCollege(a))settleDegree(s,a)
      if(relativeBirthday(s,a)&&s.now-h.at>day){
        a.age++
        if(a.age===6){a.care=0;a.education='在学';remember(s,a,'进入学龄，家庭开始安排通学。')}
        if(a.age===12||a.age===15)promotion(s,a)
        if(a.age===18)remember(s,a,graduate(s,a))
        if(a.age===65){resign(s,a,'退休。');endOutsideJob(s,a,'退休。');retire(s,a)}
        if(random(s)<Math.max(.0001,Math.min(.8,.00038*Math.exp((a.age-33)/10))))losePerson(s,h,a)
      }
    }
    const reason=exitDecision(s,h)
    if(reason)leave(s,h,exitReason[reason]+'，迁出本市。',reason)
  }
}
function link(a,b){
  if(a.id===b.id||a.contacts.includes(b.id))return
  pushTail(a.contacts,b.id,14);pushTail(b.contacts,a.id,14)
}
function split(s,h,a,b,home){
  const cash=money(Math.max(0,h.cash*.42))
  familyEntry(s,h,-cash,'分居财产划分')
  const other=allocFamily(s,b.name+'家',cash,'分户')
  h.memberIds=h.memberIds.filter(id=>id!==b.id)
  other.memberIds.push(b.id);b.family=other.id
  a.partner=0;b.partner=0;h.cohesion=48
  place(s,other,home)
  discuss(s,h,'长期分歧后协商离婚，子女继续与原照护人生活。')
  remember(s,a,'与'+b.name+'分开居住。');remember(s,b,'与'+a.name+'分开居住。')
  note(s,'家庭',h.name+'协商分户，原有亲属关系保留。',0,{family:h.id})
}
function pair(s,h,other,a,b){
  const old=project(s,other.home)
  if(old)vacate(s,other,old)
  a.partner=b.id;b.partner=a.id;b.family=h.id
  settleReview(s,other,'ended')
  other.local=false;other.previousHome=other.home;other.home=0;other.mergedInto=h.id
  for(const id of [...h.memberIds,...other.memberIds]){
    const child=person(s,id)
    if(child.age>=18||!local(child))continue
    const step=child.family===h.id?b:a
    if(!child.parentIds.includes(step.id)){
      child.custodian=step.id
      remember(s,child,'重组家庭后与'+step.name+'共同生活。')
    }
  }
  for(const id of other.memberIds){
    const member=person(s,id)
    if(!local(member))continue
    member.family=h.id;h.memberIds.push(id)
    member.school=member.care=0
    if(!member.trip&&!member.outsideUntil)member.location=h.home
  }
  other.memberIds=other.memberIds.filter(id=>!person(s,id).local)
  const contribution=other.cash
  familyEntry(s,other,-contribution,'合户财产转出')
  familyEntry(s,h,contribution,'合户财产转入')
  h.debt=money(h.debt+other.debt);other.debt=0
  remember(s,a,'与'+b.name+'共同生活。');remember(s,b,'与'+a.name+'共同生活。')
  discuss(s,h,'成立共同家庭，合并住房预算。')
}
export function familiesMonth(s){
  return drain(familiesMonthChunks(s))
}
export function* familiesMonthChunks(s){
  let batch=0
  censusMonth(s)
  const locals=s.people.filter(local)
  const singles=new Map(),survey=housingSurvey(s,rentAt),offers=()=>findHomes(s)
  for(const h of [...s.families]){
    if(++batch%40===0)yield
    if(!h.local)continue
    const home=project(s,h.home)
    if(h.cash>0)familyEntry(s,h,money(h.cash*.012/12),'存款利息')
    if(h.debt>0){
      const premium=s.market.credit?familyCredit(s,h).premium:0
      const interest=money(h.debt*(s.market.interest+2+premium)/1200),principal=money(Math.max(0,Math.min(h.cash*.32,h.debt)))
      h.debt=money(h.debt-principal)
      familyEntry(s,h,-interest,'家庭借款利息')
      familyEntry(s,h,-principal,'偿还家庭贷款')
    }
    pushTail(h.accounts,{at:s.now,...h.month,cash:h.cash,debt:h.debt},72);h.month={income:0,cost:0}
    if(!home)continue
    const members=h.memberIds.map(id=>person(s,id)).filter(local),adults=members.filter(workingAge)
    for(const a of members){
      if(locals.length>1)link(a,choose(s,locals))
      if(a.job)link(a,person(s,choose(s,firm(s,a.job.firm).workers)))
      if(!h.clinic&&random(s)<.11)a.health=Math.max(12,a.health-12)
      else a.health=Math.min(100,a.health+2)
    }
    if(adults.length===1&&members.every(x=>x.age<18||x.id===adults[0].id)&&!adults[0].partner&&adults[0].age<55&&s.now-h.at>120*day&&!h.expected&&!home.purchase)singles.set(adults[0].id,[h,adults[0]])
    if(adults.length>=2&&adults[0].partner===adults[1].id){
      const [a,b]=adults
      const incompatible=a.job&&b.job&&a.job.shift!==b.job.shift
      h.cohesion=clamp(money(h.cohesion+(incompatible?-1.4:1.8)-h.stress*.055+(random(s)-.5)*4),0,100)
      if(!h.expected&&a.age<=40&&a.age>=22&&h.cohesion>55&&members.length<4&&s.now-h.at>180*day&&
        (!h.lastBirth||s.now-h.lastBirth>2*365*day)&&random(s)<.008){
        reserveBirth(s,h,random(s)<.014?2:1,s.now+264*day)
      }
      if(h.cohesion<13&&!h.expected){
        const flat=findHomes(s).find(p=>p.id!==h.home)
        if(flat)split(s,h,...(h.caregiver===b.id?[b,a]:[a,b]),flat)
        else discuss(s,h,'考虑分居，目前缺少负担得起的住房。')
      }
    }
    if(!home.purchase&&members.length>1){
      const choice=independentHome(s,h,members,offers,survey.rent,survey.travel)
      if(choice){
        const child=person(s,choice.id)
        const gift=money(Math.min(h.cash*.17,choice.rent*5+3700))
        const other=allocFamily(s,child.name+'家',0,'成年分户')
        familyEntry(s,h,-gift,'子女独立居住安家款',{person:child.id})
        familyEntry(s,other,gift,'家庭安家款',{person:child.id})
        h.memberIds=h.memberIds.filter(id=>id!==child.id)
        other.memberIds.push(child.id);child.family=other.id
        place(s,other,project(s,choice.home))
        remember(s,child,'结合工资、房租和通勤，决定独立居住。')
        discuss(s,h,child.name+'搬出独立生活，继续保持亲属联系。')
      }
    }
    housingMonth(s,h,home)
    if(!h.owner&&s.now-(h.leaseAt??h.at)>=365*day&& !home.purchase){
      const next=rentAt(s,home,titleAt(home,h))
      if(Math.abs(next-h.rent)>150)discuss(s,h,'房东提出续租价 '+next+' 元，家庭评估替代住所。')
      h.rent=next;h.leaseAt=s.now
    }
    if(!home.purchase&&(h.stress>46||!serviceable(home)||s.now-h.at>365*day&&members.some(a=>a.job&&a.job.minutes+a.job.returnMinutes>47))){
      const alternative=deliberate(s,h,home,members.filter(a=>a.family===h.id),offers,survey.rent,survey)
      if(alternative){
        place(s,h,alternative);h.stress=Math.max(0,h.stress-16)
      }
    }
  }
  for(const [h,a] of singles.values()){
    if(++batch%192===0)yield
    if(!h.local||a.partner||random(s)>.085)continue
    // Contacts are bounded, unlike the number of single adults in town.
    const candidate=a.contacts.map(id=>singles.get(id)).filter(Boolean).sort((x,y)=>x[0].id-y[0].id)
      .find(([k,b])=>k.local&&a.id!==b.id&&!b.partner&&!a.trip&&!b.trip&&Math.abs(a.age-b.age)<13&&!a.parentIds.some(id=>b.parentIds.includes(id))&&!b.parentIds.includes(a.id)&&!a.parentIds.includes(b.id))
    if(candidate)pair(s,h,candidate[0],a,candidate[1])
  }
  pensionsMonth(s)
}
export function verifyPeople(s){
  verifyPensions(s)
  verifySchools(s)
  verifyHiring(s)
  const seen=new Set(),c=s.census
  check([c.immigrated,c.emigrated,c.born,c.died,s.expected].every(n=>Number.isSafeInteger(n)&&n>=0),'人口台账含非法值')
  check(c.local===s.population&&s.population===c.immigrated-c.emigrated+c.born-c.died,'常住人口与出生、死亡、迁移记录不符')
  const expecting=new Map()
  for(const e of s.queue)if(e.kind==='birth'){
    const id=e.data.family,h=household(s,id)
    check(h&&h.birthDue===e.at&&!expecting.has(id)&&e.data.count===(h.birthCount||h.expected||e.data.count)&&
      Number.isInteger(e.data.count)&&e.data.count>0&&e.data.count<=4,'待产登记与日历不符')
    expecting.set(id,e.data.count)
  }
  for(const h of s.families){
    verifyReview(s,h)
    check(h.expected===(h.local?expecting.get(h.id)||0:0)&&!!h.birthDue===expecting.has(h.id),'家庭待产名额异常')
    if(!h.local)continue
    if(h.home)check(project(s,h.home)?.households.includes(h.id),'住房合同未登记')
    for(const id of h.memberIds){
      const a=person(s,id)
      if(!local(a))continue
      check(a.family===h.id&&!seen.has(id),'家庭成员重复')
      seen.add(id)
      if(a.job)check(firm(s,a.job.firm)?.workers.includes(a.id),'劳动合同不匹配')
      if(a.partner)check(person(s,a.partner)?.partner===a.id,'家庭关系不对称')
    }
  }
  check(seen.size===s.population&&s.people.filter(local).length===s.population&&s.population<=limit,'常住人数异常')
  check(s.expected===sum(s.families,h=>h.expected),'待产名额异常')
  for(const p of s.projects)if(p.units)check(p.households.length<=p.units,'住房超员')
  for(const f of s.firms){
    check(new Set(f.workers).size===f.workers.length,'员工重复登记')
    for(const id of f.workers)check(person(s,id).job?.firm===f.id,'雇员已离职')
    check(f.unpaid===money(sum(Object.values(f.dueWages))),'企业欠薪记录不符')
  }
  return true
}
