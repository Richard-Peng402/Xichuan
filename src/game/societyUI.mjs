import {person,household} from '../sim/common.mjs'
import {goals,ambition} from '../sim/lifePlans.mjs'
import {levels,pastimes,strata} from '../sim/society.mjs'
import {n,moneyText,exact,stamp,short,nameOf,tag,btn,go,hint,head,actions,row,kv,stats,tabs,pages} from './ui.mjs'

const target=(s,a)=>a.aim||ambition(a,household(s,a.family))
const origin=a=>a.originBand===undefined?'':strata[a.originBand]
const advanced=a=>a.age>=18&&a.originBand!==undefined&&a.family!==a.originFamily
const time=r=>r.initial?'启用时估算':stamp(r.at-1).slice(0,7)
const path=(id,tab)=>'go:society:'+id+':'+tab
const price=q=>q.activity==='soldOut'?'未成交':q.bill?exact(q.bill):'免费'
const whom=(s,a)=>row(go('person',a.id),a.name+' · '+a.age+' 岁',household(s,a.family).name,a.achieved?'已达成':a.aim?stamp(a.aimSince):'新居民','person')

export function goalCard(s,a){
  if(!s.society||!a.aim&&(!a.local||!a.alive))return ''
  const key=target(s,a),q=a.lastOuting
  return row(path(key,'goals'),'人生目标 · '+goals[key][0],goals[key][1],a.achieved?'已达成':a.aim?'进行中':'待月评','person')+
    (q?row(go('project',q.project),pastimes[q.activity]+' · '+nameOf(s,q.project),short(q.at)+(q.contact?' · 结识了'+person(s,q.contact).name:''),price(q),q.bill?'shop':'park'):'')+
    (origin(a)?row(path('','generation'),'成长家庭 · '+origin(a),household(s,a.originFamily).name,advanced(a)?'已独立':'','people'):'')
}
export function bandCard(s,h){
  if(!s.society)return ''
  if(h.statusBand===undefined)return hint('月结后可查看家庭生活水平。')
  const change=h.bandChange
  return row(path(h.statusBand,'bands'),'家庭阶层 · '+strata[h.statusBand],change?stamp(change.at)+' 从「'+strata[change.was]+'」转入':'根据等值收入与净资产估算',h.trendBand!==h.statusBand?'趋向'+strata[h.trendBand]:'','people')+
    kv(['等值月收入',exact(h.equivalent)],['月结净资产',moneyText(h.netAssets)],['生活水平指数',n(h.livingIndex)])
}
function goalList(s,u){
  if(Object.hasOwn(goals,u.id)){
    const [label,condition]=goals[u.id]
    const members=s.people.filter(a=>a.local&&a.alive&&target(s,a)===u.id)
    return head(label,tag(n(members.length)+' 人'))+hint(condition)+pages(members,u.page,16,a=>whom(s,a),'暂时没有人选择这个目标。')+
      actions(btn('go:society','全部目标','back'))
  }
  const counts={}
  for(const a of s.people)if(a.local&&a.alive){
    const key=target(s,a)
    counts[key]=(counts[key]||0)+1
  }
  return head('常住居民的目标',tag('上月达成 '+n(s.society.history.at(-1).met)+' 人'))+
    Object.entries(goals).map(([k,[label,condition]])=>row(path(k,'goals'),label,condition,n(counts[k]||0)+' 人','person')).join('')+
    hint('每月复盘。职业目标影响岗位排序，置业目标影响购房意愿，健康与社交目标影响休闲去处。达成时满意度增加 3 点。')
}
function bands(s,u,v,r){
  if(/^[0-4]$/.test(u.id)){
    const matches=s.families.filter(h=>h.local&&h.statusBand===+u.id)
    return head('当前家庭 · '+strata[u.id],tag(n(matches.length)+' 户'))+
      pages(matches,u.page,16,h=>row(go('family',h.id),h.name,'等值收入 '+exact(h.equivalent)+' · 净资产 '+moneyText(h.netAssets),n(h.livingIndex),'people'))+
      actions(btn(path('','bands'),'全部阶层','back'))
  }
  return head('家庭生活水平',tag(time(r)))+stats(['等值月收入中位数',exact(r.median)],['基尼系数',n(r.gini,3)])+
    strata.map((label,i)=>row(path(i,'bands'),label,i===0?'低于 '+n(levels[0]):n(levels[i-1])+(i===4?' 及以上':' 至 '+n(levels[i]-1)),n(r.counts[i])+' 户','people')).join('')+
    hint('税后工资和区域养老金按家庭人数的平方根折算，衡量等值收入。生活水平指数另计折算后净资产的 0.2%，最多加 5,400 或减 1,200。连续两月落在同一新档才变动。基尼系数按家庭等值收入计算，越高越不均。')+
    head('月度变动')+pages(v.history.filter(x=>!x.initial).reverse(),u.page,8,x=>row('',time(x),'上升 '+n(x.higher)+' 户 · 下降 '+n(x.lower)+' 户',exact(x.median)),'首次月结后显示流动情况。')
}
function generation(s,u,r){
  const grown=s.people.filter(a=>a.local&&a.alive&&advanced(a)&&household(s,a.family).statusBand!==undefined)
  return head('独立后与成长家庭对照',tag(time(r)))+
    stats(['已独立',n(r.grown)+' 人'],['上升',n(r.gains)+' 人'],['下降',n(r.losses)+' 人'])+
    hint('未成年时首次记录成长家庭的阶层。成年后另立家庭，才将其当前家庭与成长家庭对照。成年迁入者不计。')+
    head('当前可追踪的居民')+pages(grown,u.page,16,a=>{
      const band=household(s,a.family).statusBand
      return row(go('person',a.id),a.name+' · '+a.age+' 岁',origin(a)+' → '+strata[band],band===a.originBand?'持平':band>a.originBand?'上升':'下降','person')
    },'还没有符合条件的居民。未成年人的成长家庭已在个人档案中记录。')
}
function leisure(s,u,v){
  const m=v.period
  return head('本月休闲',tag('新增联系 '+n(m.contacts)))+
    stats(['公园散步与运动',n(m.outings-m.paid)+' 次'],['到店消费',n(m.paid)+' 次'],['成交额',exact(m.spent)])+
    hint('有空的成年人会比较步程、渡轮候船时间、往返票价与家庭余钱。实际抵达后才扣款和出库，停业、缺货或余额不足可能导致空跑。本月未成交 '+n(m.missed)+' 次。')+
    head('近期到访')+pages(v.recent.slice().reverse(),u.page,10,q=>row(go('person',q.person),person(s,q.person).name+' · '+pastimes[q.activity],short(q.at)+' · '+nameOf(s,q.project)+(q.contact?' · 结识了'+person(s,q.contact).name:''),price(q),q.bill?'shop':'person'),'附近的公园和商店开放后，居民可安排午间外出。')+
    head('最近月结')+v.history.slice(-6).reverse().filter(x=>!x.initial).map(x=>row('',time(x),'到访 '+n(x.outings)+' 次 · 付费 '+n(x.paid)+' 次',exact(x.spent))).join('')
}
export function societyPanel(s,u){
  const v=s.society,title='人生与消费'
  if(!v)return [title,'people',hint('启用后，居民会根据人生目标择业、置业和外出消费。记录从当日开始，无需重开城市。')+actions(btn('enableSociety','启用居民生活','people','primary'))]
  const tab=u.tab||'goals',r=v.history.at(-1)
  const content=tab==='bands'?bands(s,u,v,r):tab==='generation'?generation(s,u,r):tab==='leisure'?leisure(s,u,v):goalList(s,u)
  return [title,'people',tabs(tab,{goals:'目标',bands:'阶层',generation:'代际',leisure:'休闲消费'})+content,actions(btn('go:population','居民档案','people'),btn('go:economy','产业与就业','factory'))]
}
