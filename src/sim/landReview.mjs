// Fictional municipal procedure. Filing a challenge does not grant a
// tenancy, spend money, or transfer title. The vote concerns the revised
// bill. All evidence survives an unsuccessful proposal or a later move.
import {day,dayStart,money,check,chance,clamp,project,person,household,note,schedule,sum,pushTail} from './common.mjs'
import {valuation} from './housing.mjs'
import {assemblyBudget} from './finance.mjs'

export function vacantForMoves(s,id){
  const sites=s.projects.filter(p=>p.id!==id&&p.units&&p.status==='open'&&p.connected&&p.on&&!p.purchase&&p.households.length<p.units)
  return sites.map(p=>({project:p.id,count:p.units-p.households.length}))
}
export function fileChallenges(s,p,m){
  const a=p.purchase
  if(!a.moves?.length)return
  const sites=vacantForMoves(s,p.id),vacant=sum(sites,v=>v.count)
  const rank=s.council.departments.housing.rank
  const head=s.council.departments.housing.candidates[s.council.departments.housing.current]
  const value=valuation(s,p),claims=[]
  let extra=0,requests=0
  for(const move of a.moves){
    const h=household(s,move.family)
    const adults=h.memberIds.map(id=>person(s,id)).filter(v=>v.local&&v.alive&&v.age>=18)
    const representative=adults.sort((a,b)=>b.civic-a.civic||a.id-b.id)[0]
    if(!representative)continue
    const care=!!(move.care||move.school),shortage=vacant<a.moves.length
    const refusal=p.purchaseOffer?.until>=s.now&&p.purchaseOffer.buyers.some(b=>b.family===h.id&&!b.accept)
    const t=p.housing.units[move.unit-1]
    // A recent recorded purchase is admissible as evidence of a higher
    // basis. An asking price or balance on a mortgage is not.
    const receipt=move.owner&&!a.agreement&&t.sold&&t.sold>=s.now-365*day?t.value:0
    const award=move.owner?a.awards.find(v=>v.family===h.id):null
    const correction=receipt&&award?Math.max(0,Math.round(receipt*1.12)-award.amount):0
    const propensity=clamp(representative.civic*.62+representative.contacts.length*.012+
      (care?.17:0)+(shortage?.26:0)+h.stress*.002-(representative.job?.shift==='night'?.13:0),0,.98)
    if(!refusal&&!correction&&!(care||shortage||h.stress>=50))continue
    if(!refusal&&!correction&&chance(s.initialSeed+7919*h.id+p.id*37+Math.floor(s.now/day))>=propensity)continue
    const request=care||shortage||h.stress>=50
    claims.push({family:h.id,person:representative.id,unit:move.unit,owner:move.owner,request,care,refusal:!!refusal,
      original:award?.amount||0,receipt:receipt||0,correction,reason:correction?'近期成交价高于估值':care?'保留托育或学位':
        shortage?'可租房源不足':refusal?'不接受原收购方案':'家庭开支压力大'})
    if(request)requests++
    extra+=correction
  }
  const review=m.land={sites,vacant,claims,requests,extra,initial:m.data.amount,value,rank,officer:head?.name||'',initialDue:m.due}
  a.notice=7
  // Under full delegation the office can put contested terms back before
  // the council. Even then it cannot authorise demolition or a transfer.
  if(extra)reviewAcquisition(s,m.id,'receipt')
  else if(rank===2&&head&&requests&&vacant<a.moves.length&&requests*head.ability>=a.moves.length*23){
    reviewAcquisition(s,m.id,'department')
  }else if(claims.length){
    note(s,'住房',p.name+'有 '+review.claims.length+' 户提交异议，表决前可复核补偿与交地期限。',1,{project:p.id,motion:m.id})
  }
}
function noticeTerm(review,affected){
  return review.requests&&(review.vacant<affected||review.claims.some(v=>v.care))?21:7
}
export function reviewAcquisition(s,id,source='planner'){
  const m=s.motions[id-1],review=m?.land
  check(m?.type==='acquire'&&m.status==='queued'&&review?.claims.length&&!review.resolution&&!m.reconsidered&&s.now<m.due,'目前没有可复核的征收异议')
  const p=project(s,m.data.project),a=p?.purchase
  check(p?.status==='open'&&a?.motion===id&&!a.approved&&!a.paid,'征收登记已经变更')
  const revised=[]
  for(const c of review.claims){
    if(!c.correction)continue
    const award=a.awards.find(v=>v.family===c.family&&v.units.includes(c.unit))
    check(award&&award.amount===c.original,'补偿登记与原权属不符')
    revised.push([award,c.correction])
  }
  const notice=noticeTerm(review,a.moves.length)
  for(const [v,extra] of revised){v.preReview=v.amount;v.amount+=extra}
  a.amount+=review.extra;a.compensation+=review.extra;a.notice=notice
  const d=m.data
  d.amount=a.amount;d.compensation=a.compensation
  d.source=assemblyBudget(s,d.amount,d.purpose)
  const due=m.due
  m.due+=3*day;m.revision++
  review.resolution={source,at:s.now,notice,previousDue:due,proposedDue:m.due,amount:a.amount}
  schedule(s,m.due,'vote',{motion:id,revision:m.revision},2)
  const text='复核 '+review.claims.length+' 户异议，'+(review.extra?'产权补偿增加 '+review.extra+' 元，':'补偿金额不变，')+
    '拨款通过后 '+notice+' 天交地。表决顺延三天。'
  pushTail(p.history,{at:s.now,text},120)
  note(s,'住房',p.name+text,1,{project:p.id,motion:id})
  return m
}
export function verifyLandReview(s){
  const bad='征收复核记录不一致'
  for(const m of s.motions){
    const r=m.land
    if(!r)continue
    const p=project(s,m.data.project)
    check(m.type==='acquire'&&p?.housing&&Array.isArray(r.sites)&&Array.isArray(r.claims)&&r.claims.length<=m.data.affected,bad)
    check([0,1,2].includes(r.rank)&&Number.isSafeInteger(r.value)&&r.value>0&&
      Number.isSafeInteger(m.data.affected)&&m.data.affected>0&&m.data.affected<=p.units&&
      r.initialDue===dayStart(m.submitted)+6*day+900,bad)
    const set=new Set()
    for(const v of r.sites){
      check(project(s,v.project)?.units>=v.count&&v.count>0&&v.project!==p.id&&Number.isSafeInteger(v.count)&&!set.has(v.project),bad)
      set.add(v.project)
    }
    check(sum(r.sites,t=>t.count)===r.vacant,bad)
    set.clear()
    const units=new Set()
    for(const c of r.claims){
      check(typeof c.owner==='boolean'&&typeof c.request==='boolean'&&typeof c.care==='boolean'&&typeof c.refusal==='boolean'&&
        Number.isSafeInteger(c.unit)&&!units.has(c.unit)&&typeof c.reason==='string'&&(!c.care||c.request),bad)
      units.add(c.unit)
      check(household(s,c.family)&&person(s,c.person)&&p.housing.units[c.unit-1]&&!set.has(c.family)&&
        Number.isSafeInteger(c.original)&&c.original>=0&&Number.isSafeInteger(c.receipt)&&c.receipt>=0&&
        (c.owner?c.original>0:!c.original&&!c.receipt)&&c.correction===Math.max(0,Math.round(c.receipt*1.12)-c.original),bad)
      set.add(c.family)
    }
    const v=r.resolution
    check(sum(r.claims,c=>c.correction)===r.extra&&r.requests===r.claims.filter(c=>c.request).length&&
      m.data.amount===money(m.data.compensation+m.data.clearance)&&m.data.amount===r.initial+(v?r.extra:0)&&(!r.extra||v),bad)
    const heard=m.hearing?2*day:0
    check(m.due===r.initialDue+heard+(v?3*day:0)+(m.reconsidered?3*day:0),bad)
    if(v){
      check(r.claims.length&&['planner','receipt','department'].includes(v.source)&&v.at>=m.submitted&&v.at<v.previousDue&&
        (v.previousDue===r.initialDue||v.previousDue===r.initialDue+heard)&&
        v.previousDue+3*day===v.proposedDue&&v.amount===m.data.amount&&v.notice===noticeTerm(r,m.data.affected),bad)
      check((v.source==='receipt')===(r.extra>0)&&
        (v.source!=='department'||r.rank===2&&r.requests>0&&r.vacant<m.data.affected)&&
        (v.source==='planner'||v.at===m.submitted),bad)
    }
    const a=p.purchase
    if(m.status==='queued')check(a?.motion===m.id&&!a.paid&&!a.approved&&s.queue.some(e=>e.kind==='vote'&&e.at===m.due&&e.data.motion===m.id&&e.data.revision===m.revision),bad)
    if(m.status==='passed')check(a?.motion===m.id,bad)
    if(a?.motion!==m.id)continue
    check(a.moves.length===m.data.affected&&a.tenantCount===m.data.tenants&&
      a.compensation===m.data.compensation&&a.clearance===m.data.clearance&&
      a.moves.filter(t=>!t.owner).length===m.data.tenants,bad)
    const moves=new Map(a.moves.map(q=>[q.family,q]))
    check(moves.size===a.moves.length,bad)
    for(const c of r.claims){
      const q=moves.get(c.family)
      check(q?.unit===c.unit&&q.owner===c.owner,bad)
      if(c.owner){
        const award=a.awards.find(w=>w.units.includes(c.unit))
        check(award&&award.amount===c.original+c.correction&&(!c.correction||award.preReview===c.original),bad)
      }
    }
    check(a.amount===m.data.amount&&a.amount===a.clearance+a.compensation&&sum(a.awards,w=>w.amount)===a.compensation&&a.notice===(v?.notice||7),bad)
    if(m.status==='passed')check(a.paid===a.amount&&a.approved===m.votedAt&&a.clearAt===a.approved+a.notice*day,bad)
    for(const q of a.moves){
      if(q.early)check(a.notice>7&&q.left===q.settled&&q.left>=a.approved&&q.left<a.clearAt&&q.newHome!==p.id&&!!project(s,q.newHome)?.units,bad)
      if(q.search)check(a.notice>7&&q.search.first>=a.approved&&q.search.first<=q.search.at&&q.search.at<a.clearAt&&
        Number.isSafeInteger(q.search.days)&&q.search.days>=1&&q.search.days<=a.notice&&
        Number.isSafeInteger(q.search.offers)&&q.search.offers>=0,bad)
      if(q.settled)check(q.left>=a.approved&&q.settled>=q.left&&q.newHome!==p.id&&
        !!project(s,q.newHome)?.units&&q.newRent>=0&&!!q.early===(q.settled<a.clearAt),bad)
    }
  }
}
