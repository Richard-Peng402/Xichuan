import {firmCredit} from './creditCycle.mjs'
import {updateRoll} from './school.mjs'
import {serviceOrders,prepareConsultants,consultantShift,settleConsulting} from './business.mjs'
import {recordFumes} from './environment.mjs'
import {carrySupply} from './wholesale.mjs'
import {workHours,shiftTimes as fixed} from './shifts.mjs'
import {accrueRent} from './reletting.mjs'
import {registerBusiness,creditDay,windUp,guaranteeLoss as netLoss} from './invoices.mjs'
import {sectors,catalog,goods} from './defs.mjs'
import {calendar,day,dayIndex,money,tonnes,sum,clamp,number,check,random,note,pushTail,project,firm,person,schedule} from './common.mjs'
import {serviceable,findRoute} from './network.mjs'
import {trade,activeDepot,stock,freightMode} from './logistics.mjs'
import {effectiveShare} from './projects.mjs'
import {addClaim,available,operatingPayment,revenue} from './finance.mjs'
import {submit,raise} from './council.mjs'
import {startTrip} from './traffic.mjs'

export const reliefNames={grant:'周转补贴',tax:'阶段减税',loan:'低息贷款',guarantee:'信贷担保',equity:'注资入股',purchase:'收购经营权'}
export const shiftTimes=fixed
const monthRecord=()=>({revenue:0,cost:0,wages:0,output:0,loan:0})
const initialDay=()=>({day:{signed:0,external:0,arrived:0,late:0,outside:0},night:{signed:0,external:0,arrived:0,late:0,outside:0}})
export function commission(s,p){
  if(!p.jobs)return
  const sector=p.sector||'public',industry=sectors[sector]
  const cash=industry?money(p.cost*.115):0,id=s.firms.length+1
  const f={id,project:p.id,name:p.name,sector,service:!industry,status:'active',opened:s.now,workers:[],max:p.jobs,target:p.jobs,
    baseWage:industry?.wage||6180,wage:industry?.wage||6180,price:industry?.price||0,
    skill:industry?.skill??(p.type==='clinic'||p.type==='school'?2:0),cash,capital:cash,publicEquity:effectiveShare(p),
    stock:{},pending:{},receivable:0,sold:0,produced:0,outputToday:0,weekSales:0,forecast:1,day:initialDay(),last:initialDay(),
    month:monthRecord(),records:[],loans:[],dueWages:{},unpaid:0,exemptUntil:0,guarantee:0,decisions:[],
    arrearsDays:0,stressDays:0,workforce:1,margin:0,losses:0,restructured:false,external:0,applied:0,refused:0}
  registerBusiness(f)
  s.firms.push(f);p.firm=id
  if(industry){
    const text='投产准备，项目资本中 '+cash+' 元作为周转金。'
    pushTail(f.decisions,{at:s.now,text})
    note(s,'企业',p.name+'开始按市场需求招聘，核定 '+f.max+' 个岗位。',1,{project:p.id,firm:f.id})
  }
}
export function capacities(f){
  const night=f.service||f.sector==='services'||f.sector==='farm'?0:Math.floor(f.target*.36)
  return {day:f.target-night,night}
}
export function worksToday(s,f){
  const d=calendar(s.now)
  if(d.work)return true
  const p=project(s,f.project)
  if(!f.service)return f.sector==='retail'||(d.dow===6&&f.sector!=='services')
  return ['power','water','depot','station','safety','clinic','park','recycle','venue'].includes(p.type)
}
export function employed(s,f,shift){
  return f.workers.filter(id=>person(s,id)?.job?.shift===shift).length
}
export function marketDay(s){
  carrySupply(s)
  const m=s.market,d=dayIndex(s.now)
  const trend=1+.18*Math.sin(d/173+.4)+.09*Math.sin(d/47)+.08*Math.sin(d/89)
  m.heat=money(clamp(trend*(m.credit?.demand??1)*(m.slumpUntil>s.now?.49:1),.33,1.43))
  m.interest=money(clamp(5.3-m.heat*1.35+(m.slumpUntil>s.now?2:0)+(m.credit?.spread||0),2,9))
  for(const [i,good] of Object.keys(goods).entries()){
    const sector=sectors[good],base=sector?.price||({ore:970,metal:18500,material:310})[good]
    const cycle=1+.108*Math.sin(d/32+i*5.3)+.04*Math.sin(d/8+i*2)
    m.prices[good]=money(base*cycle*(.67+m.heat*.33))
    m.imports[good]=tonnes((sector?sector.output*14:240)*clamp(1.4-.4*m.heat,.73,1.4))
    if(!sector)continue
    const competition=s.firms.filter(f=>f.sector===good&&f.status==='active').length
    m.demand[good]=good==='services'?serviceOrders(s,cycle):tonnes(sector.output*(.78+.26*Math.sqrt(competition))*m.heat*cycle*(good==='retail'?.08:1))
    m.wages[good]=Math.round(sector.wage*(.91+.09*m.heat)*cycle)
    m.employment[good]=Math.floor(9+17*clamp(1.65-m.heat,.24,1.5))
    m.external[good]=0
  }
  m.wages.public=6000;m.employment.public=40;m.external.public=0
  if(d%7===0)pushTail(m.records,{at:s.now,heat:m.heat,interest:m.interest,prices:{...m.prices}},108)
}
export function postSales(s,f,amount){
  f.cash=money(f.cash+amount)
  f.month.revenue=money(f.month.revenue+amount)
}
function buyInputs(s,f,depot){
  const def=sectors[f.sector],p=project(s,f.project)
  for(const [good,factor] of Object.entries(def.inputs)){
    const want=tonnes(def.output*f.forecast*factor*4-(f.stock[good]||0)-(f.pending[good]||0))
    if(want<.15||f.cash<=f.wage*2)continue
    let left=want
    const list=[]
    for(const supplier of s.firms){
      if(supplier.sector!==good||supplier.status!=='active'||!supplier.stock[good])continue
      const src=project(s,supplier.project)
      if(!src.on)continue
      const r=findRoute(s,src,p,freightMode(s))
      if(!r)continue
      list.push({src,price:supplier.price,cost:supplier.price+20+r.length*.032})
    }
    if(depot&&s.market.imports[good]>.01){
      const price=money(s.market.prices[good]*1.037)
      list.push({src:depot,price,cost:price+185,external:true})
    }
    list.sort((a,b)=>a.cost-b.cost)
    for(const {src,price,external} of list){
      const n=trade(s,external?'import':'domestic',good,Math.min(left,external?s.market.imports[good]:left,(f.cash-f.wage)/price),price,src.id,p.id)
      if(external)s.market.imports[good]=tonnes(s.market.imports[good]-n)
      left=tonnes(left-n)
      if(left<.01)break
    }
  }
}
function changeStrategy(s,f){
  if(f.sector==='services')return prepareConsultants(s,f)
  const def=sectors[f.sector],m=s.market,t=f.sector
  const oversupply=(f.stock[t]||0)/Math.max(1,def.output)
  f.forecast=clamp(.65*f.forecast+.35*(m.heat-.12*Math.max(0,oversupply-1)),.16,1)
  const gap=f.target-f.workers.length
  f.price=money(m.prices[t]*clamp(1.018-.026*oversupply+.075*(m.heat-1),.72,1.21))
  const opening=f.lease?.opening
  if(t==='retail'&&opening&&s.now<f.lease.start+30*day){
    if(opening.discount)f.price=Math.min(f.price,money(m.prices.retail*(1-opening.discount/100)))
    f.forecast=Math.min(f.forecast,opening.staff/f.max)
  }
  if(dayIndex(s.now)%7!==0)return
  const wage=f.wage
  if(gap>.36*f.target&&f.cash>f.baseWage*f.target*1.1)f.wage=Math.round(Math.min(f.baseWage*1.32,wage*1.023))
  else if(f.losses>=1||oversupply>4)f.wage=Math.round(Math.max(f.baseWage*.82,wage*.982))
  const target=clamp(Math.ceil(f.max*f.forecast*(f.stressDays>8?.68:1)),1,f.max)
  if(f.target!==target||wage!==f.wage){
    const text='预计订单 '+Math.round(f.forecast*100)+'%，库存约 '+oversupply.toFixed(1)+' 个满产日，招聘目标 '+target+' 人，月薪 '+f.wage+' 元。'
    pushTail(f.decisions,{at:s.now,text})
    f.target=target
  }
}
function grantCredit(s,f){
  if(f.loans.some(l=>l.principal>0&&l.kind==='bank'))return false
  const p=project(s,f.project)
  const collateral=p.cost*(f.lease?.024:.12)+sum(Object.entries(f.stock),([g,v])=>v*s.market.prices[g]*.52)
  const debt=sum(f.loans,l=>l.principal)+f.supplierCredit.owed
  const risk=s.market.credit?firmCredit(s,f):null
  const limit=risk?.limit??Math.max(0,collateral*.55-debt)
  const amount=Math.floor(Math.min(limit,Math.abs(f.cash)+f.wage*f.target*.45)/100)*100
  if(amount<15000){
    if(risk)pushTail(f.decisions,{at:s.now,text:'信用 '+risk.grade+' 级，抵押授信余量 '+Math.floor(limit)+' 元，本轮未达最低放款额。'})
    return false
  }
  const rate=money(s.market.interest+1.95+f.losses*.34+(risk?.premium||0))
  f.loans.push({kind:'bank',amount,principal:amount,rate,term:18,collateral:money(collateral),at:s.now,unpaid:0})
  f.cash=money(f.cash+amount)
  pushTail(f.decisions,{at:s.now,text:'以厂房和存货抵押，取得 '+amount+' 元周转贷款，年息 '+rate+'%。'})
  return true
}
export const guaranteeLoss=netLoss
function liquidate(s,f){
  const p=project(s,f.project)
  windUp(s,f)
  f.status='bankrupt';f.target=0;p.vacant=true;p.rebidAfter=s.now+30*day;p.issue='企业已清算，'+(p.type==='shop'?'铺面':p.type==='office'?'办公楼':'厂房')+'待租'
  s.visualVersion++
  note(s,'破产',f.name+'未能恢复偿付能力，进入清算，原有员工重新求职。',2,{firm:f.id,project:p.id})
  raise(s,'industry',22,'债权和岗位损失',{firm:f.id})
}
function serveLoan(s,f,l,m,p){
  const due=money(l.duePrincipal+l.dueInterest)
  const paid=money(Math.max(0,Math.min(due,f.cash-f.unpaid)))
  f.cash=money(f.cash-paid);m.loan=money(m.loan+paid)
  const interestPaid=Math.min(paid,l.dueInterest),repayment=money(paid-interestPaid)
  l.dueInterest=money(l.dueInterest-interestPaid);l.duePrincipal=money(l.duePrincipal-repayment)
  l.principal=money(l.principal-repayment)
  l.unpaid=money(due-paid)
  if(l.kind==='municipal'&&paid)revenue(s,paid,'贷款回收',p.name+' 偿还低息贷款',{firm:f.id})
  if(!l.principal&&l.guarantee){
    const guard=s.funds.guarantees.find(v=>v.id===l.guarantee)
    if(guard)guard.end=s.now
  }
}
export function economyDay(s){
  marketDay(s)
  creditDay(s)
  for(const f of s.firms){
    if(f.stack){f.lastStack=f.stack;f.stack=null}
    f.last=f.day;f.day=initialDay();f.lastProduction=f.outputToday;f.outputToday=0;f.external=0
    if(f.status!=='active'||f.service)continue
    for(const loan of f.loans){
      if(loan.unpaid>0&&f.cash>f.unpaid)serveLoan(s,f,loan,f.month,project(s,f.project))
    }
    if(f.cash<=0||f.unpaid>0||f.supplierCredit.late>0||f.loans.some(l=>l.unpaid>0)){
      f.stressDays++
      if(f.stressDays===1){
        note(s,'企业',f.name+'出现周转缺口，可查看财务状况并提议救助。',1,{firm:f.id})
        grantCredit(s,f)
      }
      if(f.stressDays===12&&!f.restructured){
        f.restructured=true
        for(const l of f.loans)if(l.kind==='bank')l.term+=6
        f.target=Math.max(1,Math.floor(f.target*.7))
        pushTail(f.decisions,{at:s.now,text:'压缩产能并与债权人协商延长还款期限。'})
      }
      if(f.stressDays>=30){liquidate(s,f);continue}
    }else f.stressDays=0
    const p=project(s,f.project)
    if(!serviceable(p))continue
    changeStrategy(s,f)
    buyInputs(s,f,activeDepot(s,p))
  }
}
export function staffExternal(s){
  const m=s.market
  for(const f of s.firms){
    const p=project(s,f.project)
    if(f.status!=='active'||!serviceable(p))continue
    if(!worksToday(s,f))continue
    const depot=activeDepot(s,p)
    if(!depot)continue
    const route=findRoute(s,depot,p,'coach')
    if(!route)continue
    const byShift=capacities(f)
    for(const shift of ['day','night']){
      const record=f.day[shift],need=byShift[shift]
      const signed=record.signed
      s.stats.jobs+=need
      const pool=m.employment[f.sector]-m.external[f.sector]
      const appeal=clamp((f.wage-52*route.cost)/m.wages[f.sector]-.22-route.minutes/120-(route.ferry?.15:0),0,1)
      const n=Math.max(0,Math.min(pool,Math.ceil((need-signed)*appeal)))
      record.external=n;f.external+=n;m.external[f.sector]+=n
      s.stats.unfilled+=Math.max(0,need-signed-n)
      // Anonymous workers ride in small shared vehicles. They use the real
      // streets, terminals and shift deadline, but never enter the population.
      const deadline=Math.floor(s.now/day)*day+workHours(f,shift)[0]
      const buffer=route.ferry?38:12
      for(let i=0;i<n;i+=3){
        const at=Math.max(s.now,deadline-buffer-route.minutes+Math.floor(random(s)*15))
        schedule(s,at,'outside',{firm:f.id,depot:depot.id,shift,count:Math.min(3,n-i),deadline},5)
      }
    }
  }
}
export function externalDeparture(s,d){
  const f=firm(s,d.firm)
  if(!f||f.status!=='active')return
  startTrip(s,{kind:'external',from:d.depot,to:f.project,mode:'coach',deadline:d.deadline,purpose:'work',count:d.count,ref:d})
}
export function externalArrival(s,d,report){
  const f=firm(s,d.firm)
  if(!f||f.status!=='active'||dayIndex(d.deadline)!==dayIndex(s.now))return
  const state=f.day[d.shift]
  if(!report.ok||report.late){
    state.late+=d.count;s.stats.externalLate+=d.count
  }
  if(report.ok){
    state.outside+=d.count
    if(!report.late){
      s.stats.external+=d.count;state.arrived+=d.count
      state.externalOnTime=(state.externalOnTime||0)+d.count
    }
    else{
      const duration=shiftTimes[d.shift][1]-shiftTimes[d.shift][0]
      const part=clamp(1-report.late/duration,0,1)
      if(part>0){
        state.lateArrived=(state.lateArrived||0)+d.count*part
        payOutside(s,f,money(d.count*part*f.wage*(d.shift==='day'?1:1.17)/26))
      }
    }
    updateRoll(s,f)
    // A returning vehicle occupies the same road network as incoming freight.
    const off=d.deadline+shiftTimes[d.shift][1]-shiftTimes[d.shift][0]
    if(off>s.now)schedule(s,off,'outsideReturn',d,5)
  }
}
export function externalReturn(s,d){
  const p=project(s,firm(s,d.firm)?.project)
  if(p&&p.status==='open')startTrip(s,{kind:'returning',from:p.id,to:d.depot,mode:'coach',purpose:'return',count:d.count,ref:d})
}
function payOutside(s,f,outside){
  if(!outside)return
  const p=project(s,f.project)
  if(f.service){
    const paid=operatingPayment(s,outside,'外聘人员工资',p.name+' 外聘岗位',{project:p.id},true)
    addClaim(s,'欠薪',money(outside-paid),f.name+' 外聘欠款',{firm:f.id})
  }else{
    f.cash=money(f.cash-outside);f.month.wages=money(f.month.wages+outside)
  }
}
export function attendance(s,shift,early=0){
  for(const f of s.firms){
    if(shift==='night'&&(f.transport?.early||0)!==early)continue
    const p=project(s,f.project),r=f.day[shift]
    if(f.status!=='active'||!worksToday(s,f))continue
    if(!p.on){f.workforce=0;continue}
    const capacity=capacities(f)[shift]
    if(!capacity)continue
    const staff=r.arrived
    if(shift==='day')f.workforce=clamp(staff/capacity,0,1)
    r.effective=staff
    const outside=money(r.outside*f.wage*(shift==='day'?1:1.17)/26)
    payOutside(s,f,outside)
  }
}
// Production consumes only unloaded inputs. A signed contract, an empty seat
// and a worker who actually arrived at the start of a shift are different facts.
export function manufacture(s,shift){
  for(const f of s.firms){
    const p=project(s,f.project),r=f.day[shift]
    if(f.status!=='active'||f.service||!serviceable(p))continue
    const def=sectors[f.sector]
    const staff=(r.effective||0)+Math.max(0,(r.lateArrived||0))*.6
    if(f.sector==='services'){consultantShift(f,staff);continue}
    let volume=def.output*staff/Math.max(1,f.max)
    const storage=def.output*10-(f.stock[f.sector]||0)
    volume=Math.min(storage,volume)
    for(const [good,ratio] of Object.entries(def.inputs))volume=Math.min(volume,(f.stock[good]||0)/ratio)
    volume=Math.floor(Math.max(0,volume)*1000)/1000
    if(!volume)continue
    for(const [good,ratio] of Object.entries(def.inputs))stock(f,good,-tonnes(volume*ratio))
    stock(f,f.sector,volume)
    f.outputToday=tonnes(f.outputToday+volume);f.produced=tonnes(f.produced+volume)
    f.month.output=tonnes(f.month.output+volume);s.stats.output=tonnes(s.stats.output+volume)
    if(p.type==='factory')recordFumes(s,f,volume)
    const overhead=money(volume*def.price*.093)
    f.cash=money(f.cash-overhead);f.month.cost=money(f.month.cost+overhead)
  }
}
export function sellDay(s){
  for(const g of Object.keys(sectors)){
    if(g==='services')continue
    const list=s.firms.filter(f=>f.status==='active'&&f.sector===g&&serviceable(project(s,f.project)))
    list.sort((a,b)=>a.price-b.price||a.id-b.id)
    // Competing factories offer part of today's stock to local processors
    // before accepting export orders. Goods still travel and require unloading.
    if(list.length){
      for(const buyer of s.firms){
        if(buyer.service||buyer.status!=='active')continue
        const recipe=sectors[buyer.sector],ratio=recipe.inputs[g]
        if(!ratio)continue
        const dest=project(s,buyer.project)
        if(!serviceable(dest))continue
        let need=tonnes(recipe.output*buyer.forecast*ratio*4-(buyer.stock[g]||0)-(buyer.pending[g]||0))
        for(const f of list){
          if(need<.01||buyer.cash<=buyer.wage*2)break
          if(!f.stock[g]||f.price>s.market.prices[g]*1.04+150)continue
          const n=trade(s,'domestic',g,Math.min(need,(buyer.cash-buyer.wage)/f.price),f.price,f.project,buyer.project)
          need=tonnes(need-n)
        }
      }
    }
    // Shops set aside the expected household basket for the evening.
    let retailNeed=g==='retail'?s.population*.002:0
    for(const f of list){
      const hold=Math.min(retailNeed,f.stock[g]||0)
      const stockNow=tonnes((f.stock[g]||0)-hold)
      retailNeed=tonnes(retailNeed-hold)
      const quota=Math.max(0,s.market.demand[g])
      const volume=tonnes(Math.min(stockNow,quota*clamp(1.05-(f.price/s.market.prices[g]-1)*4,0,1)))
      if(volume<=0)continue
      const depot=activeDepot(s,project(s,f.project))
      const sold=depot?trade(s,'export',g,volume,f.price,f.project,depot.id):0
      s.market.demand[g]=tonnes(quota-sold)
    }
  }
  settleConsulting(s,postSales)
}
export function settleBusiness(s){
  for(const f of s.firms){
    if(f.service||f.status!=='active')continue
    const p=project(s,f.project),m=f.month
    accrueRent(s,f,m)
    const storage=money(sum(Object.entries(f.stock),([g,n])=>n*s.market.prices[g])*.006)
    const cost=money(storage+f.capital*.016)
    f.cash=money(f.cash-cost);m.cost=money(m.cost+cost)
    for(const l of f.loans){
      if(l.principal<=0)continue
      const interest=money(l.principal*l.rate/1200)
      l.dueInterest=money((l.dueInterest||0)+interest)
      l.duePrincipal=money(Math.min(l.principal,(l.duePrincipal||0)+l.amount/l.term))
      m.cost=money(m.cost+interest)
      serveLoan(s,f,l,m,p)
      if(l.unpaid>0)f.stressDays=Math.max(1,f.stressDays)
    }
    const profit=money(m.revenue-m.cost-m.wages)
    const tax=money(Math.max(0,Math.min(f.cash,profit*s.policy.businessTax/100*(f.exemptUntil>s.now?.45:1))))
    if(tax){f.cash=money(f.cash-tax);revenue(s,tax,'企业所得税',f.name,{firm:f.id})}
    const dividend=f.unpaid||f.supplierCredit.late||f.loans.some(l=>l.unpaid)?0:money(Math.max(0,Math.min(f.cash-f.capital*.52,(profit-tax)*.32)))
    if(dividend){
      f.cash=money(f.cash-dividend)
      revenue(s,money(dividend*f.publicEquity),'经营分红',f.name,{firm:f.id})
    }
    f.margin=profit;f.losses=profit<0?f.losses+1:0
    pushTail(f.records,{...m,at:s.now,storage,profit,tax,dividend,cash:f.cash},72)
    f.month=monthRecord()
  }
}
export function offerRelief(s,id,kind,amount){
  const f=firm(s,id)
  check(f&&f.status==='active'&&!f.service,'请选择存续经营的企业')
  check(Object.hasOwn(reliefNames,kind),'不存在的救助方式')
  check(!s.motions.some(m=>m.type==='relief'&&m.data.firm===id&&m.status==='queued'),'已有救助议案')
  if(kind==='tax')amount=0
  else if(kind==='purchase')amount=Math.ceil(f.capital*(1-f.publicEquity))
  else number(amount,1000,Math.max(50000,f.capital*2),'救助金额',true)
  check(!['equity','purchase'].includes(kind)||f.publicEquity<1,'该企业已由政府全资持有')
  return submit(s,'relief',f.name+' · '+reliefNames[kind],{kind,firm:id,amount},'产业委员会')
}
export function enactRelief(s,m){
  const {firm:id,amount,kind}=m.data,f=firm(s,id)
  if(!f||f.status!=='active'){m.status='expired';return}
  if(kind==='tax')f.exemptUntil=s.now+180*day
  else{
    if(kind!=='guarantee'){
      check(available(s).cash>=amount,'救助资金不足')
      operatingPayment(s,amount,'企业救助',reliefNames[kind]+' · '+f.name,{firm:id,motion:m.id})
    }
    f.cash=money(f.cash+amount)
    if(kind==='loan')f.loans.push({kind:'municipal',at:s.now,amount,principal:amount,rate:1.6,term:24,unpaid:0})
    if(kind==='guarantee'){
      const guard={id:s.funds.guarantees.length+1,at:s.now,firm:id,amount,share:.6,motion:m.id}
      s.funds.guarantees.push(guard)
      f.loans.push({kind,amount,at:s.now,principal:amount,rate:s.market.interest,share:.6,term:24,guarantee:guard.id,unpaid:0})
    }
    if(kind==='equity'||kind==='purchase'){
      f.publicEquity=kind==='purchase'?1:clamp((f.publicEquity*f.capital+amount)/(f.capital+amount),0,1)
      f.capital=money(f.capital+amount)
    }
  }
  pushTail(f.decisions,{at:s.now,text:reliefNames[kind]+'方案生效，金额 '+amount+' 元。'})
}
