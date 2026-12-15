import {edition,themes,programs} from '../sim/editions.mjs'
import {paintPlan,alternatives,canPaint} from '../sim/beauty.mjs'
import {streetSections} from '../sim/fronts.mjs'
import {person,project,clock,dayStart} from '../sim/common.mjs'
import {catalog} from '../sim/defs.mjs'
import {plate} from '../studio/plate.mjs'
import {h,n,actions,btn,disabled,hint,head,empty,field,select,stats,kv,link,row,stamp,tag} from './ui.mjs'

const streets=s=>s.projects.filter(p=>p.status==='open'&&!p.purchase&&['road','avenue'].includes(p.type))
function rules(road,theme){
  return {road,theme,segment:'',side:0,seed:0,exclude:[],include:[],picks:{},original:false}
}
export function canUndoPaint(s){
  return !!s?.lastPaint?.length&&s.lastPaint.every(r=>canPaint(project(s,r.id))&&project(s,r.id)?.edition===r.to)
}
export function streetDraft(s,id,theme=0){
  const roads=streets(s)
  if(!id)id=roads.map(p=>({id:p.id,n:paintPlan(s,rules(p.id,theme)).filter(r=>r.next).length})).sort((a,b)=>b.n-a.n)[0]?.id
  return rules(id,theme)
}
export function reviseDraft(state,key,value){
  if(key==='paintRoad')Object.assign(state,rules(+value,state.theme))
  if(key==='paintTheme'){state.theme=+value;state.picks={}}
  if(key==='paintSide')state.side=+value
  if(key==='paintSegment'){state.segment=value;state.side=0}
  if(key==='paintVary'){state.seed++;state.picks={}}
  if(key.startsWith('paintChoice-'))state.picks[+key.slice(12)]=+value
  if(key==='paintToggle'){
    const {id,enable}=value
    state.exclude=state.exclude.filter(n=>n!==id)
    state.include=state.include.filter(n=>n!==id)
    state[enable?'include':'exclude'].push(id)
  }
  state.original=key==='paintBefore'&&!state.original
}
export function streetChanges(s,u){
  return paintPlan(s,u.paint).filter(r=>r.next).map(r=>({id:r.p.id,next:r.next}))
}
export function streetPreview(s,u,v,frame=false){
  const rows=paintPlan(s,u.paint)
  v.facades(u.paint.original?[]:rows)
  if(frame){
    const sites=rows.map(({p,next})=>next?{...p,edition:next}:p)
    v.fitSites(sites.length?sites:[project(s,u.paint.road)].filter(Boolean))
  }
}
export function streetPanel(s,u){
  const opts=u.paint,list=streets(s)
  if(!list.length)return ['整街美化','paint',empty('先建设一条街道并交付沿街建筑。')]
  const rows=paintPlan(s,opts),count=rows.filter(r=>r.next).length
  const parts=streetSections(s).filter(t=>t.id===opts.road)
  const side=parts.find(t=>t.key===opts.segment)?.sides||(parts.length===1?parts[0].sides:['北 / 西','南 / 东'])
  const panel=field('街道',select('paintRoad',opts.road,Object.fromEntries(list.map(p=>[p.id,p.name+' · #'+p.id])),'美化街道'))+
    (parts.length>1?field('路段',select('paintSegment',opts.segment,{'':'整条街',...Object.fromEntries(parts.map((t,i)=>[t.key,'第 '+(i+1)+' 段 · '+t.orientation+'向 '+t.length+' 米']))},'美化路段')):'')+
    field('街侧',select('paintSide',opts.side,{0:'两侧',[-1]:side[0]+'侧',1:side[1]+'侧'},'美化街侧'))+
    field('建筑风格',select('paintTheme',opts.theme,themes,'美化风格'))+
    actions(btn('paintVary','换一组','rotate','small'),btn('paintBefore',opts.original?'看方案':'看原貌','layers','small'),btn('paintFrame','看全街','locate','small'))+
    hint('按正门所在街道匹配，保留用途和层数。锁定建筑、公共地标和转角争议地块需手动勾选。')+
    head(opts.original?'原貌对照':'调整预览',tag(count+' / '+rows.length+' 栋'))+
    (rows.length?rows.map(({p,options,next,skip,sign,section})=>{
      const current=edition(next||p.edition),name=section.sides[sign<0?0:1]+'侧 · '+p.name
      const choice=next&&options.length>1?select('paintChoice-'+p.id,next,Object.fromEntries(options.map(e=>[e.id,e.name])),'选择'+p.name+'外观'):h(skip||current?.name)
      return `<div class="paintLine"><input type="checkbox" aria-label="美化${h(p.name)}" id="paintLot-${p.id}" ${next?'checked':''} ${disabled(!options.length)}>
        <button class="paintThumb" data-a="paintLook:${p.id}" title="定位${h(p.name)}">${current?'<img alt="" src="'+plate(current.id,p.floors)+'">':h(catalog[p.type].name)}</button>
        <div><b>${h(name)}</b><div>${choice}</div></div></div>`
    }).join(''):empty('这段街道还没有可美化的沿街建筑，试试两侧或整条街。'))
  const footer=actions(canUndoPaint(s)&&btn('undoPaint','撤销上次','undo'),btn('paintApply','免费美化 '+count+' 栋','paint','primary',disabled(!count)))
  return ['整街美化','paint',panel,footer]
}
export function facadePanel(s,p){
  if(p.status!=='open')return ''
  if(['road','avenue'].includes(p.type)&&!p.purchase)return row('paintStreet:'+p.id,'整街美化','按路段和街侧预览，逐栋挑选或排除','免费','paint')
  let text=''
  if(canPaint(p)){
    const e=edition(p.edition)
    const opts=alternatives(p).filter(q=>q.id!==p.edition)
    const undo=canUndoPaint(s)&&s.lastPaint.some(r=>r.id===p.id)
    if(e||opts.length||undo)text+=`<div class="paintBadge">${e?'<img alt="" src="'+plate(e.id,p.floors)+'">':''}<div>${e?'<b>'+e.name+'</b><small>'+themes[e.theme]+' · '+e.family+'</small>':'<b>建筑外观</b>'}
       ${opts.length?link('beauty:'+p.id,'更换外观','paint'):''}${opts.length&&p.type!=='monument'?link('lockLook:'+p.id,p.keepFacade?'解除锁定':'锁定外观','bookmark'):''}
       ${undo?link('undoPaint','撤销上次美化','undo'):''}</div></div>`
  }
  if(p.type==='venue'){
    const [event,hour,duration,limit]=programs[edition(p.edition).use],t=p.session&&dayStart(p.session.at)===dayStart(s.now)?p.session:null
    text+=head(event)+hint('每日 '+hour+':00 开始，持续 '+duration+' 分钟。按到岗人数开放名额，上限 '+limit+' 人。')+
      stats(['今日到访',n(p.dailyUsers)+' 人'],['累计到访',n(p.lifetimeUsers)+' 人次'])+
      (t?kv(['场次',stamp(t.at,true)],['在岗 / 开放名额',t.staff+' / '+t.limit],['预约 / 到场',t.booked+' / '+t.arrived]):hint('每日 8:30 清点到岗人数后开放预约。'))+
      (p.visits?.length?head('最近访客')+p.visits.slice(-3).reverse().map(q=>row('go:person:'+q.person,person(s,q.person)?.name||'访客',stamp(q.at),clock(q.at),'person')).join(''):'')
  }
  return text
}
