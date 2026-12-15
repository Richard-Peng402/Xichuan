import {siteStudy,studyTypes,studyUnit,siteFacts} from '../sim/sites.mjs'
import {project,clamp} from '../sim/common.mjs'
import {findRoute} from '../sim/network.mjs'
import {sections} from '../sim/traffic.mjs'
import {h,n,moneyText,stamp,head,hint,tag,kv,field,select,actions,action,btn,link,empty,stats,row,pages} from './ui.mjs'

export function currentStudy(s,u){
  const type=Object.hasOwn(studyTypes,u.id)?u.id:'school'
  const study=siteStudy(s,type)
  const pick=clamp(Number(u.tab)||0,0,Math.max(0,study.options.length-1))
  return {...study,pick,item:study.options[pick]}
}
const letters=['A','B','C']
const coverage={school:'尚无学位',care:'未获托位',clinic:'暂无门诊',residence:'空缺岗位',park:'',bridge:'新达标'}
const terms={residence:'按在营单位计划用工数统计。空缺按计划数减已签约本地职工估算。',school:'按常住 6 至 17 岁居民统计。学位受学校供电、预算与教职工到岗限制。',
  care:'按常住不足 6 岁居民统计，照护安排按家庭核对。',clinic:'按家庭计数。实际接诊能力还受医护人数与经费影响。',
  park:'按步行可达的居民统计。花园的吸水和环境影响范围较小。',bridge:'只统计新桥让步行时间缩短且可在 15 分钟内到岗的职工。新达标包括此前需要乘船或步行超时的人。'}
