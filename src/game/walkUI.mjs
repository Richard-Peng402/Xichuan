import {pointNames,forumStart,forumPoint,alignForum,reverseForum,walkAisle,forumPose} from './forumWalk.mjs'
import {workingDoor} from '../models/loadingDock.mjs'
import {walkGraph,walkStart,walkingPose,advanceWalk,alignWalk,turnAround,upcoming,closestDoor} from './streetscape.mjs'
import {clamp} from '../sim/common.mjs'
import {icon} from './icons.mjs'
import {h,stamp} from './ui.mjs'

const lightNames={auto:'实时光照',day:'日间',sunset:'夕照',night:'夜景',dawn:'晨光',rain:'雨天'}
const turnLabels={'-1':'左转',0:'直行',1:'右转'}
const turnGlyphs={'-1':'turnleft',0:'forward',1:'turnright'}
const keyCommands={escape:'exit',v:'exit',h:'hide',r:'reverse',l:'light',f:'align',a:'turn-1',d:'turn1',x:'side',' ':'auto',p:'save'}
const movement=new Set(['w','s','arrowup','arrowdown','arrowleft','arrowright','shift'])
const control=(cmd,label,glyph,extra='')=>'<button type="button" data-walk="'+cmd+'" title="'+h(label)+'" aria-label="'+h(label)+'" class="'+extra+'">'+icon(glyph,19)+'<span>'+h(label)+'</span></button>'
export function inspectStreet(city,view,site,finish,section=''){
  const overlay=document.getElementById('walkHud'),game=document.getElementById('game')
  const {canvas}=view.stage,graph=walkGraph(city)
  const bay=section==='cargo'&&site?.type==='depot'?workingDoor(city,site):0
  const indoor=section==='forum'&&site?.forum&&site.status==='open'
  const reverse=indoor?reverseForum:turnAround,pose=indoor?forumPose:walkingPose,align=indoor?alignForum:alignWalk
  const advance=indoor?walkAisle:advanceWalk
  const autoText=indoor?'走过道':'沿街走'
  let w=indoor?forumStart(site):walkStart(graph,site,view.cameraInfo().target,bay)
  if(!w)return
  const oldLight=view.lightMode
  const fixed=[...new Set([site,...graph.places.filter(p=>['hall','park','school','factory','office','station'].includes(p.type)),
    ...city.projects.filter(p=>p.type==='bridge'&&p.on)].filter(Boolean))]
  const keys=new Set()
  let light=oldLight,last=0,dirty=true,auto=false,fov=w.bay?47:w.gate?43:62,hidden=false,drag=null,previous=''
  const scope=new AbortController(),signal=scope.signal
  const listen=(el,type,fn,options={})=>el.addEventListener(type,fn,{...options,signal})
  const each=k=>overlay.querySelector('[data-walk="'+k+'"]')
  overlay.innerHTML='<div class="walkTop"><div class="walkPlace">'+icon('walk',25)+'<span><b></b><small></small></span></div>'+
    '<div class="walkOpts">'+control('light',lightNames[light],'sun')+control('save','存照片','camera')+
    control('hide','隐藏界面','expand','walkBare')+control('exit','回到地图','back')+'</div></div>'+
    '<div class="walkBottom"><div class="walkRoute"></div><div class="walkDrive">'+
    control('reverse','掉头','reverse')+control('align','看前方','compass')+control('auto','沿街走','play','mainWalk')+
    control('side','看对侧','branch')+control('next','下一处','next')+'</div>'+
    '<div class="walkNote">城市已暂停　拖动环视　W / S 前后走　空格自动步行　按 H 隐藏界面</div></div>'
  game.classList.add('walking')
  document.getElementById('panel').inert=true
  document.getElementById('hud').inert=true
  overlay.hidden=false
  canvas.focus({preventScroll:true})
  const road=overlay.querySelector('.walkPlace b'),near=overlay.querySelector('.walkPlace small')
  const route=overlay.querySelector('.walkRoute')
  const adjust=(cmd,label,glyph)=>{
    const b=each(cmd)
    b.innerHTML=icon(glyph,19)+'<span>'+h(label)+'</span>'
    b.setAttribute('aria-label',label);b.title=label
  }
  if(indoor){
    adjust('auto',autoText,'play')
    adjust('side','上一处','back')
    overlay.querySelector('.walkNote').textContent='城市已暂停　拖动环视　W / S 沿过道走　A / D 切换位置　H 隐藏界面'
    route.innerHTML=pointNames.map((name,i)=>control('point'+i,name,['hall','walk','people','meeting'][i])).join('')
  }
  function pause(){
    keys.clear();auto=false;last=0;drag=null
    if(overlay.isConnected&&each('auto'))adjust('auto',autoText,'play')
    dirty=true
  }
  function leave(){
    scope.abort()
    game.classList.remove('walking')
    overlay.classList.remove('walkClear')
    document.getElementById('panel').inert=false
    document.getElementById('hud').inert=false
    overlay.hidden=true;overlay.innerHTML=''
    view.surveyCamera(null);view.setTime(oldLight)
    finish()
  }
  function heading(){
    if(indoor){
      road.textContent='市民议事廊 · '+pointNames[w.point]
      near.textContent=site.name+'　'+(w.fixed?'固定视点':'已走 '+Math.round(w.odometer)+' 米')
      pointNames.forEach((name,i)=>each('point'+i).setAttribute('aria-pressed',String(i===w.point)))
      return
    }
    const q=upcoming(w)
    const focus=w.odometer<1&&fixed.find(p=>p.id===w.site)
    const place=!focus&&closestDoor(w)
    const street=w.link&&w.link.b.p!==w.e.p?w.e.p.name+' → '+w.link.b.p.name:w.e.p.name
    if(road.textContent!==street)road.textContent=street
    const detail=(focus?focus.name:place?place.name+' 附近':city.name)+'　已走 '+Math.round(w.odometer)+' 米'
    if(near.textContent!==detail)near.textContent=detail
    const sorted=q.choices.sort((a,b)=>a.bend-b.bend)
    const choices=sorted.map(a=>'<button type="button" data-walk="turn'+a.bend+'" title="'+h(a.name)+'" aria-label="'+turnLabels[a.bend]+h(a.name)+'" aria-pressed="'+(a===q.selected)+'">'+icon(turnGlyphs[a.bend],18)+'<span>'+h(a.name)+'</span></button>').join('')
    const id=(choices||'end')+'-'+w.finished
    if(previous!==id){
      previous=id
      route.innerHTML='<span></span>'+choices
    }
    const meters=Math.round(q.left)
    const text=w.finished?'已到路口尽头，请掉头':meters+' 米'+(sorted.length?'后':'到尽头')
    if(route.firstChild.textContent!==text)route.firstChild.textContent=text
    each('side').disabled=!!w.link
    each('next').disabled=fixed.length<2&&!fixed.some(p=>p.id!==w.site)
  }
  function execute(k){
    if(k==='exit'){leave();return}
    if(indoor&&(k==='next'||k==='side'||k.startsWith('point')||k.startsWith('turn'))){
      pause()
      const index=k.startsWith('point')?Number(k.slice(5)):w.point+(k==='side'||k==='turn-1'?-1:1)
      forumPoint(w,index);fov=w.point===2?68:62
      return
    }
    if(k==='auto'){
      const on=!auto
      pause()
      if(on){
        if(w.finished)reverse(w)
        auto=true;adjust('auto','停下','pause')
      }
    }
    if(k==='reverse'){reverse(w);dirty=true}
    if(k==='align'){align(w);dirty=true}
    if(k==='side'&&!w.link){
      w.side=-w.side;dirty=true
    }
    if(k==='next'&&fixed.length){
      pause()
      const i=fixed.findIndex(p=>p.id===w.site)
      w=walkStart(graph,fixed[(i+1)%fixed.length]);fov=w.bay?47:w.gate?43:62;dirty=true
    }
    if(k==='light'){
      const modes=Object.keys(lightNames)
      light=modes[(modes.indexOf(light)+1)%modes.length]
      adjust(k,lightNames[light],light==='night'?'moon':light==='rain'?'storm':'sun')
      view.setTime(light)
    }
    if(k==='hide'){
      hidden=!hidden;overlay.classList.toggle('walkClear',hidden)
      if(hidden)canvas.focus({preventScroll:true})
    }
    if(k==='save')view.saveImage(city.name+' · '+w.e.p.name+' '+stamp(city.now))
    if(k.startsWith('turn')){
      const n=Number(k.slice(4))
      if(upcoming(w).choices.some(a=>a.bend===n)){w.bend=n;heading();dirty=true}
    }
  }
  listen(overlay,'click',e=>{
    const b=e.target.closest('[data-walk]')
    if(!b||b.disabled)return
    if(e.detail)b.blur()
    execute(b.dataset.walk)
  })
  listen(canvas,'pointerdown',e=>{
    if(drag||e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:0}
  })
  listen(canvas,'pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    const scale=fov*Math.PI/180/Math.max(300,canvas.clientHeight)
    w.yaw-=dx*scale*1.4
    w.pitch=clamp(w.pitch+dy*scale*1.4,-1.29,1.43)
    drag.moved+=Math.hypot(dx,dy);drag.x=e.clientX;drag.y=e.clientY;dirty=true
  })
  listen(canvas,'pointerup',e=>{
    if(e.pointerId!==drag?.id)return
    if(drag.moved<6&&hidden)execute('hide')
    drag=null
  })
  listen(canvas,'lostpointercapture',()=>{drag=null})
  listen(canvas,'wheel',e=>{
    e.preventDefault()
    fov=clamp(fov+e.deltaY*(e.deltaMode===1?1.2:.043),34,81)
    dirty=true
  },{passive:false})
  listen(canvas,'contextmenu',e=>{e.preventDefault();leave()})
  listen(window,'keyup',e=>keys.delete(e.key.toLowerCase()))
  listen(window,'blur',pause)
  listen(document,'visibilitychange',()=>{if(document.hidden)pause()})
  function keyboard(e){
    if(e.ctrlKey||e.altKey||e.metaKey)return
    const k=e.key.toLowerCase()
    if(k==='tab'||k==='enter')return
    if(movement.has(k)){
      e.preventDefault()
      if(auto&&!['shift','arrowleft','arrowright'].includes(k))pause()
      keys.add(k)
      return
    }
    if(Object.hasOwn(keyCommands,k)){
      e.preventDefault()
      if(!e.repeat)execute(keyCommands[k])
    }
  }
  function tick(now){
    const dt=clamp((now-(last||now))/1000,0,.13)
    last=now
    const turn=Number(keys.has('arrowright'))-Number(keys.has('arrowleft'))
    const step=auto?1:Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown'))
    if(step){
      advance(w,step*dt*(keys.has('shift')?6.2:1.68))
      if(w.finished&&auto)pause()
      dirty=true
    }
    if(turn){w.yaw+=turn*dt*1.49;dirty=true}
    if(dirty){
      view.surveyCamera(pose(w),fov)
      heading()
      dirty=false
    }
  }
  tick(performance.now())
  return {tick,keyboard,leave,pause}
}
