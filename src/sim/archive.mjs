import {verifyBypass} from './land.mjs'
import {storeTables,restoreTables,tableWriter,restoreTableChunks} from './tables.mjs'
import {checkTrunk} from './transit.mjs'
import {prepareRail} from './rail.mjs'
import {ensureCredit} from './invoices.mjs'
import {ensureOfficials} from './politicalLife.mjs'
import {ensureContracts} from './concessions.mjs'
import {ensureHousing} from './housing.mjs'
import {version,backgrounds,systems,catalog,parties,offices,statusNames,limit,border} from './defs.mjs'
import {layouts} from './plans.mjs'
import {check,day,number,calendar} from './common.mjs'
import {policyInfo} from './council.mjs'
import {validate} from './engine.mjs'

const eventKinds=new Set(('morning day close collection dispatchRepair outsideRepair repairDone attendance make sales forumDepart forumClose personDepart coachOut coachBack outsideReturn outside leaveWork charterQueue charter cargoDepart unload run leg alight arrived birth vote bids lease remove shutdown reopen reform handover handoff').split(' '))
eventKinds.add('incident')
const signature='QICHUAN.CITY'
export const maxBytes=256*1024*1024
// This is an accidental-corruption check, not a signature of authorship.
function hashStep(hash,value){
  for(let i=0;i<value.length;i++)hash=Math.imul(hash^value.charCodeAt(i),16777619)
  return hash
}
const checksum=hash=>(hash>>>0).toString(16).padStart(8,'0')
export function digest(value){
  return checksum(hashStep(2166136261,value))
}
export function cityInfo(s){
  return {name:s.name,now:s.now,map:s.map,background:s.background,system:s.council.system,population:s.population,
    facilities:s.projects.filter(p=>p.status==='open').length,pending:s.pending.length,stamp:calendar(s.now).stamp}
}
export function encode(s,camera=null){
  validate(s)
  const saved=s.people.length>=2500?storeTables(s):{city:s}
  const body=JSON.stringify({signature,version,...saved,camera})
  const packed='{"check":"'+digest(body)+'","payload":'+body+'}'
  // A single UTF-16 code unit encodes to at most 3 bytes in UTF-8.
  check(packed.length<=maxBytes&&(packed.length<=maxBytes/3||new Blob([packed]).size<=maxBytes),'城市文件超过当前导出容量')
  return packed
}
// Keep the save in exactly the same canonical order as encode(). Split
// the costliest arrays into short slices, including UTF-8 conversion and
// the checksum. The UI may invalidate the capture at any yield boundary.
function* chunksOf(array,step,transform=null){
  yield '['
  for(let i=0;i<array.length;i+=step){
    const group=array.slice(i,i+step)
    if(transform)for(let j=0;j<group.length;j++)group[j]=transform(group[j])
    yield (i?',':'')+JSON.stringify(group).slice(1,-1)
  }
  yield ']'
}
function* recordParts(data,arrays){
  yield '{'
  let comma=''
  for(const key of Object.keys(data)){
    const value=data[key]
    if(value===undefined)continue
    const prefix=comma+JSON.stringify(key)+':'
    comma=','
    if(Array.isArray(value)&&Object.hasOwn(arrays,key)){
      yield prefix
      yield* chunksOf(value,arrays[key])
    }else yield prefix+JSON.stringify(value)
  }
  yield '}'
}
function* snapshotParts(s,camera){
  const writer=tableWriter(s)
  yield '{"signature":'+JSON.stringify(signature)+',"version":'+version+',"city":{'
  let comma=''
  for(const key of Object.keys(s)){
    const data=s[key]
    if(data===undefined)continue
    const prefix=comma+JSON.stringify(key)+':'
    comma=','
    if(key==='community'||key==='traffic'){
      yield prefix
      yield* recordParts(data,key==='community'?{cases:1}:{vehicles:192})
    }else if(Array.isArray(data)){
      yield prefix
      const log=key==='people'||key==='families'
      yield* chunksOf(data,log?48:128,log?row=>writer.record(key,row):null)
    }else yield prefix+JSON.stringify(data)
  }
  const tables=writer.finish()
  check(tables,'明细表不能分段保存，请导出城市文件')
  yield '},"tables":'
  yield* recordParts(tables,{strings:3072})
  yield ',"camera":'+JSON.stringify(camera)+'}'
}
// Use normal-priority tasks. A continuous chain of boosted continuations
// can starve timers and the page's own keyboard / progress handlers.
export function nextTask(){
  return globalThis.scheduler?.postTask?.(()=>{})??new Promise(done=>setTimeout(done,0))
}
export async function snapshot(s,camera=null,active=()=>true,pause=nextTask){
  if(s.people.length<2500)return encode(s,camera)
  const now=s.now,revision=s.revision,serial=s.serial
  const same=()=>active()&&s.now===now&&s.revision===revision&&s.serial===serial
  validate(s)
  const parts=[]
  const encoder=new TextEncoder()
  let start=performance.now(),hash=2166136261,size=0
  for(const text of snapshotParts(s,camera)){
    hash=hashStep(hash,text)
    const bytes=encoder.encode(text)
    parts.push(bytes)
    size+=bytes.length
    check(size<=maxBytes,'城市文件超过当前导出容量')
    if(performance.now()-start>=6){
      await pause()
      if(!same())return null
      start=performance.now()
    }
  }
  if(!same())return null
  const file=new Blob(['{"check":"'+checksum(hash)+'","payload":',...parts,'}'],{type:'application/json;charset=utf-8'})
  check(file.size<=maxBytes,'城市文件超过当前导出容量')
  return file
}
function safeTree(node,level=0){
  check(level<=48,'档案结构过深')
  if(node===null)return
  if(typeof node==='number'){check(Number.isFinite(node),'非法数值');return}
  if(typeof node==='string'){check(node.length<=12000,'档案中有异常长的文字');return}
  if(typeof node!=='object')return
  if(Array.isArray(node)){
    for(const v of node)safeTree(v,level+1)
    return
  }
  for(const k in node){
    check(!['__proto__','prototype','constructor'].includes(k)&&k.length<300,'非法字段')
    safeTree(node[k],level+1)
  }
}
const precedes=(a,b)=>a.at<b.at||a.at===b.at&&(a.rank<b.rank||a.rank===b.rank&&a.id<b.id)
function verify(s){
  check(s&&s.version===version&&s.generator===2,'此版本无法载入该城市，请保留原文件')
  check(typeof s.name==='string'&&s.name.length<=32&&Object.hasOwn(layouts,s.map),'城市或地形参数无效')
  number(s.now,420,525960000,'时间',true)
  number(s.seed,0,4294967295,'随机种子',true)
  number(s.population,0,limit,'常住人口',true)
  for(const k of ['people','families','firms','projects','motions','news','pending','queue','history','events','chronicle','candidates']){
    check(Array.isArray(s[k]),'城市档案缺少 '+k)
  }
  prepareRail(s)
  if(s.traffic.trunk)checkTrunk(s,s.traffic.trunk)
  s.policy.nightFerry??=60;s.policy.scrubber??=0
  for(const [key,[name,min,max]] of Object.entries(policyInfo))number(['clinicRule','parkingFare'].includes(key)&&!Object.hasOwn(s.policy,key)?0:s.policy[key],min,max,name)
  check(s.council.seats.length===(s.council.interim?5:9)&&s.council.seats.every(v=>parties[v.party]),'议席资料异常')
  for(const k of Object.keys(offices))number(s.council.departments[k].rank,0,2,'授权',true)
  const ids=new Set()
  let days=0
  for(const [i,e] of s.queue.entries()){
    number(e.id,1,s.serial,'事件编号',true)
    check(!ids.has(e.id)&&eventKinds.has(e.kind)&&e.data&&typeof e.data==='object','未知或重复的事件')
    if(e.kind==='day')days++
    check(!i||precedes(s.queue[(i-1)>>1],e),'事件时序遭到破坏')
    ids.add(e.id)
  }
  check(days===1,'日历队列异常')
  for(const p of s.projects){
    check(Object.hasOwn(catalog,p.type)&&Object.hasOwn(statusNames,p.status),'工程类型或进度无效')
    number(p.x,-border,border,'横坐标');number(p.z,-border,border,'纵坐标')
    number(p.cost,0,1e11,'造价');number(p.progress,0,1,'工程进度')
    if(p.points){
      check(catalog[p.type].linear&&p.points.length>=2&&p.points.length<=Math.ceil(border*4/10)+12,'工程段数异常')
      for(const n of p.points){
        check(n.length===3&&n.every((v,i)=>Number.isFinite(v)&&Math.abs(v)<=(i===2?600:border)),'道路坐标无效')
      }
      if(p.shape)verifyBypass(p)
    }else{
      check(!catalog[p.type].linear&&p.rect&&p.access?.length===3,'地块资料无效')
      number(p.y,-10,600,'地块高程');number(p.turn,0,3,'地块朝向',true)
      number(p.style??0,0,2,'建筑样式',true)
      number(p.floors,1,24,'建筑层数',true)
    }
    check(typeof p.name==='string'&&Array.isArray(p.history),'工程记录无效')
  }
  for(const group of [s.people,s.families,s.firms,s.motions]){
    check(group.every((v,i)=>v.id===i+1),'人物、企业或议案编号错误')
  }
  for(const a of s.people){
    check(typeof a.name==='string'&&a.lean?.length===4&&Array.isArray(a.life)&&Array.isArray(a.journeys),'市民资料无效')
    if(a.trip)check(s.traffic.trips[a.trip]?.person===a.id,'市民出行记录缺失')
  }
  for(const m of s.motions){
    if(m.type==='policy')check(Object.hasOwn(policyInfo,m.data.key),'议案政策无效')
    if(m.status==='queued')check(s.queue.some(e=>e.kind==='vote'&&e.data.motion===m.id&&e.data.revision===m.revision),'议案缺少表决安排')
  }
  for(const d of s.pending)check(['policy','department','road','capital'].includes(d.kind)&&Array.isArray(d.options),'终审内容无效')
  ensureCredit(s)
  ensureOfficials(s)
  ensureContracts(s)
  ensureHousing(s)
  return validate(s)
}
export function decode(value){
  check(typeof value==='string'&&value.length<=maxBytes,'未选择有效城市存档')
  let envelope
  try{envelope=JSON.parse(value)}catch{throw new RangeError('文件不完整或格式错误，原城市未更改')}
  const p=envelope?.payload
  check(p?.signature===signature,'这不是栖川的城市存档')
  check(p.version===version,'存档版本不兼容，请使用生成此存档的版本')
  safeTree(p)
  check(envelope.check===digest(JSON.stringify(p)),'文件校验未通过，请换用另一个存档')
  if(p.tables!==undefined)restoreTables(p.city,p.tables)
  return finishLoad(p)
}
function finishLoad(p){
  verify(p.city)
  const f=p.city.casefile
  if(f){
    check(['city','bridge','ferry','vote','steel','night','rain','budget','election','parliament','commute','pension','south','chengpu','move','forum','civic','subway','junction'].includes(f.key)&&Number.isSafeInteger(f.start)&&f.start>=0&&f.start<=p.city.now,'情景记录无效')
    if(f.key==='forum'){
      const hall=p.city.projects[f.hall-1]
      check(hall?.type==='hall'&&hall.forum&&p.city.people[f.organiser-1]&&Number.isSafeInteger(f.issue),'情景缺少议事廊或联署人')
    }
    if(f.key==='move'){
      const m=p.city.motions[f.motion-1]
      check(Number.isSafeInteger(f.motion)&&m?.type==='acquire'&&m.land&&
        Number.isSafeInteger(f.building)&&p.city.projects[f.building-1]?.type==='residence'&&f.building!==m.data.project,'征收情景缺少登记或后续工程')
    }
    if(f.key==='bridge'||f.key==='steel'){
      const asset=p.city.projects[f.project-1]
      check(Number.isSafeInteger(f.project)&&asset?.type===(f.key==='bridge'?'bridge':'rail'),'情景缺少相应交通工程')
    }
    if(f.key==='ferry')check(p.city.people[0]&&Number.isSafeInteger(f.journey),'情景缺少相应的居民行程')
    if(f.key==='rain'){
      for(const [field,type] of [['project','basin'],['street','road'],['power','power']])
        check(Number.isSafeInteger(f[field])&&p.city.projects[f[field]-1]?.type===type,'防汛情景设施不完整')
      number(f.rainAt,f.start+1,f.start+day,'预报时间',true)
      number(f.rain,10,140,'预报雨量',true)
    }
    if(f.key==='pension'){
      check(Number.isSafeInteger(f.retiree)&&p.city.people[f.retiree-1]?.pension?.paidMonths&&
        Number.isSafeInteger(f.worker)&&p.city.people[f.worker-1]&&f.worker!==f.retiree&&f.year===2043,'情景缺少退休与就业档案')
    }
    if(f.key==='chengpu'){
      check(Number.isSafeInteger(f.hub)&&p.city.projects[f.hub-1]?.type==='depot'&&
        Number.isSafeInteger(f.rider)&&p.city.people[f.rider-1],'情景缺少澄浦通勤设施或乘客')
      number(f.depart,f.start+1,f.start+day,'出发时刻',true)
      number(f.lastRun,f.depart,f.start+day,'末班时刻',true)
    }
    if(f.key==='commute'){
      check(Number.isSafeInteger(f.hub)&&p.city.projects[f.hub-1]?.type==='depot'&&Number.isSafeInteger(f.ferry)&&
        p.city.projects[f.ferry-1]?.type==='ferry'&&Number.isSafeInteger(f.rider)&&p.city.people[f.rider-1],'情景缺少跨城班次或乘客')
      number(f.depart,f.start+1,f.start+day,'班车时间',true)
    }
    if(f.key==='parliament')check(Number.isInteger(f.government)&&p.city.council.investitures?.[f.government-1],'情景缺少第一次组阁记录')
    if(f.key==='election')check(Number.isInteger(f.term)&&f.term>0&&f.term<=p.city.council.term+1,'缺少情景议会届次')
    if(f.key==='budget')check(p.city.motions[f.original-1]?.type==='annual'&&p.city.motions[f.original-1].data.year===f.year,'情景缺少年度预算提案')
    if(f.key==='night')check([f.rider,f.other].every(id=>Number.isSafeInteger(id)&&p.city.people[id-1])&&p.city.firms[f.firm-1]?.transport,'情景缺少夜班通勤记录')
    if(f.key==='steel')check(Number.isSafeInteger(f.first)&&f.first>0&&f.first<=p.city.logistics.counter,'情景缺少相应货单')
  }
  const c=p.camera
  if(c){
    for(const v of [c.eye,c.target])check(Array.isArray(v)&&v.length===3&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<=7000),'镜头位置无效')
  }
  return {s:p.city,camera:c}
}

