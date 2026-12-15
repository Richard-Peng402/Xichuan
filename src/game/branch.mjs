import {regions} from '../mapPicker.mjs'
import {parties} from '../sim/defs.mjs'
import {policyInfo} from '../sim/council.mjs'
import {outcomes,pairPeriods} from '../sim/outcomes.mjs'
import {btn,actions,select,head,hint,pct,stamp,projectState,moneyText,h,n,exact,tabs,empty,row,list} from './ui.mjs'

const categories={city:'市况',trips:'通勤',work:'产业',public:'市政'}
const durations={7:'近 7 天',30:'近 30 天',90:'近 90 天',365:'近 365 天',730:'近 730 天'}
const variables={
  city:{population:'常住人口',trips:'居民出行次数',late:'迟到人次',jobs:'岗位需求'},
  trips:{minutesPerTrip:'每程分钟数',punctual:'准时率',farePerTrip:'每程支出',denied:'满员未上车次数',viaBridge:'过桥人次',viaFerry:'乘渡人次',railPassengers:'铁路客流',pickupLate:'接园迟到次数'},
  work:{output:'实物产量（吨）',consulting:'商务交付（单）',exports:'出口（吨）',imports:'进口（吨）',railTonnes:'铁路发运（吨）',localOnSite:'本地到岗人次',unfilled:'空缺岗位'},
  public:{funds:'可用市款',debt:'贷款余额',short:'财政缺口',passed:'议案通过数',deniedBills:'议案否决数'}
}
const numeric=x=>n(x),text=x=>x||'—',amount=x=>moneyText(x),fraction=x=>n(x,2)
const formats={funds:amount,debt:amount,short:amount,output:fraction,consulting:fraction,exports:fraction,imports:fraction,
  railTonnes:fraction,punctual:pct,minutesPerTrip:fraction,farePerTrip:exact}
