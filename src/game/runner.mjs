import {calendar,clock,clamp,day,dayStart,project,person,targetAfter,check,drain} from '../sim/common.mjs'
import {advanceChunks,apply} from '../sim/engine.mjs'

// Fast travel uses the same heap and handler as the clock. Only the number
// of draws and the upper bound on work before returning to the UI change.
export function jumpGoal(s,kind,id=0){
  const start=s.now,c=s.council,p=project(s,+id)
  let at=start,title='',watch='',initial=0
  const when=(minute,test)=>{
    let t=dayStart(start)+minute
    while(t<=start||!test(calendar(t)))t+=day
    return t
  }
  switch(kind){
    case 'days':at=start+Number(id)*day;title='推进 '+id+' 天';break
    case 'date':at=Number(id);title='推进至指定日期';break
    case 'clearance':case 'settled':{
      check(p?.purchase?.approved,'尚未获批征收拨款')
      at=kind==='settled'?dayStart(p.purchase.clearAt)+22*day+320:p.purchase.clearAt
      title=kind==='settled'?'等待找房期结束':'等待'+p.name+'交地'
      break
    }
    case 'motion':at=s.motions[Number(id)-1]?.due;title='等待议会表决';break
    case 'bid':at=p?.bidDue;title='等待招商报价';break
    case 'study':at=138*day+980;title='跨岸交通调研';break
    case 'focus':at=when(360,t=>t.focus);title='推进至代表日';break
    case 'peak':at=when(472,t=>t.work);title='推进至工作日早高峰';break
    case 'election':
      initial=c.term;watch=kind;at=c.nextElection?c.nextElection+day:start+day*366;title='等待选举';break
    case 'pilot':watch=kind;at=start+day*366;title='等待首批居民';break
    case 'first':
      initial=s.projects.filter(v=>v.delivered).length;watch=kind;at=start+day*366;title='等待首项交付';break
    case 'ride':{
      const a=person(s,Number(id))
      check(a?.alive&&a.local,'这位居民已离开本市')
      initial=a.trip;watch=kind;at=start+(initial?2:14)*day
      title=a.name+(initial?' · 等待本程抵达':' · 等待下次出发')
      break
    }
    case 'batch':
      check(s.logistics.cargo[+id],'货运已结束')
      watch=kind;at=start+14*day;title='等待货运 #'+id+' 卸货';break
    case 'train':
      check(p?.type==='rail'&&p.on,'铁路尚未投运')
      watch=kind;at=start+3*day;title='等待下一班实际发车';break
    case 'delivery':
      check(p?.status==='building','项目尚未开始施工')
      watch=kind;at=start+Math.max(366,p.days*2)*day;title='等待'+p.name+'交付';break
    default:throw Error('请选择有效的推进目标')
  }
  check(Number.isSafeInteger(at)&&at>start&&at<=525960000,'请设置未来的日期与时刻')
  check(at-start<=day*366*8,'单次推进不能超过八年')
  return {start,at,watch,id:+id,initial,title,kind,processed:0,lastNews:s.seq}
}
export function pauseClock(u){
  if(u.speed)u.lastSpeed=u.speed
  u.speed=0;u.target=0;u.jump=null
}
export function setRate(u,v){
  pauseClock(u)
  if(v)u.speed=u.lastSpeed=v
}
export function terminal(s,j){
  if(j.watch==='ride'){
    const a=person(s,j.id)
    if(!a?.local)return '这位居民已离开本市'
    if(a.trip!==j.initial)return j.initial?(a.journeys.at(-1)?.ok?'本程已抵达':'本程未能抵达'):'已出发，可以慢放跟拍'
  }
  if(j.watch==='batch'&&!s.logistics.cargo[j.id]){
    return s.logistics.closed.find(b=>b.id===j.id)?.status==='delivered'?'本批货物已完成卸货':'本批货物已退运'
  }
  if(j.watch==='train'&&s.traffic.vehicles.some(v=>v.start===s.now&&v.start>j.start&&v.links[0]===j.id))return project(s,j.id)?.underground?'地铁已发车，可查阅班次记录':'列车已发车，可慢放观察'
  if(j.watch==='pilot'&&s.population>0)return '首批家庭已迁入'
  if(j.watch==='election'&&s.council.term>j.initial)return '选举已有结果'
  if(j.watch==='first'&&s.projects.filter(v=>v.delivered).length>j.initial)return '工程已交付'
  if(j.watch==='delivery'&&project(s,j.id)?.delivered)return '项目已竣工'
  if(j.watch==='delivery'&&project(s,j.id)?.status!=='building')return '工程中断'
  return ''
}
export function runClock(s,u,seconds,budget=10){
  return drain(clockChunks(s,u,seconds,budget))
}
export function* clockChunks(s,u,seconds,budget=10){
  const j=u.jump
  if(!j&&!u.speed)return null
  let alert=null,finish=null
  const until=performance.now()+budget
  if(!j){
    // Never accumulate minutes of real-world lag after a demanding incident.
    // When over budget, slow the civil clock without skipping simulation events.
    const span=Math.max(0,seconds)*(u.speed==='watch'?1:u.speed)
    const before=Math.max(u.target||0,s.now)
    u.target=u.speed==='watch'?Math.min(s.now+2,before+span):Math.min(targetAfter(s.now,Math.max(.36*u.speed,span)+.17),targetAfter(before,span))
  }
  do{
    const limit=j?(['ride','batch','train'].includes(j.watch)?j.at:j.watch?Math.min(j.at,dayStart(s.now)+day+(j.watch==='pilot'?980:j.watch==='election'&&s.now%day<1420?-20:320)):j.at):Math.floor(u.target)
    const result=yield* advanceChunks(s,limit,{maxEvents:192,stopOnAlert:true,
      watchId:j?.watch==='ride'?j.id:0,watchTrip:j?.initial,
      watchBatch:j?.watch==='batch'?j.id:0,watchRail:j?.watch==='train'?j.id:0})
    if(j)j.processed+=result.processed
    if(s.interrupt||s.pending.length){
      alert=s.interrupt||{level:3,text:s.pending[0].title}
      if(!s.pending.length)apply(s,{kind:'alert'})
      if(j||s.pending.length)pauseClock(u)
      else setRate(u,1)
      return {alert,finished:j||null}
    }
    if(result.reached){
      if(!j)break
      const status=terminal(s,j)
      if(status||s.now>=j.at){
        finish=status||(j.watch?'已到推进期限，目标尚未达成':j.title+' · 已暂停')
        pauseClock(u)
        return {finish,finished:j}
      }
    }
  }while(performance.now()<until)
  return {}
}
