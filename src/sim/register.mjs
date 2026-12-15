// A reference is a compact snapshot. Its subject may move, leave, close,
// lose office or pass away. The stable archive ID is never reassigned.
import {person,project,household,firm,check,money,number} from './common.mjs'
import {catalog,statusNames,sectors,parties} from './defs.mjs'

const records={person:'people',family:'families',project:'projects',firm:'firms',motion:'motions'}
export const names={person:'居民',family:'家庭',project:'工程',firm:'单位',motion:'议案'}
export function recordOf(s,kind,id){
  return Object.hasOwn(records,kind)&&Number.isSafeInteger(id)&&id>0?s[records[kind]][id-1]:null
}
const status={queued:'待表决',passed:'已通过',denied:'未通过',expired:'失效'}
const business={active:'经营中',bankrupt:'已破产',restructuring:'重整中',distress:'承压'}
const role=(s,a)=>{
  const c=s.council
  if(c.head.resident===a.id)return c.head.acting?'代行市长':c.system==='direct'?'市长':'行政长官'
  const seat=c.seats.find(v=>v.resident===a.id)
  return seat?parties[seat.party].name+'议员':'无'
}
const home=(s,h)=>h?.home?project(s,h.home)?.name||'原住所':h?.local?'正在找房':'不在本市'
const occupation=(s,a)=>a.job?firm(s,a.job.firm)?.name||'原单位':a.local&&a.regional?a.regional.name+' · 跨城':!a.local?'不在本市':a.age>=65?'退休':a.age<18?'未成年':'未在职'
export function snapshot(s,kind,id){
  const x=recordOf(s,kind,id)
  if(!x)return null
  switch(kind){
    case 'person':{
      const h=household(s,x.family)
      return {身份:!x.alive?'已故':!x.local?'迁出':'常住',年龄:x.age,住所:home(s,h),家庭:h?.name||'已离户',
        任职单位:occupation(s,x),月薪:x.job?.wage||x.regional?.wage||0,班次:x.regional?'市外日班':x.job?x.job.shift==='night'?'夜班':'日班':'无',
        满意度:money(x.happiness),政治职务:role(s,x),上次投票:x.vote?.participated?parties[x.vote.party]?.name||'无记录':x.vote?'未投票':'未登记'}
    }
    case 'family':return {状态:x.local?'常住':x.mergedInto?'合户':x.departed?'迁出':'已结户',住所:home(s,x),
      家庭成员:x.memberIds.filter(i=>person(s,i)?.alive).length,住房:x.owner?'自有':x.home?'租住':'无',
      现金:x.cash,房租:x.rent||0,欠款:x.arrears||0,育儿安排:x.care?project(s,x.care)?.name||'已安排':'无'}
    case 'project':return {状态:statusNames[x.status],运营:x.on?'可用':x.broken?'失修':'未启用',
      运营方:x.operator||'未指定',完好率:money(x.condition||0),工程进度:money((x.progress||0)*100),
      住户:x.households?.length||0,累计使用:x.lifetimeUsers||0,市府累计收费:x.publicFees||0,
      代修待收:x.contract?.recourse?.open||0}
    case 'firm':return {状态:business[x.status]||'其他',厂址:project(s,x.project)?.name||'无',本地雇员:x.workers.length,
      用工目标:x.target,月薪:x.wage,现金:x.cash,欠薪:x.unpaid||0}
    case 'motion':return {状态:status[x.status]||'其他',议案:x.title,提案方:x.sponsor,赞成票:x.yes??'未开票',
      听证人数:x.hearing?.count||0,表决结果:x.reason||'未表决'}
  }
}
export function watchOf(s,kind,id){
  return s.watchlist?.find(w=>w.kind===kind&&w.id===id)
}
export function watch(s,kind,id,mode){
  const state=snapshot(s,kind,id)
  check(state,'找不到该档案')
  const a=s.watchlist||[],old=watchOf(s,kind,id)
  if(mode==='remove'){
    check(old,'没有关注这份档案')
    a.splice(a.indexOf(old),1)
    return false
  }
  if(mode==='reset'){
    check(old,'请先关注这份档案')
    old.state=state;old.at=s.now;return old
  }
  check(mode==='add'&&!old,'已经关注这份档案')
  a.unshift({kind,id,at:s.now,state})
  s.watchlist=a
  return a[0]
}
export function verifyWatch(s){
  if(s.watchlist===undefined)return
  check(Array.isArray(s.watchlist),'关注档案格式错误')
  const seen=new Set()
  for(const w of s.watchlist){
    const key=w.kind+':'+w.id
    check(!seen.has(key)&&recordOf(s,w.kind,w.id),'关注项目重复或对象不存在')
    seen.add(key)
    number(w.at,0,s.now,'关注日期',true)
    const ref=snapshot(s,w.kind,w.id)
    check(w.state&&typeof w.state==='object'&&Object.keys(w.state).length===Object.keys(ref).length&&
      Object.keys(ref).every(k=>Number.isFinite(w.state[k])||typeof w.state[k]==='string'&&w.state[k].length<=400),'关注时点缺少资料')
  }
}
function searchable(s,kind,x){
  switch(kind){
    case 'project':return x.name+' '+catalog[x.type].name+' '+statusNames[x.status]+' '+(x.operator||'')
    case 'motion':return x.title+' '+x.sponsor+' '+(status[x.status]||'')
    case 'firm':return x.name+' '+(sectors[x.sector]?.name||'')+' '+(project(s,x.project)?.name||'')+' '+(business[x.status]||'')
    case 'person':return x.name+' '+role(s,x)+' '+occupation(s,x)+' '+home(s,household(s,x.family))+(x.job?.shift==='night'?' 夜班':'')
    case 'family':return x.name+' '+home(s,x)
  }
}
export function search(s,query,group){
  const words=query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const keys=Object.hasOwn(records,group)?[group]:['project','person','family','firm','motion']
  const hits=[]
  for(const kind of keys)for(const x of s[records[kind]]){
    const title=x.name||x.title
    let points=0,hay
    const matches=words.every(term=>{
      if(/^#?\d+$/.test(term)&&Number(term.replace('#',''))===x.id){points+=6;return true}
      if(term.startsWith('#'))return false
      const name=title.toLowerCase()
      if(name.includes(term)){points+=name===term?9:5;return true}
      if(!hay)hay=(names[kind]+' '+searchable(s,kind,x)).toLowerCase()
      return hay.includes(term)
    })
    if(matches)hits.push({kind,id:x.id,points})
  }
  if(words.length)hits.sort((a,b)=>b.points-a.points)
  else if(group==='motion')hits.reverse()
  return hits
}
