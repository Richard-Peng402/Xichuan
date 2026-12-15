// Reproducible exercise. The city and the two public works take the same
// path through the council, ledger and delivery queue as a player save.
import {newCity} from '../src/sim/world.mjs'
import {apply,validate,advanceTo} from '../src/sim/engine.mjs'
import {day,firm} from '../src/sim/common.mjs'
import {layouts} from '../src/sim/plans.mjs'

export function go(s,t){
  while(s.now<t||s.queue[0]?.at<=t){
    const r=advanceTo(s,t)
    if(s.pending.length)apply(s,{kind:'decision',id:s.pending[0].id,index:1})
    else if(!r.processed&&!r.reached)throw Error('推进停滞')
  }
  validate(s)
}
export function logisticsCity(){
  const s=newCity({name:'双岸港'})
  apply(s,{kind:'blueprint'})
  go(s,138*day+980)
  const add=(spec,mode='city')=>apply(s,{kind:'place',mode,spec})
  const bridge=add(layouts.delta.bridge)
  apply(s,{kind:'hearing',id:bridge.motions.at(-1)})
  go(s,182*day+620)
  const rail=add(layouts.delta.rail,'private')
  go(s,191*day+620)
  apply(s,{kind:'terms',id:rail.id,terms:{price:4,discount:0,years:30}})
  go(s,226*day+630)
  const depot=add({type:'depot',x:-100,z:-51,turn:0,label:'洲上货站'})
  go(s,236*day+630)
  // The new council can refuse a second public freight terminal. Keep
  // the site and its recorded vote, then seek a private investor.
  if(depot.status==='plan'){
    apply(s,{kind:'fund',id:depot.id,mode:'private'})
    go(s,246*day+630)
    apply(s,{kind:'terms',id:depot.id,terms:{price:0,years:30,discount:0}})
  }
  go(s,460*day+1320)
  for(const p of [bridge,rail,depot])if(!p.on)throw Error(p.name+'未投用')
  return s
}
export function dispatchSteel(s,duration=222){
  const plant=s.projects.find(p=>p.type==='factory')
  const buyer=firm(s,plant.firm),depot=s.projects.find(p=>p.name==='洲上货站')
  const bridge=s.projects.find(p=>p.type==='bridge')
  if(!depot||buyer.status!=='active')throw Error('未能承接发运')
  apply(s,{kind:'close',id:bridge.id,minutes:duration})
  // The manufacturer independently evaluates inventory, payroll and the
  // available wholesale supply. No state is edited by the scenario.
  const first=apply(s,{kind:'broker',id:buyer.id,good:'steel',depot:depot.id,amount:600})
  return first.id
}
