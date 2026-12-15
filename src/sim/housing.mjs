import {familyCredit,resaleAsk,homeTrade} from './creditCycle.mjs'
import {catalog} from './defs.mjs'
import {day,dayIndex,calendar,money,note,person,project,household,check,sum,clamp,pushTail,chance} from './common.mjs'
import {revenue} from './finance.mjs'

// Currency flows at the household boundary are recorded exactly once. The
// proceeds of a mortgage go to the seller, never into spendable family cash.
export function familyEntry(s,h,value,reason,refs={}){
  const v=money(value)
  if(!v)return
  h.cash=money(h.cash+v)
  if(s.society&&(reason.endsWith('工资')||reason==='工资税'||reason==='区域养老金')){
    h.earnedCents=(h.earnedCents||0)+Math.round(v*100)
  }
  // Eligible out-of-pocket amounts survive the rolling 88-item ledger.
  if(refs.eligible){
    const key=refs.eligible
    h.month[key]=money((h.month[key]||0)+(refs.eligibleAmount??Math.abs(v)))
  }
  if(v>0)h.month.income=money(h.month.income+v)
  else h.month.cost=money(h.month.cost-v)
  pushTail(h.ledger,{at:s.now,value:v,reason,balance:h.cash,...refs},88)
}
const discuss=(s,h,text)=>pushTail(h.discussion,{at:s.now,text},26)
export function valuation(s,p){
  if(!p.units)return Math.round(p.cost*(.48+.52*p.condition/100))
  const rent=(catalog[p.type].rent||0)*(1+((p.skin||0)%3)*.06)
  const occupied=p.households.length/p.units
  const quality=(.68+.32*p.condition/100)*(p.on?1:.83)
  const demand=clamp(.68+.23*(s?.market.heat||1)+.12*occupied,.68,1.24)
  const base=Math.max(1.1*p.cost/p.units,156*rent)
  return Math.round(base*quality*demand*(s?.market.credit?.houses??1)/100)*100
}
export function registerUnits(p){
  if(!p?.units||p.housing)return
  const share=p.finance?.share??1
  p.housing={sell:!share,quota:share?0:Math.ceil(p.units*.5),transactions:[],receipts:0,maintenance:0,tax:0,compensated:0,foreclosed:0,
    units:Array.from({length:p.units},(_,j)=>({
      unit:j+1,resident:p.households[j]||0,owner:0,lessor:p.owner,share,value:0,sold:0
    }))}
}
// Old saves with plain rental contracts are initialized on load or first use.
export function ensureHousing(s){
  for(const p of s.projects)if(p.units&&p.status==='open'&&!p.housing){
    registerUnits(p)
    for(const t of p.housing.units)if(t.resident)household(s,t.resident).unit=t.unit
  }
}
export function housingShare(p){
  const v=p.housing
  return v?sum(v.units,t=>t.share)/v.units.length:p.finance?.share??1
}
export function titleAt(p,h){
  if(!p?.housing)return null
  const unit=p.housing.units[h.unit-1]
  return unit?.resident===h.id?unit:p.housing.units.find(t=>t.resident===h.id)||null
}
export function assignUnit(s,h,p){
  registerUnits(p)
  const title=p.housing.units.find(t=>!t.resident&&!t.owner)
  check(title&&!p.purchase,'该住房没有可签约的空房')
  title.resident=h.id
  h.unit=title.unit;h.owner=false;h.leaseAt=s.now
}
function record(s,p,title,who,value,text,extra={}){
  pushTail(p.housing.transactions,{at:s.now,unit:title.unit,family:who,value,text,...extra},120)
}
export function monthlyPayment(principal,annual,months){
  const rate=annual/1200
  if(!principal)return 0
  return money(rate?principal*rate/(1-(1+rate)**(-months)):principal/months)
}
export function buyQuote(s,h,p){
  const title=titleAt(p,h)
  if(!title||title.owner)return null
  const consumers=h.memberIds.map(id=>person(s,id)).filter(a=>a?.local&&a.alive)
  const salaries=sum(consumers,a=>!a.payDue&&(a.job&&a.workDays>8||a.regional?.worked>8)?(a.job||a.regional).wage||0:0)
  const net=money(salaries*(1-s.policy.incomeTax/100))
  const price=resaleAsk(s,title,valuation(s,p))
  const risk=s.market.credit?familyCredit(s,h):null
  const buffer=Math.max(12000,consumers.length*6200+h.rent*3)
  const down=money(Math.min(price,Math.max(price*(risk?.down??.25),Math.min(price*.48,h.cash-buffer))))
  const loan=money(price-down),rate=money(s.market.interest+.55+(h.debt?1.04:0)+(risk?.premium||0))
  const months=300,instalment=monthlyPayment(loan,rate,months)
  const tax=money(price*s.policy.propertyTax/1200)
  const total=money(instalment+tax+30.44*p.upkeep/p.units)
  const committed=total+money(h.debt*.06)
  let reason=''
  if(p.purchase)reason='征收登记期间暂停产权交易'
  else if(!p.housing.sell)reason='本项目仅供出租'
  else if(!title.sold&&p.housing.units.filter(v=>v.sold).length>=p.housing.quota)reason='本项目保留其余长租房源'
  else if(!p.on||!p.connected)reason='等待公共服务恢复'
  else if(loan&&risk&&!risk.eligible)reason='信用评估未通过，暂缓发放新按揭'
  else if(h.stress>=50)reason='家庭开支压力较大'
  else if(s.now-(h.leaseAt??h.at)<90*day)reason='先租住三个月，观察工作和生活'
  else if(h.cash<down+buffer)reason='首付后无法保留应急存款'
  else if(committed>net*.34||net-total<consumers.length*1050)reason='收入不足以覆盖月供和日常支出'
  else if(total>h.rent*1.17&&p.type!=='villa')reason='继续租住更符合家庭预算'
  const eligible=!reason
  return {eligible,reason,price,down,loan,rate,months,instalment,tax,total,buffer,net}
}
function purchaseHome(s,h,p,t,q){
  const {price,down,loan,rate,months,instalment}=q
  const publicAmount=money(price*t.share)
  const seller=t.lessor
  if(publicAmount)revenue(s,publicAmount,'房屋出售',p.name+' '+t.unit+' 号房出售',{family:h.id,project:p.id})
  const resale=!!t.resale
  if(resale){
    p.housing.resaleReceipts=money((p.housing.resaleReceipts||0)+price-publicAmount)
    delete t.resale
  }else p.housing.receipts=money(p.housing.receipts+price-publicAmount)
  homeTrade(s,price,resale)
  if(loan&&s.market.credit)s.market.credit.flow.originations++
  familyEntry(s,h,-down,loan?'住房首付':'全款购买住房',{project:p.id})
  t.lessor=h.name;t.share=0;t.owner=h.id;t.value=price;t.sold=s.now
  h.owner=true;h.rent=0
  h.mortgage=loan?{original:loan,principal:loan,rate,instalment,months,opened:s.now,paid:0,interest:0,unpaid:0,missed:0,project:p.id,unit:t.unit}:null
  record(s,p,t,h.id,price,resale?'购入二手住房':'购买自住房',{seller,publicAmount})
  discuss(s,h,'一家人同意购买正在租住的 '+p.name+' '+t.unit+' 号房。首付 '+Math.round(down)+' 元'+(loan?'，约定月供 '+Math.round(instalment)+' 元。':'。'))
  if(h.pilot||p.housing.transactions.length===1)note(s,'住房',h.name+'买下'+p.name+'的住房。',1,{family:h.id,project:p.id})
}
export function closeTitle(s,h,p,t,amount,reason){
  const debt=h.mortgage
  const outstanding=debt?money(debt.principal+debt.unpaid):0
  const paid=money(Math.min(amount,outstanding))
  const balance=money(amount-paid),left=money(outstanding-paid)
  if(amount)familyEntry(s,h,amount,reason,{project:p.id})
  if(paid)familyEntry(s,h,-paid,'结清抵押贷款',{project:p.id})
  if(left)h.debt=money(h.debt+left)
  if(debt){
    h.lastMortgage={...debt,closed:s.now,settled:paid,unsecured:left}
    h.mortgage=null
  }
  record(s,p,t,h.id,amount,reason,{loanPaid:paid,net:balance})
  h.owner=false;t.owner=0
  t.lessor=reason==='产权征收补偿'?'市政府':'区域住房基金'
  t.share=reason==='产权征收补偿'?1:0
  return {loanPaid:paid,net:balance,unsecured:left}
}
function sellHome(s,h,p,t,foreclose){
  const value=Math.round(valuation(s,p)*(foreclose?.81:.976))
  const reason=foreclose?'抵押住房拍卖':'搬迁出售住房'
  closeTitle(s,h,p,t,value,reason)
  if(s.market.credit){
    t.resale={at:s.now,auction:foreclose,previous:h.id,value}
    if(foreclose){
      s.market.credit.flow.auctions++
      h.foreclosedAt=s.now
    }
  }
  const award=p.purchase?.awards?.find(a=>a.family===h.id)
  if(award&&!p.purchase.approved){
    award.family=0;award.name=t.lessor
  }
  if(foreclose){
    p.housing.foreclosed++
    h.stress=clamp(h.stress+16,0,100)
    h.rent=catalog[p.type].rent
    h.leaseAt=s.now
    discuss(s,h,'房贷连续三期未付，抵押房拍卖。与区域住房基金签订租约。')
    note(s,'住房',h.name+'的住房被拍卖，家庭改为租住。',1,{family:h.id,project:p.id})
  }
}
export function vacate(s,h,p){
  if(!p)return
  const t=titleAt(p,h)
  if(t){
    if(t.owner===h.id)sellHome(s,h,p,t,false)
    t.resident=0
  }
  p.households=p.households.filter(id=>id!==h.id)
  h.owner=false;h.unit=0;h.rent=0
}
function instalment(s,h,p,t){
  const m=h.mortgage
  if(!m?.principal)return
  const interest=money(m.principal*m.rate/1200)
  const due=money(Math.min(m.principal+interest,m.months<=1?m.principal+interest:m.instalment))
  const required=money(due+m.unpaid)
  const available=money(Math.max(h.cash-1200,0))
  const paid=money(Math.min(required,available))
  const interestPaid=Math.min(paid,money(interest+m.unpaid))
  const principal=money(paid-interestPaid)
  m.unpaid=money(interest+m.unpaid-interestPaid)
  m.principal=money(Math.max(0,m.principal-principal))
  m.interest=money(m.interest+interestPaid)
  m.paid=money(m.paid+principal)
  if(required>paid)m.missed++
  else{m.missed=0;m.months--}
  familyEntry(s,h,-interestPaid,'房贷利息',{project:p.id})
  familyEntry(s,h,-principal,'房贷本金',{project:p.id})
  if(m.missed){
    h.stress=clamp(h.stress+8,0,100)
    discuss(s,h,'本期月供不足，已连续 '+m.missed+' 期未足额还贷。')
  }
  if(m.missed>=3&&!p.purchase)sellHome(s,h,p,t,true)
  else if(!m.principal){
    h.lastMortgage={...m,closed:s.now,settled:0,unsecured:0}
    h.mortgage=null
    discuss(s,h,'抵押贷款全部还清，房屋仍由家庭持有。')
  }
}
export function housingMonth(s,h,p){
  const t=titleAt(p,h)
  if(!t)return
  if(h.owner){instalment(s,h,p,t);return}
  // Owners have already serviced their loan above. Skip a quote only if
  // buyQuote is unconditionally ineligible. Residents can still inspect it.
  if(p.purchase||!p.housing.sell||!p.on||!p.connected||h.stress>=50||s.now-(h.leaseAt??h.at)<90*day)return
  const q=buyQuote(s,h,p)
  if(!q?.eligible)return
  const preference=h.memberIds.map(id=>person(s,id)).filter(a=>a.alive&&a.age>=18)
  const stable=preference.some(a=>a.temper==='顾家'||a.temper==='稳健')
  const settling=s.society&&preference.some(a=>a.aim==='home')
  const desire=p.type==='villa'?.85:settling?.21:stable?.12:.052
  if(chance(s.initialSeed+h.id*317+dayIndex(s.now)*79)<desire)purchaseHome(s,h,p,t,q)
  else if(dayIndex(s.now-h.at)%90<32)discuss(s,h,'买得起自住住房，但家人希望暂时保留流动资金。')
}
export function rentDay(s,h,p,amount){
  const t=titleAt(p,h)
  const share=t?.share??p.finance?.share??1
  const city=money(amount*share)
  familyEntry(s,h,-amount,'租金 · '+p.name,{project:p.id,eligible:'rentPaid'})
  revenue(s,city,'租金收入',p.name,{project:p.id,family:h.id})
  const privateRent=money(amount-city)
  if(privateRent)p.privateRent=money((p.privateRent||0)+privateRent)
}
export function propertyDay(s,p){
  if(!p.housing||!p.units)return
  const book=p.housing
  let tax=0,operating=0
  for(const t of book.units){
    if(t.share===1)continue
    // Vacant privately owned homes incur tax and maintenance too.
    const amount=money((t.value||p.cost/p.units)*s.policy.propertyTax/36500*(1-t.share))
    const service=money(p.upkeep/p.units*(1-t.share))
    tax=money(tax+amount);operating=money(operating+service)
    if(t.owner){
      const h=household(s,t.owner)
      familyEntry(s,h,-amount,'自住房房产税',{project:p.id})
      familyEntry(s,h,-service,'住宅维护费',{project:p.id})
    }else p.privateRent=money((p.privateRent||0)-amount-service)
  }
  if(tax)revenue(s,tax,'房产税',p.name+' 住宅产权人',{project:p.id})
  book.tax=money(book.tax+tax);book.maintenance=money(book.maintenance+operating)
}
export function verifyTitles(s){
  const owners=new Set()
  for(const p of s.projects){
    if(!p.housing)continue
    check(p.housing.units.length===p.units,'住房分户数与核准套数不符')
    const onboard=new Set()
    for(const [i,t] of p.housing.units.entries()){
      check(t.unit===i+1&&t.share>=0&&t.share<=1,'住宅产权份额错误')
      if(t.resale)check(s.market.credit&&!t.owner&&t.lessor==='区域住房基金'&&t.share===0&&household(s,t.resale.previous)
        &&Number.isInteger(t.resale.at)&&t.resale.at<=s.now&&t.resale.at>=s.market.credit.since&&t.resale.value>=0
        &&typeof t.resale.auction==='boolean','二手房登记异常')
      if(t.resident){
        const h=household(s,t.resident)
        check(!onboard.has(t.resident)&&h?.unit===t.unit&&h.home===p.id,'住房合同与房号不符')
        onboard.add(t.resident)
      }
      if(t.owner){
        const h=household(s,t.owner)
        check(t.owner===t.resident&&h?.owner&&t.share===0&&!owners.has(h.id),'产权人与住房登记不匹配')
        if(h.mortgage){
          const m=h.mortgage
          check(m.project===p.id&&m.unit===t.unit&&m.principal>=0&&money(m.paid+m.principal)===m.original,'住房抵押记录异常')
        }
        owners.add(h.id)
      }
    }
    check(onboard.size===p.households.length&&p.households.every(id=>onboard.has(id)),'住宅重复出租或登记缺失')
  }
  for(const h of s.families)check(!h.owner&&!h.mortgage||owners.has(h.id),'家庭持有未登记产权')
  return true
}

