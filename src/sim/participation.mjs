// Keep the public list in full. The private assessment also includes
// neighbours who never signed. Moving, losing a job or leaving the city
// must not change the circumstances at the time of filing.
import {chance,check,clamp,dayIndex,household,person,project} from './common.mjs'

export const reviewPaths={
  silent:'没有居民公开联署',
  relief:'转交社会服务局核对误班损失',
  limit:'没有匹配的下一步调整',
  concurrent:'已有同类议案在审',
  limited:'部门关注度不足',
  unsupported:'未得到相关议员支持',
  approval:'部门申请规划者批准',
  delegated:'主管部门在授权内办理',
  motion:'列入议会议程',
  major:'议会通过后还需终审'
}
export const relistable=['silent','limited','unsupported','concurrent']
export function participation(s,bucket){
  const voice=[],roll=[]
  const date=dayIndex(s.now)
  for(const item of bucket){
    const [a,loss]=item
    const night=a.job?.shift==='night',arrears=a.payDue>0
    const ties=a.contacts.length
    const propensity=clamp(.08+a.civic*.47+loss*.004+ties*.012-(night?.14:0)-(arrears?.05:0),0,.98)
    const signed=chance(Math.imul(a.id,719)+date)<propensity
    if(signed)voice.push(item)
    const h=household(s,a.family)
    // Short positional rows avoid repeating property names in very large
    // petitions. The sign is the recorded decision, never recomputed from
    // rounded displayed probabilities.
    roll.push([signed?a.id:-a.id,h?.home||0,a.family,Math.round(loss*100),Math.round(a.civic*100),
      ties,Number(night),Number(arrears),Math.round(propensity*10000)])
  }
  return {voice,roll}
}
export function circumstance(row){
  const [id,home,family,loss,civic,contacts,night,arrears,odds]=row
  return {signed:id>0,id:Math.abs(id),home,family,loss:loss/100,civic,contacts,night:!!night,arrears:!!arrears,odds:odds/100}
}
// Follow the existing 140-case history. Exceptionally large cities keep
// detailed individual snapshots for the most recent 360k attendances,
// always including the entire newest cohort. Keep totals, provenance,
// public signatories, all financial claims and votes independent of this.
export function retainRolls(cases){
  let left=360000
  for(let i=cases.length-1;i>=0;i--){
    const r=cases[i]
    if(!r.roll)continue
    left-=r.roll.length
    if(left<0)delete r.roll
  }
}
export function verifyParticipation(s,policyInfo){
  const bad='社会诉求档案不完整'
  for(const r of s.community.cases){
    const p=r.reviewPath
    if(!p)continue  // Original files only stored a partial list of names.
    check(Object.hasOwn(reviewPaths,p.route)&&[0,1,2].includes(p.rank)&&p.population>=r.members&&
      Number.isFinite(p.loss)&&Number.isFinite(p.pressure)&&Number.isFinite(p.ability)&&
      p.seats>=r.representatives.length&&Array.isArray(r.signers)&&r.signers.length===r.voices&&r.voices<=r.members,bad)
    if(p.offer){
      const policy=policyInfo[p.offer.policy]
      check(Object.hasOwn(policyInfo,p.offer.policy)&&Number.isFinite(p.offer.before)&&Number.isFinite(p.offer.value)&&
        p.offer.value>=policy[1]&&p.offer.value<=policy[2]&&p.offer.before!==p.offer.value,bad)
    }
    if(!r.roll){
      check(r.signers.every(id=>person(s,id)?.id===id),bad)
      continue
    }
    check(Array.isArray(r.roll)&&r.roll.length===r.members,bad)
    const seen=new Set()
    let n=0
    for(const t of r.roll){
      check(Array.isArray(t)&&t.length===9&&t.every(Number.isSafeInteger),bad)
      const a=Math.abs(t[0])
      check(!seen.has(a)&&a>0&&person(s,a)&&(!t[1]||project(s,t[1]))&&household(s,t[2])&&
        t[3]>=0&&t[3]<=10000&&t[4]>=0&&t[4]<=100&&t[5]>=0&&t[5]<=14&&
        (t[6]===0||t[6]===1)&&(t[7]===0||t[7]===1)&&t[8]>=0&&t[8]<=9800,bad)
      seen.add(a)
      if(t[0]>0)check(r.signers[n++]===a,bad)
    }
    check(n===r.voices,bad)
  }
}
