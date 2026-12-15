// Paper cards belong to the room, not to a generic asset. An unsigned
// card contains only the permanent seat number. Clear names at midnight.
import {dayStart,clock,person,project} from '../sim/common.mjs'

export function forumCard(s,id,code){
  const p=s&&id&&project(s,id),r=p?.forum?.history.at(-1)
  const active=r&&dayStart(r.at)===dayStart(s.now)&&r.opened<=s.now
  if(code==='desk'){
    if(!active)return {head:'市民议事廊',sub:'公 开 议 事'}
    const cast=r.guests.filter(q=>q.status==='到场').length
    return {head:r.title,sub:r.finished?(r.total?'赞成 '+r.yes+'　反对 '+(r.total-r.yes):'本场未计票'):clock(r.at)+' 开会　到场 '+cast}
  }
  const q=active&&r.guests[Number(code)-1]
  const tag=!q?'':q.vote===true?'赞成':q.vote===false?'反对':r.finished?'缺席':q.status==='到场'?'到场':q.status==='在途'?'在途':q.status==='报名'?'报名':'未到'
  return {seat:code,name:q?person(s,q.id)?.name:'',tag}
}
export function paintForumCard(ctx,item,w,h){
  const text=(s,x,y,size,fill,max)=>{
    ctx.fillStyle=fill;ctx.font='650 '+size+'px "PingFang SC","Microsoft Yahei",sans-serif'
    ctx.fillText(s,x,y,max)
  }
  ctx.textAlign='center';ctx.textBaseline='middle'
  if(item.head){
    ctx.fillStyle='#123f40';ctx.fillRect(0,0,w,h)
    text(item.head,w*.5,h*.32,h*.43,'#fff4d8',w*.91)
    text(item.sub,w*.5,h*.78,h*.265,'#ffdb92',w*.9)
    return
  }
  const green='#154940'
  ctx.fillStyle='#f8edce';ctx.fillRect(0,0,w,h)
  if(!item.tag){
    text('席　'+item.seat,w*.5,h*.554,h*.68,green,w*.9)
    return
  }
  ctx.fillStyle=green;ctx.fillRect(0,0,w*.203,h)
  text(item.seat,w*.102,h*.552,h*.51,'#fff5da',w*.176)
  text(item.name,w*.47,h*.55,h*.596,green,w*.492)
  const accent=item.tag==='反对'?'#a64b32':item.tag==='赞成'||item.tag==='到场'?green:'#675f4c'
  text(item.tag,w*.856,h*.545,h*.441,accent,w*.252)
}
