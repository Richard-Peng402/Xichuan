// Pure simulation helpers. No camera, browser time, locale or random globals here.
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
export const money=x=>Math.round((x+Number.EPSILON)*100)/100
export const tonnes=x=>Math.round(x*1000)/1000
export const sum=(items,fn=x=>x)=>items.reduce((v,x)=>v+fn(x),0)
export const avg=(a,fn,fallback=0)=>a.length?sum(a,fn)/a.length:fallback
export const alive=p=>p.status!=='cancelled'&&p.status!=='removed'
export const open=p=>p.status==='open'
export const project=(s,id)=>s.projects[id-1]
export const person=(s,id)=>s.people[id-1]
export const household=(s,id)=>s.families[id-1]
export const firm=(s,id)=>s.firms[id-1]
export const pad=x=>String(x).padStart(2,'0')
export const day=1440
export const epoch=Date.UTC(2028,0,1)
export const dayIndex=t=>Math.floor(t/day)
export const dayStart=t=>dayIndex(t)*day
export const clock=t=>pad(Math.floor(t/60)%24)+':'+pad(Math.floor(t)%60)
export const toMinute=(year,month,date,hour=0,minute=0)=>(Date.UTC(year,month-1,date,hour,minute)-epoch)/60000
const calendars=new Map()
export function calendar(t){
  const d=dayIndex(t)
  let existing=calendars.get(d)
  if(!existing){
    const value=new Date(epoch+d*86400000)
    const year=value.getUTCFullYear(),month=value.getUTCMonth()+1,date=value.getUTCDate(),dow=value.getUTCDay()
    const start=toMinute(year,month,1),end=toMinute(year,month+1,1)
    const days=(end-start)/1440
    const work=dow!==0&&dow!==6
    const focus=date<=7&&(dow===2||dow===6)
    const seconds=focus?240:120/(days-2)
    existing={year,month,date,dow,work,focus,days,seconds,start,end,stamp:year+'-'+pad(month)+'-'+pad(date),
      label:month+'月'+date+'日 周'+'日一二三四五六'[dow]}
    if(calendars.size>2600)calendars.clear()
    calendars.set(d,existing)
  }
  return existing
}
export function durationSeconds(start,end){
  let total=0
  while(start<end){
    const to=Math.min(dayStart(start)+day,end)
    total+=(to-start)*calendar(start).seconds/day
    start=to
  }
  return total
}
// Keep fractional minutes outside the persistent world. Persisted actions always have
// an exact integer timestamp, including during a speed change or a mandatory stop.
export function targetAfter(t,seconds){
  while(seconds>1e-10){
    const next=dayStart(t)+day,rate=calendar(t).seconds/day,used=(next-t)*rate
    if(used>seconds+1e-9)return t+seconds/rate
    seconds-=used;t=next
  }
  return t
}
export function random(s){
  s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0
  return s.seed/4294967296
}
export const choose=(s,a)=>a[Math.floor(random(s)*a.length)]
export function mixSeed(n){
  n^=n>>>16;n=Math.imul(n,0x7feb352d);n^=n>>>15;n=Math.imul(n,0x846ca68b)
  return (n^n>>>16)>>>0
}
export function chance(seed){return mixSeed(seed)/4294967296}
export function check(condition,message){
  if(!condition)throw new RangeError(message)
}
export function number(v,min,max,name,whole=false){
  check(Number.isFinite(v)&&v>=min&&v<=max&&(!whole||Number.isInteger(v)),name+'超出范围')
  return v
}
export function pushTail(log,entry,max=32){
  log.push(entry)
  if(log.length===max+1)log.shift()
  else if(log.length>max)log.splice(0,log.length-max)
  return entry
}
export function note(s,topic,text,level=0,links={}){
  const entry=pushTail(s.news,{id:++s.seq,at:s.now,topic,text,level,...links},360)
  if(level>=2&&(!s.interrupt||level>=s.interrupt.level)){
    s.interrupt={event:entry.id,level,text,at:s.now}
  }
  if(level>=1||topic==='议会')pushTail(s.chronicle,entry,480)
  return entry
}
export function decision(s,kind,title,detail,options,refs={}){
  const old=s.pending.find(d=>d.kind===kind&&d.key===refs.key)
  if(old)return old
  const item={id:++s.seq,at:s.now,kind,title,detail,options,...refs}
  s.pending.push(item)
  note(s,'待批',title,3,refs)
  return item
}
export function mark(s,structural=false){
  s.revision++
  if(structural){s.networkVersion++;s.visualVersion++}
}
// Stable binary min-heap. Queuing a transfer while processing its incoming run
// places the transfer after any earlier arrival with the same timestamp.
function earlier(a,b){return a.at<b.at||a.at===b.at&&(a.rank<b.rank||a.rank===b.rank&&a.id<b.id)}
export function schedule(s,at,kind,data={},rank=5){
  check(Number.isSafeInteger(at)&&at>=s.now,'事件时间早于当前城市时间')
  const q=s.queue,e={id:++s.serial,at,rank,kind,data}
  let i=q.length
  while(i){
    const j=(i-1)>>1
    if(!earlier(e,q[j]))break
    q[i]=q[j];i=j
  }
  q[i]=e
  return e.id
}
function sink(q,i,last){
  while(2*i+1<q.length){
    let j=2*i+1
    if(j+1<q.length&&earlier(q[j+1],q[j]))j++
    if(!earlier(q[j],last))break
    q[i]=q[j];i=j
  }
  q[i]=last
}
export function nextEvent(q){
  const front=q[0],last=q.pop()
  if(q.length)sink(q,0,last)
  return front
}
// Preserve event identities when a facility reschedules a queue of orders.
// A single bottom-up heap repair also preserves ties against other events.
export function repairTimes(s){
  const q=s.queue
  for(let i=(q.length>>1)-1;i>=0;i--)sink(q,i,q[i])
}

// Headless callers and small one-shot actions use the very same iterator
// as the interactive clock, with no scheduling between groups.
export function drain(iterator){
  let step
  do{step=iterator.next()}while(!step.done)
  return step.value
}
