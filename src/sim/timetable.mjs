import {day,dayStart,check} from './common.mjs'

// The council buys a service window and a number of departures. Dispatch may
// shift minutes in either direction; it cannot add departures or extend the day.
export const patterns={even:'均匀发车',peak:'早晚通勤',shift:'交接夜班'}
const windows={
  even:[],
  peak:[[390,540],[990,1140]],
  shift:[[840,990],[1320,1470]]
}
const calendars=new Map()
export function departures(p,pattern='even'){
  check(Object.hasOwn(patterns,pattern),'公交调度方式无效')
  const key=p.headway*100+p.lastBus
  let schedules=calendars.get(key)
  if(schedules?.[pattern])return schedules[pattern]
  const first=300,count=Math.floor((p.lastBus*60-first)/p.headway),last=first+count*p.headway
  const times=[first]
  if(pattern==='even'||p.headway<=5){
    for(let i=1;i<=count;i++)times.push(first+p.headway*i)
  }else{
    // Quantiles of the desired service density. Constrain the dispatches
    // to whole minutes with a five minute separation and fixed endpoints.
    const integral=[0],peak=windows[pattern]
    for(let m=first;m<last;m++)integral.push(integral.at(-1)+(peak.some(([a,b])=>m>=a&&m<b)?18:10))
    const size=integral.at(-1)
    let j=1
    for(let i=1;i<count;i++){
      while(j<last-first&&integral[j]*count<size*i)j++
      const t=first+j-Number((integral[j]+integral[j-1])*count>2*size*i)
      times.push(Math.min(last-5*(count-i),Math.max(times.at(-1)+5,t)))
    }
    times.push(last)
  }
  if(!schedules){
    if(calendars.size>256)calendars.clear()
    schedules={};calendars.set(key,schedules)
  }
  schedules[pattern]=Object.freeze(times)
  return times
}
export function dispatchTime(p,target,pattern){
  const base=dayStart(target-300)
  if(!pattern||pattern==='even'){
    const at=base+300+Math.ceil((target-base-300)/p.headway)*p.headway
    return at<=base+p.lastBus*60?at:base+day+300
  }
  const t=target-base,times=departures(p,pattern)
  let lo=0,hi=times.length
  while(lo<hi){
    const i=(lo+hi)>>>1
    if(times[i]<t)lo=i+1
    else hi=i
  }
  return base+(times[lo]??(day+300))
}
