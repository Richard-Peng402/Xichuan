// Appearance is a separate property. Renaming or repainting a house must
// never change the unit titles, business, base rental tier or sale records.
import {edition,editions,fitted,refits} from './editions.mjs'
import {check,project,mixSeed} from './common.mjs'
import {frontage} from './land.mjs'
import {streetSections} from './fronts.mjs'
import {verifyVisits} from './visits.mjs'

const byType=new Map()
for(const e of [...editions,...refits]){
  if(!byType.has(e.type))byType.set(e.type,[])
  byType.get(e.type).push(e)
}
export function compatible(p,e){
  if(!p||!e||p.type!==e.type||!fitted(e.id,p.floors))return false
  // A glass station is not a theatre, even if the plots have the same area.
  if(e.type==='venue')return e.use===edition(p.edition)?.use
  return true
}
export function alternatives(p){
  return (byType.get(p?.type)||[]).filter(e=>e.floors===p.floors&&compatible(p,e))
}
export function canPaint(p){
  return !!(p&&p.status==='open'&&!p.purchase&&byType.has(p.type))
}
function homeStreet(p,sections){
  if(!p.walk||!p.access||!p.door)return []
  const [dx,dz]=frontage(p.turn)
  return sections.filter(r=>{
    const axis=r.axis,along=p.access[axis],side=p.access[1-axis]
    return !(axis?dz:dx)&&r.offset===side&&along>=r.a&&along<=r.b&&
      (side-p.door[1-axis])*(axis?dx:dz)>0
  })
}
// Use the actual frontage and street id. A name is not a topological key.
export function streetLots(s,id,segment='',side=0){
  const sections=streetSections(s)
  const rows=[]
  for(const p of s.projects){
    if(!canPaint(p))continue
    const matches=homeStreet(p,sections)
    const r=matches.find(r=>r.id===id&&(!segment||r.key===segment))
    if(!r)continue
    const sign=Math.sign(p.door[1-r.axis]-r.offset)
    if(side&&sign!==side)continue
    rows.push({p,ambiguous:matches.length>1,along:p.door[r.axis],sign,section:r})
  }
  return rows.sort((a,b)=>a.section.first-b.section.first||a.sign-b.sign||a.along-b.along||a.p.id-b.p.id)
}
export function paintPlan(s,{road,theme,seed=0,segment='',side=0,exclude=[],include=[],picks={}}){
  const rows=streetLots(s,road,segment,side)
  let last=0
  for(const row of rows){
    const p=row.p
    row.options=alternatives(p).filter(e=>e.theme===theme&&e.id!==p.edition)
    const manual=include.includes(p.id)
    if(exclude.includes(p.id))row.skip='保留原貌'
    else if(p.keepFacade&&!manual)row.skip='已锁定'
    else if(row.ambiguous&&!manual)row.skip='转角待选'
    else if((p.type==='hall'||p.type==='venue')&&!manual)row.skip='公共地标'
    else if(!row.options.length)row.skip=edition(p.edition)?.theme===theme?'已用此款':'无匹配款'
    if(row.skip)continue
    const list=row.options.length<2?row.options:row.options.filter(v=>v.id!==last)
    const e=row.options.find(v=>picks[p.id]===v.id)||list[((mixSeed(s.initialSeed+road*71+p.id*191)+seed)>>>0)%list.length]
    row.next=e.id;last=e.id
  }
  return rows
}
export function paintCity(s,changes){
  check(Array.isArray(changes)&&changes.length>0&&changes.length<=s.projects.length,'没有要替换的建筑')
  const seen=new Set(),undo=[]
  for(const {id,next} of changes){
    const p=project(s,id)
    check(Number.isInteger(id)&&canPaint(p)&&!seen.has(id),'建筑已改变或无法美化')
    check(compatible(p,edition(next)),'用途、地块或层数与外观不符')
    seen.add(id)
    if(next!==p.edition)undo.push({id,from:p.edition||0,to:next})
  }
  check(undo.length,'请选择另一款外观')
  for(const r of undo)project(s,r.id).edition=r.to
  s.lastPaint=undo;s.visualVersion++
  return undo.length
}
export function undoPaint(s){
  const list=s.lastPaint
  check(list?.length,'没有可撤销的外观调整')
  for(const r of list){
    const p=project(s,r.id)
    check(canPaint(p)&&p.edition===r.to,'上次美化涉及的建筑已经改建或拆除')
  }
  for(const {id,from} of list){
    if(from)project(s,id).edition=from
    else delete project(s,id).edition
  }
  delete s.lastPaint;s.visualVersion++
  return list.length
}
export function lockFacade(s,id){
  const p=project(s,id)
  check(canPaint(p),'只能锁定已交付建筑')
  if(p.keepFacade)delete p.keepFacade
  else p.keepFacade=true
  return !!p.keepFacade
}
export function removeOrnament(s,id){
  const p=project(s,id)
  check(p?.type==='monument'&&p.status==='open','请选择已摆放的观赏型地标')
  p.status='removed';p.removedAt=s.now;p.on=false
  if(s.lastPaint?.some(v=>v.id===id))delete s.lastPaint
  s.visualVersion++
  return p
}
export function verifyLooks(s){
  for(const p of s.projects){
    if(p.edition===undefined&&p.type!=='venue'&&p.type!=='monument')continue
    check(compatible(p,edition(p.edition)),'外观与建筑用途或层数不一致')
    if(p.type==='monument')check(!p.firm&&!p.upkeep&&!p.cost&&!p.jobs&&!p.finance,'景观状态异常')
  }
  verifyVisits(s)
  if(s.lastPaint!==undefined){
    const l=s.lastPaint
    check(Array.isArray(l)&&l.length>0&&l.length<=s.projects.length,'美化记录异常')
    const ids=new Set()
    for(const {id,from,to} of l){
      const p=project(s,id)
      check(Number.isInteger(id)&&!ids.has(id)&&p&&p.edition===to&&
        (from===0&&!['monument','venue'].includes(p.type)||compatible(p,edition(from))),'外观撤销记录异常')
      ids.add(id)
    }
  }
}
