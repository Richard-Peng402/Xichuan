// Fictional intercity social insurance. Earnings are vested on payment,
// including arrears paid before retirement. The regional scheme is outside
// the city treasury. Only the separately voted supplement uses local money.
import {day,calendar,toMinute,household,money,check,pushTail} from './common.mjs'
import {familyEntry} from './housing.mjs'

export const pensionRules={age:65,base:1520,monthlyCap:16000,divisor:960,floor:2950,limit:680}
const record=a=>a.pension??={local:0,outside:0,credited:0,months:0,current:0,paidMonths:0}
const valid=n=>Number.isSafeInteger(n)&&n>=0
const cap=pensionRules.monthlyCap*100
export function wageCredit(s,a,amount,outside=false){
  if(!a.alive||!a.local||a.age<18||a.age>=65||amount<=0)return
  const r=record(a),month=calendar(s.now).start,cents=Math.round(amount*100)
  if(month!==r.last){
    r.first??=month
    r.months++;r.last=month;r.current=0
  }
  r[outside?'outside':'local']+=cents
  const added=Math.min(cents,cap-r.current)
  r.current+=added
  r.credited+=added
}
export function monthlyPension(a){
  const cents=a.pension?.credited||0
  return (pensionRules.base*100+Math.round(cents/pensionRules.divisor))/100
}
export const pensionGap=a=>money(Math.max(0,Math.min(pensionRules.limit,pensionRules.floor-monthlyPension(a))))
export function retire(s,a){
  const r=record(a)
  if(r.retired!==undefined)return
  r.retired=s.now
  r.due=calendar(s.now).end
  pushTail(a.life,{at:s.now,text:'年满 65 岁。下月起由区域统筹每月发放 '+money(monthlyPension(a))+' 元，市级补助另按预算核发。'},28)
}
// Pay once, after household restructuring and the close of the previous
// month, even to a household that is still looking for its next home.
export function pensionsMonth(s){
  const at=calendar(s.now).start
  if(s.now!==at||s.retirements?.last===at)return
  let count=0,paid=0,gaps=0,eligible=0
  for(const a of s.people){
    if(!a.alive||!a.local||a.age<65)continue
    const r=record(a)
    // Existing retirees in older archives enter at the first new month.
    if(r.retired===undefined){r.retired=at;r.due=at}
    if(r.due>at||r.lastPay===at)continue
    const h=household(s,a.family)
    const value=money(monthlyPension(a)),gap=pensionGap(a)
    familyEntry(s,h,value,'区域养老金',{person:a.id,eligible:'seniorGap',eligibleAmount:gap})
    r.lastPay=at;r.household=h.id;r.paidMonths++
    if(r.paidMonths===1)pushTail(h.discussion,{at,text:a.name+'首次领到区域养老金 '+value+' 元。'},26)
    paid+=Math.round(value*100)
    count++
    if(gap){eligible++;gaps+=Math.round(gap*100)}
  }
  if(!count&&!s.retirements)return
  const b=s.retirements??={paid:0,months:[],personMonths:0}
  b.last=at;b.paid+=paid;b.personMonths+=count
  pushTail(b.months,{at,count,paid,gaps,eligible},60)
}
// Use birthdays and already vested earnings in a draft. A person can move,
// earn more, or die before the appropriation takes effect.
export function retirementOutlook(s,year=calendar(s.now).year){
  const now=calendar(s.now),first=year===now.year?now.month:1
  const homes=new Set()
  let amount=0,count=0,entering=0
  for(const a of s.people){
    if(!a.local||!a.alive||a.age<63)continue
    let start=first
    if(a.age<65){
      const birth=calendar(a.bornAt??(a.birthday-1)*day)
      const length=calendar(toMinute(now.year,birth.month,1)).days
      const remaining=s.now<toMinute(now.year,birth.month,Math.min(length,birth.date),23,40)
      const when=now.year+65-a.age-(remaining?1:0)
      start=Math.max(first,12*(when-year)+birth.month+1)
      if(start>12)continue
      entering++
    }else if(a.pension?.due){
      const date=calendar(a.pension.due)
      start=Math.max(first,12*(date.year-year)+date.month)
      if(start>12)continue
    }
    const gap=pensionGap(a)
    count++
    if(!gap)continue
    homes.add(a.family)
    amount+=Math.round(gap*100)*(13-start)
  }
  return {count,entering,households:homes.size,amount:amount/100,need:money(amount*.12/(13-first))}
}
export function verifyPensions(s){
  const error='区域养老金与个人记录不符'
  let paid=0,personMonths=0
  const monthStart=t=>valid(t)&&t<=s.now&&calendar(t).start===t
  for(const a of s.people){
    const r=a.pension
    if(!r)continue
    check([r.local,r.outside,r.months,r.current,r.credited,r.paidMonths].every(valid)&&
      r.current<=cap&&r.current<=r.credited&&r.credited<=r.months*cap&&r.credited<=r.local+r.outside&&
      (r.months?monthStart(r.first)&&monthStart(r.last)&&r.last>=r.first&&r.credited>0&&r.current>0:
        !r.credited&&!r.local&&!r.outside&&r.first===undefined&&r.last===undefined),error)
    if(r.months){
      const x=calendar(r.first),y=calendar(r.last)
      check(r.months<=(y.year-x.year)*12+y.month-x.month+1&&r.credited-r.current<=(r.months-1)*cap,error)
    }
    if(r.retired!==undefined){
      check(valid(r.retired)&&r.retired<=s.now&&a.age>=65&&r.retired>=(r.last||0)&&
        (r.due===calendar(r.retired).end||r.due===r.retired&&monthStart(r.due)),error)
    }else check(!r.paidMonths&&r.due===undefined,error)
    if(r.paidMonths){
      check(monthStart(r.lastPay)&&r.lastPay>=r.due&&household(s,r.household),error)
      const x=calendar(r.due),y=calendar(r.lastPay)
      check(r.paidMonths===(y.year-x.year)*12+y.month-x.month+1,error)
      paid+=Math.round(monthlyPension(a)*100)*r.paidMonths
      personMonths+=r.paidMonths
    }else check(r.lastPay===undefined,error)
  }
  const b=s.retirements
  if(!b){check(!paid,error);return}
  check(monthStart(b.last)&&b.paid===paid&&b.personMonths===personMonths&&Array.isArray(b.months)&&
    b.months.length>0&&b.months.length<=60&&b.months.at(-1).at===b.last,error)
  let next=null,retained=0,slots=0
  for(const q of b.months){
    check(monthStart(q.at)&&(!next||next===q.at)&&[q.count,q.paid,q.eligible,q.gaps].every(valid)&&
      q.eligible<=q.count&&q.gaps<=pensionRules.limit*100*q.eligible&&q.paid>=q.count*pensionRules.base*100,error)
    next=calendar(q.at).end
    retained+=q.paid;slots+=q.count
  }
  check(retained<=paid&&slots<=personMonths&&(b.months.length===60||retained===paid&&slots===personMonths),error)
}
