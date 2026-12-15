// Retrofit costs are additive to a regular clinic or neighbourhood post.
// A new purpose-designed building procures the same equipment up front.
export const responsePlan={
  hospital:{name:'综合医院',type:'clinic',jobs:12,amount:988000,days:32,tonnes:610,kw:92,water:24,upkeep:523,
    description:'增加 60 个门诊名额、16 张住院床位和 3 辆救护车。急救出车后接回病人，住院期间占用床位。'},
  fire:{name:'消防站',type:'safety',jobs:5,amount:624000,days:22,tonnes:342,kw:31,water:19,upkeep:246,
    description:'设 2 组消防车与值班队。改设后不再负责社区巡逻，火警损失随响应时间增加。'}
}
export const conversion=p=>p.type==='clinic'?'hospital':p.type==='safety'?'fire':''
export function equip(p,role){
  const u=responsePlan[role]
  p.response=role
  p.jobs+=u.jobs;p.kw+=u.kw;p.water+=u.water;p.upkeep+=u.upkeep
  return p
}
