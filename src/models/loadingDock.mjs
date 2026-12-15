import {dockSlot} from '../sim/handling.mjs'
import {clamp,project} from '../sim/common.mjs'
import {goods} from '../sim/defs.mjs'
import {raisedType} from './lettering.mjs'

export const dockX=i=>-5.626+(i-2.5)*(31.117/4)
// One fascia per loading door. The cast numerals, brackets, wheel guides
// and stopping marks are also visible in an offline, untextured .blend.
export function landing(A,x,z,num){
  const {b,C,k,low}=A
  b(x,5.641,z,5.796,1.016,.163,C.eave)
  b(x-2.151,5.64,z+.097,1.237,.858,.093,C.brass)
  b(x+.676,5.64,z+.094,4.244,.86,.09,0x16353d)
  if(low)return
  raisedType(k,'0'+num,x-2.16,5.645,z+.163,.493,.51,C.navy,.135)
  k.plaque(x+.676,5.638,z+.176,4.16,.781,0,'loading',String(num))
  for(const side of [-1,1]){
    b(x+side*2.008,6.177,z,.095,.308,.142,C.iron)
    b(x+side*2.731,5.646,z+.124,.064,.736,.046,C.ivory)
    // Rubber buffers and diagonal safety stripes at the loading ledge.
    b(x+side*1.94,1.285,z-.574,.18,.088,1.473,C.yellow)
    for(let i=0;i<4;i++)b(x+side*(1.97+.28*i),1.089,z-.338,.139,.322,.071,C.yellow,0,0,-.415*side)
    if(num<4){
      b(x+side*1.58,.121,8.901,.109,.139,6.447,C.yellow)
      b(x+side*1.58,.17,12.144,.128,.219,.231,C.iron)
    }
  }
  b(x,5.058,z-.157,2.776,.076,.14,C.glow)
  k.light(x,4.975,z-.331,.085,5.87,1,0,.17)
}
const cache=new WeakMap()
function activeDocks(s){
  const prior=cache.get(s)
  if(prior?.now===s.now&&prior.key===s.revision&&prior.serial===s.serial)return prior.map
  const map=new Map()
  for(const b of Object.values(s.logistics.cargo)){
    if(!['loading','unloading'].includes(b.status))continue
    const j=dockSlot(s,b)
    if(!j||j.done>=j.work||j.start>s.now||j.paused!=null&&!j.done)continue
    map.set(j.p.id,j)
  }
  cache.set(s,{now:s.now,key:s.revision,serial:s.serial,map})
  return map
}
export const workingDoor=(s,p)=>activeDocks(s).get(p.id)?.door||2
export function dockVehicle(s,p,time){
  const j=activeDocks(s).get(p.id)
  if(!j)return
  const due=j.paused??time
  const t=j.work-(j.end-due)
  // Only the last few metres of the manoeuvre, inside the painted bay.
  const dist=clamp(1-Math.min(t,j.work-t)/Math.min(.94,j.work*.28),0,1)
  const x=dockX(j.door),z=8.864+3.629*dist*dist
  const ry=p.turn*Math.PI*.5,c=Math.cos(ry),a=Math.sin(ry)
  return {x:p.x+c*x+a*z,y:p.y+.064,z:p.z-a*x+c*z,s:1,ry}
}
export function dockDisplay(s,id,num){
  if(+num===4)return {label:'叉车周转',code:'限行',state:'fork'}
  if(s){
    const p=project(s,id),j=activeDocks(s).get(id)
    if(p&&!p.on)return {label:'暂停作业',code:'停用',state:'halt'}
    if(j?.door===+num){
      return {label:goods[j.b.good]+' '+j.b.amount+' 吨',code:j.load?'装车':'卸货',state:'active'}
    }
  }
  return {label:'等待调度',code:'空闲',state:'idle'}
}
export function paintDock(ctx,data,w,h){
  const {state,label,code}=data
  ctx.fillStyle='#143438'
  ctx.fillRect(0,0,w,h)
  const color=state==='idle'?'#c7e3ce':state==='halt'?'#ffb592':'#ffcb71'
  ctx.fillStyle=state==='idle'?'#245950':state==='halt'?'#843b2c':'#535439'
  ctx.fillRect(.017*w,.085*h,.298*w,.83*h)
  ctx.fillStyle=color
  ctx.textBaseline='middle';ctx.textAlign='center'
  ctx.font='700 '+Math.round(h*.545)+'px "PingFang SC","Microsoft YaHei",sans-serif'
  ctx.fillText(code,.163*w,.527*h,w*.258)
  ctx.fillStyle=state==='idle'?'#d0e2d6':'#fff3db'
  ctx.fillText(label,.655*w,.533*h,.613*w)
}
