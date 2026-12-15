// Compare interview quotes to full trip planning on the same large network.
// The large-city code path must retain times, costs and individual choices.
import assert from 'node:assert/strict'
import {metroScale} from '../tools/metro-scale.mjs'
import {chooseTrip,commuteSurvey} from '../src/sim/traffic.mjs'
import {graph,resetFlow} from '../src/sim/network.mjs'

const s=metroScale(900)
const homes=s.projects.filter(p=>p.units&&p.on)
const work=s.projects.filter(p=>p.firm&&p.on)
const g=graph(s)
assert.ok(g.index.length>3200&&!g.rails&&!g.priced.size)
let checked=0
const modes=new Set()
for(const storm of [false,true]){
  s.weather.storm=storm
  if(storm){
    for(let j=0;j<g.edges.length;j+=5)s.traffic.lastLoad[g.edges[j].key]=500
    resetFlow(s)
  }
  const quote=commuteSurvey(s)
  for(let i=0;i<720;i++){
    const h=homes[(i*37)%homes.length],site=work[(i*53)%work.length]
    const a={value:[.3,.48,.74,1.05][i%4],car:i%3!==1,prefer:['walk','taxi','car','bus'][i%4]}
    for(const t of [442,930,1395])for(const [from,to] of [[h,site],[site,h]]){
      const full=chooseTrip(s,from,to,a,t,{quick:true})
      const result=quote(s,from,to,a,t)
      for(const k of ['minutes','mode','arrival','cost','score'])assert.equal(result?.[k],full?.[k],k+' '+i+' '+t)
      if(full)modes.add(full.mode)
      checked++
    }
  }
}
assert.deepEqual(modes,new Set(['car','bus','walk','taxi']))
console.log(checked,'quotes checked on',g.index.length,'nodes',...modes)
