import {requestBook,bureaus,sumBids} from '../sim/envelopes.mjs'
import {budgetYear,offerBudget,deliberations} from '../sim/annual.mjs'
import {budgetFor,keysFor,programmes,totalLines} from '../sim/programs.mjs'
import {available} from '../sim/finance.mjs'
import {calendar,money} from '../sim/common.mjs'
import {n,exact,moneyText,stamp,link,go,row,btn,actions,head,hint,kv,stats,tabs,list,field,input,select,empty,tag,pages} from './ui.mjs'

function programmeSums(lines,spent){
  return '<table class="benefitTable"><thead><tr><th>科目</th><th>拨款</th>'+(spent?'<th>已执行</th>':'')+
    '</tr></thead><tbody>'+keysFor(lines).map(k=>'<tr><th>'+programmes[k].name+'</th><td>'+exact(lines[k])+'</td>'+
      (spent?'<td>'+exact(spent[k])+'</td>':'')+'</tr>').join('')+'</tbody></table>'
}
const statuses={ready:'待生效',active:'执行中',closed:'已结清'}
function motionLink(m){
  return row(go('motion',m.id),'#'+m.id+'　'+m.title,m.sponsor+' · '+stamp(m.votedAt||m.due),
    m.status==='queued'?'待表决':m.status==='passed'?'已通过':'未通过','vote')
}
export function programmeLink(s){
  const y=calendar(s.now).year,q=budgetFor(s,y),queued=s.motions.findLast(m=>m.type==='annual'&&m.status==='queued')
  return row('go:annual','年度综合预算',queued?queued.data.year+' 年预算待表决':q?y+' 年 · '+statuses[q.status]+'　占用 '+moneyText(totalLines(q.left)):'核对上年收支，拟定增补金额','查看','calendar')
}
export function annualItem(m){
  const d=m.data
  return head(d.year+' 年分项拨款')+programmeSums(d.lines)+departmentTable(d.envelope)+
    kv(['提案时一般可用',exact(d.outlook.cash)],['预估年收支差',moneyText(d.outlook.net)])+
    (d.prior?link(go('motion',d.prior),'追溯前一稿','vote'):'')+
    link(go('annual',d.year),'查看拨款和执行情况','finance')
}
export function familyBenefits(h){
  if(!h.benefits?.length)return ''
  return head('民生补助到账')+list(h.benefits.slice(-5).reverse(),p=>
    row(go('motion',p.motion),programmes[p.key].name,stamp(p.at)+' · 符合 '+exact(p.claim),exact(p.value),'finance'))
}
export function readLines(value){
  return Object.fromEntries(Object.keys(programmes).map(k=>[k,value('line-'+k)]))
}
export function lineSummary(s,lines){
  const total=totalLines(lines),left=money(available(s).cash-total)
  const warning=Object.values(lines).some(x=>x<0||!Number.isSafeInteger(x))?'请用非负整数填写元数。':
    left<0?'超出可用一般预算 '+exact(-left)+'，请调低申请额。':''
  return {warning,html:kv(['增补合计',exact(total)],['通过后一般可用',exact(left),left<0?'bad':''])+
    (warning?hint(warning,'warn'):total?hint('此处只提请表决，通过后才会保留经费。'):hint('本稿只延续法定基本服务，增补额为零。'))}
}
function proposal(s,year){
  const d=offerBudget(s,year),o=d.outlook
  let body=head('一般预算估算',tag(d.stance+' · 财政局'))+
    stats(['年化收入',moneyText(o.income)],['年化支出',moneyText(o.expense)],['预估差额',moneyText(o.net)])+
    kv(['一般可用',exact(o.cash)],['建议保留的周转金',moneyText(o.buffer)],['已结月份',o.count+' / 12 个月'])+
    hint('测算取最近已结月份，周转金按一个月开支和到期欠款估算。建设专户、专项贷款和已有拨款不能用于增补。')
  if(d.reason){
    const last=d.history.at(-1)
    body+=hint(d.reason,'warn')+(last?motionLink(last):'')
    return [body,actions(btn('tab:actual','查看执行','finance'))]
  }
  const text='根据最近三个月家庭实际支出估算，新增租客、通勤改道和托育安排都可能改变支出。'
  body+=head('拟定 '+year+' 年额度（元）')+hint(text)+keysFor(d.lines).map(k=>{
    const p=programmes[k]
    const desc=k==='senior'?'预计领取养老金 '+n(o.seniors.count)+' 人 · 其中新增 '+n(o.seniors.entering)+' 人 · 折算年需':k==='reserve'?'储备目标缺口':'近三个月 '+n(o.households[k])+' 户 · 估算年需'
    return field(p.name,input('line-'+k,d.lines[k],0,Math.floor(o.cash)))+hint(desc+' '+moneyText(o.need[k])+'。'+p.text)
  }).join('')+'<div id="programmeCheck">'+lineSummary(s,d.lines).html+'</div>'
  body+=envelopeDraft(requestBook(s,year,o,d.amount),d.amount)
  if(d.history.length)body+=head('本年度此前的表决')+list(d.history.slice(-3).reverse(),motionLink)
  return [body,actions(btn('recalcAnnual','恢复建议','rotate'),btn('annualBill:'+year,'提交议会','vote','primary'))]
}
function current(s,u,year){
  const q=budgetFor(s,year),history=deliberations(s,year),last=history.at(-1)
  if(!q){
    const pending=last?.status==='queued'
    let body=hint(pending?'预算尚待表决。未获批准前，不能提前占用资金。':last?'预算未获通过。基本服务、合同与工资继续执行，增补项目没有拨款。':'这个年度还没有增补拨款。原有政策、基本服务与合同继续执行。')
    body+=head('提案与修订')+list(history.slice().reverse(),motionLink,'暂时没有年度提案。')
    body+=head('起草和审批')+hint('财政局有日常授权并取得十二个已结月的收支记录后，每年 11 月 5 日提请审议下一年度预算。议会否决后，财政局可在两周后改稿。规划者也能另提新案。')
    if(s.council.interim)body+=hint('首届民选议会成立后开放民生预算提案。')
    return [body,actions(pending?btn(go('motion',last.id),'查看表决','vote','primary'):btn('tab:draft','查看草案','meeting','primary'))]
  }
  const spent=totalLines(q.spent),left=totalLines(q.left)
  let body=head(year+' 年授权',tag(statuses[q.status],q.status==='closed'?'':'good'))+
    stats(['批准额度',moneyText(q.amount)],['已经执行',moneyText(spent)],['保留待付',moneyText(left)])+
    programmeSums(q.lines,q.spent)+departmentTable(q.envelope)+
    (q.status==='closed'?kv(['未用额度转回',exact(totalLines(q.released))]):'')+
    hint('应急储备在生效日划转。其余科目按剩余月份分配，月底按家庭实付费用或当月养老金差额核算，额度不够时同比例发放。结余留到后续月份，年末解除占用。')
  if(q.months.length){
    const selected=q.months.find(x=>x.month===+u.month)||q.months.at(-1)
    const opts=Object.fromEntries(q.months.map(p=>[p.month,p.month+' 月']))
    body+=head('每月到账')+field('核算月份',select('benefitMonth',selected.month,opts,'核算月份'))+
      list(Object.entries(selected.lines),([k,b])=>row('',programmes[k].name+' · '+n(b.families)+' 户','符合 '+exact(b.eligible)+' · 限额 '+exact(b.cap),exact(b.paid),'finance'))
    const recipients=[]
    for(const h of s.families){
      const matches=h.benefits?.filter(p=>p.at===selected.at&&p.motion===q.motion)
      if(matches?.length)recipients.push([h,matches])
    }
    if(recipients.length){
      body+=head('可追溯的家庭回单')+hint('每户保留最近 36 笔补助。选择家庭查看个人账本。')+
        pages(recipients,u.page,7,([h,matches])=>row(go('family',h.id)+':money',h.name,
          matches.map(p=>programmes[p.key].name).join('、'),exact(money(matches.reduce((sum,p)=>sum+p.value,0))),'residence'))
    }
  }else body+=empty('预算生效后的每月最后一晚核算实付金额。')
  return [body,actions(btn(go('motion',q.motion),'拨款表决','vote'),btn('go:ledger','市府流水','finance','primary'))]
}
export function annualPanel(s,u){
  const c=calendar(s.now),year=+u.id||(budgetFor(s,c.year)?c.year:budgetYear(s))
  const tab=u.tab||'actual'
  let body=tabs(tab,{actual:'执行',draft:'起草',archive:'历年'})
  let foot=''
  if(tab==='archive'){
    const motions=s.motions.filter(m=>m.type==='annual')
    const years=[...new Set(motions.map(m=>m.data.year))].sort((a,b)=>b-a)
    body+=head('按授权年度查看')+list(years,y=>{
      const q=budgetFor(s,y),b=deliberations(s,y),t=b.at(-1)
      return row(go('annual',y),y+' 年 · '+(q?statuses[q.status]:t.status==='queued'?'审议中':'未获拨款'),
        b.length+' 份提案'+(q?' · 已执行 '+moneyText(totalLines(q.spent)):''),q?moneyText(q.amount):'查看','calendar')
    })+head('原有收支决算')+list(s.community.yearly.slice(-10).reverse(),q=>row('',q.year+' 年 · '+n(q.population)+' 人','收入 '+moneyText(q.income)+' · 支出 '+moneyText(q.cost),moneyText(q.income-q.cost)))
  }else{
    const choices={[c.year]:c.year+' 年'}
    if(c.month>=10)choices[c.year+1]=c.year+1+' 年'
    choices[year]=year+' 年'
    body+=field('预算年度',select('benefitYear',year,choices,'预算年度'))
    const page=tab==='draft'?proposal(s,year):current(s,u,year)
    body+=page[0];foot=page[1]
  }
  return ['年度综合预算','calendar',body,foot]
}

