// A manufactured *population* for load tests. All households go through
// admit() and registerUnits(), without pretending 1 km² can hold this many lots.
import {newCity} from '../src/sim/world.mjs'
import {admit,newApplicant} from '../src/sim/population.mjs'

export function block(s,units=60){
  const home={id:s.projects.length+1,name:'样本公寓 '+(s.projects.length+1),units,
    type:'residence',on:true,status:'open',connected:true,condition:100,households:[],
    powered:true,watered:true,waste:0,finance:{share:1},owner:'公有住房'}
  s.projects.push(home)
  return home
}
export function settle(s,c,home){
  return admit(s,c,{home:home.id,after:1000,rent:1850,care:true})
}
export function cohort(n){
  const s=newCity()
  s.queue=[]
  let home=block(s)
  while(s.population<n){
    const c=newApplicant(s)
    if(c.group.length>n-s.population)c.group.length=n-s.population
    if(home.households.length>=home.units)home=block(s)
    settle(s,c,home)
  }
  return s
}