const trip=v=>v.minutes==null?'—':n(v.minutes,1)+' 分钟'
const line=(type,v)=>v.ferry&&!v.reach?'经渡轮 '+v.ferry+studyUnit[type]+' · '+n(v.ferryMinutes,1)+' 分钟':n(v.reach)+' '+studyUnit[type]+(v.minutes==null?'':' · '+trip(v))
export function sitingRecord(f){
  const a=f.siting,type=f.spec.type
  if(!a)return ''
  return head('选址依据',tag(stamp(a.at)))+kv(['步行 15 分钟覆盖',a.reach+studyUnit[type]],a.ferry&&['另可搭船抵达',a.ferry+studyUnit[type]],
    coverage[type]&&[coverage[type],n(a.gain)+' '+studyUnit[type]],type!=='bridge'&&['用电余量',a.kw+' 千瓦'],
    type!=='bridge'&&['供水余量',a.water+' 吨/日'])+
    (f.alternatives?.length?'<details><summary>同日备选地块</summary>'+
      f.alternatives.map(t=>kv([t.name,line(type,t)],['勘测造价',moneyText(t.cost)])).join('')+'</details>':'')+
    hint('按当日已通道路、地形与管网勘测。议案只授权审议所列位置，备选地块未被占用。')
}
export function sitingPanel(s,u){
  const {type,item:v,pick,count,options,roads,demand,unmet}=currentStudy(s,u)
  let body=field('比较用途',select('studyType',type,studyTypes,'选址用途'))
  const intro=roads?n(roads)+' 段街道 · '+n(count)+' 个可行位置':'请先交付街道'
  if(!v)return ['选址比较','pin',body+head(intro)+empty('未找到满足条件的位置。请检查空地、沿街入口、坡度、水岸和城际货站连接。')+
    hint('仅调查已通车的街道。刚规划的街道可用「沿街规划」先安排地块。'),actions(btn('go:blueprint','用地蓝图','blueprint'))]
  body+=head(intro,tag('入选 '+options.length+' 处'))
  body+='<div class="studyOptions">'+options.map((entry,i)=>{
    const name=entry.spec.label
    return action('studyPick:'+i,'<strong>'+letters[i]+'</strong><span>'+h(name)+'<small>'+h(line(type,entry))+'</small></span>'+
      '<span>'+moneyText(entry.site.cost,1)+(entry.ready?'':'<small class="bad">水电不足</small>')+'</span>',i===pick?'selected':'','aria-pressed="'+(i===pick)+'"')
  }).join('')+'</div>'
  const f=siteFacts(s,v),p=v.site,bridge=type==='bridge'
  if(!demand)body+=hint('目前没有对应的服务对象，可为今后的人口和产业增长预留位置。')
  body+=head(letters[pick]+' · '+v.spec.label,link('studyLocate','近看','locate'))+
    stats(['15 分钟内',n(v.reach)+studyUnit[type]],[coverage[type]||'本市对象',n(coverage[type]?v.gain:demand)],['步行均时',trip(v)])+
    kv(f.seats&&['设计容量',f.seats+' 人'],f.homes&&['规划住房',f.homes+' 套'],['工期 / 建材',n(p.days)+' 日 · '+n(p.tonnes)+' 吨'],
      bridge&&['新增管网连通',v.merged?'是':'否'],bridge&&['桥长',n(p.length)+' 米'],
      !bridge&&['投用后电力结余',f.kw+' 千瓦',f.kw<0?'bad':''],!bridge&&['投用后供水结余',f.water+' 吨/日',f.water<0?'bad':''],
      !bridge&&['挖填方',n(f.excavation)+' 立方米'])+
    (v.ferry?head('另可搭船抵达',tag(v.ferry+' '+studyUnit[type]))+
      kv(['候船及通行均时',n(v.ferryMinutes,1)+' 分钟'],[coverage[type],v.assisted+' '+studyUnit[type]])+
      hint('从步行范围外的住宅于 '+(type==='clinic'?'09:30':'07:25')+' 出发，按当天船班推算，单程不超过 50 分钟。实际到达还受满载、停航与换乘影响。')+
      v.transfer.slice(0,5).map(o=>row('go:project:'+o.id,project(s,o.id).name,o.count+studyUnit[type]+' · 单程 '+o.fare+' 元',o.minutes+' 分钟','ferry')).join(''):'')+
    (v.ready?'':hint('本地水电有缺口。规划后须另行扩容才能确保正常使用。','warn'))+
    hint('金色标出服务对象和出行线路。按坡度、道路和桥梁计算，含 2 分钟进出时间。轮渡和铁路不计入步行范围。')+
    hint(terms[type])+
    head(type==='residence'?'附近单位':bridge?'受益通勤':'覆盖住宅',tag(n(v.origins.length)+' 组'))+
    pages(v.origins,u.page,12,o=>{
      const a=project(s,o.id),b=project(s,o.to)
      return row('go:project:'+a.id,a.name+(b?' → '+b.name:''),n(o.count)+' '+studyUnit[type]+(o.short?' · '+coverage[type]+' '+n(o.short):''),o.minutes+' 分钟',a.type)
    },'步行范围内尚无对应需求。')+
    '<details><summary>如何筛选地点</summary>'+hint('沿街按 4 米间距试排，桥梁比较对岸直线节点。剔除挡住道路、侵占地块、挖填过高或货站无法送达的位置。优先考虑管网够用、能弥补更多缺口、覆盖更多人的地点，再比较时间与造价。只展示最多三处彼此分开的方案。')+
    kv(['本市统计对象',n(demand)+' '+studyUnit[type]],!bridge&&coverage[type]&&['其中'+coverage[type],n(unmet)+' '+studyUnit[type]])+'</details>'
  return ['选址比较','pin',body,actions(btn('studyFrame','比较全景','compass'),btn('useStudy','按此选址','build','primary'))]
}
export function siteFrame(s,u,v){
  const {options,item,type,pick}=currentStudy(s,u)
  v.clear('blueprint');v.clear('itinerary');v.clear('study')
  if(!item)return
  const building=item.site
  const routes=[]
  const path=(a,b)=>{
    const r=findRoute(s,a,b,'walk',{avoid:'ferry'})
    if(r)for(const part of r.parts)routes.push({mode:'walk',sections:sections(s,part)})
  }
  if(type!=='bridge'){
    for(const o of item.origins){
      const p=project(s,o.id)
      if(type==='residence')path(building,p)
      else path(p,building)
    }
  }else{
    const [a,b]=building.points.map(access=>({access}))
    for(const o of item.origins){
      const p=project(s,o.id),q=project(s,o.to)
      const time=(start,end)=>findRoute(s,start,end,'walk',{avoid:'ferry'})?.minutes??Infinity
      const [l,r]=time(p,a)+time(b,q)<=time(p,b)+time(a,q)?[a,b]:[b,a]
      path(p,l);path(r,q)
    }
  }
  for(const o of item.transfer||[]){
    const r=findRoute(s,project(s,o.id),building,'walk')
    if(r)for(const part of r.parts)routes.push({mode:part.mode,sections:sections(s,part)})
  }
  const served=[...item.origins,...(item.transfer||[])]
  v.route(routes)
  v.blueprint([item],type!=='bridge')
  v.study(options,pick,[...new Set(served.map(o=>o.id))])
  const sites=options.map(a=>a.site)
  for(const o of served){
    sites.push(project(s,o.id))
    if(o.to)sites.push(project(s,o.to))
  }
  v.fitSites(sites,true,null,null,148)
}
export function siteLabels(s,u,v,width){
  const {options,pick,item,type}=currentStudy(s,u),occupied=[]
  const labels=options.map(({site:p},i)=>{
    const [x,z]=p.points?[(p.x+p.endX)/2,(p.z+p.endZ)/2]:[p.x,p.z]
    const [a,b,d]=v.pointAt(x,z,p.y+(p.type==='bridge'?17:p.type==='park'?5:Math.max(11,(p.floors||1)*3.3+4)))
    if(d>1||d<0||a<22||a>width-20||b<93||b>innerHeight-77)return ''
    let y=b-6
    while(y>138&&occupied.some(([x0,y0])=>Math.abs(x0-a)<38&&Math.abs(y0-y)<40))y-=42
    occupied.push([a,y])
    const style='left:'+Math.round(a)+'px;top:'+Math.round(y)+'px;--stem:'+Math.round(b-y)+'px'
    return action('studyPick:'+i,letters[i],'mapLabel studyLabel'+(i===pick?' selected':''),'title="查看选址 '+letters[i]+'" style="'+style+'"')
  })
  const byProject=new Map()
  for(const o of [...(item?.origins||[]),...(item?.transfer||[])])byProject.set(o.id,(byProject.get(o.id)||0)+o.count)
  const unit=type==='residence'?'岗':type==='clinic'?'户':'人'
  for(const [id,count] of byProject){
    if(labels.length>=19)break
    const p=project(s,id)
    const [x,y,d]=v.pointAt(p.x,p.z,p.y+Math.max(11,(p.floors||1)*3.35+5))
    if(d>1||d<0||x<66||x>width-51||y<120||y>innerHeight-94||occupied.some(([a,b])=>Math.abs(x-a)<66&&Math.abs(y-b)<42))continue
    occupied.push([x,y])
    const attr='style="left:'+Math.round(x)+'px;top:'+Math.round(y)+'px" title="'+h(p.name)+' · '+count+studyUnit[type]+'"'
    labels.push(action('go:project:'+id,n(count)+' '+unit,'mapLabel studyDemand',attr))
  }
  return labels.join('')
}
