import {alive} from '../sim/common.mjs'
import {backgrounds} from '../sim/defs.mjs'
import {h,action,n,stamp} from './ui.mjs'
import {icon} from './icons.mjs'

// A lesson observes the actual city. It never grants funds, submits construction,
// makes a decision, or moves the clock on its own.
const visits=['family','services','traffic','annual']
export function visitedLessonPage(u){
  if(!u.lesson||visits[u.lesson.visit]!==u.view)return false
  if(u.view==='family'&&u.tab!=='money')return false
  u.lesson.visit++
  return true
}
export function lessonStep(s,u){
  const {visit,short}=u.lesson
  const step=(i,title,body,label,target)=>({i:i-(short?4:0),total:short?5:9,title,body,label,target})
  if(!s.population&&!short){
    const active=s.projects.filter(alive)
    const queued=s.motions.filter(m=>m.status==='queued'&&m.due>s.now).sort((a,b)=>a.due-b.due)
    if(u.view==='blueprint'){
      const count=u.draft.filter(q=>q.include&&!q.existing).length
      if(!count||!u.result?.ok)return step(2,'检查首期工程',count?'请按蓝图里的提示补齐道路或调整投资。':'勾选街道、配套设施和住宅，再核对投资。','恢复首期蓝图','lessonReset')
      return step(2,'送审第一片街区','核对道路、水电、公寓和岗位。保留推荐投资即可开局。请点击蓝图底部的「提交 '+count+' 项工程」。','','blueSubmit')
    }
    if(!active.length)return step(1,'从第一条街开始','拖动地图看两岸，滚轮缩放。打开蓝图，看看怎样把住处、岗位和水电连起来。','打开用地蓝图','open:blueprint')
    if(u.resume)return step(4,'处理城市提醒','快进暂停了。先查看城报，或继续前往原定目标。','继续快进','resumeJump')
    const terms=active.find(p=>p.status==='terms')
    if(terms&&u.view==='project'&&+u.id===terms.id)return step(3,'决定是否签约','检查报价截止日、收费和市府服务款。选「确认条款并送审」或「更换出资方式」。','','terms:'+terms.id)
    if(terms)return step(3,'核对经营条款',terms.name+' 收到招商回复。请在项目页查阅报价，自行决定是否接受。','查看项目','go:project:'+terms.id)
    if(queued.length)return step(3,'等候公开表决',queued.length+' 项议案待审。下一轮表决在 '+stamp(queued[0].due,true)+'。获批后才会动用预算。','推进到表决','until:motion:'+queued[0].id)
    const works=active.filter(p=>p.status==='building')
    if(works.length&&!active.some(p=>p.delivered))return step(4,'看第一项工程交付',works.length+' 项工程在建。建材运输和天气会影响工期。推进时间，等第一项竣工。','等候交付','until:first')
    const bid=active.filter(p=>p.status==='bid'&&p.bidDue>s.now).sort((a,b)=>a.bidDue-b.bidDue)[0]
    if(bid)return step(4,'等候企业报价',bid.name+' 正在招商。收到报价后，经营条款由你审阅。','等待报价','until:bid:'+bid.id)
    const needed=['power','water','depot']
    if(!active.some(p=>p.units||p.type==='residence'||p.type==='villa')||needed.some(k=>!active.some(p=>p.type===k))){
      return step(2,'把街区配套补齐','只有道路还不能入住。检查首期公寓、供水、供电、城际货站和岗位。','补齐蓝图','open:blueprint')
    }
    const plan=active.find(p=>p.status==='plan')
    if(plan&&u.view==='project'&&+u.id===plan.id)return step(4,'为项目落实出资','选择投资方式，再送审或招商。也可以撤回这项规划。','','fund:'+plan.id)
    if(plan)return step(4,'查看未开工的项目',plan.name+' 还在规划中。检查出资和审议结果，确定后可再次申请。','查看项目','go:project:'+plan.id)
    if(!works.length&&!active.some(p=>p.units&&p.on))return step(4,'排查入住条件','检查住宅是否启用，确认街道连通，供水供电正常。','检查工程簿','go:projects')
    return step(4,'迎接首户家庭','住宅交付后还要通路、通水电。推进到有人迁入的傍晚，观察家庭的选择。','等候首批居民','until:pilot')
  }
  if(!visit){
    if(u.view==='family')return step(5,'读懂一户人家的开销','先看家庭成员和住址。再打开账本，了解家庭现金和租金，刚搬来的家庭可能还没有交易。','打开家庭账本','tab:money')
    const family=s.families.find(f=>f.local)
    if(family)return step(5,'走访一户居民','全城已有 '+n(s.population)+' 人。打开家庭档案，看看他们住在哪里、靠什么生活。','查看家庭','open:family:'+family.id)
  }
  if(visit<=1)return step(6,'从家庭看公共服务','在家庭档案里可查看成员、账本和住址。下一步检查学位、医疗和应急服务是否跟得上。','检查公共服务','open:services::social')
  if(visit===2)return step(7,'检查通勤路线','学校和医院需要道路可达。查看交通运行，留意拥堵、换乘、信号和停车。','查看交通运行','open:traffic')
  if(visit===3)return step(8,'核对年度预算','公交与应急服务都需要日常经费。打开年度预算，看看市府能负担多少，暂时不用提交。','查看年度预算','open:annual::draft')
  return step(9,'轮到你规划了',(short?'看看收入能否覆盖支出。':'建城目标是'+backgrounds[s.background].goal+'。')+'重大决定前可以另存分支。以后可在「游玩指南」重开教学。','完成并打开存档','lessonFinish')
}
export function lessonCard(q){
  if(!q)return ''
  const progress=Array.from({length:q.total},(_,i)=>i<q.i?'<i class="lit"></i>':'<i></i>').join('')
  const next=q.label?action('lessonNext',h(q.label)+icon('chevron',14),'lessonGo'):''
  return `<div class="lessonTop"><span>新手教学　${q.i} / ${q.total}</span>${action('lessonSkip','跳过','lessonExit')}</div>
    <div class="lessonMeter">${progress}</div><b>${h(q.title)}</b><p>${h(q.body)}</p>${next}`
}
