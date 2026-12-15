// These improvements change installed equipment within an existing parcel.
// New buildings, new rights of way and changes of land use follow planning law.
import {catalog} from './defs.mjs'
import {day,check,clamp,project,firm,pushTail,money} from './common.mjs'

export const upgrades={
  // Converting a formal garden into a public meeting space needs explicit
  // site approval, even under full delegation. Meetings run autonomously.
  hall:{name:'广场议事廊',key:'housing',planning:true,amount:462000,days:12,extra:24,base:0,unit:'席',upkeep:76,kw:8,water:2,jobs:0},
  basin:{name:'加装并联泵组与地下蓄水池',key:'housing',amount:552000,days:15,extra:320,base:540,unit:'立方米 / 场',upkeep:87,kw:47,water:0,jobs:1},
  park:{name:'下凹式雨水花园',key:'housing',amount:148000,days:7,extra:109,base:42,unit:'立方米 / 场',upkeep:26,kw:0,water:0,jobs:0},
  depot:{name:'增设跨城通勤月台',key:'transport',amount:692000,days:16,extra:1440,base:0,unit:'座 / 早班时段',upkeep:164,kw:28,water:6,jobs:4},
  station:{name:'大容量车队与充电棚',key:'transport',amount:394000,days:9,extra:12,base:26,unit:'座 / 班',upkeep:105,kw:75,water:1,jobs:2},
  power:{name:'增设变压及散热设备',key:'housing',amount:486000,days:11,extra:840,base:2400,unit:'千瓦',upkeep:95,kw:0,water:0,jobs:1},
  water:{name:'加装膜处理设备',key:'housing',amount:367000,days:9,extra:240,base:640,unit:'吨 / 日',upkeep:72,kw:26,water:0,jobs:1},
  care:{name:'侧翼增设托班',key:'welfare',amount:328000,days:18,extra:16,base:40,unit:'人',upkeep:63,kw:8,water:4,jobs:2},
  school:{name:'增设教学空间',key:'welfare',amount:772000,days:24,extra:48,base:180,unit:'人',upkeep:124,kw:16,water:7,jobs:3},
  clinic:{name:'增设日间门诊',key:'welfare',amount:546000,days:20,extra:40,base:100,unit:'人',upkeep:128,kw:20,water:7,jobs:3},
  recycle:{name:'增设分拣与压缩机组',key:'housing',amount:442000,days:12,extra:3500,base:9500,unit:'千克 / 日',upkeep:114,kw:38,water:8,jobs:2}
}
export function installed(p){
  const u=upgrades[p.type]
  if(p.response==='fire')return 0
  return u?u.base+(p.upgrade?u.extra:0)+(p.response==='hospital'?60:0):(catalog[p.type]?.seats||catalog[p.type]?.supply||0)
}
export function canImprove(s,p){
  return !!(p&&upgrades[p.type]&&p.status==='open'&&!p.purchase&&!p.upgrade&&!p.order&&!p.contract?.operation&&
    !p.motions.some(i=>s.motions[i-1]?.status==='queued'))
}
export function demandRatio(s,p){
  const u=upgrades[p.type]
  if(!u)return 0
  if(p.type==='hall'){
    const signatures=new Set()
    for(const r of s.community.cases){
      if(r.at<s.now-126*day||!r.reviewPath?.offer||r.motion)continue
      for(const id of r.signers||[])signatures.add(id)
    }
    return signatures.size/u.extra
  }
  if(p.type==='power'||p.type==='water'){
    const g=s.service.grids.find(t=>t.sites.includes(p.id))
    if(!g)return 0
    return p.type==='power'?g.kwDemand/Math.max(1,g.kw):g.waterDemand/Math.max(1,g.water)
  }
  if(p.type==='park'||p.type==='basin'){
    return (p.retained||0)/Math.max(1,installed(p))
  }
  if(p.type==='depot')return s.stats.jobseekers/Math.max(u.extra,installed(p))
  if(p.type==='station'){
    const recent=(s.traffic.services||[]).filter(r=>r.uid&&r.at>=s.now-7*day)
    return Math.max(0,...recent.map(r=>(r.peak+r.rejected)/Math.max(r.capacity,1)))
  }
  if(p.type==='recycle')return s.services.waiting/Math.max(s.services.capacity,installed(p))
  return (p.enrolled||0)/Math.max(1,installed(p))
}
export function implementUpgrade(s,p,w){
  const u=upgrades[p.type]
  check(u&&!p.upgrade&&w.type==='upgrade','重复扩容工单')
  p.upgrade={at:s.now,order:w.id,paid:w.paid,by:s.motions[w.motion-1].sponsor}
  if(p.type==='hall')p.forum={slot:'weekend',history:[],serial:0}
  p.upkeep=money(p.upkeep+u.upkeep);p.kw+=u.kw;p.water+=u.water;p.jobs+=u.jobs
  const f=firm(s,p.firm)
  if(f){f.max+=u.jobs;f.target+=u.jobs}
  return '完成'+u.name+'，额定容量增至 '+installed(p)+' '+u.unit+'。'
}
