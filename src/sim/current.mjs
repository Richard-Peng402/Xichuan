import {newCity} from './world.mjs'
import {apply} from './engine.mjs'
import {check} from './common.mjs'

export function completeServices(s){
  return !!(s.council.expanded&&s.traffic.streets&&s.market.credit&&s.services.response&&s.society)
}
export function connectServices(s){
  check(!s.pending.length,'请先处理待终审事项')
  if(!s.council.expanded)apply(s,{kind:'expandCabinet'})
  if(!s.traffic.streets)apply(s,{kind:'streets',op:'enable'})
  if(!s.market.credit)apply(s,{kind:'enableCycle'})
  if(!s.services.response)apply(s,{kind:'response',op:'enable'})
  if(!s.society)apply(s,{kind:'enableSociety'})
  return s
}
export function foundCity(setup){
  return connectServices(newCity(setup))
}
