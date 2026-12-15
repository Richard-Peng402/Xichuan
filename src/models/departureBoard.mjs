import {platformOf} from './coachYard.mjs'
import {project,dayStart,clock,calendar} from '../sim/common.mjs'

// The public board is a read-only view over the dispatcher's own manifests.
// Reserve workers do not create departures. Empty holiday manifests stay dark.
export function coachBoard(s,id){
  if(!s)return {title:'城际早班',text:'乘车指引',rows:[['01','左侧'],['02','右侧']],foot:'到站检票'}
  const site=project(s,id),today=s.outbound?.days.at(-1)
  if(site?.closedUntil>s.now)return {notice:true,until:calendar(site.closedUntil).label+' '+clock(site.closedUntil)}
  if(!site?.powered)return {off:true}
  const q={title:'跨城班车',text:'尚未排班',rows:[],foot:calendar(s.now).label}
  if(!site.on||site.closedUntil>s.now)return {...q,text:'暂停服务'}
  if(today?.at!==dayStart(s.now))return q
  if(!today.work)return {...q,text:'今日例休'}
  const dispatch=s.outbound.hubs.find(h=>h.id===id)
  if(!dispatch)return {...q,text:'暂无班次'}
  const booked=dispatch.runs.filter(r=>r.booked)
  const upcoming=booked.filter(r=>!r.departed&&r.at>=s.now)
  if(!booked.length)return {...q,text:'暂无预约'}
  const finished=!upcoming.length
  q.text=finished?'早班结束':upcoming[0].at-s.now<2?'停止检票':'候车检票'
  if(!finished)q.foot=platformOf(dispatch,upcoming[0])+' 号月台 · '+calendar(s.now).label.split(' ').at(-1)
  for(const r of finished?booked.slice(-3):upcoming.slice(0,3)){
    q.rows.push([clock(r.at),(finished?'乘车 ':'预约 ')+(finished?r.boarded:r.booked)])
  }
  return q
}
export function displayCoach(ctx,data,w,h){
  ctx.fillStyle='#102b34'
  ctx.fillRect(0,0,w,h)
  if(data.off)return
  const show=(text,x,y,size,color='#e8f3e8',align='center',width=.9)=>{
    ctx.font='600 '+h*size+'px "PingFang SC","Microsoft YaHei",sans-serif'
    ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle'
    ctx.fillText(text,w*x,h*y,width*w)
  }
  if(data.notice){
    ctx.fillStyle='#e6dec7'
    ctx.fillRect(w*.035,h*.068,w*.93,h*.851)
    ctx.fillStyle='#95412b';ctx.fillRect(w*.035,h*.068,w*.93,h*.236)
    show('停 运 通 知',.5,.195,.112,'#fff3d4')
    show('月台暂停服务',.5,.444,.104,'#263e3a')
    show('预计恢复',.5,.65,.075,'#674934')
    show(data.until,.5,.775,.069,'#263e3a')
    return
  }
  ctx.fillStyle='#21685f';ctx.fillRect(0,0,w,h*.198)
  show(data.title,.5,.108,.105)
  show(data.text,.5,.304,.101,'#ffd385')
  const y=data.rows.length===1?.56:.459
  for(const [i,[left,right]] of data.rows.entries()){
    show(left,.075,y+.134*i,.111,'#f8c671','left',.46)
    show(right,.922,y+.134*i,.08,'#ffca87','right',.415)
  }
  ctx.fillStyle='#5c7679';ctx.fillRect(w*.072,h*.842,w*.856,h*.009)
  show(data.foot,.5,.919,.073)
}
export function refreshBoards(view,s){
  let changed=false
  for(const obj of view.meshes)if(obj.userData.updateBoards?.(s))changed=true
  return changed
}