// Find the largest arrays of a canonical city. An older export, an editor
// that changed field order, or a possible seam inside a nested row can
// always fall back to the complete JSON decoder. The seam is never trusted:
// both the skeleton and a probe of each named path must round-trip exactly.
const sections=[
  ['city.projects',',"projects":[','],"firms":','},{"type":','核对工程档案'],
  ['city.firms',',"firms":[','],"families":','},{"id":','核对企业账目'],
  ['city.families',',"families":[','],"people":','},{"id":','核对家庭账本'],
  ['city.people',',"people":[','],"population":','},{"name":','核对居民档案'],
  ['city.queue',',"queue":[','],"interrupt":','},{"id":','检查待办事件'],
  ['city.history',',"history":[','],"milestones":','},{"at":','核对历史日报'],
  ['city.traffic.vehicles',',"vehicles":[','],"past":','},{"id":','检查在途车辆'],
  ['city.community.cases',',"community":{"cases":[','],"last":','},{"id":','核对联署记录'],
  ['tables.strings',',"strings":[',']},"camera":','","','读取账目索引']
]
function splitArchive(text){
  const parts=[]
  let cursor=0
  for(const [path,open,close,token,label] of sections){
    const match=text.indexOf(open,cursor)
    if(match<0)continue
    const first=match+open.length,last=text.indexOf(close,first)
    if(last<first||last-first<144*1024)continue
    parts.push({first,last,token,label,path})
    cursor=last
  }
  if(!parts.length)return null
  const skeleton=probe=>{
    const all=[]
    let prev=0
    for(const [i,{first,last}] of parts.entries()){
      all.push(text.slice(prev,first))
      if(probe)all.push(String(i+1))
      prev=last
    }
    all.push(text.slice(prev))
    return all.join('')
  }
  const small=skeleton(false)
  if(small.length>12*1024*1024)return null
  let envelope
  try{envelope=JSON.parse(small)}catch{return null}
  const body=envelope?.payload
  if(!body?.city||body.signature!==signature||body.version!==version||
    typeof envelope.check!=='string'||!/^[a-f0-9]{8}$/.test(envelope.check))return null
  safeTree(body)
  const prefix='{"check":"'+envelope.check+'","payload":'
  if(prefix+JSON.stringify(body)+'}'!==small)return null
  for(const [i,part] of parts.entries()){
    let rows=body
    for(const key of part.path.split('.'))rows=rows?.[key]
    if(!Array.isArray(rows)||rows.length)return null
    part.rows=rows
    rows.push(i+1)
  }
  if(prefix+JSON.stringify(body)+'}'!==skeleton(true))return null
  for(const part of parts)part.rows.pop()
  return {body,expected:envelope.check,parts,start:prefix.length}
}
function block(text,first,last,token){
  let i=first+144*1024
  for(let attempt=0;attempt<16;attempt++){
    const sep=i+token.length<last?text.indexOf(token,i):-1
    const end=sep<0||sep>=last?last:sep+1
    try{
      const rows=JSON.parse('['+text.slice(first,end)+']')
      return {rows,end}
    }catch{
      if(end===last)break
      i=end+1
    }
  }
  return null
}
export async function readArchive(text,report=()=>{},pause=nextTask){
  check(typeof text==='string'&&text.length<=maxBytes,'未选择有效城市存档')
  if(text.length<3145728)return decode(text)
  report('读取城市资料',.09)
  await pause()
  const frame=splitArchive(text)
  if(!frame)return decode(text)
  const {body:p,parts,expected,start}=frame
  let hash=2166136261,prev=start
  await pause()
  let started=performance.now()
  for(const {first,last,rows,token,label} of parts){
    hash=hashStep(hash,text.slice(prev,first))
    let at=first
    while(at<last){
      const item=block(text,at,last,token)
      if(!item)return decode(text)
      safeTree(item.rows,2)
      // Recreate the ordinary JSON.stringify(payload) checksum regardless
      // of batch size or browser scheduling.
      if(at!==first)hash=hashStep(hash,',')
      hash=hashStep(hash,JSON.stringify(item.rows).slice(1,-1))
      for(const row of item.rows)rows.push(row)
      at=item.end+1
      if(performance.now()-started>=7){
        report(label,.12+.53*item.end/text.length)
        await pause();started=performance.now()
      }
    }
    prev=last
  }
  hash=hashStep(hash,text.slice(prev,-1))
  check(expected===checksum(hash),'文件校验未通过，请换用另一个存档')
  if(p.tables!==undefined){
    for(const progress of restoreTableChunks(p.city,p.tables)){
      if(performance.now()-started>=7){
        report('还原行程和账本',.65+.24*progress)
        await pause();started=performance.now()
      }
    }
  }
  report('检查工程和市政记录',.91)
  await pause()
  return finishLoad(p)
}
