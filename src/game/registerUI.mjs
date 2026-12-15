import {recordOf,snapshot,watchOf,search,names} from '../sim/register.mjs'
import {household,person,project} from '../sim/common.mjs'
import {catalog} from '../sim/defs.mjs'
import {h,n,exact,pp,btn,sym,link,head,tag,stamp,hint,actions,row,kv,pages,tabs,empty} from './ui.mjs'
import {icon} from './icons.mjs'

const signs={person:'person',family:'people',firm:'economy',motion:'vote',project:'build'}
const tabsOf={all:'全城',project:'工程',person:'居民',family:'家庭',firm:'单位',motion:'议案'}
const display=(k,x)=>{
  if(typeof x!=='number')return x
  if(['月薪','现金','房租','欠款','欠薪','市府累计收费','代修待收'].includes(k))return exact(x)
  if(['工程进度','完好率'].includes(k))return pp(x)
  return n(x,2)
}
const label=(k,x)=>names[k]+' #'+x.id
const title=x=>x.name||x.title
const iconOf=(k,x)=>k==='project'?x.type:signs[k]
const details=(k,id)=>'go:'+k+':'+id
const archive=(k,id)=>'go:track:'+id+':'+k
function ownSite(s,kind,x){
  if(kind==='project')return x
  const place=kind==='person'?household(s,x.family)?.home:kind==='family'?x.home:kind==='firm'?x.project:x.data?.project
  return place?project(s,place):null
}
function description(k,state,x){
  switch(k){
    case 'person':return state.年龄+' 岁 · '+(state.身份==='常住'?(state.政治职务!=='无'?state.政治职务:state.任职单位):state.身份)
    case 'family':return state.住所+' · '+state.家庭成员+' 人'
    case 'project':return catalog[x.type].name+' · '+state.状态
    case 'firm':return state.状态+' · '+state.本地雇员+' 名雇员'
    case 'motion':return state.提案方+' · '+state.状态
  }
}
export function bookmark(s,u){
  const kind=u.view,id=+u.id
  if(!recordOf(s,kind,id))return ''
  const saved=watchOf(s,kind,id)
  const text=saved?'已关注 · 对比变化':'关注并记下此刻'
  return sym(saved?archive(kind,id):'watch:add:'+kind+':'+id,'bookmark',text,'bookmark'+(saved?' saved':''),19)
}
function result(s,r){
  const k=r.kind,x=recordOf(s,k,r.id),state=snapshot(s,k,r.id)
  const saved=!!watchOf(s,k,r.id)
  return row(details(k,r.id),title(x),description(k,state,x),(saved?'已关注 · ':'')+label(k,x),iconOf(k,x))
}
function watched(s,w){
  const k=w.kind,x=recordOf(s,k,w.id),now=snapshot(s,k,w.id)
  const keys=Object.keys(now).filter(a=>w.state[a]!==now[a])
  const a=keys[0]
  const text=a?a+' · '+display(a,w.state[a])+' → '+display(a,now[a]):'自 '+stamp(w.at)+' 暂无变化'
  return row(archive(k,w.id),title(x),text,keys.length?keys.length+' 处变化':label(k,x),iconOf(k,x))
}
export function registerPanel(s,u){
  const which=u.tab||'all'
  const list=s.watchlist||[],q=u.query.trim()
  if(which==='saved')return ['关注档案','bookmark',head('已关注',tag(n(list.length)+' 份'))+
    hint('从关注当天开始对照。即使居民迁出、企业倒闭或工程被拆除，原档案仍会保留。')+
    pages(list,u.page,22,w=>watched(s,w),'在居民、家庭、单位、工程或议案右上角点书签，记下当时的情况。'),
    actions(btn('tab:all','搜索全城','search','primary'))]
  const input='<form class="query citySearch" data-search>'+icon('search',18)+'<input id="query" type="search" aria-label="搜索全城" placeholder="名称、职务、住址或 #编号" autocomplete="off" maxlength="80" value="'+h(u.query)+'"><button type="submit">查找</button></form>'
  let content=input+tabs(which,tabsOf)
  if(!q&&which==='all'){
    content+=head('按线索找人或工程')+
      '<div class="suggest">'+['市长','夜班','街道','桥','托育','待表决'].map(v=>btn('lookup:'+v,v,'','small')).join('')+'</div>'+
      hint('可组合多个关键词。输入住宅名和「夜班」找住在这里的夜班职工，输入「#17」找编号为 17 的档案。')+
      head('最近关注',tag(n(list.length)+' 份'))+
      (list.length?list.slice(0,6).map(w=>watched(s,w)).join(''):hint('打开档案后点标题旁的书签，就能在这里对照今后的变化。'))
  }else{
    const hits=search(s,q,which)
    content+=head(q?'查找「'+q+'」':tabsOf[which]+'档案',tag(n(hits.length)+' 份'))+
      pages(hits,u.page,22,x=>result(s,x),'没有匹配项。可试试姓名的前两个字、单位名称或工程编号。')
  }
  return ['全城检索','search',content,actions(q&&btn('lookup','清空','close'),btn('tab:saved','关注档案 · '+n(list.length),'bookmark','primary'))]
}
export function trackedPanel(s,u){
  const k=u.tab,id=+u.id,w=watchOf(s,k,id),x=recordOf(s,k,id)
  if(!w||!x)return ['关注档案','bookmark',empty('已取消关注。原档案仍可检索。'),actions(btn('go:register','返回检索','search'))]
  const now=snapshot(s,k,id),changes=Object.keys(now).filter(a=>now[a]!==w.state[a])
  const body=head(label(k,x),tag(n(changes.length)+' 处变化'))+
    hint('从 '+stamp(w.at,true)+' 至 '+stamp(s.now,true))+
    (changes.length?'<div class="watchTable"><div><span>项目</span><span>关注时</span><span>现在</span></div>'+
      changes.map(a=>'<div><span>'+h(a)+'</span><span>'+h(display(a,w.state[a]))+'</span><b>'+h(display(a,now[a]))+'</b></div>').join('')+'</div>':hint('所记指标保持不变。'))+
    head('其他记录')+kv(...Object.keys(now).filter(a=>!changes.includes(a)).map(a=>[a,display(a,now[a])]))+
    actions(changes.length&&btn('watch:reset:'+k+':'+id,'以现在为起点','time'),btn('watch:remove:'+k+':'+id,'取消关注','close'))+
    link('go:register::saved','全部关注','bookmark')
  const p=ownSite(s,k,x)
  return [title(x),iconOf(k,x),body,actions(p&&k!=='project'&&btn('go:project:'+p.id,'相关地点','pin'),
    btn(details(k,id),'打开'+names[k]+'档案',iconOf(k,x),'primary'))]
}
