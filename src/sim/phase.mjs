// A two-phase controller. At each reversal amber lasts two seconds and
// all approaches are red for one. No new vehicle enters during clearance.
export const defaultPhase={cycle:90,east:50,offset:0}
export function phasePlan(s,key){return s.traffic.streets?.lights[key]||defaultPhase}
export function greenTimes(plan){
  const east=Math.round((plan.cycle-6)*plan.east/100)
  return [east,plan.cycle-6-east]
}
export function phaseAt(plan,east,seconds){
  const [ew,ns]=greenTimes(plan)
  const start=east?0:ew+3,green=east?ew:ns
  const elapsed=((seconds+plan.offset-start)%plan.cycle+plan.cycle)%plan.cycle
  const wait=elapsed<green?0:plan.cycle-elapsed
  return {aspect:!wait?2:elapsed<green+2?1:0,wait,change:!wait?green-elapsed:elapsed<green+2?green+2-elapsed:wait}
}
export function signalFor(s,g,e){
  if(!s.traffic.streets||!g.index[e.destination].junction||e.type==='ferry'||e.type==='rail')return null
  const plan=phasePlan(s,e.to),a=g.index[e.source].pos
  const east=Math.abs(e.pos[0]-a[0])>Math.abs(e.pos[1]-a[1])
  const red=plan.cycle-greenTimes(plan)[east?0:1]
  // Uniform arrivals are adequate for route ranking only. Movement will
  // replace this expectation with the actual phase and reserved queue.
  return {plan,east,expected:red*red/(120*plan.cycle)}
}
export function passSignal(s,e,control,minute,load){
  const {east,plan}=control,slot=e.volume
  const headway=e.type==='avenue'?1.15:2.3
  const now=minute*60
  let ready=Math.max(now,slot.nextGreen||0)
  const axes=control.east?'ew':'ns'
  const tally=s.traffic.streets.totals[e.to]??={ew:0,ns:0,delay:0}
  for(let k=0;k<load;k++){
    if(k)ready+=headway
    ready+=phaseAt(plan,east,ready).wait
  }
  slot.nextGreen=ready+headway
  const wait=ready-now
  tally[axes]+=load
  tally.delay+=Math.round(wait*load)
  s.stats.signalFlow=(s.stats.signalFlow||0)+load
  s.stats.signalDelay=(s.stats.signalDelay||0)+Math.round(wait*load)
  return wait/60
}
