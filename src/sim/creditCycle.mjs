// A single local credit market. Existing contracts retain their rates.
// New limits use the last closed month, never a future outcome or UI query.
import {day,calendar,check,number,money,clamp,sum,note,pushTail,person,project} from './common.mjs'
const fraction=x=>Math.round(x*10000)/10000
const blank=()=>({sales:0,resales:0,turnover:0,auctions:0,originations:0})
export function enableCycle(s){
  check(!s.market.credit,'已启用本地信贷')
  s.market.credit={since:s.now,loss:s.invoices.writtenOff,pressure:0,houses:1,demand:1,spread:0,flow:blank(),history:[]}
  note(s,'市场','本地信贷开始按月评估。已签按揭与企业贷款保留约定利率。')
}
export function gradeOf(score){return score>=80?'A':score>=62?'B':score>=43?'C':'D'}
export function familyCredit(s,h){
  const pressure=s.market.credit?.pressure||0
  const delinquency=h.mortgage?.missed||0
  const repossessed=h.foreclosedAt&&s.now-h.foreclosedAt<365*day
  const wageDue=h.memberIds.some(id=>person(s,id)?.payDue>0)
  const raw=85+Math.min(8,h.cash/10000)-h.stress*.31-Math.min(25,h.debt/620)
    -(wageDue?10:0)-Math.min(40,delinquency*19)-(repossessed?32:0)-(h.cash<0?9:0)
  const score=clamp(Math.round(raw),0,100)
  const risk=clamp((76-score)/56,0,1)
  const limit=score<25?0:Math.floor(150*(1-risk*.74)*(1-pressure*.60))*100
  return {score,limit,grade:gradeOf(score),down:fraction(.25+risk*.14+pressure*.12),
    premium:money(risk*3.25),eligible:score>=43&&!(repossessed&&s.now-h.foreclosedAt<180*day)}
}
export function firmCredit(s,f){
  const pressure=s.market.credit?.pressure||0,receipts=f.supplierCredit
  const principal=sum(f.loans,l=>l.principal||0)
  const leverage=(principal+receipts.owed)/Math.max(1,f.capital)
  const liquidity=f.cash/Math.max(1,f.wage*f.target)
  const score=clamp(Math.round(84+clamp(liquidity*8,-20,11)-Math.min(26,leverage*18)
    -Math.min(19,f.losses*5)-Math.min(18,f.stressDays)
    -(f.unpaid>0?12:0)-(receipts.late>0?17:0)-(f.loans.some(l=>l.unpaid)?20:0)
    -Math.min(14,receipts.lost/Math.max(1,f.capital)*35)),0,100)
  const risk=clamp((78-score)/60,0,1)
  const collateral=project(s,f.project).cost*(f.lease?.024:.12)+sum(Object.entries(f.stock),([g,v])=>v*s.market.prices[g]*.52)
  const ltv=score<29?0:fraction(.55*(1-risk*.57)*(1-pressure*.59))
  const limit=money(Math.max(0,collateral*ltv-principal-receipts.owed))
  return {score,grade:gradeOf(score),premium:money(risk*4.1),ltv,limit,collateral}
}
export function homeTrade(s,value,resale){
  const c=s.market.credit
  if(!c)return
  c.flow.sales++
  c.flow.turnover=money(c.flow.turnover+value)
  if(resale)c.flow.resales++
}
export function resaleAsk(s,t,valuation){
  if(!t.resale)return valuation
  const age=Math.min(1,(s.now-t.resale.at)/(365*day))
  return Math.max(100,Math.round(valuation*(1-(t.resale.auction?.046:.012)-.07*age)/100)*100)
}
export function phaseName(c){
  return c.pressure>=.48?'紧缩':c.pressure>=.22?'承压':c.demand>=1.025?'扩张':'平稳'
}
export function settleCycle(s){
  const c=s.market.credit
  if(!c)return
  if(s.now===c.since)return
  check(c.history.at(-1)?.at!==s.now,'同一月份不能重复结算信贷')
  const before=phaseName(c),d=c.flow
  let units=0,occupied=0,listings=0,loans=0,late=0,short=0,families=0,earners=0,wagesLate=0,seeking=0
  let firms=0,distress=0,capital=0,bankrupt=0,writeOff=0,loanLoss=0,tax=0
  for(const p of s.projects)if(p.units&&p.status==='open'){
    units+=p.units;occupied+=p.households.length
    if(p.housing)for(const t of p.housing.units)if(t.resale)listings++
  }
  for(const h of s.families)if(h.local){
    families++
    if(h.mortgage){
      loans++
      if(h.mortgage.missed)late++
    }
    if(h.cash<0||h.stress>=50)short++
    for(const id of h.memberIds){
      const a=person(s,id)
      if(!a?.alive||!a.local||a.age<18||a.age>=65)continue
      earners++
      if(a.payDue>0)wagesLate++
      if(!a.job&&!a.regional)seeking++
    }
  }
  const from=c.history.at(-1)?.at??c.since
  for(const f of s.firms)if(!f.service){
    if(f.estate?.at>=from&&f.estate.at<s.now){
      bankrupt++
      loanLoss+=sum(f.loans,l=>l.kind==='bank'?l.loss||0:0)
    }
    if(f.status!=='active')continue
    firms++
    capital+=f.capital
    if(f.records.at(-1)?.at===s.now)tax+=f.records.at(-1).tax||0
    if(f.stressDays>=7||f.unpaid||f.supplierCredit.late||f.loans.some(l=>l.unpaid))distress++
  }
  writeOff=money(s.invoices.writtenOff-c.loss)
  c.loss=s.invoices.writtenOff
  // Small-sample credibility floors prevent a single opening/move from
  // moving the entire market. Impaired credit contracts faster than it heals.
  const vacancy=units?1-occupied/units:0
  const vacancyGap=units?(vacancy-.13)*Math.min(1,families/18):0
  const badHomes=clamp((late+2*d.auctions)/Math.max(6,loans+d.auctions),0,1)
  const badFirms=clamp((distress+bankrupt*2)/Math.max(3,firms+bankrupt),0,1)
  const losses=clamp((writeOff+loanLoss)/Math.max(60000,capital*.07),0,1)
  const fragility=short/Math.max(10,families)
  const jobs=clamp((seeking+wagesLate)/Math.max(20,earners),0,1)
  const trouble=clamp(badHomes*.83+badFirms*.61+losses*.32+fragility*.45+Math.max(0,jobs-.17)*.28,0,1)
  c.pressure=fraction(c.pressure+(trouble-c.pressure)*(trouble>c.pressure?.56:.19))
  c.spread=money(c.pressure*3.9)
  const sales=clamp(d.sales/Math.max(28,units),0,.12)
  const bids=sales-.66*d.auctions/Math.max(8,loans+d.auctions)
  const confidence=clamp(1+.46*bids-.36*vacancyGap-.27*c.pressure-.13*fragility,.58,1.32)
  c.houses=fraction(c.houses*.72+confidence*.28)
  const target=clamp(1-.37*c.pressure-.13*fragility-.12*Math.max(0,jobs-.15)+.20*(c.houses-1)+sales*.25,.46,1.14)
  c.demand=fraction(c.demand*.54+target*.46)
  const phase=phaseName(c)
  const record={from,at:s.now,...d,units,occupied,listings,loans,late,families,short,earners,seeking,wagesLate,
    firms,distress,bankrupt,writeOff,loanLoss:money(loanLoss),tax:money(tax),pressure:c.pressure,houses:c.houses,
    demand:c.demand,spread:c.spread,phase}
  pushTail(c.history,record,120)
  c.flow=blank()
  if(phase!==before){
    note(s,'市场',calendar(s.now).month+' 月信贷进入'+phase+'期。上期 '+late+' 户断供、'+distress+' 家企业偿付困难，新增信贷加息 '+c.spread+' 个百分点。',1)
  }
}
function verifyFlow(q){
  for(const key of ['sales','resales','auctions','originations'])number(q[key],0,1e8,'房屋成交套数',true)
  number(q.turnover,0,1e16,'成交金额')
  check(q.resales<=q.sales&&q.originations<=q.sales,'转售数量异常')
}
function verifyTerms(c){
  number(c.pressure,0,1,'信贷压力')
  number(c.houses,.58,1.32,'住宅价格系数')
  number(c.demand,.46,1.14,'市场需求')
  check(c.spread===money(c.pressure*3.9),'信用利差异常')
}
export function verifyCycle(s){
  const c=s.market.credit
  if(!c)return
  number(c.since,0,s.now,'信贷起期',true)
  number(c.loss,0,s.invoices.writtenOff,'供应链核销')
  verifyTerms(c);verifyFlow(c.flow)
  check(Array.isArray(c.history)&&c.history.length<=120,'信贷历史记录异常')
  let end=-1
  for(const r of c.history){
    check(r.at>r.from&&(end<0||end===r.from)&&r.at<=s.now&&calendar(r.at).date===1,'信贷结算日期异常')
    end=r.at
    verifyTerms(r);verifyFlow(r)
    check(phaseName(r)===r.phase&&r.occupied<=r.units&&r.late<=r.loans,'结算记录不一致')
    for(const key of ['units','occupied','listings','loans','late','families','short','earners','seeking','wagesLate','firms','distress','bankrupt'])number(r[key],0,1e9,'金融计数',true)
    for(const key of ['writeOff','loanLoss','tax'])number(r[key],0,1e16,'金融结算金额')
  }
}
