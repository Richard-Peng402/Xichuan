import {day,person,household} from '../sim/common.mjs'
import {shares,aidChoice,allowance} from '../sim/interruptionAid.mjs'
import {hint,btn,actions,row,stats,head,tag,n,exact,kv,go,stamp,pages,nameOf,empty,short,link} from './ui.mjs'

export function petitionAid(s,r){
  const previous=s.motions[r.motion-1]
  const choices=shares.map(percent=>aidChoice(s,r,percent))
  const summary=head('停运当日',tag(n(r.households)+' 户'))+
    kv(['误班对应税前日薪',exact(r.lost)],['最晚提案日',stamp(r.at+30*day,true)])+
    row('go:aid:c'+r.id,'核对人员与班次','接驳中断或月台停用时，按人、按班次登记一次',n(r.claims.length)+' 人','station')+
    link(go('downtime',r.project),'查看原停用时段','time')
  if(previous?.status==='passed')return summary+hint('议案已通过，款项已转给事发时所在家庭。')
  if(previous?.status==='queued')return summary+hint('拨款审议中。可参加听证，也可与党团会商。')
  const buttons=choices.filter(q=>!q.reason)
  return summary+(r.response&&!previous?hint(r.response):'')+
    head(previous?'调低标准后重新送审':'提议一次性救助')+
    (buttons.length?hint('按每人的税前日薪计算。议会表决时要有足额一般预算，不能挪用建设贷款、专户或已拨款项。')+
      buttons.map(q=>row('aid:'+r.id+':'+q.percent,'补助 '+q.percent+'%',exact(q.amount)+' · '+n(r.households)+' 户','提案','vote')).join(''):
      hint(choices[0].reason,'warn'))
}
export function receiptLine(m){
  const d=m.data
  return row(go('aid','m'+m.id),d.paidAt?'家庭到账回单':'救助清单',d.claims.length+' 人 · '+d.households+' 户 · 税前日薪的 '+d.percent+'%',d.paidAt?'已付':'查看','finance')
}
export function aidPanel(s,u){
  const key=String(u.id),isMotion=key[0]==='m',id=Number(key.slice(1))
  const r=!isMotion?s.community.cases.find(q=>q.id===id&&q.topic==='suspension'):null
  const m=isMotion?s.motions[id-1]:r&&s.motions[r.motion-1]
  const d=m?.type==='interruptionAid'?m.data:null
  const source=d||r
  if(!source?.claims)return ['误班清单','finance',empty('没有相应凭证。')]
  const paid=d?.paidAt!=null
  const body=head(nameOf(s,source.project),tag(paid?'已支付':d?'未支付':'未提案'))+
    stats(['误班',source.claims.length+' 人'],['涉及',source.households+' 户'],['比例',d?d.percent+'%':'待定'])+
    (d?kv([paid?'实际支出':'拟议支出',exact(d.amount)],paid&&['发放时间',stamp(d.paidAt,true)]):'')+
    hint('清单按误班当时的家庭登记。每笔救助单独取整到分。点击姓名下的家庭记录，核对到账与当日其他开支。')+
    pages(source.claims,u.page,10,q=>{
      const a=person(s,q.person),h=household(s,q.family)
      const payout=d?exact(allowance(q,d.percent)):'未定'
      return row('go:person:'+a.id+':work',a.name+' · '+short(q.depart),nameOf(s,q.hub)+' · 税前日薪',exact(q.loss),'person')+
        row('go:family:'+h.id+':money',h.name,paid?'停运救助到账':d?'提案金额，未支付':'原家庭流水',payout,'residence')
    })
  return ['误班清单','finance',body,actions(btn(go('downtime',source.project),'停用时段','time'),
    d?btn(go('motion',m.id),'表决与听证','vote','primary'):btn(go('community',r.id),'联署与提案','people','primary'))]
}

