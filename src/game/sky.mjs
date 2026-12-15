import {calendar,day,clamp,toMinute} from '../sim/common.mjs'

// Fictional northern latitudes. The calendar changes the length of daylight
// and the solar arc. The art-directed palettes stay available for inspection.
const latitudes={delta:31,fjord:49,bay:24}
export function solarArc(s){
  const date=calendar(s.now)
  const phase=(s.now-toMinute(date.year,1,1))/day
  const rad=Math.PI/180,phi=(latitudes[s.map]||31)*rad
  const declination=23.44*rad*Math.sin(2*Math.PI*(phase-80)/365.2422)
  const noon=Math.acos(-Math.tan(phi)*Math.tan(declination))*720/Math.PI
  return {rise:Math.round(720-noon),set:Math.round(720+noon),phi,declination}
}
function smooth(x){
  x=clamp(x,0,1)
  return x*x*(3-2*x)
}
// A compressed calendar day lasts about four seconds. Hold a stable
// inspection light during that passage, and restore the correct hour on
// pause, at a representative day, in slow motion, or after time travel.
export function skyAt(s,mode,speed=0){
  const still=(from,storm=false,held=false)=>({from,to:from,blend:0,storm,held,key:from+Number(storm)+Number(held),name:from})
  if(mode!=='auto')return still(mode,mode==='rain')
  const fast=!!speed&&speed!=='watch'&&calendar(s.now).seconds/speed<32
  const storm=!!s.weather.storm
  if(fast)return still(storm?'rain':'day',storm,true)
  const {rise,set,phi,declination}=solarArc(s)
  const t=Math.floor((s.now%day)/3)*3
  if(t<rise-60||t>set+60)return still('night',storm)
  const daily=storm?'rain':'day',warm=storm?'rain':t<720?'dawn':'sunset'
  let from=warm,to=daily,blend=1
  if(t<rise){from='night';to=warm;blend=smooth((t-rise+60)/60)}
  else if(t>set){from=warm;to='night';blend=smooth((t-set)/60)}
  else blend=smooth(Math.min(t-rise,set-t)/100)
  const angle=(t-720)*Math.PI/720,ca=Math.cos(angle)
  const a=Math.cos(declination),b=Math.sin(declination),cp=Math.cos(phi),sp=Math.sin(phi)
  const position=[-Math.sin(angle)*a,Math.max(.292,cp*a*ca+sp*b),sp*a*ca-cp*b].map(x=>x*540)
  const m=from==='night'?1-blend:to==='night'?blend:0
  if(m)for(let k=0;k<3;k++)position[k]=position[k]*(1-m)+[-190,325,-247][k]*m
  return {from,to,blend,position,storm,held:false,name:blend<.5?from:to,key:[s.map,from,to,t,Math.floor(s.now/day)].join('-')}
}


// Northern, fictional biomes. Drive the visual phenology with civil dates,
// never real time, light overrides, random draws or frame frequency.
export function seasonAt(s){
  const {year}=calendar(s.now),begin=toMinute(year,1,1)
  const t=Math.floor((s.now-begin)/day)*365*day/(toMinute(year+1,1,1)-begin)
  const latitude=latitudes[s.map]||31
  const delay=(latitude-31)*1.2,buds=78+delay,turn=306-delay*1.34
  const after=(a,b)=>smooth((t-a)/(b-a))
  const spring=after(buds-29,buds+3)*(1-after(buds+7,buds+56))
  const vigor=clamp(.975+(latitude-31)*.062,.47,1)
  const autumn=vigor*after(turn-42,turn+4)*(1-after(turn+12,Math.min(365,turn+49)))
  const winter=vigor*(1-after(buds-52,buds-3)+after(turn+12,Math.min(365,turn+47)))
  // The coldest of the three presets has a receding mountain snow line.
  const snow=latitude<42?0:1-after(buds-58,buds+28)+after(turn+9,turn+74)
  const label=snow>.67?'高山积雪':spring>.31?'枝叶萌发':autumn>.32?'秋叶变色':winter>.14?(vigor<.65?'暖冬':'冬季休眠'):'草木繁盛'
  return {spring,autumn,winter,snow,label}
}