function totals(b){
  return head('本期收支测算',tag(b.days+' 天'))+
    kv(['按期预计一般收入',moneyText(b.income)],['公共及外聘工资',moneyText(b.pay)],['合同履约 / 偿债',moneyText(b.contracts)+' / '+moneyText(b.debt)],
      ['其他支出及待偿欠款',moneyText(b.fixed-b.pay-b.debt-b.contracts)],['已锁定建设款 / 待提款',moneyText(b.capital)+' / '+moneyText(b.loan)],['独立应急储备',moneyText(b.reserve)])+
    hint('工资、合同和债务按既有义务支付。建设专项逐项审议。一般可用余额与预计收入扣除上述经常支出，再由民生补助和各部门竞争。')
}
function departmentTable(b){
  if(!b)return ''
  return totals(b)+head('部门运维',tag('合计 '+moneyText(sumBids(b.lines))))+
    '<table class="benefitTable"><thead><tr><th>部门</th><th>申请</th><th>核定</th>'+(b.spent?'<th>实付</th>':'')+'</tr></thead><tbody>'+
    Object.keys(bureaus).filter(k=>b.need[k]).map(k=>'<tr><th>'+bureaus[k]+'</th><td>'+moneyText(b.requested[k])+'</td><td>'+moneyText(b.lines[k])+'</td>'+(b.spent?'<td>'+moneyText(b.spent[k])+'</td>':'')+'</tr>').join('')+
    '</tbody></table>'+hint('部门支出随服务和工程状态按日支付，实际到款还受现金与储备约束。仅列有在营设施的部门。')
}
function balance(budget,used){
  const left=budget-used
  return kv(['可分配总额',exact(budget)],['运维与增补',exact(used)],[left<0?'超额':'余量',exact(Math.abs(left)),left<0?'bad':''])+
    (left<0?hint('超出总额，须压缩一项或多项经费。','warn'):'')
}
function envelopeDraft(b,aid){
  return totals(b)+head('部门竞争拨款',tag('元'))+hint('按在营设施测算。压低经费会影响养护和服务容量。无运维申请的部门保留法定职责，新增建设另案审议。')+
    Object.keys(bureaus).filter(k=>b.need[k]).map(k=>field(bureaus[k],input('office-'+k,b.lines[k],0,Math.ceil(1.5*b.need[k])))+
      hint('现行标准 '+exact(b.need[k])+'　申请 '+exact(b.requested[k]))).join('')+
    '<div id="envelope" data-cap="'+b.ceiling+'">'+balance(b.ceiling,sumBids(b.lines)+aid)+'</div>'
}
export function readAllocations(get){
  return Object.fromEntries(Object.keys(bureaus).map(k=>[k,get('office-'+k)]))
}
export function updateCeiling(get){
  const field=document.getElementById('envelope')
  if(!field)return false
  const cap=+field.dataset.cap,total=sumBids(readAllocations(get))+totalLines(readLines(get))
  const invalid=Object.keys(bureaus).some(k=>{
    const input=document.getElementById('office-'+k)
    return input&&!input.validity.valid
  })
  field.innerHTML=balance(cap,total)+(invalid?hint('运维额度必须是 0 到现行标准 150% 之间的整数。','warn'):'')
  return invalid||total>cap
}
