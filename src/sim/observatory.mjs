import {calendar,day,dayStart,sum,avg,money,tonnes,firm,person,project,pushTail} from './common.mjs'
import {available,principal,publicDeficit} from './finance.mjs'
import {catalog} from './defs.mjs'

export function observe(s){
  const home=s.families.find(h=>h.pilot)||s.families.find(h=>h.local)
  const workers=(home?.memberIds||[]).map(id=>person(s,id)).filter(a=>a.alive&&a.age>=18)
  const hq=s.projects.find(p=>p.type==='factory'&&p.firm)
  const company=firm(s,hq?.firm)
  const st=s.stats
  const ledger=s.funds.months.at(-1)
  const tax=ledger?.at===calendar(s.now).start?ledger.tax:0
  const bridge=s.projects.find(p=>p.type==='bridge'&&p.status!=='cancelled'&&p.status!=='removed')
  const commute=workers.flatMap(a=>a.journeys.filter(r=>r.at>=dayStart(s.now)&&r.ok&&['work','pickup','return','drop'].includes(r.purpose)))
  const work=commute.filter(r=>r.purpose==='work')
  const homeTrips=commute.filter(r=>r.purpose==='return')
  const mean=list=>list.length?money(avg(list,r=>r.minutes)):null
  const start=s.funds.months.at(-1)?.at
  return {at:s.now,pop:s.population,home:home?.id||0,industry:company?.id||0,
    employed:sum(s.firms,f=>f.workers.length),late:st.late,trips:st.trips,
    travel:st.trips?money(st.minutes/st.trips):null,halted:st.stranded,wait:st.denied,
    out:mean(work),back:mean(homeTrips),fare:money(sum(commute,r=>r.cost)),care:home?.lateFees||0,
    ferry:st.viaFerry,bridge:st.viaBridge,publicFees:bridge?.publicFees||0,
    approved:bridge?.status||'',capital:bridge?.finance?.spent||0,cost:bridge?.dailyCost||0,
    operator:bridge?.contract?.settled||0,open:bridge?.delivered||null,
    night:company?.day.night.arrived||0,nightSigned:(company?.day.night.signed||0)+(company?.day.night.external||0),
    output:company?.outputToday||0,exports:st.exports,firmTax:company?.records.at(-1)?.tax||0,
    funds:available(s).total,cash:available(s).cash,short:publicDeficit(s),debt:principal(s),tax,start:start||0}
}
export function record(s){
  const sample=observe(s)
  pushTail(s.samples,sample,760)
  if(s.population>0||sample.approved){
    const last=s.guide.marks??=[]
    if(!last.length||last.at(-1).approved!==sample.approved){
      pushTail(last,sample,120)
    }
  }
}
export function summary(s,at=s.now,days=7){
  const items=s.samples.filter(x=>x.at<=at&&x.at>at-days*day)
  if(!items.length)return null
  const weekly=key=>{
    const values=items.filter(x=>Number.isFinite(x[key]))
    return values.length?money(avg(values,x=>x[key])):null
  }
  const last=items.at(-1)
  return {...last,count:items.length,first:items[0].at,
    travel:weekly('travel'),fare:weekly('fare'),out:weekly('out'),back:weekly('back'),night:weekly('night'),nightSigned:weekly('nightSigned'),
    output:weekly('output'),ferry:weekly('ferry'),bridge:weekly('bridge'),cost:weekly('cost'),
    late:sum(items,x=>x.late),halted:sum(items,x=>x.halted),wait:sum(items,x=>x.wait),
    care:last.care-(s.samples.findLast(x=>x.at<items[0].at)?.care||0)}
}
export function beforeAndAfter(s){
  const p=s.projects.find(p=>p.type==='bridge'&&p.status==='open')
  const before=p?.comparison||summary(s,(p?.delivered||s.now)-1)
  const after=p&&p.delivered<s.now?summary(s,s.now,Math.min(7,Math.floor((s.now-p.delivered)/day))):null
  return {p,before,after}
}
