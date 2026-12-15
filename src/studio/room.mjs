import {icon,seal} from '../game/icons.mjs'
import {h,n} from '../game/ui.mjs'
import {names} from '../game/construction.mjs'
import {catalog,designs,sectors} from '../sim/defs.mjs'
import {upgrades} from '../sim/upgrades.mjs'
import {clock} from '../sim/common.mjs'
import {rooms,types,vehicles,vehicleColors,transportIcons,factories,clean,caption,describe} from './models.mjs'
import {modelStage} from './stage.mjs'

const md=(id,label,content,extra='')=>`<button type="button" data-studio="${id}" aria-label="${h(label)}" title="${h(label)}" ${extra}>${content}</button>`
const symbol=(id,key,title)=>md(id,title,icon(key,19))
function picker(id,key,options,now){
  return `<label>${key}<select data-option="${id}" aria-label="${key}">${Object.entries(options).map(([v,t])=>'<option value="'+v+'"'+(String(now)===v?' selected':'')+'>'+h(t)+'</option>').join('')}</select></label>`
}
function choices(id,key,options,now){
  return `<div class="alternates" role="group" aria-label="${key}">${Object.entries(options).map(([v,t])=>md(id+':'+v,t,t,'aria-pressed="'+(String(now)===v)+'"')).join('')}</div>`
}
const options=(a,b,unit)=>Object.fromEntries(Array.from({length:b-a+1},(_,i)=>[i+a,(i+a)+' '+unit]))
function fields(p,minutes,total,planning){
  const {type,sector,skin,floors,style,construction,vacant,stock,load}=p
  const def=catalog[type],u=upgrades[type]
  let controls=''
  if(type==='factory')controls+=picker('sector','行业',Object.fromEntries(factories.map(k=>[k,sectors[k].name])),sector)
  if(def?.levels){
    controls+=picker('style','样式',designs[type],style)
    controls+=picker('floors','楼层',options(def.levels[0],def.levels[1],'层'),floors)
    controls+=picker('skin','配色',names,skin)
  }
  if(type==='car')controls+=picker('skin','车漆',vehicleColors,skin)
  if(type==='freight')controls+=picker('load','装载',options(1,3,'箱'),load)
  if(!planning){
    if(def&&!def.linear){
      const stages=type==='park'?['竣工','整地','铺路','搭架','栽植']:type==='basin'?['竣工','支模','浇筑','管网','试蓄水']:['竣工','地基','结构施工','围护','封顶']
      controls+=picker('construction','工程阶段',stages,construction)
    }
    if(type==='road'||type==='avenue')controls+=choices('priority','公交优先',['常规通行','公交优先'],+p.priority)
    if(!construction&&type==='shop')controls+=choices('vacant','经营情况',['营业','空置'],+vacant)
    if(!construction&&sector)controls+=picker('stock','货场',['清空','半仓','满仓'],stock)
    if(!construction&&u)controls+=choices('upgrade','设施状态',['原建','扩建'],+p.upgrade)
  }
  if(!construction&&(type==='hall'||type==='office'&&style===1)){
    controls+=`<label class="clockSlide">钟面 <input type="range" min="0" max="1439" step="1" data-time value="${minutes}" aria-label="当日分钟数"><output id="dialDisplay">${clock(minutes)}</output></label>`
  }
  if(!controls)controls='<span class="showNote">拖动旋转　·　滚轮缩放　·　双击看细部</span>'
  return '<div class="sampleFields">'+controls+'</div>'+(planning?md('use','采用方案',icon('check',18)+'采用方案','class="adopt"'):'<span class="showNote"><b>'+n(total)+'</b> 三角面</span>')
}
function indexItems(filter=''){
  return rooms.map(([group,list])=>{
    const items=list.filter(t=>(group+caption(t)+(designs[t]||[]).join('')+(t==='factory'?'工厂'+factories.map(f=>sectors[f].name).join(''):'')).includes(filter))
    if(!items.length)return ''
    return '<h3>'+group+'</h3>'+items.map(t=>md('model:'+t,caption(t),icon(transportIcons[t]||t,18)+'<span>'+caption(t)+'</span>'+icon('chevron',14),'data-model-key="'+t+'"')).join('')
  }).join('')||'<p class="noModel">没有匹配的模型</p>'
}
export function openStudio(T,OrbitControls,{type='hall',design={},planning=false,exit}){
  if(!types.includes(type))type='hall'
  const root=document.createElement('section'),opener=document.activeElement
  root.id='studio';root.setAttribute('role','dialog')
  root.setAttribute('aria-modal','true');root.setAttribute('aria-label','栖川模型展厅')
  const by=id=>root.querySelector('#'+id)
  const back=planning?'返回规划':'主菜单'
  root.classList.toggle('working',planning)
  root.innerHTML=`<header class="showHeader">
    ${md('exit',back,icon('back',18)+back,'class="showBack"')}
    <div>${seal(29)}栖川 <strong>${planning?'建筑预览':'模型展厅'}</strong></div>
    <nav>${planning?'<span>仅预览，未提交建设</span>':'<a href="./gallery.html#gallery">'+icon('compass',18)+'滨江漫游</a><a href="./gallery.html#maps">'+icon('layers',18)+'开局地形</a>'}</nav>
  </header>
  ${planning?'':`<aside class="showCatalogue">
    <label class="showSearch">${icon('search',17)}<input id="modelSearch" type="search" placeholder="查找模型" aria-label="查找模型" autocomplete="off"></label>
    <nav id="modelIndex" aria-label="模型目录">${indexItems()}</nav>
  </aside>
  <button class="catalogDismiss" data-studio="dismiss" aria-label="收起模型目录"></button>`}
  <div class="displayCase">
    <div class="caseTitle">
      ${planning?'':md('catalog','切换模型',icon('list',20),'class="caseMenu" aria-expanded="false"')}
      <div id="modelInfo" aria-live="polite"></div>
      <div class="showTools">${choices('light','光照',{day:'日间',sunset:'黄昏',night:'夜间'},'day')}
        ${symbol('photo','camera','保存无界面截图')}</div>
    </div>
    <div id="modelCanvas"></div>
    <div class="displayControls">
      <div class="turntable">${symbol('rotate','rotate','顺时针转 90° · R')}${symbol('zoom','plus','放大')}${symbol('out','minus','缩小')}${symbol('reset','locate','居中 · Home')}</div>
      <div class="elevations">${choices('view','观察视角',{iso:'斜视',front:'正面',top:'俯视'},'iso')}</div>
      <div class="figureData" id="modelScale"></div>
    </div>
    <div class="caseTrim" id="modelFields"></div>
    <div id="studioError" role="alert" hidden></div>
  </div>`
  document.body.appendChild(root)
  const game=document.getElementById('game')
  game.inert=true
  let p=clean(type,{...design,stock:2}),time=608,viewer,closed=false
  function warn(text){
    by('studioError').textContent=text
    by('studioError').hidden=false
  }
  function pressed(key,value){
    for(const el of root.querySelectorAll('[data-studio^="'+key+':"]'))el.setAttribute('aria-pressed',String(el.dataset.studio===key+':'+value))
  }
  function select(inView){
    if(planning)return
    pressed('model',p.type)
    if(inView)root.querySelector('[data-model-key="'+p.type+'"]')?.scrollIntoView({block:'nearest'})
  }
  const compact=matchMedia('(max-width:800px)')
  const resetDrawer=()=>drawer(false)
  function drawer(show){
    const prev=root.classList.contains('directory')
    if(!prev&&!show)return
    root.classList.toggle('directory',show)
    root.querySelector('.displayCase').inert=show
    root.querySelector('.caseMenu')?.setAttribute('aria-expanded',String(show))
    if(show){select(true);by('modelSearch')?.focus()}
    else if(prev&&compact.matches)root.querySelector('.caseMenu').focus({preventScroll:true})
  }
  function update(next=p,field=''){
    const keep=!!field,reframe=['floors','style','sector','construction','upgrade'].includes(field)
    const keepFocus=root.contains(document.activeElement)?document.activeElement:null
    const data=viewer.install(next,keep,reframe)
    p=next
    if(!keep)pressed('view','iso')
    const name=caption(p.type)
    const def=catalog[p.type]
    const building=def&&!def.linear
    const size=building?def.w+' × '+def.d+' 米地块':n(data.length,1)+' × '+n(data.width,1)+' 米'
    by('modelInfo').innerHTML='<h2>'+name+'</h2><p>'+h(describe(p))+'</p>'
    by('modelScale').innerHTML='<span>'+size+'</span><span>模型高 '+n(data.height,1)+' 米</span>'
    by('modelFields').innerHTML=fields(p,time,data.triangles,planning)
    if(!planning)select(!keep)
    if(keepFocus?.dataset.option)root.querySelector('[data-option="'+keepFocus.dataset.option+'"]')?.focus({preventScroll:true})
    else if(keepFocus?.dataset.studio)root.querySelector('[data-studio="'+keepFocus.dataset.studio+'"]')?.focus({preventScroll:true})
    by('studioError').hidden=true
  }
  function finish(result){
    if(closed)return
    closed=true
    compact.removeEventListener('change',resetDrawer)
    viewer?.close()
    game.inert=false;root.remove()
    opener?.focus({preventScroll:true})
    exit(result)
  }
  function act(op,key){
    if(op==='exit'){finish();return}
    if(op==='dismiss'){drawer(false);return}
    if(op==='catalog'){drawer(!root.classList.contains('directory'));return}
    if(op==='model'&&types.includes(key)){drawer(false);update(clean(key,{stock:2}));return}
    if(op==='use'&&planning){
      const accepted={}
      if(designs[p.type])Object.assign(accepted,{style:p.style,skin:p.skin,floors:p.floors})
      if(p.type==='factory')accepted.sector=p.sector
      finish(accepted);return
    }
    if(op==='photo'){viewer.save(caption(p.type));return}
    if(op==='light'){pressed(op,key);viewer.lightMode(key);return}
    if(op==='rotate'){viewer.rotate();pressed('view','iso');return}
    if(op==='reset'||op==='view'){viewer.fit(key||'iso');pressed('view',key||'iso');return}
    if(op==='zoom'||op==='out'){viewer.closer(op==='zoom'?.76:1.31);return}
    if(['upgrade','vacant','priority'].includes(op))update(clean(p.type,{...p,[op]:key==='1'}),op)
  }
  root.addEventListener('click',e=>{
    const el=e.target.closest('[data-studio]')
    if(el)act(...el.dataset.studio.split(':'))
    else if(e.target.closest('.displayCase'))drawer(false)
  })
  root.addEventListener('change',e=>{
    const k=e.target.dataset.option
    if(k)update(clean(p.type,{...p,[k]:e.target.value}),k)
  })
  root.addEventListener('input',e=>{
    if(e.target.id==='modelSearch'){
      by('modelIndex').innerHTML=indexItems(e.target.value.trim())
      select(false)
    }else if(e.target.hasAttribute('data-time')){
      time=+e.target.value
      by('dialDisplay').textContent=clock(time);viewer.minute(time)
    }
  })
  function keyboard(e){
    if(e.isComposing||e.metaKey||e.altKey||e.ctrlKey)return
    const k=e.key.toLowerCase()
    if(k==='escape'){
      if(root.classList.contains('directory'))drawer(false)
      else if(e.target.id==='modelSearch'&&e.target.value){e.target.value='';by('modelIndex').innerHTML=indexItems();select(true)}
      else finish()
      e.preventDefault();return
    }
    if(root.classList.contains('directory')||/INPUT|SELECT/.test(e.target.tagName))return
    if(k==='r')act('rotate')
    else if(k==='home')act('reset')
    else if(!planning&&['arrowleft','arrowright'].includes(k)){
      const idx=(types.indexOf(p.type)+(k==='arrowleft'?-1:1)+types.length)%types.length
      act('model',types[idx])
    }else return
    e.preventDefault()
  }
  try{
    viewer=modelStage(T,OrbitControls,by('modelCanvas'),()=>{if(!closed)warn('三维显示已中断，请返回后重新打开模型。')})
    update()
    root.querySelector('.showBack').focus({preventScroll:true})
  }catch(error){
    viewer?.close();game.inert=false;root.remove()
    throw error
  }
  compact.addEventListener('change',resetDrawer)
  return {keyboard}
}
