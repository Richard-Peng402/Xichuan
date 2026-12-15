// A narrowly scoped supplemental appropriation. A missed departure is
// evidence, never a receivable: until a vote actually clears the budget,
// neither a household nor the treasury has a credit or a liability.
import {day,check,household,person,project,sum,clamp,money,note,pushTail} from './common.mjs'
import {familyEntry} from './housing.mjs'
import {available,operatingPayment} from './finance.mjs'

export const shares=[25,50,75]
export const allowance=(row,percent)=>money(row.loss*percent/100)
export const totalAid=(claims,percent)=>money(sum(claims,x=>allowance(x,percent)))
export function aidChoice(s,r,percent){
  check(r?.topic==='suspension'&&r.claims?.length,'没有可核对的误班记录')
  check(shares.includes(percent),'请选择有效的救助比例')
  const amount=totalAid(r.claims,percent),last=s.motions[r.motion-1]
  const remaining=available(s).cash
  let reason=''
  if(last?.status==='queued')reason='同一批误班已有待表决的方案'
  else if(last?.status==='passed'||r.paidAt)reason='该批次已经拨款'
  else if(s.now>r.at+30*day)reason='已超过三十天申请期'
  else if(last&&percent>=last.data.percent)reason='重新提案须降低支出'
  else if(remaining<amount)reason='一般预算可用余额不足'
  return {amount,percent,reason,remaining}
}
export function aidScores(s,d){
  const cash=available(s).cash
  const cost=clamp(45*d.amount/Math.max(cash,1),0,35)+(s.funds.crisis?14:0)
  const strength=clamp(d.voices/Math.sqrt(s.population||1)*3,0,9)
  const block=d.amount>cash?'一般预算可用余额不足，不能动用建设专户、项目贷款或其他已批准科目':''
  const percent=d.percent
  return {scores:[56+strength+percent*.19-cost,75-percent*.38-cost,67-percent*.48-cost*1.7,62-percent*.23-cost],
    labels:['受影响家庭与联署','用工稳定与运营责任','一次性支出与可用余额','交通公平与其他服务机会成本'],block}
}
export function payAid(s,m){
  const d=m.data,r=s.community.cases.find(x=>x.id===d.case)
  if(m.status!=='passed'||d.paidAt!=null)return
  check(!r?.paidAt&&d.amount===totalAid(d.claims,d.percent)&&available(s).cash>=d.amount,'误班救助未获足额授权')
  const paid=operatingPayment(s,d.amount,'停运救助',m.title,{motion:m.id,project:d.project})
  check(paid===d.amount,'误班救助支出不符')
  d.paidAt=s.now
  if(r)r.paidAt=s.now
  for(const q of d.claims){
    const h=household(s,q.family),a=person(s,q.person)
    const amount=allowance(q,d.percent)
    familyEntry(s,h,amount,'停运救助',{person:a.id,project:d.project,motion:m.id})
    pushTail(a.life,{at:s.now,text:project(s,d.project).name+'停运误班，事发时所在家庭收到救助 '+amount+' 元。'},28)
  }
  note(s,'财政',d.claims.length+' 人的停运救助已发给 '+d.households+' 户，合计 '+paid+' 元。',1,{motion:m.id,case:d.case})
}
function validateClaims(s,q){
  const seen=new Set()
  check(Array.isArray(q.claims)&&q.claims.length>0&&q.claims.length<=s.people.length,'停运误班清单缺失')
  for(const e of q.claims){
    check(Number.isInteger(e.person)&&person(s,e.person)&&!seen.has(e.person)&&Number.isInteger(e.family)&&household(s,e.family)&&
      Number.isSafeInteger(e.depart)&&e.depart<=s.now&&e.loss>0&&e.loss<=5000&&money(e.loss)===e.loss&&
      project(s,e.hub)?.type==='depot','重复或不完整的误班凭证')
    seen.add(e.person)
  }
}
export function verifyAid(s){
  const paid=new Set(),pending=new Set(),cases=new Map()
  for(const r of s.community.cases)if(r.topic==='suspension'){
    validateClaims(s,r)
    check(project(s,r.project)&&r.members===r.claims.length&&r.lost===money(sum(r.claims,q=>q.loss)),'停运诉求汇总错误')
    cases.set(r.id,r)
  }
  for(const m of s.motions)if(m.type==='interruptionAid'){
    const d=m.data,r=cases.get(d.case)
    validateClaims(s,d)
    check(project(s,d.project)&&shares.includes(d.percent)&&d.amount===totalAid(d.claims,d.percent)&&
      d.households===new Set(d.claims.map(e=>e.family)).size&&
      (m.status==='passed'?d.paidAt===m.votedAt&&d.paidAt<=s.now:d.paidAt==null),'救助拨款金额或日期错误')
    if(r)check(d.project===r.project&&JSON.stringify(d.claims)===JSON.stringify(r.claims),'停运凭证与救助案不符')
    if(m.status==='passed'||m.status==='queued'){
      for(const q of d.claims){
        const key=q.person+'/'+q.depart
        check(!paid.has(key)&&!pending.has(key),'停运救助重复申领')
        if(m.status==='passed')paid.add(key)
        else pending.add(key)
      }
    }
  }
  for(const r of cases.values())if(r.motion){
    const m=s.motions[r.motion-1]
    check(m?.type==='interruptionAid'&&m.data.case===r.id&&m.data.paidAt===r.paidAt,'救助案与家庭回单不符')
  }
}

