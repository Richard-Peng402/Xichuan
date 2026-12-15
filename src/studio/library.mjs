import {edition,editions,scheme,themes,collections,programs} from '../sim/editions.mjs'
import {alternatives} from '../sim/beauty.mjs'
import {catalog} from '../sim/defs.mjs'
import {canUndoPaint} from '../game/facadeUI.mjs'
import {plate} from './plate.mjs'
import {icon,seal} from '../game/icons.mjs'
import {h,moneyText} from '../game/ui.mjs'
import {modelStage} from './stage.mjs'

const shelf='qichuan.library.saved'
const kinds=['全部用途','住宅','商办','市政与民生','观赏地标','功能地标']
const kind=e=>e.group>=6?e.group-2:['villa','residence'].includes(e.type)?1:['shop','office'].includes(e.type)?2:3
const programFor=e=>e.type==='venue'?programs[e.use]:null
const purpose=e=>programFor(e)?.[0]||catalog[e.type].name
const button=(op,text,i='',extra='')=>`<button type="button" data-lib="${op}" ${extra}>${icon(i,17)}${text}</button>`
const small=(op,i,t)=>button(op,'',i,`title="${t}" aria-label="${t}"`)
const featured=[56,118,176,232,292,10,75,141,215,265,1,65,129,193,243,51,106,171,224,277]
const order=e=>featured.includes(e.id)?featured.indexOf(e.id):featured.length+e.serial*5+e.theme
const showcase=editions.slice().sort((a,b)=>order(a)-order(b))
const option=(name,i)=>`<option value="${i}">${h(name)}</option>`
function info(e,stats,target){
  const def=catalog[e.type],program=programFor(e),scenic=e.group===6
  const ratio=def.levels?.length ? .26+.74*e.floors/def.levels[2] : 1
  const service=program?program[0]+' · '+program[1]+':00 开始，持续 '+program[2]+' 分钟。需水电、员工到岗和可达的道路。':def.desc
  const desc=target?'保留名称、产权、住户、岗位、租约和账目。可撤销最近一次美化。':service
  const props=[def.w+' × '+def.d+' 米',...(def.levels?[e.floors+' 层']:[]),'高约 '+Math.round(stats.height)+' 米',
    target?'免费换装':scenic?'免费摆放':'基础造价 '+moneyText(Math.round(def.cost*ratio/100)*100)]
  return `<div class="libCode">${e.code}　${themes[e.theme]} / ${e.family}${e.adapted?' · 按原楼层调整':''}</div><h2>${e.name}</h2><div class="libProps">${props.map(t=>'<span>'+t+'</span>').join('')}</div><p>${h(desc)}</p>`
}
export function openLibrary(T,OrbitControls,{s,target,start,exit}){
  const root=document.createElement('section'),opener=document.activeElement,game=document.getElementById('game')
  const saved=new Set()
  try{for(const n of JSON.parse(localStorage.getItem(shelf)||'[]'))if(edition(n))saved.add(n)}catch{}
  const source=target?alternatives(target):editions
  const hasRoad=s?.projects.some(p=>['road','avenue'].includes(p.type)&&p.status==='open'&&!p.purchase)
  let theme=start?edition(start)?.theme??-1:-1,family=-1,group=0,favorites=false,chosen=edition(start)||(target?source.find(e=>e.id!==target.edition):null)
  let matches=[],stage=null,closed=false
  root.id='library';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','栖川建筑库')
  const title=target?'更换外观':'建筑库'
  root.innerHTML=`<header class="libTop">${seal(30)}<h1>${title}</h1><span>${target?h(target.name):'250 栋日常建筑　·　50 座地标'}</span><div class="libTools">
    ${!s?button('tour','试玩青麓五街','walk','title="打开独立样板城，查看五条不同风格的街道"'):''}
    ${canUndoPaint(s)?button('undo','撤销美化','undo'):''}
    ${hasRoad&&!target?button('street','整街美化','paint'):''}
    ${button('close','返回','back','title="返回 · Esc"')}</div></header>
    <div class="libBody"><div class="libIndex">
      <nav class="libThemes" aria-label="建筑风格">${['全部',...themes].map((t,i)=>button('theme:'+(i-1),t)).join('')}</nav>
      <div class="libFilters"><label>${icon('search',17)}<input aria-label="搜索建筑" placeholder="名称、编号或风貌" type="search" autocomplete="off"></label>
      ${target?'':'<select aria-label="建筑用途" id="libUse">'+kinds.map(option).join('')+'</select>'}
      ${button('saved','收藏','bookmark','aria-pressed="false"')}</div>
      <div class="libCount"><select aria-label="细分风貌" id="libFamily"></select><span aria-live="polite"></span></div>
      <div class="libGrid" aria-label="建筑目录"></div>
    </div>
    <div class="libFocus"><div class="libStage"><div class="libScene"></div>
      <div class="libBar">${button('iso','全貌')}${button('front','正面')}${button('top','俯视')}${small('rotate','rotate','旋转 90°')}${small('sun','sun','日照')}${small('sunset','time','黄昏')}${small('night','moon','夜间')}${small('shot','camera','保存模型图片')}</div>
      <div class="libAlert" role="alert" hidden></div></div>
      <div class="libMeta"><div class="libData" aria-live="polite"></div><div class="libChoose">
       ${button('bookmark','收藏','bookmark')}${button('apply',target?'使用此外观':s?'沿街选址':'新建城市并选用','pin')}</div></div>
    </div></div>`
  document.body.appendChild(root);game.inert=true
  const find=q=>root.querySelector(q),op=name=>find('[data-lib="'+name+'"]')
  const search=find('input'),filter=find('#libFamily'),grid=find('.libGrid'),msg=find('.libAlert')
  const warn=text=>{msg.hidden=false;msg.textContent=text}
  const pressed=(op,on)=>op.setAttribute('aria-pressed',String(!!on))
  function finish(result=null){
    if(closed)return
    closed=true;stage?.close();root.remove();game.inert=false;opener?.focus({preventScroll:true});exit(result)
  }
  function mark(){
    const yes=saved.has(chosen?.id)
    pressed(op('bookmark'),yes);pressed(op('saved'),favorites)
    op('bookmark').innerHTML=icon('bookmark',17)+(yes?'已收藏':'收藏')
    op('bookmark').disabled=!chosen
  }
  function select(e,reveal=false){
    chosen=e
    for(const card of grid.querySelectorAll('[aria-pressed="true"]'))pressed(card,false)
    const tile=e&&op('item:'+e.id)
    if(tile){pressed(tile,true);if(reveal)tile.scrollIntoView({block:'nearest'})}
    mark()
    op('apply').disabled=!e||target?.edition===e?.id
    find('.libScene').style.visibility=e?'visible':'hidden'
    find('.libBar').hidden=!e
    if(!e){find('.libData').innerHTML='<h2>没有匹配的建筑</h2><p>试试其他风格或清除筛选。</p>';return}
    msg.hidden=true
    let stats
    try{
      stats=stage.install({...scheme(e),sector:'',vacant:!!target?.vacant,upgrade:!!target?.upgrade})
    }catch(err){warn('模型预览暂不可用 · '+err.message);stats={height:0}}
    find('.libData').innerHTML=info(e,stats,target)
    const cta=target?target.edition===e.id?'当前外观':'使用此外观':!s?'新建城市并选用':e.type==='monument'?'免费摆放':'沿街选址'
    op('apply').innerHTML=icon(target?'paint':'pin',18)+cta
  }
  function families(){
    filter.innerHTML=option('全部风貌',-1)+(theme<0?['传统与经典','当代','观赏地标','功能地标'].map((t,i)=>option(t,i+4)).join(''):[...collections[theme],'观赏地标','功能地标'].map(option).join(''))
    filter.value=String(family)
  }
  function list(preserve=false){
    const term=search.value.trim().toLowerCase(),bank=!target&&theme===-1?showcase:source
    root.querySelectorAll('.libThemes button').forEach((b,i)=>pressed(b,theme===i-1))
    matches=bank.filter(e=>(theme===-1||e.theme===theme)&&(family===-1||(theme<0&&family===4?e.group<5:e.group===family))&&(!group||kind(e)===group)&&(!favorites||saved.has(e.id))&&
      (!term||[e.name,themes[e.theme],e.family,catalog[e.type].name,purpose(e),e.code,e.id].some(x=>String(x).toLowerCase().includes(term))))
    find('.libCount span').textContent=matches.length+' / '+source.length+' 款'+(target?' · 同用途同层数':'')
    const top=grid.scrollTop
    grid.innerHTML=matches.map(e=>button('item:'+e.id,`<img loading="lazy" decoding="async" src="${plate(e.id,e.floors)||''}" alt=""><strong>${e.name}</strong><small>${e.code} · ${purpose(e)}${e.floors>1?' · '+e.floors+' 层':''}</small>${saved.has(e.id)?icon('bookmark',15):''}`,'','class="libTile" aria-pressed="false"')).join('')||'<div class="libEmpty">'+(favorites?'没有匹配的收藏':'没有符合筛选条件的建筑')+button('reset','清除筛选','undo')+'</div>'
    grid.scrollTop=preserve?top:0
    const e=matches.includes(chosen)?chosen:matches.find(e=>e.id!==target?.edition)||matches[0]
    if(preserve&&chosen&&e===chosen){pressed(op('item:'+e.id),true);mark()}else select(e,true)
  }
  function reset(){
    favorites=false;theme=family=-1;group=0;search.value=''
    if(find('#libUse'))find('#libUse').value='0'
    families();list()
  }
  function navigate(step){
    if(!matches.length)return
    const next=matches[(matches.indexOf(chosen)+step+matches.length)%matches.length]
    select(next,true);op('item:'+next.id)?.focus({preventScroll:true})
  }
  root.addEventListener('click',event=>{
    const value=event.target.closest('[data-lib]')?.dataset.lib
    if(!value)return
    const [action,n]=value.split(':')
    if(action==='close')finish()
    if(action==='apply'&&chosen)finish({selected:chosen.id})
    if(action==='street'||action==='undo'||action==='tour')finish({action,theme:theme<0?2:theme})
    if(action==='item')select(matches.find(e=>e.id===+n))
    if(action==='theme'){theme=+n;family=-1;families();list()}
    if(action==='reset')reset()
    if(action==='saved'){favorites=!favorites;list()}
    if(action==='bookmark'&&chosen){
      const id=chosen.id
      if(saved.has(id))saved.delete(id);else saved.add(id)
      list(true)
      try{localStorage.setItem(shelf,JSON.stringify([...saved]))}catch{warn('浏览器没有提供本地存储，收藏仅在本次查看期间有效。')}
    }
    if(action==='rotate')stage?.rotate()
    if(['iso','front','top'].includes(action))stage?.fit(action)
    if(['sun','sunset','night'].includes(action))stage?.lightMode(action==='sun'?'day':action)
    if(action==='shot'&&chosen)stage?.save(chosen.name)
  })
  filter.onchange=()=>{family=+filter.value;list()}
  if(find('#libUse'))find('#libUse').onchange=e=>{group=+e.target.value;list()}
  search.oninput=()=>list()
  try{stage=modelStage(T,OrbitControls,find('.libScene'),()=>{if(!closed)warn('图形设备暂不可用，请重新进入建筑库。')})}catch(err){warn(err.message)}
  families();list();op('close').focus({preventScroll:true})
  return {keyboard(e){
    if(e.isComposing||e.defaultPrevented)return
    if(e.key==='Escape'){e.preventDefault();finish();return}
    if(e.key==='Tab'){
      const controls=[...root.querySelectorAll('button:not(:disabled),input,select')].filter(el=>el.offsetWidth)
      if(!controls.includes(e.target)||e.target===(e.shiftKey?controls[0]:controls.at(-1))){
        e.preventDefault();controls[e.shiftKey?controls.length-1:0]?.focus()
      }
      return
    }
    if(['SELECT','INPUT'].includes(e.target.tagName))return
    if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();navigate(e.key==='ArrowRight'?1:-1)}
    if(e.key==='/'){e.preventDefault();search.focus()}
  }}
}
