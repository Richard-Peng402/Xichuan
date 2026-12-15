import {shopOutlook} from './retailUI.mjs'
import {firm,project,money,sum} from '../sim/common.mjs'
import {termsForTenant} from '../sim/reletting.mjs'
import {n,pp,pct,exact,moneyText,stamp,short,tag,btn,link,actions,hint,head,tabs,kv,row,stats,go,pages} from './ui.mjs'

export function liquidation(s,f){
  const e=f.estate,p=project(s,f.project)
  if(!e)return ''
  return head('清算分配',tag(stamp(e.at)))+
    kv(['可分配财产',exact(e.available)],['回收存货 / 设备',moneyText(e.inventory)+' / '+moneyText(e.equipment)],
      ['转让债权 / 所得',moneyText(e.invoices)+' / '+moneyText(e.assigned)],['员工领回 / 损失',exact(e.wages)+' / '+exact(e.wageLoss)],
      ['贷款回收',exact(e.loanPaid)],['供应商回收 / 损失',exact(e.supplierPaid)+' / '+exact(e.supplierLoss)],
      ['公共贷款损失',exact(e.publicLoanLoss)],['政府担保责任',exact(e.guarantee)],['公共股权损失',exact(e.publicStakeLoss)],
      ['股东剩余财产',exact(e.remaining)])+hint('先补发欠薪，再偿还贷款与货款。贷款担保仅按扣除实际追偿后的净损失计算。')+
    (f.successor?row(go('firm',f.successor),firm(s,f.successor).name,'新经营单位','查看','factory'):p.vacant?tenant(s,p):'')
}
export function tenant(s,p){
  if(!p.vacant)return ''
  const offer=p.leaseOffer||termsForTenant(s,p)
  const title=shopOutlook(s,p)+head('原址再招商')
  if(offer.reason)return title+hint(offer.reason+'。','warn')
  return title+kv(['用途',offer.label],['投资人自备资金',exact(offer.capital)],['场地月租',exact(offer.rent)],['公共租金份额',pct(offer.share)])+
    (offer.start?hint('已签约，预计 '+stamp(offer.start)+' 复产。'):offer.motion?link('go:motion:'+offer.motion,'查看招租议案','vote'):
      hint('承租方按原用途另行招工，原企业债务不转入新公司。')+
      actions(btn('relet:'+p.id,offer.share?'申请招租':'联系产权人招租','meeting')))
}
export function creditPanel(s,u){
  const f=firm(s,+u.id)
  if(!f)return ['企业往来','finance',hint('企业已退出。')]
  const c=f.supplierCredit,b=s.invoices
  const include=r=>r.buyer===f.id||r.seller===f.id
  const active=Object.values(b.open).filter(include)
  const tab=u.tab||'due'
  const list=tab==='due'?active:tab==='history'?b.history.filter(include).reverse():active.filter(r=>r.status==='late')
  const data=head(f.name)+stats(['应收货款',moneyText(c.lent)],['应付货款',moneyText(c.owed)],['应付逾期',moneyText(c.late),c.late?'bad':''])+
    kv(['未交付货款',exact(f.receivable)],['在途赊销 / 赊购',exact(c.offered)+' / '+exact(c.reserved)],['累计收回',exact(c.recovered)],['已核销坏账',exact(c.lost)])+
    hint('本地企业可约定部分赊销。交付后有 14 个完整自然日的账期。逾期暂停新增信用，供应商承担买方破产损失。')+
    tabs(tab,{due:'未结',late:'逾期',history:'已结'})+
    pages(list,u.page,15,r=>{
      const buyer=f.id===r.buyer,other=firm(s,buyer?r.seller:r.buyer)
      const state={open:'到期',late:'逾期',paid:'结清',loss:'核销'}[r.status]
      return row(go('firm',other.id),other.name+' · 货单 #'+r.batch,(buyer?'应付 ':'应收 ')+moneyText(r.amount)+' · '+stamp(r.end||r.due)+' '+state,r.left?exact(r.left):r.lost?'损失 '+moneyText(r.lost):exact(r.paid),'depot',r.lost||r.status==='late'?'negative':'')
    },'当前没有这类货款。')
  return ['企业往来','finance',data,actions(btn('go:freight:'+f.id,'核对货运批次','depot'))]
}
