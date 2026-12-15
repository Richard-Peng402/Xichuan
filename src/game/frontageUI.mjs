import {frontageUses,streetSections,streetCapacity,streetPlan} from '../sim/fronts.mjs'
import {catalog} from '../sim/defs.mjs'
import {project} from '../sim/common.mjs'
import {field,select,head,hint,n,kv,link} from './ui.mjs'

export function streetOptions(s,options){
  if(streetSections(s).length)options.street='沿街规划 · 自选路段'
  return options
}
export function layOut(s,u,opts){
  const layout=streetPlan(s,opts)
  u.fronts=layout;u.draft=layout.draft;u.draftArea='street'
}
export function frontageCamera(s,u){
  const {id,first,last}=u.fronts.road
  const p=project(s,id)
  return [{type:p.type,points:p.points.slice(first,last+1)},...u.result.items]
}
export function frontSummary(s,u){
  const {roads,road,options:o,blocks}=u.fronts
  const {draft,result}=u
  const opts=Object.fromEntries(roads.map(r=>[r.key,r.name+' · '+r.orientation+' '+r.length+' m']))
  const control=(name,title,choices)=>field(title,select('front-'+name,o[name],choices,title,'data-front="'+name+'"'))
  const [a,b]=road.sides
  const fixed=['park','utility'].includes(o.use),industrial=o.use==='industry'
  const modes={private:'公开招商',city:'政府自建',joint:'公私合作'}
  if(!industrial)modes.developer='委托选型'
  let body=control('section','沿街路段',opts)+'<div class="frontRow">'+
    control('side','范围',{both:'双侧',first:a+'侧',second:b+'侧'})+control('use','用途',frontageUses)+
    control('space','间距',{2:'2 米',4:'4 米',8:'8 米',12:'12 米'})+
    (fixed||industrial?'':control('density','高度',{low:'低层',normal:'错落',high:'最高层数'}))+
    '</div>'+(fixed?'':control('finance','默认投资',modes))
  const count=result.items.length
  const measures=streetCapacity(s,road,result.items)
  const {ready,priorPower,priorWater,addPower,addWater,units,jobs,tonnes,earth,delegated}=measures
  if(!draft.length){
    const why=blocks[0]?.reason||'当前路段剩余宽度不够'
    return body+head('暂无可用地块')+hint(why+'。可以换一条街道，或尝试较小的庭院住宅。','warn')
  }
  body+=hint('点街道可换路段，点地块可定位清单。调整条件会重新排布，公共设施默认由市府出资。')
  if(!result.ok||!count)return body
  const power=priorPower+addPower,water=priorWater+addWater
  const deficit=ready&&((power<0&&addPower<0)||(water<0&&addWater<0))
  body+=head(count+' 块入选',link('frontFrame','查看路段','locate'))+
    kv(['住房 / 岗位',n(units)+' 套 / '+n(jobs)+' 个'],['建材 / 土方',n(tonnes)+' 吨 / '+n(earth)+' m³'],
      ready&&['电力余量',n(priorPower)+' → '+n(power)+' kW',power<0?'negative':''],
      ready&&['每日供水余量',n(priorWater)+' → '+n(water)+' 吨',water<0?'negative':''])+
    (!ready?hint('道路尚未通车，待管线接入后再核对水电余量。','warn'):
      deficit?hint('预计同一管网的供给不足。可取消部分项目，或先安排市政配套。未供电的水泵不能供水。','warn'):
        hint('按选中工程全部交付且正常运转估算，仅计入本路段相连的管网。'))+
    (delegated?hint(delegated+' 块委托用地将由开发商决定是否建设，暂不计入造价与容量。'):'')
  return body
}
export function editFront(item,i){
  if(!item.order||!item.include)return ''
  const p=item.spec,def=catalog[p.type]
  let extra=''
  if(p.type==='zone'){
    const [low,high]=catalog[p.landUse].levels
    const limits=Object.fromEntries(Array.from({length:high-low+1},(_,j)=>[j+low,'限高 '+(j+low)+' 层']))
    extra=select('cap'+i,p.cap,limits,p.label+'规划限高','data-limit="'+i+'"')
  }else if(def.levels||p.type==='factory'){
    extra=link('frontInspect:'+i,'外观与方案','cube')
  }
  return '<div class="frontDetail">'+link('frontFocus:'+i,'定位 · '+item.station+' 米','pin')+extra+'</div>'
}
