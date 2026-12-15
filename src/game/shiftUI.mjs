import {workHours,charterLimit} from '../sim/shifts.mjs'
import {person,project,firm,clock} from '../sim/common.mjs'
import {n,stamp,exact,moneyText,head,hint,list,row,btn,actions,go,stats,tag,kv,nameOf,tabs,pages,empty} from './ui.mjs'

export function transportRow(s,f){
  const x=f.transport
  if(!x||!x.to&&!x.runs)return ''
  const [start,end]=workHours(f,'night')
  const material=x.to?clock(start)+' – '+clock(end)+' · '+(x.charter?'企业包车':'自行返家'):'已恢复常规排班'
  return row('go:shift:'+f.id,'夜班接驳 · '+f.name,material,x.runs?n(x.rides)+' 人次':'排班','station')
}
export function shiftPanel(s,u){
  const f=firm(s,+u.id),x=f?.transport
  if(!x)return ['夜班接驳','station',empty('没有夜班记录。')]
  const [start,end]=workHours(f,'night'),tab=u.tab||'decision'
  const live=x.to&&f.status==='active'
  let body=head(f.name,tag(live?x.charter?'企业包车':x.early?'错峰下班':'常规班次':'往期记录'))+
    stats(['开行',n(x.runs)+' 班'],['送达',n(x.rides)+' 人次'],['企业支出',moneyText(x.spent)])+
    tabs(tab,{decision:'排班',manifest:'乘客',trips:'班车记录'})
  const recent=x.history.at(-1)
  if(tab==='decision'){
    if(live){
      const stop=project(s,x.to)
      body+=head('同一住址的夜班员工',tag(x.n+' 人'))+
        row(go('project',stop.id),stop.name,'夜班从 '+nameOf(s,f.project)+' 出发','','residence')+
        kv(['夜班时刻',clock(start)+' – '+clock(end)],['错峰提前',x.early+' 分钟'],['原排班回家用时',x.ordinary+' 分钟'],['调整后预计用时',x.expected+' 分钟'],
          ['原时刻乘公交',x.last==null?'无合适班次':x.last+' 分钟'],x.cost&&['估算单班包车成本',exact(x.cost)])+
        hint('企业按在岗人员的居住分布评估夜班。原排班与错峰方案均计入换乘和等候，前后工时相同。实际行程还受座位、路况和停运影响。')
    }
    if(x.motion)body+=row(go('motion',x.motion),s.motions[x.motion-1].title,'职工代表曾向党团表达诉求','议案','meeting')
    body+=head('包车账目')+
      kv(['累计车费',exact(x.spent-x.fees)],['企业承担桥渡费',exact(x.fees)],['满座未能搭乘',n(x.declined)+' 人次'],['取消或未到达',n(x.failed)+' 班'])+
      hint('每班 '+charterLimit+' 座，限本厂已下班员工。同时下班时，上次未能乘车的人优先。其余人自行选择回家方式。包车上船与其他车辆一起排队。')
  }
  if(tab==='manifest'){
    if(x.booking)body+=head('厂门候车',tag(clock(x.booking.at+2)+' 发车'))+list(x.booking.ids,id=>row(go('person',id),person(s,id).name,'等候班车','','person'))
    body+=recent?head('上次发车 · '+clock(recent.at+2),tag(recent.boarded+' / '+charterLimit+' 座'))+
      list(recent.ids,id=>{
        const a=person(s,id),r=a.journeys.findLast(v=>v.employer===f.id&&v.start===recent.at)
        return row(r?'journey:'+id+':'+r.id:go('person',a.id)+':trips',a.name,r?'查看个人行程':recent.arrival?'近期行程已更新':'正在途中',
          r?r.ok?r.minutes+' 分':'未送达':'档案','person')
      }):empty('尚未有包车发出。')
  }
  if(tab==='trips')body+=pages(x.history.slice().reverse(),u.page,10,r=>row(go('project',r.to),stamp(r.at+2,true)+' · '+r.boarded+' 人',nameOf(s,r.to)+' · '+(r.arrival?r.ok?clock(r.arrival)+' 到达':r.why:'途中'),exact(r.charge+r.toll),'station'),'没有包车支出。')
  return ['夜班接驳','station',body,actions(btn('go:firm:'+f.id+':staff','员工名册','people'),btn('go:policy','班次政策','time'))]
}
