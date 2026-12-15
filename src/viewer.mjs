import {preset,presetHeight} from './presets.mjs'
import {regions,relief} from './mapPicker.mjs'
import {createStage} from './stage.mjs'
import {city} from './city.mjs'
export function launch(T,OrbitControls){
  const $=id=>document.getElementById(id)
  const view=createStage(T,OrbitControls)
  const {ren,camera,controls,layers,meshes,V}=view
  const install=entries=>view.install(entries,current)
  const draw=()=>{view.draw();dirty=false}
  let current='city',selected='',views=[],switching=false
  try{const value=localStorage.getItem('qichuan-start-v2');if(Object.hasOwn(regions,value))selected=value}catch{}
  const cityViews=[
    ['全景',[193,151,295],[-12,6,16],'M3 10 12 4l9 6-9 6zM3 14l9 6 9-6'],
    ['议事厅',[-11,28,46],[-49.5,12,-19],'M3 9l9-6 9 6H3Zm2 3v6m5-6v6m4-6v6m5-6v6M3 21h18'],
    ['沿街商铺',[115,9,48],[143,5,17],'M4 12v9h16v-9M5 3h14l3 6q-3 5-6 0-4 5-8 0-3 5-6 0zM10 21v-6h4v6'],
    ['跨江桥',[118,44,144],[0,5,101],'M2 17h20M3 17C4 1 20 1 21 17M7 9v8m10-8v8m-5-11v11'],
    ['山河地形',[-260,377,445],[0,3,5],'M2 19l7-14 5 10 3-7 5 11zM6 11h6'],
    ['水岸亭',[40,6.6,134],[55,2.2,159.4],'M2 9q6 1 10-5 4 6 10 5M5 11h14M7 12v7m10-7v7M4 19h16'],
    ['轻工厂',[-12,38,-122],[41,5,-173],'M3 21V4h4l1 9 6-4v4l7-4v12H3zM7 17h1m3 0h1m3 0h1'],
    ['住宅站',[-25,12.1,157],[-46,3.8,188],'M5 18V6q0-3 7-3t7 3v12H5zM5 7h14M5 13h14M7 18v3m10-3v3M8 15.5h1m6 0h1']
  ]
  function terrainViews(id){
    const {eye,target}=regions[id]
    return [['全景',eye,target,cityViews[0][3]],['俯视图',[0,1420,4],[0,0,0],'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18'],['反向远眺',[-500,400,-500],target,'M2 12a10 10 0 0 1 20 0M22 6v6h-6M22 16a10 10 0 0 1-19 0M3 21v-5h6']]
  }
  let moving=null,dirty=true,frame=0,idx=0,hidden=false
  function render(now){
    if(!layers.water){frame=0;return}
    frame=0
    if(moving){
      let u=Math.min(1,Math.max(0,(now-moving.start)/840))
      const t=u*u*(3-2*u)
      camera.position.lerpVectors(moving.eye,moving.end,t)
      // Pass over the office towers when flying between the two river banks.
      camera.position.y+=4*t*(1-t)*moving.lift
      controls.target.lerpVectors(moving.at,moving.to,t)
      controls.update()
      if(u>=1)moving=null
      dirty=true
    }
    if(dirty)draw()
    if(moving)request()
  }
  function request(){dirty=true;if(!frame)frame=requestAnimationFrame(render)}
  function go(end,to,snap){
    if(snap||matchMedia('(prefers-reduced-motion:reduce)').matches){
      moving=null;camera.position.copy(end);controls.target.copy(to);controls.update()
    }else{
      const eye=camera.position.clone(),at=controls.target.clone()
      const lift=current==='city' && Math.min(eye.z,end.z)<-90 && Math.max(eye.z,end.z)>-55
        ? Math.max(0,123-Math.min(eye.y,end.y)) : 0
      moving={start:performance.now(),eye,at,end,to,lift}
    }
    request()
  }
  function mark(id){idx=id;Array.from($('views').children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===id)))}
  function setView(i,snap=false){
    mark(i)
    const [label,eye,at]=views[i]
    const target=V(...at),end=V(...eye).sub(target).multiplyScalar(Math.min(current==='city'?1.7:1.3,Math.max(1,1.32/camera.aspect))).add(target)
    // Keep the approach in the open space between the factory and the high-rises.
    if(views[i]===cityViews[6]){
      const portrait=T.MathUtils.clamp((1.32-camera.aspect)/.86,0,1)
      end.copy(V(...eye)).lerp(V(-122,139,-133),portrait)
      end.z=Math.min(end.z,eye[2]-Math.min(11,portrait*96))
      target.lerp(V(46,5,-181),portrait)
    }
    if(views[i]===cityViews[7]&&camera.aspect<1){
      end.y+=5*(1-camera.aspect)
      target.x-=4*(1-camera.aspect)
    }
    go(end,target,snap)
  }
  function fillViews(){
  $('views').replaceChildren()
  views.forEach(([label,eye,at,path],i)=>{
    const el=document.createElement('button')
    el.innerHTML='<svg viewBox="0 0 24 24"><path d="'+path+'"/></svg>'+label
    el.title=label+' ('+(i+1)+')';el.onclick=()=>setView(i)
    $('views').append(el)
  })
  }
  controls.addEventListener('start',()=>{moving=null;mark(-1)})
  controls.addEventListener('change',request)
  ren.domElement.addEventListener('dblclick',ev=>{
    const ray=new T.Raycaster()
    ray.setFromCamera(new T.Vector2(ev.clientX/innerWidth*2-1,1-ev.clientY/innerHeight*2),camera)
    const hit=ray.intersectObjects(meshes.filter(m=>m.parent.visible&&m.parent!==layers.wild&&m.parent!==layers.plants),false)[0]
    if(hit){
      const to=hit.point,offset=camera.position.clone().sub(controls.target).normalize()
      const end=offset.multiplyScalar(Math.min(125,Math.max(13,hit.distance*.52))).add(to)
      end.y=Math.max(end.y,5);go(end,to)
    }
  })
  function panel(btn,el,close){
    const willOpen=!close&&$(el).hidden
    $('layers').hidden=$('help').hidden=true
    for(const s of ['info','layerToggle'])$(s).setAttribute('aria-pressed','false')
    if(willOpen){$(el).hidden=false;$(btn).setAttribute('aria-pressed','true')}
  }
  $('info').onclick=()=>panel('info','help')
  $('layerToggle').onclick=()=>panel('layerToggle','layers')
  ren.domElement.addEventListener('pointerdown',()=>panel('','',true))
  function visibility(key,on){
    for(const id of key.split(','))if(layers[id])layers[id].visible=on
    ren.shadowMap.needsUpdate=true;request()
  }
  for(const [key,label] of [['buildings','建筑'],['roads','道路与桥梁'],['public','广场与滨水步道'],['cars','简化车辆'],['plants,wild','植被与岩石'],['water','河水'],['terrain','地形与驳岸']]){
    const item=document.createElement('label');item.dataset.ids=key
    const box=document.createElement('input');box.type='checkbox';box.checked=true
    box.onchange=()=>visibility(key,box.checked)
    item.append(label,box);$('layers').append(item)
  }
  function folded(hide){
    $('maps').hidden=hide||current==='city'
    $('unfold').hidden=!hide||current==='city'
  }
  function state(){
    const saved=current===selected
    $('choose').textContent=saved?'✓ 已选为开局地形':'选作开局地形'
    $('choose').disabled=saved
    $('continueSetup').href='./index.html?map='+current
    $('continueSetup').hidden=!saved
    $('saved').textContent=selected?'已选 · '+regions[selected].name+'　可随时更换':'仅选择地图，尚未开始城市模拟'
  }
  function loadMap(id){
    if(switching)return
    switching=true;moving=null
    const isCity=id==='city'
    $('notice').textContent=isCity?'正在载入滨江片区…':'正在生成'+regions[id].name+'…'
    $('notice').hidden=false
    panel('','',true)
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      try{
        const entries=isCity?city():preset(id)
        current=id;install(entries)
        controls.maxDistance=isCity?750:1950
        controls.minDistance=isCity?5:14
        for(const lab of $('layers').querySelectorAll('label')){
          lab.hidden=!lab.dataset.ids.split(',').some(s=>layers[s])
          lab.querySelector('input').checked=true
        }
        document.body.classList.toggle('mapmode',!isCity)
        document.querySelector('h1').textContent=isCity?'栖川 · 滨江片区':regions[id].name
        document.querySelector('.eyebrow').textContent=isCity?'滨江样板　／　03':'开局地形　／　'+regions[id].tag
        $('atlas').querySelector('span').textContent=isCity?'开局地形':'返回街区'
        $('atlas').setAttribute('aria-pressed',String(!isCity))
        folded(false)
        if(!isCity){
          const info=regions[id]
          $('profile').textContent=info.desc
          $('values').innerHTML='<span>水域占比<b>'+info.water+'</b></span><span>缓地占比<b>'+info.flat+'</b></span><span>最高点离水面<b>'+info.high+' m</b></span>'
          for(const el of $('choices').children)el.setAttribute('aria-pressed',String(el.dataset.key===id))
          state()
        }
        views=isCity?cityViews:terrainViews(id)
        fillViews();ren.shadowMap.needsUpdate=true
        setView(0,true);draw()
        $('notice').hidden=true
      }catch(e){console.error(e);$('notice').textContent='未能载入场景。'+e.message}
      finally{switching=false}
    }))
  }
  for(const [key,info] of Object.entries(regions)){
    const el=document.createElement('button');el.dataset.key=key
    el.innerHTML='<canvas aria-hidden="true"></canvas><span><strong>'+info.name+'</strong><small>'+info.tag+'</small></span><i></i>'
    relief(key,el.firstElementChild);el.onclick=()=>{if(current!==key)loadMap(key);else setView(0)}
    $('choices').append(el)
  }
  $('atlas').onclick=()=>loadMap(current==='city'?selected||'delta':'city')
  $('fold').onclick=()=>folded(true);$('unfold').onclick=()=>folded(false)
  $('choose').onclick=()=>{
    if(current==='city'||switching)return
    selected=current;state()
    try{localStorage.setItem('qichuan-start-v2',selected)}
    catch{$('saved').textContent='当前浏览器仅在本次打开期间保留选择'}
  }
  $('showAll').onclick=()=>{for(const el of $('layers').querySelectorAll('input'))if(!el.checked)el.click()}
  $('home').onclick=()=>setView(0)
  function zoom(f){
    const d=camera.position.clone().sub(controls.target)
    mark(-1)
    moving=null;camera.position.copy(controls.target).addScaledVector(d,f);controls.update();request()
  }
  $('near').onclick=()=>zoom(.76);$('far').onclick=()=>zoom(1.31)
  $('light').onclick=()=>{
    const late=$('light').getAttribute('aria-pressed')!=='true'
    $('light').setAttribute('aria-pressed',String(late))
    view.illumination(late?'sunset':'day');request()
  }
  $('capture').onclick=()=>{
    draw()
    ren.domElement.toBlob(blob=>{
      const url=URL.createObjectURL(blob),a=document.createElement('a')
      a.href=url;a.download=(regions[current]?.name||'栖川')+'-'+(views[idx]?.[0]||'自选视角')+'.png';a.click()
      setTimeout(()=>URL.revokeObjectURL(url),2500)
    })
  }
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||switching)return
    if(/^[1-9]$/.test(e.key)&&views[+e.key-1])setView(+e.key-1)
    if(e.key==='Escape')panel('','',true)
    if(e.key.toLowerCase()==='h'){
      hidden=!hidden
      if(current!=='city'){folded(false);$('maps').hidden=hidden}
      for(const el of document.querySelectorAll('.brand,.toolbar,.zoom,#views,#tip'))el.hidden=hidden
      panel('','',true)
    }
  })
  function resize(){
    view.resize()
    if(views[idx])setView(idx,true)
    request()
  }
  window.addEventListener('resize',resize)
  resize();loadMap(Object.hasOwn(regions,location.hash.slice(1))?location.hash.slice(1):location.hash==='#maps'?selected||'delta':'city')
}
