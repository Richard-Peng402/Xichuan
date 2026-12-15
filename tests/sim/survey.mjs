import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decode,encode} from '../../src/sim/archive.mjs'
import {dayStart} from '../../src/sim/common.mjs'
import {chooseTrip,commuteSurvey} from '../../src/sim/traffic.mjs'
import {apply} from '../../src/sim/engine.mjs'

let checks=0,byMode={},byCase={}
for(const key of ['city','rail','commute','steel','south','night']){
  const s=decode(readFileSync(new URL('../../examples/'+(key==='rail'?'city':key)+'.qichuan.json',import.meta.url),'utf8')).s
  if(key==='city')apply(s,{kind:'trunk',from:12,to:33,via:[44,45,47],out:'peak',back:'shift'})
  if(key==='rail')for(const p of s.projects.filter(p=>p.on&&['bridge','ferry'].includes(p.type)))apply(s,{kind:'close',id:p.id,minutes:1440})
  const original=encode(s)
  const homes=s.projects.filter(p=>p.units&&p.on)
  const work=s.projects.filter(p=>p.firm&&p.on)
  const travel=commuteSurvey(s)
  assert(homes.length&&work.length)
  const base=dayStart(s.now)
  for(let i=0;i<572;i++){
    const a={car:(i>>1)%2===0,value:[.3,.48,.74,1.05,2.3][(i>>2)%5],prefer:['bus','walk','car','rail','taxi'][i%5]}
    const h=homes[i%homes.length],p=work[Math.floor(i/3)%work.length]
    for(const t of [270+i%54,477+i%23,820+i%112,1360+i%193])for(const [from,to] of [[h,p],[p,h]]){
      const r=chooseTrip(s,from,to,a,base+t,{quick:true}),q=travel(s,from,to,a,base+t)
      for(const prop of ['mode','score','minutes','cost','arrival'])assert.equal(q?.[prop],r?.[prop],key+' '+prop+' '+t)
      byMode[q?.mode||'none']=(byMode[q?.mode||'none']||0)+1
      byCase[key]=(byCase[key]||0)+1
      checks++
    }
  }
  assert.equal(encode(s)===original,true)
}
console.log(checks+' commute estimates vs. individual quotes',byMode,byCase)
assert(byMode.walk&&byMode.bus&&byMode.car&&byMode.taxi&&byMode.rail)
