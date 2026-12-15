// Goals are chosen from the person's life stage and persistent preferences.
// A promotion or move can satisfy one goal before the next monthly review.
export const goals={
  childhood:['平安成长','健康达到 80，家庭有稳定住所'],
  study:['学有所成','按时就学，或完成职业及大学课程'],
  career:['提升职业技能','取得三级技能或晋升到二级岗'],
  home:['购置住房','家庭取得自住产权'],
  family:['照顾家人','家庭有稳定住所和日班收入，照护安排妥当'],
  security:['积累储蓄','家庭无周转债务，现金储备达到 12 万元'],
  community:['融入社区','结识至少 5 人并参与休闲活动'],
  health:['健康生活','保持健康 80 以上并参与休闲活动']
}
export function ambition(a,h){
  if(a.age<6)return 'childhood'
  if(a.age<18||a.degree?.state==='active')return 'study'
  if(a.age>=65)return a.temper==='独立'?'community':'health'
  if(!h.home||h.debt>5500||h.stress>=55)return 'security'
  if(a.temper==='进取'&&a.skill<3)return 'career'
  if(a.temper==='顾家'&&h.caregiver)return 'family'
  if(!h.owner&&(a.temper==='稳健'||a.temper==='顾家'))return 'home'
  if(a.temper==='独立'&&a.contacts.length<5)return 'community'
  if(a.health<70)return 'health'
  return a.skill<3?'career':h.cash<120000?'security':'community'
}
export function jobPreference(a,f,shift){
  switch(a.aim){
    case 'career':return f.skill*225
    case 'family':return shift==='day'?400:-580
    case 'security':case 'home':return f.service?290:f.unpaid||f.stressDays>0?-640:0
    case 'community':case 'health':return shift==='night'?-420:85
    default:return 0
  }
}
