import {fileChallenges} from './landReview.mjs'
import {day,check,note,person,household,money,sum,project,chance,schedule,pushTail} from './common.mjs'
import {valuation,closeTitle} from './housing.mjs'
import {assemblyBudget,buyLand} from './finance.mjs'
import {submit,raise} from './council.mjs'

export function proposeSales(s,id,allow){
  const p=project(s,id)
  check(p?.status==='open'&&p.housing&&!p.purchase&&(p.finance?.share||0)>0,'需要拥有公共产权的在用住宅')
  check(typeof allow==='boolean'&&p.housing.sell!==allow,'本项目的出售条件没有变化')
  check(!p.motions.some(id=>s.motions[id-1].type==='sales'&&s.motions[id-1].status==='queued'),'该住宅已有出售议案')
  const quota=allow?Math.max(1,Math.floor(p.units*.35)):0
  const m=submit(s,'sales',p.name+(allow?'向承租户开放购买':'停止新增产权出售'),{project:id,allow,quota},'住房局')
  p.motions.push(m.id)
  return m
}
export function housingVote(s,m){
  if(m.status!=='passed')return
  const p=project(s,m.data.project)
  if(!p?.housing||p.status!=='open'||p.purchase){m.status='expired';return}
  p.housing.sell=m.data.allow;p.housing.quota=m.data.quota
  const text=m.data.allow?'本次最多出售 '+m.data.quota+' 套自住房。住户按储蓄和贷款能力自行决定。':'停止新增出售，既有产权不变。'
  pushTail(p.history,{at:s.now,text},120)
  note(s,'住房',p.name+'，'+text,1,{project:p.id})
}
export function commuteOf(s,h,after=0){
  const trips=[]
  for(const id of h.memberIds){
    const a=person(s,id)
    for(const t of a?.journeys||[])if(t.ok&&t.start>=after&&t.purpose==='work')trips.push(t.minutes)
  }
  return trips.length?Math.round(sum(trips)/trips.length*10)/10:null
}
// Assess each interest separately. An award follows the registered property,
// never the tenant list. Public ownership has no external recipient.
export function assessment(p,s=null){
  const clearance=Math.round(p.cost*.018)
  const awards=[]
  const add=(name,share,basis,unit=0,family=0)=>{
    const amount=Math.round((1-share)*basis*1.12)
    if(amount<=0)return
    const found=awards.find(v=>v.name===name&&v.family===family)
    if(found){found.amount+=amount;found.units.push(unit)}
    else awards.push({name,amount,family,units:unit?[unit]:[]})
  }
  if(p.housing){
    const appraised=valuation(s,p)
    for(const t of p.housing.units)add(t.lessor,t.share,appraised,t.unit,t.owner)
  }else{
    const share=p.contract?.ended?1:p.finance?.share??1
    add(p.contract?.company||p.offer?.company||p.owner,share,valuation(s,p))
  }
  const compensation=sum(awards,a=>a.amount)
  return {clearance,awards,compensation,amount:clearance+compensation}
}
export function acquisitionCost(p,s=null){return assessment(p,s).amount}
export function exploreSale(s,id){
  const p=project(s,id)
  check(p?.status==='open'&&!p.purchase,'该设施不能协商收购')
  const v=assessment(p,s)
  check(v.awards.length,'市府已持有该设施全部产权')
  const buyers=v.awards.map((a,i)=>{
    const h=household(s,a.family)
    const reluctance=h?.local?.47+(h.school||h.care?.27:0)-h.stress*.003:
      p.contract?.operation?.78:p.units&&p.households.length>p.units*.7?.53:.37
    const accept=chance(s.initialSeed+p.id*11213+(a.family||i+1)*1561+Math.floor(s.now/(day*90)))>reluctance
    return {family:a.family,name:a.name,amount:a.amount,accept,reason:accept?'认可评估报价':h?'不愿打乱居住和通学安排':p.contract?'重视剩余经营期':'预期继续持有收益更高'}
  })
  const all=buyers.every(b=>b.accept)
  p.purchaseOffer={at:s.now,until:s.now+30*day,buyers,all,amount:v.amount}
  const refusals=buyers.filter(b=>!b.accept).length
  const text=all?'产权人愿按评估价协议转让，等待拨款表决。':refusals+' 名产权人拒绝转让。仍可按制度提出征收。'
  pushTail(p.history,{at:s.now,text},120)
  note(s,'土地',p.name+'，'+text,1,{project:p.id})
  return p.purchaseOffer
}
export function acquire(s,id,purpose){
  const p=project(s,id)
  check(p?.type!=='monument','观赏地标可直接移除，无须申请征收')
  check(p?.status==='open'&&!p.purchase&&!p.order&&!p.leaseOffer,'只可对已交付且没有施工或征收任务的设施发起改造')
  check(['公共工程','城市更新','商业开发'].includes(purpose),'请选择征收用途')
  const v=assessment(p,s)
  const moves=p.households.map(id=>{
    const h=household(s,id)
    return {family:id,unit:h.unit,owner:h.owner,rent:h.rent,school:h.school,care:h.care,work:commuteOf(s,h)}
  })
  const offer=p.purchaseOffer
  const agreement=!!(offer?.all&&offer.until>=s.now&&offer.amount===v.amount&&offer.buyers.every(b=>v.awards.some(a=>a.family===b.family&&a.name===b.name&&a.amount===b.amount)))
  const tenants=moves.filter(t=>!t.owner).length
  const description=agreement?'协议收购':v.awards.length?'征收':'市有设施拆除'
  p.purchase={purpose,description,agreement,at:s.now,...v,paid:0,owner:p.owner,tenantCount:tenants,moves}
  const m=submit(s,'acquire',p.name+description+'与清场',{project:id,amount:v.amount,purpose,compensation:v.compensation,
    clearance:v.clearance,agreement,tenants,affected:moves.length,source:assemblyBudget(s,v.amount,purpose)},'建设局',6)
  p.motions.push(m.id);p.purchase.motion=m.id
  pushTail(p.history,{at:s.now,text:'规划者批准'+purpose+'方案，等待'+description+'及清场拨款。'},120)
  fileChallenges(s,p,m)
  if(tenants)raise(s,'family',Math.min(35,tenants*3),p.name+'拟拆迁，租户自行寻找新住所。',{project:id})
  return m
}
export function landVote(s,p,m){
  const a=p.purchase
  if(!a||a.approved)return
  if(m.status!=='passed'){p.lastPurchase=a;p.purchase=null;return}
  // Existing pre-registry proposals keep their approved nominal amount.
  if(!a.awards){
    a.clearance=Math.min(a.amount,Math.round(p.cost*.018));a.compensation=a.amount-a.clearance
    a.awards=a.compensation?[{name:p.owner,amount:a.compensation,units:[],family:0}]:[]
  }
  a.source=buyLand(s,p,a.awards,a.clearance)
  for(const v of a.awards){
    v.paid=s.now
    if(v.family){
      const h=household(s,v.family),t=p.housing.units[v.units[0]-1]
      check(t.owner===h.id,'产权人在补偿前发生变动')
      Object.assign(v,closeTitle(s,h,p,t,v.amount,'产权征收补偿'))
      pushTail(h.discussion,{at:s.now,text:'征收补偿 '+v.amount+' 元。结清房贷后收到 '+v.net+' 元，交地后自行择居。'},26)
    }else{
      p.investorCompensation=money((p.investorCompensation||0)+v.amount)
    }
  }
  if(p.housing){
    p.housing.compensated=money(p.housing.compensated+a.compensation)
    for(const t of p.housing.units){t.share=1;t.lessor='市政府';delete t.resale}
  }
  a.paid=a.amount;a.approved=s.now;a.to=a.awards.map(v=>v.name).join('、')
  a.clearAt=s.now+(a.notice||7)*day
  schedule(s,a.clearAt,'remove',{project:p.id},1)
  const text='产权人补偿 '+a.compensation+' 元，清场费 '+a.clearance+' 元。'+(a.notice||7)+' 天后交地，租户自行择居。'
  pushTail(p.history,{at:s.now,text},120)
  note(s,'征收',p.name+'，'+text,1,{project:p.id})
}

