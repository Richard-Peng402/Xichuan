import {day,clamp,money,sum} from './common.mjs'
import {available,nightDifference} from './finance.mjs'

// Consider both sailing capacity and the public share of dispatch costs.
// A light on-demand crossing with a standing crew can still be expensive.
export function nightEvidence(s,target){
  const policy=s.policy.nightFerry
  const before=s.motions.findLast(m=>m.status==='passed'&&m.type==='policy'&&m.data.key==='nightFerry'&&m.data.value===policy)
  const rows=s.history.slice(-28).filter(r=>(!before||r.at>before.votedAt)&&r.nightPeople!=null)
  const count=rows.length
  const passengers=sum(rows,r=>r.nightPeople),delays=sum(rows,r=>r.nightWait)
  const runs=sum(rows,r=>r.nightRuns),rejected=sum(rows,r=>r.nightMiss)
  const cost=nightDifference(s,target)
  const totals=s.funds.months.slice(-4,-1)
  const margin=totals.length?money(sum(totals,m=>m.income-m.expense)/totals.length):0
  const mean=totals.length?money(sum(totals,m=>m.expense)/totals.length):0
  const {cash,reserve}=available(s)
  return {policy,target,cost,margin,mean,count,passengers,runs,rejected,liquid:money(cash+reserve),at:s.now,
    wait:passengers?money(delays/passengers):0,earlier:before?.id||0,days:before?Math.floor((s.now-before.votedAt)/day):null}
}
export function considerNight(s,value){
  const d=nightEvidence(s,value)
  const more=value<d.policy
  const crisis=s.funds.crisis
  const needed=clamp(d.wait/24+d.rejected/Math.max(1,d.passengers)*5,0,1.45)
  const pressure=d.mean?clamp(1-d.liquid/d.mean,0,1):0
  const fee=more?clamp(d.cost*30/Math.max(1000,d.mean),0,.8):0
  const deficit=d.mean&&d.cost>0?clamp((30*d.cost-d.margin)/d.mean,0,1):0
  const strain=fee*60+deficit*22+(d.cost>0?pressure*15+(crisis?24:0):0)
  const recent=d.days!=null&&d.days<90?Math.max(0,1-d.days/90)*26:0
  const quiet=d.count>=10&&d.passengers<d.count*2&&d.rejected===0?9:0
  const avoid=recent*(crisis&&!more?.22:d.rejected>2?.35:1)
  const cutBenefit=d.cost<0?Math.min(14,-d.cost/65)+pressure*10+(crisis?12:0):0
  const scores=more?[
    60+needed*9-strain*.8-avoid-quiet,
    62+needed*12-strain*.47-avoid*.82-quiet,
    54-strain*1.3-avoid-quiet,
    64+needed*8-strain*.65-avoid-quiet
  ]:[
    51+cutBenefit*.65+quiet-needed*17-avoid,
    46+cutBenefit*.5+quiet-needed*20-avoid,
    57+cutBenefit-needed*4-avoid*.65,
    48+cutBenefit*.56+quiet-needed*14-avoid
  ]
  return {scores,labels:['夜间出行负担','末班接驳','新增公共运营费','水上公共交通'],block:''}
}