const drawValue=(v,format=numeric)=>v==null?'—':format(v)
export function referenceMenu(files,caseName){
  return hint('把当前城市与另一份记录并排查看。时间会暂停，两边的进度都会保留。')+
    (caseName?head('接手时的状态')+row('reportBase:start',caseName,'与接手前的原始情景对照','','hall'):'')+
    head('本地存档')+list(files,(m,i)=>row('reportBase:'+i,m.label,m.name+' · '+m.stamp+' · '+n(m.population)+' 人','对照',String(m.slot).startsWith('auto-')?'time':'branch'),'还没有存档。先另存分支，改变政策或建设方案以后再来对照。')
}
export function reviewDraft(s,base=null,label=''){
  return {current:outcomes(s),base:base?outcomes(base):null,label,tab:'city',count:30,variable:'population'}
}
function legend(rows,state){
  return '<div class="branchKey">'+rows.map(q=>{
    const current=q===rows.at(-1)
    return '<div class="'+(current?'actual':'prior')+'"><strong>'+h(current?'当前 · '+q.name:'参照 · '+state.label)+'</strong>'+
      '<small><time>'+h(stamp(q.now,true))+'</time><span>'+h(regions[q.map].name)+'</span></small></div>'
  }).join('')+'</div>'
}
function lines(rows,state){
  const len=rows[0].days.length,key=state.variable,desc=variables[state.tab][key]
  if(!len)return empty('尚未完成日结。至少有一个完整的结算日后显示趋势。')
  const series=rows.map(q=>q.days.map(d=>d[key]))
  const values=series.flat().filter(Number.isFinite)
  if(!values.length)return empty('此期间未记录到该项数据。')
  let lo=Math.min(...values),hi=Math.max(...values)
  if(hi===lo){
    const step=Math.max(1,Math.abs(hi)*.04)
    lo=lo>=0?Math.max(0,lo-step):lo-step
    hi=key==='punctual'?Math.min(1,hi+step):hi+step
  }
  const scaleY=v=>102-96*(v-lo)/(hi-lo)
  const scaleX=i=>len===1?245:i/(len-1)*490
  const path=(a,css)=>{
    let d='',dots=''
    for(let i=0;i<a.length;i++){
      if(!Number.isFinite(a[i]))continue
      const x=scaleX(i).toFixed(2),y=scaleY(a[i]).toFixed(2)
      const start=!Number.isFinite(a[i-1])
      d+=(start?'M':'L')+x+','+y+' '
      if(start&&!Number.isFinite(a[i+1]))dots+='<circle cx="'+x+'" cy="'+y+'" r="2.1"/>'
    }
    return '<g class="'+css+'"><path d="'+d+'"/>'+dots+'</g>'
  }
  const fmt=formats[key]
  const svg='<svg data-hi="'+hi+'" data-lo="'+lo+'" viewBox="0 0 490 108" role="img" aria-label="'+desc+'，截至各自最近结算日" preserveAspectRatio="none">'+
    '<path d="M0,6H490 M0,54H490 M0,102H490" class="ruling"/>'+
    series.map((a,i)=>path(a,i===series.length-1?'actual':'prior')).join('')+
    (len>1?'<line id="reportGuide" x1="490" x2="490" y1="0" y2="108"/>':'')+
    series.map((a,i)=>{
      const value=a.at(-1),css=i===series.length-1?'actual':'prior'
      return '<g class="'+css+'"><circle class="point" data-series="'+i+'" cx="'+scaleX(len-1)+'" cy="'+(Number.isFinite(value)?scaleY(value):-4)+'" r="'+(css==='prior'?5:3.7)+'" visibility="'+(Number.isFinite(value)?'visible':'hidden')+'"/></g>'
    }).join('')+'</svg>'
  return '<div class="reportGraph"><div class="branchUnits"><span>'+h(drawValue(hi,fmt))+'</span><span>'+h(drawValue(lo,fmt))+'</span></div>'+
    '<div class="series">'+svg+(len>1?'<input id="reportCursor" type="range" aria-label="选择结算日" value="'+(len-1)+'" min="0" max="'+(len-1)+'" step="1">':'')+'</div></div>'+
    '<div class="reportValues" id="reportValues" aria-live="polite">'+valuesOn(rows,state,len-1)+'</div>'
}
function valuesOn(rows,state,i){
  return rows.map(r=>{
    const v=r.days[i]
    return '<div><time>'+h(stamp(v.at))+'</time><b>'+h(drawValue(v[state.variable],formats[state.variable]))+'</b></div>'
  }).join('')
}
export function showDay(state,i){
  const rows=pairPeriods(state.current,state.base,state.count)
  const len=rows[0].days.length
  if(i<0||i>=len||len<2)return
  const cursor=document.getElementById('reportGuide'),x=i/(len-1)*490
  cursor.setAttribute('x1',x);cursor.setAttribute('x2',x)
  const svg=cursor.ownerSVGElement,lo=+svg.dataset.lo,hi=+svg.dataset.hi
  for(const point of svg.querySelectorAll('[data-series]')){
    const value=rows[+point.dataset.series].days[i][state.variable]
    point.setAttribute('visibility',Number.isFinite(value)?'visible':'hidden')
    if(!Number.isFinite(value))continue
    point.setAttribute('cx',x)
    point.setAttribute('cy',102-96*(value-lo)/(hi-lo))
  }
  document.getElementById('reportValues').innerHTML=valuesOn(rows,state,i)
}
function numbers(rows,title,items,source='present'){
  const note=source==='period'?rows[0].period.count+' 天':'存档时点'
  if(source==='period'&&!rows[0].period.count)return ''
  const names=rows.length===1?['当前']:['参照','当前']
  let body='<thead><tr><th scope="col">'+h(title)+'</th>'+names.map(k=>'<th scope="col">'+k+'</th>').join('')+'</tr></thead><tbody>'
  for(const [key,label,fmt] of items){
    body+='<tr><th scope="row">'+h(label)+'</th>'
    for(const r of rows){
      const v=typeof key==='function'?key(r[source]):r[source][key]
      body+='<td>'+h(drawValue(v,fmt))+'</td>'
    }
    body+='</tr>'
  }
  return '<table class="reportData" aria-label="'+h(title+' · '+note)+'">'+body+'</tbody></table>'
}
function tables(rows,tab){
  const once=(name,items)=>numbers(rows,name,items)
  const period=(name,items)=>numbers(rows,name,items,'period')
  const hasBridge=rows.some(q=>q.present.bridge)
  if(tab==='city'){
    return once('当前规模',[
      ['pop','常住人口'],['homes','可用住房'],['occupied','其中已入住'],['hunting','无住所家庭'],['employment','本地在职'],['firms','经营中企业'],
      ['open','已交付项目'],['underway','在建项目'],['available','可用市款',amount]
    ])+period('人口变化',[
      ['arrivals','迁入'],['departures','迁出'],['births','出生'],['deaths','死亡'],['growth','净变化']
    ])
  }
  if(tab==='trips')return period('居民出行',[
    ['trips','全部行程'],['minutesPerTrip','平均分钟',fraction],['farePerTrip','平均费用',exact],['punctual','准时率',pct],
    ['late','迟到'],['stranded','未抵达'],['denied','满员未上车'],['pickupLate','接园迟到'],
    ['viaBridge','过桥人次'],['viaFerry','乘渡人次'],['railPassengers','乘铁人次']
  ])+once('各城跟踪户',[['pilot','家庭',text]])+period('家庭日均',[
    ['out','上班分钟',fraction],['back','返家分钟',fraction],['fare','日交通费',exact]
  ])+hint('全城均值按实际行程加权，包含未能抵达的行程。跟踪户按各自有记录的日期算日均，两座城市可能跟踪不同家庭。')
  if(tab==='work')return period('生产与物流',[
    ['output','实物产量 · 吨',fraction],['consulting','商务交付 · 单',fraction],['imports','进口 · 吨',fraction],['exports','出口 · 吨',fraction],
    ['delivered','货物交付 · 吨',fraction],['railTonnes','铁路发运 · 吨',fraction],
    ['localOnSite','本地到岗人次'],['external','外来按时到岗'],['externalLate','外来延误'],['outbound','市外出勤人次'],['coachMiss','跨城误班']
  ])+once('跟踪企业',[['plant','工厂',text]])+period('夜间用工',[['night','日均到岗',fraction]])
  const policies=Object.entries(policyInfo).filter(([k])=>rows.length===1||rows[0].present.policy[k]!==rows[1].present.policy[k]).map(([k,[label,,,unit]])=>[
    v=>v.policy[k],label,val=>k==='bus'?(val?'开启':'关闭'):k==='lastBus'&&val>=24?'次日 '+(val-24)+' 时':n(val,2)+unit
  ])
  return once('公共财政',[
    ['general','一般可用',amount],['capital','建设可用',amount],['reserve','储备金',amount],
    ['debt','贷款余额',amount],['short','财政缺口',amount],['contracts','运营中特许合同']
  ])+(hasBridge?once('首座桥梁',[
    [v=>v.bridge?.name,'项目',text],[v=>v.bridge?projectState(v.bridge):null,'状态',text],
    [v=>v.bridge?.owner,'业主',text],[v=>v.bridge?.cost,'公共投资',amount],
    [v=>v.bridge?.status==='open'?v.bridge.charge:null,'基础通行费',exact],
    [v=>v.bridge?.status==='open'?(v.bridge.handover?'已移交':v.bridge.operation?'特许经营':'市营'):null,'经营方式',text]
  ]):'')+once('市政制度',[
    ['system','制度',text],['term','届次'],['officer','行政负责人',text],['mood','市民满意度'],['pending','待表决议案'],
    ...parties.map((p,i)=>['party'+i,p.name+'席位'])
  ])+period('表决结果',[['passed','通过'],['deniedBills','未通过']])+
    (policies.length?once(rows.length===1?'现行政策':'政策差异',policies):hint('两份记录的现行政策一致。'))
}
export function reportView(state){
  const rows=pairPeriods(state.current,state.base,state.count),window=rows[0].period.count
  if(!variables[state.tab][state.variable])state.variable=Object.keys(variables[state.tab])[0]
  const chart=lines(rows,state)
  const range=window?(state.base?'两边各取最近 ':'汇总最近 ')+window+' 个结算日。'+(chart.includes('reportCursor')?'拖动图表查看每日记录。':''):'各项现况按存档时点列示。'
  const body='<div class="branchStudy">'+legend(rows,state)+tabs(state.tab,categories,'reportTab')+
    '<div class="reportPick">'+select('reportVariable',state.variable,variables[state.tab],'趋势指标')+
    select('reportDuration',state.count,durations,'观察期')+'</div>'+
    chart+hint(range)+tables(rows,state.tab)+'</div>'
  return [state.base?'分支对照':'城市年鉴',body,actions(btn('reportPick',state.base?'更换参照':'对照存档','branch'),btn('dialogClose','返回城市','back','primary'))]
}
