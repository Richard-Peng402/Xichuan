import {responsePlan,conversion} from '../sim/responsePlan.mjs'
import {emergencyTypes,stationStatus,stationKind,responseStatus} from '../sim/response.mjs'
import {project,person,household} from '../sim/common.mjs'
import {n,exact,moneyText,pct,stamp,short,nameOf,head,hint,list,row,btn,actions,go,stats,tag,kv,empty,pages,tabs,field,select} from './ui.mjs'

const glyph=kind=>kind==='medical'?'clinic':'safety'
function callRow(s,r){
  const t=emergencyTypes[r.type]
  return row(go('responseCall',r.id),(r.drill?'演练 · ':'')+t.name+' · '+nameOf(s,r.site),
    short(r.at)+' · '+(r.result||nameOf(s,r.station)),r.minutes!=null?r.minutes+' 分钟':responseStatus[r.state],glyph(r.type),r.state==='missed'?'negative':'')
}
export function responseProject(s,p){
  const q=stationStatus(s,p)
  let body=''
  if(q){
    body+=row('go:response',emergencyTypes[q.kind].base,q.problem||'空闲 '+(q.teams-q.busy)+' / '+q.teams+' 组',
      q.kind==='medical'?'住院 '+q.occupied+' / '+q.beds:'出勤记录',p.type)
  }
  const role=conversion(p),target=responsePlan[role]
  if(!p.response&&target){
    body+=head('原址改设'+target.name)+hint(target.description)
    if(p.contract?.operation)body+=hint('现有经营合同生效期间不改变用途。')
    else if(!p.purchase&&!p.order&&!p.motions.some(id=>s.motions[id-1]?.status==='queued')){
      body+=kv(['施工周期',target.days+' 天'],['新增用工 / 日养护',target.jobs+' 人 / '+exact(target.upkeep)],
        ['新增用电 / 用水',target.kw+' 千瓦 / '+target.water+' 吨'])+
        actions(btn('equip:'+p.id,'提请改设 · '+moneyText(target.amount),'vote'))
    }
  }
  return body
}
export function responseCallPanel(s,u){
  const v=s.services.response,r=v?.active[u.id]||v?.history.find(c=>c.id===+u.id)
  if(!r)return ['出勤记录','health',empty('仅保留最近 96 宗已办事件。')]
  const spec=emergencyTypes[r.type],p=project(s,r.site)
  const title=(r.drill?'演练 · ':'')+spec.name+' #'+r.id
  let body=head(responseStatus[r.state],tag(stamp(r.at,true)))+
    row(go('project',p.id),p.name,'事发地点','定位',p.type)
  if(r.station)body+=row(go('project',r.station),nameOf(s,r.station),spec.base,'出勤单位',glyph(r.type))
  if(r.patient)body+=row(go('person',r.patient),person(s,r.patient)?.name,'急救对象','个人档案','people')
  if(r.family)body+=row(go('family',r.family),household(s,r.family)?.name,'涉事家庭','','residence')
  body+=kv(['到场目标',spec.target+' 分钟'],r.eta!=null&&['预计路程',r.eta+' 分钟'],
    r.minutes!=null&&['实际到场',r.minutes+' 分钟',r.minutes>spec.target?'bad':'good'],
    r.until&&!r.end&&['预计结束',stamp(r.until,true)],r.end&&['办结时间',stamp(r.end,true)],['出勤开支',exact(r.fee)])
  if(r.result)body+=hint(r.result,r.state==='missed'?'warn':'')
  if(r.legs.length)body+=head('车辆行程')+list(r.legs,l=>row('',nameOf(s,l.from)+' → '+nameOf(s,l.to),
    short(l.at)+' · '+(l.road.map(id=>nameOf(s,id)).join('、')||'同一接入口'),l.minutes+' 分钟','road'))
  return [title,glyph(r.type),body,actions(btn('go:response','联动中心','health'),!r.end&&btn('go:traffic','查看交通','road'))]
}
export function responsePanel(s,u){
  const v=s.services.response,tab=u.tab||'stations'
  const active=Object.values(v?.active||{})
  const stations=s.projects.filter(p=>p.status==='open'&&stationKind(p))
  let body=''
  if(!v)body+=hint('本存档尚未启用应急联动。启用后，火灾、失窃和突发疾病会影响建筑、家庭和居民。')+actions(btn('enableResponse','启用应急联动','check','primary'))
  else body+=stats(['实际接报',n(v.calls)],['及时办结',v.calls?pct(v.onTime/v.calls):'—'],['累计开支',moneyText(v.spending)])
  body+=tabs(tab,{stations:'站点',history:'出勤',drill:'演练'})
  if(tab==='stations'){
    if(active.length)body+=head('正在处置')+list(active,r=>callRow(s,r))
    for(const [key,t] of Object.entries(emergencyTypes)){
      const roster=stations.filter(p=>stationKind(p)===key)
      body+=head(t.base,tag('目标 '+t.target+' 分钟'))+
        list(roster,p=>{
          const q=stationStatus(s,p)
          const detail=q.problem||'到岗 '+pct(q.staff)+(q.beds?' · 住院 '+q.occupied+' / '+q.beds:'')
          return row(go('project',p.id),p.name,detail,'出勤 '+q.busy+' / '+q.teams,p.type)
        },'还没有'+t.base+'。')
    }
    const eligible=s.projects.filter(p=>p.status==='open'&&!p.response&&conversion(p))
    if(eligible.length)body+=head('可改设的设施')+list(eligible,p=>row(go('project',p.id),p.name,
      p.contract?.operation?'现有运营合同生效中':'改设'+responsePlan[conversion(p)].name+'须经议会拨款',moneyText(responsePlan[conversion(p)].amount),p.type))
    body+=hint('出勤车辆占用路网运力。到岗人员、部门经费和水电决定可用班组及床位。警务站改为消防站后不再巡逻。')
  }else if(tab==='history'){
    const pending=active.filter(r=>!r.drill).length
    body+=kv(['已办结 / 其中到场超时',n(v?.served||0)+' / '+n((v?.served||0)-(v?.onTime||0))],
      ['未能完成',n((v?.calls||0)-(v?.served||0)-pending)],['正在处置',n(pending)],['演练',n(v?.drills||0)+' 次'])+
      head('最近 96 宗及全部在办事件')+
      pages([...active,...v?.history||[]].sort((a,b)=>b.id-a.id),u.page,12,r=>callRow(s,r),'没有出勤记录。可先安排演练。')
  }else{
    const sites=s.projects.filter(p=>p.status==='open'&&!p.purchase&&p.access&&p.type!=='monument'&&!stationKind(p))
    body+=hint('演练使用真实班组、预算与道路，不会引发伤病、火损或失窃。可在封路前后比较到场时间。')
    if(v&&sites.length)body+=field('演练地点',select('drillSite',sites[0].id,Object.fromEntries(sites.map(p=>[p.id,p.name])),'演练地点'))+
      list(Object.entries(emergencyTypes),([key,t])=>row('drill:'+key,t.name+'演练',t.base+' · 另计途中开销',exact(t.fee),glyph(key)))
    else body+=empty(v?'请先交付一处临街建筑。':'请先启用应急联动。')
  }
  return ['医疗与公共安全','health',body,actions(btn('responseBuild:hospital','综合医院','clinic'),btn('responseBuild:police','警务站','safety'),btn('responseBuild:fire','消防站','safety'))]
}
