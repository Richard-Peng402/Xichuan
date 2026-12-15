import {openLibrary} from '../studio/library.mjs'
import {edition,scheme} from '../sim/editions.mjs'
import {streetPanel,streetDraft,reviseDraft,streetPreview,streetChanges} from './facadeUI.mjs'
import {forumPanel,forumMap,forumRecord,speakerPanel} from './forumUI.mjs'
import {objectionsPanel,moveMap} from './landReviewUI.mjs'
import {responsePanel,responseCallPanel} from './responseUI.mjs'
import {clinicsPanel,clinicChangesPanel,clinicFamilyPanel,clinicResultPanel} from './clinicUI.mjs'
import {clinicRules,projectClinics} from '../sim/clinics.mjs'
import {signatureMap,voicesPanel,voiceHomePanel,testimonyPanel} from './participationUI.mjs'
import {reconsideration} from '../sim/civic.mjs'
import {openArchive} from './readUI.mjs'
import {pensionsPanel,pensionPanel} from './pensionUI.mjs'
import {schoolsPanel,studentPanel} from './schoolUI.mjs'
import {dockPanel} from './handlingUI.mjs'
import {demandPanel,receiptPanel} from './retailUI.mjs'
import {residencyPanel} from './residencyUI.mjs'
import {hiringPanel,recruitPanel,labourPanel} from './hiringUI.mjs'
import {aidPanel} from './aidUI.mjs'
import {closuresPanel,closureForm,renderWindow,readWindow} from './downtimeUI.mjs'
import {outboundPanel} from './outboundUI.mjs'
import {inspectStreet} from './walkUI.mjs'
import {investiturePanel} from './coalitionUI.mjs'
import {sitingPanel,currentStudy,siteFrame,siteLabels} from './sitingUI.mjs'
import {bookmark,registerPanel,trackedPanel} from './registerUI.mjs'
import {pollHistory,ballotPanel,boothPanel} from './electionsUI.mjs'
import {layOut,frontageCamera} from './frontageUI.mjs'
import {annualPanel,readLines,lineSummary,readAllocations,updateCeiling} from './budgetUI.mjs'
import {openStudio} from '../studio/room.mjs'
import {climatePanel} from './climateUI.mjs'
import {floodSite} from '../sim/drainage.mjs'
import {supplyPanel,orderPanel,reviewOffer} from './orderUI.mjs'
import {offerTo} from '../sim/wholesale.mjs'
import {shiftPanel} from './shiftUI.mjs'
import {referenceMenu,reviewDraft,reportView,showDay} from './branch.mjs'
import {caseMenu,readCase,casePanel,caseTitle,tourChanges,tourSites} from './cases.mjs'
import {followPosition} from './follow.mjs'
import {creditPanel} from './companyUI.mjs'
import {representativePanel,consultations} from './chamberUI.mjs'
import {contractPanel,readTerms,pricing} from './contractUI.mjs'
import {termsFor} from '../sim/concessions.mjs'
import {unitPanel,landPanel} from './housingUI.mjs'
import {linePanel,trunkPanel,trunkDraft} from './transitUI.mjs'
import {busMap} from '../sim/transit.mjs'
import {viewport,roofHeight} from './viewport.mjs'
import {vault} from './vault.mjs'
import {foundCity,connectServices} from '../sim/current.mjs'
import {apply} from '../sim/engine.mjs'
import {parties,groups,catalog,offices,systems,backgrounds,funding,sectors} from '../sim/defs.mjs'
import {calendar,day,clock,dayStart,pad,epoch,person,project,firm,household,clamp,check,alive} from '../sim/common.mjs'
import {layouts,initialPlan} from '../sim/plans.mjs'
import {quote} from '../sim/land.mjs'
import {usedSections,sections} from '../sim/traffic.mjs'
import {proposePolicy,policyInfo} from '../sim/council.mjs'
import {available,fundingPlan,loanCapacity} from '../sim/finance.mjs'
import {acquisitionCost,suggestFunding} from '../sim/projects.mjs'
import {regions} from '../mapPicker.mjs'
import {icon,seal} from './icons.mjs'
import {h,n,moneyText,exact,pct,pp,stamp,short,span,nameOf,tag,action,btn,sym,link,go,hint,para,head,empty,actions,list,entries,row,projectRow,kv,stats,meter,timeline,tabs,select,field,input,disabled,pages,partyMark,partyName,cashClass,modalBox,panelBox,yesNo,startScreen,setupScreen,guidePage} from './ui.mjs'
import {surveyLine,createDraft,recalc,blueprintPanel,projectsPanel,sitePanel,projectPanel,defaultDesign} from './construction.mjs'
import {councilPanel,motionPanel,adminPanel,policyPanel,financePanel,ledgerPanel,communityPanel} from './governance.mjs'
import {populationPanel,personPanel,tenantsPanel,familyPanel,journeyPanel,comparePanel} from './people.mjs'
import {societyPanel} from './societyUI.mjs'
import {creditCyclePanel} from './creditCycleUI.mjs'
import {pressPanel} from './governance.mjs'
import {streetsPanel,streetCommand} from './streetsUI.mjs'
import {economyPanel,firmPanel,freightPanel,batchPanel,batchBy,batchSteps,servicesPanel,trafficPanel} from './networkUI.mjs'
import {hud,jumpPanel,layerPanel,newsPanel,cityPanel,render} from './hud.mjs'
import {visitedLessonPage,lessonStep} from './tutorial.mjs'
import {clockDriver} from './clockDriver.mjs'
import {pauseClock,setRate,jumpGoal,terminal} from './runner.mjs'

const $=key=>document.getElementById(key)
const fieldValue=(k,v='')=>$(k)?.value??v
const fieldNumber=(k,fallback=0)=>{
  const el=$(k)
  if(!el)return fallback
  check(el.value.trim()&&Number.isFinite(Number(el.value)),'请填写有效数值')
  return +el.value
}
const idGen=()=>'auto-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9)
const naming={delta:'栖川',fjord:'云岭',bay:'青岬'}
const lessonKey='qichuan.tutorial.v1'
const userSettings='qichuan.settings.v1'
function readSetting(key,initial){
  try{return localStorage.getItem(key)||initial}catch{return initial}
}
function writeSetting(key,value){
  try{localStorage.setItem(key,value)}catch{}
}
const pageRenderers={paint:streetPanel,forum:forumPanel,forumRecord,speaker:speakerPanel,clinics:clinicsPanel,clinicChanges:clinicChangesPanel,clinicFamily:clinicFamilyPanel,clinicResult:clinicResultPanel,voices:voicesPanel,voiceHome:voiceHomePanel,testimony:testimonyPanel,pensions:pensionsPanel,pension:pensionPanel,schools:schoolsPanel,student:studentPanel,dock:dockPanel,demand:demandPanel,receipt:receiptPanel,residency:residencyPanel,hiring:hiringPanel,recruit:recruitPanel,labour:labourPanel,aid:aidPanel,downtime:closuresPanel,outbound:outboundPanel,investiture:investiturePanel,siting:sitingPanel,register:registerPanel,track:trackedPanel,ballot:ballotPanel,booth:boothPanel,climate:climatePanel,case:casePanel,city:cityPanel,blueprint:blueprintPanel,projects:projectsPanel,site:sitePanel,
  annual:annualPanel,council:councilPanel,admin:adminPanel,community:communityPanel,policy:policyPanel,finance:financePanel,ledger:ledgerPanel,
  population:populationPanel,tenants:tenantsPanel,economy:economyPanel,freight:freightPanel,society:societyPanel,cycle:creditCyclePanel,press:pressPanel,streets:streetsPanel,traffic:trafficPanel,services:servicesPanel,response:responsePanel,responseCall:responseCallPanel,
  source:supplyPanel,order:orderPanel,shift:shiftPanel,credit:creditPanel,representative:representativePanel,confer:consultations,contract:contractPanel,units:unitPanel,land:landPanel,objections:objectionsPanel,line:linePanel,trunk:trunkPanel,compare:comparePanel,jump:jumpPanel,layers:layerPanel,news:newsPanel,
  project:(s,u)=>projectPanel(s,u,project(s,+u.id)),motion:(s,u)=>motionPanel(s,u,s.motions[+u.id-1]),
  person:(s,u)=>personPanel(s,u,person(s,+u.id)),family:(s,u)=>familyPanel(s,u,household(s,+u.id)),
  firm:(s,u)=>firmPanel(s,u,firm(s,+u.id)),batch:(s,u)=>batchPanel(s,u,batchBy(s,+u.id)),
  journey:(s,u)=>journeyPanel(s,u,u.entry)}
const initialUI=()=>({view:'',id:'',tab:'',page:0,month:0,method:'grant',mode:'city',loan:0,refinance:false,
  query:'',follow:0,reframe:false,trail:[],draft:null,result:null,entry:null,notice:null,lastSeen:0,
  group:'',tool:'',design:{},selectedSite:null,siteName:'',hover:null,
  light:'auto',analysis:'',rainTest:46,showPlants:true,labels:false,photo:false,
  speed:0,lastSpeed:1,target:0,jump:null,resume:null,goalHidden:false,auto:idGen()})
const sceneKeys=new Set(['air','noise','flood','access','flow','utility','condition','housing','jobs'])
export async function launch(T,OrbitControls){
  if(/^#(gallery|maps|delta|fjord|bay)$/.test(location.hash)){
    location.replace('./gallery.html'+location.hash)
    return
  }
  const db=vault()
  let settings={quality:'standard',autosave:true,light:'auto'}
  try{const c=JSON.parse(readSetting(userSettings,'{}'));if(['low','standard','high'].includes(c.quality))settings.quality=c.quality;settings.autosave=c.autosave!==false;if(['auto','day','night','rain','sunset','dawn'].includes(c.light))settings.light=c.light}catch{}
  const quality=settings.quality
  const driving=clockDriver(resume=>{
    if(globalThis.scheduler?.postTask)globalThis.scheduler.postTask(resume)
    else setTimeout(resume,0)
  },committed,halt)
  const v=viewport(T,OrbitControls,mapEvent,quality)
  let s=null,u=initialUI(),stage='menu',storage=await db.mode(),setup=null,files=[],modal='',yesAction=null,priorFocus=null
  let studio=null,report=null,walk=null
  function pickDesign(id){
    const e=edition(id)
    endFollow();chooseTool(e.type,scheme(e))
  }
  function library(id){
    if(studio||modal||u.jump||walk||u.photo||loading)return
    if(s?.pending.length){decisionDialog();return}
    if(s){stop();update()}
    const target=id&&s?project(s,id):null
    studio=openLibrary(T,OrbitControls,{s,target,start:!target&&u.design?.edition,exit:choice=>{
      studio=null;v.redraw()
      if(!choice)return
      try{
        if(choice.action==='tour'){dispatch('beginCase:city:tour:'+choice.theme);return}
        if(choice.action==='street'){paintStreet(0,choice.theme);return}
        if(choice.action==='undo'){dispatch('undoPaint');return}
        if(!s){
          setupForm(true);setup.edition=choice.selected
          setupForm()
          return
        }
        if(target){
          cmd({kind:'restyle',changes:[{id:target.id,next:choice.selected}]},'已换为「'+edition(choice.selected).name+'」 · 可撤销')
          update();locate(target.id)
        }else pickDesign(choice.selected)
      }catch(err){fail(err)}
    }})
  }
  function paintStreet(id,theme=0){
    u.paint=streetDraft(s,id,theme)
    open('paint',u.paint.road)
    streetPreview(s,u,v,true)
  }
  function revisePaint(k,value){
    reviseDraft(u.paint,k,value)
    const frame=['paintRoad','paintSide','paintSegment'].includes(k)
    streetPreview(s,u,v,frame);paintPanel(frame)
    $(k)?.focus({preventScroll:true})
  }
  function exhibit(planning=false,type='hall',draft=null){
    if(studio||modal||u.jump)return
    if(planning){
      type=draft?.spec.type||u.tool
      if(!catalog[type]?.levels&&type!=='factory')return
      stop()
    }
    studio=openStudio(T,OrbitControls,{type,planning,design:planning?draft?.spec||u.design:{},exit:changes=>{
      studio=null
      if(changes&&draft&&u.draft?.includes(draft)){
        Object.assign(draft.spec,changes)
        forecastDraft();paintPanel()
      }else if(changes&&planning&&u.tool===type){
        Object.assign(u.design,changes)
        v.refresh(u.design,v.locked)
        displaySurvey();update()
      }
      v.redraw()
    }})
  }
  let toastTimer=0,lastDraw=0,lastPanel=0,frameAt=performance.now(),lastAuto=0,autoAt=0,autoTag='',lost=false,wasRunning=0,lastAlert=0,lastNews=0,refreshFlag=false
  let routePins=[],mapUpdate='',pageGeneration=0,dialogGeneration=0,loading=false,autoPending=0,halted=false,checkpoint=null
  const game=$('game'),panel=$('panel'),shade=$('shade')
  function toast(text,type='',ms=3000){
    const el=$('toast')
    clearTimeout(toastTimer)
    el.className=type
    el.textContent=text;el.hidden=false
    toastTimer=setTimeout(()=>{el.hidden=true},ms)
  }
  function fail(e){
    if(e?.name==='AbortError'){toast(e.message);return}
    const text=e?.message||String(e)
    if(!(e instanceof RangeError))console.error(e)
    const line=$('formError')
    if(line&&modal){line.textContent=text;line.hidden=false}
    else toast(text,'warning',5100)
  }
  function stageTo(next){
    stage=next;game.dataset.screen=stage
    game.className=''
    $('screen').hidden=stage==='play'
    $('hud').hidden=stage!=='play'
    panel.hidden=true;panel.innerHTML=''
    $('siteTip').hidden=true;$('jump').hidden=true
    $('mapTags').innerHTML='';$('residentPin').hidden=true;mapUpdate=''
    $('notice').hidden=true;$('toast').hidden=true
    $('screen').setAttribute('aria-label',stage==='new'?'新建城市':'主菜单')
    if(stage==='play')$('screen').innerHTML=''
    lastDraw=0;lastPanel=0;frameAt=performance.now()
  }
  function stop(){
    pauseClock(u)
    if(s)$('jump').hidden=true
    frameAt=performance.now()
  }
  function decisionDialog(){
    const d=s.pending[0]
    if(!d)return
    const extra=d.project?btn('inspectDecision:project:'+d.project,'查阅工程','build'):d.motion?btn('inspectDecision:motion:'+d.motion,'查阅议案','vote'):''
    dialog('review','需要终审',head(d.title)+para(d.detail)+
      (d.action?hint(policyInfo[d.action.policy][0]+'拟调至 '+d.action.value+policyInfo[d.action.policy][3]+'。'):'')+
      hint('时间已暂停。可以先查看资料，决定后再继续。')+extra,
      actions(...d.options.map((label,i)=>btn('decide:'+d.id+':'+i,label,'',i?'':'primary'))))
  }
  function dialog(kind,title,body,foot='',canClose=true){
    if(!modal){
      priorFocus=document.activeElement
      wasRunning=s?u.speed:0
      if(s){stop();hud(s,u)}
    }
    dialogGeneration++
    modal=kind
    $('toast').hidden=true
    shade.hidden=false
    $('dialog').innerHTML=modalBox(title,body+'<p id="formError" role="alert" class="bad" hidden></p>',foot,canClose)
    for(const el of [$('hud'),$('screen'),panel,v.stage.canvas])el.inert=true
    const initial=$('dialog').querySelector('input[type="text"]')||$('dialog').querySelector('.panelHead button')||$('dialog').querySelector('button')
    initial?.focus({preventScroll:true})
    if(initial?.nodeName==='INPUT')initial.select()
  }
  function closeDialog(resume=true){
    if(!modal)return
    const speed=wasRunning
    dialogGeneration++
    shade.hidden=true;modal='';yesAction=null;wasRunning=0;report=null
    $('dialog').innerHTML=''
    for(const el of [$('hud'),$('screen'),panel,v.stage.canvas])el.inert=false
    if(resume&&s&&speed&&!s.pending.length&&!document.hidden&&!lost)startSpeed(speed)
    else if(s)hud(s,u)
    priorFocus?.focus?.({preventScroll:true})
  }
  function confirm(title,content,t,fn,warning=false){
    yesAction=fn
    dialog('confirm',title,content,yesNo(t,'yes',warning))
  }
  // Keep learning progress on this device, outside the simulation and its saves.
  let learning=readSetting(lessonKey,'new')
  const teachDefault=()=>learning!=='done'
  const lessonCity=()=>JSON.stringify([s.name,s.map,s.background,s.casefile?.key||''])
  function rememberLesson(){
    learning=u.lesson?JSON.stringify([lessonCity(),u.lesson.visit,u.lesson.short]):'done'
    writeSetting(lessonKey,learning)
  }
  function resumeLesson(){
    if(learning==='new'||learning==='done')return
    try{
      const [city,visit,short]=JSON.parse(learning)
      if(city===lessonCity()&&Number.isInteger(visit)&&visit>=0&&visit<=4)
        u.lesson={visit:s.population?visit:0,short:!!short&&!!s.population}
    }catch{/* Unreadable local preferences never block loading a save. */}
  }
  function help(tab='start'){
    dialog('help','游玩指南',guidePage(tab),actions(s&&btn('lessonStart','重开教学','guide'),btn('dialogClose','返回','back','primary')))
  }
  function options(){
    const body=head('渲染精度')+tabs(settings.quality,{low:'流畅',standard:'均衡',high:'精细'},'quality')+
      hint('流畅模式降低像素密度和阴影分辨率。三个档位使用相同的城市模拟。'+(settings.quality!==quality?' 下次打开时切换。':''))+
      head('自动存档')+tabs(settings.autosave?'on':'off',{on:'开启',off:'关闭'},'autosave')+
      hint(storage==='memory'?'浏览器仅提供临时存储。请导出文件。':'每座城市保留一份滚动存档。读入手动存档会新开分支。可随时独立导出城市文件。')
    dialog('options','游戏设置',body,actions(btn('dialogClose','完成','check','primary')))
  }
  function gameMenu(){
    dialog('pauseMenu',s.name+' · 已暂停',hint(stamp(s.now,true)+' · '+n(s.population)+' 名居民')+'<div class="commands">'+
      btn('report','城市年鉴','chart')+btn('reportPick','分支对照','branch')+
      btn('save','另存分支','save')+btn('files','载入存档','folder')+
      btn('export','导出文件','download')+btn('import','导入城市','upload')+
      btn('options','游戏设置','settings')+btn('help','游玩指南','guide')+btn('leave','返回主菜单','home')+btn('photo','纯净视图','camera')+'</div>',
      actions(btn('dialogClose','回到城市','back','primary')))
  }
  function reportPage(focus=''){
    dialog('report',...reportView(report))
    if(focus)$('dialog').querySelector(focus)?.focus({preventScroll:true})
  }
  async function referenceList(){
    if(!report)report=reviewDraft(s)
    dialog('reportPick','选择参照',hint('正在读取本地存档…'),'',false)
    loading=true
    try{
      files=await db.list()
      dialog('reportPick','选择参照',referenceMenu(files,caseTitle(s)?.name),
        actions(btn('report','仅看本城','chart'),btn('save','另存分支','save')))
    }finally{loading=false}
  }
  async function pairWith(key){
    if(!report||modal!=='reportPick')return
    loading=true
    const slot=files[+key]
    const el=$('dialog')
    el.setAttribute('aria-busy','true')
    try{
      const example=key==='start'
      const raw=await openArchive(notify=>example?readCase(s.casefile.key,notify):db.load(slot.slot,notify))
      const label=example?caseTitle(s).name:slot.label
      const {base}=reviewDraft(s,raw.s,label)
      Object.assign(report,{base,label})
      reportPage()
    }finally{el.removeAttribute('aria-busy');loading=false}
  }
  function showMenu(){
    closeDialog(false);s=null;u=initialUI()
    if(setup)delete setup.edition
    stageTo('menu')
    v.start()
    $('screen').innerHTML=startScreen(files[0],storage,teachDefault())
  }
  async function menu(){
    try{files=await db.list()}catch(e){files=[];console.warn(e)}
    showMenu()
  }
  function setupForm(redraw=false,mapChoice=null){
    if(!setup){
      let map=mapChoice||readSetting('qichuan-start-v2','delta')
      if(!Object.hasOwn(regions,map))map='delta'
      setup={map,name:naming[map],background:'public',system:'direct',teach:teachDefault()}
    }
    if(stage!=='new'){stageTo('new');redraw=true}
    const scroll=$('screen').querySelector('.scroll')?.scrollTop||0
    $('screen').innerHTML=setupScreen(setup)
    $('screen').querySelector('.scroll').scrollTop=scroll
    if(redraw)v.region(setup.map)
  }
  function begin(world,camera=null,source='',ready=null,teach=null){
    closeDialog(false)
    const next=initialUI()
    next.light=settings.light
    if(source.startsWith('auto-'))next.auto=source
    v.use(world,camera,ready)
    v.setTime(next.light)
    u=next;s=world;setup=null;halted=false;lastNews=s.seq;u.lastSeen=s.news.at(-1)?.id||0
    if(teach!==null){
      if(teach)u.lesson={visit:0,short:false}
      rememberLesson()
    }else if(source)resumeLesson()
    stageTo('play')
    autoAt=s.now;autoTag='';lastAuto=performance.now()
    update()
    if(s.pending.length)decisionDialog()
    else if(s.interrupt){u.notice={text:s.interrupt.text};lastAlert=performance.now();apply(s,{kind:'alert'})}
    else if(source)toast('已载入 '+s.name+' · '+stamp(s.now,true))
    else if(storage==='memory')toast('当前仅能临时保存，离开前请导出文件。','warning')
  }
  function interactiveCapture(automatic){
    if(s.people.length<2500||document.hidden)return null
    const city=s,revision=s.revision,minute=s.now
    const task={
      city,
      active:()=>checkpoint===task&&s===city&&s.revision===revision&&s.now===minute,
      resume:()=>{
        if(checkpoint===task){
          checkpoint=null
          $('checkpoint').hidden=true
          frameAt=performance.now()
        }
      }
    }
    checkpoint=task
    $('checkpoint').hidden=!automatic
    return task
  }
  async function saveAuto(force=false){
    if(!s||!settings.autosave||autoPending&&!force)return
    const now=performance.now()
    if(!force&&(now-lastAuto<30000||s.now-autoAt<day*30&&now-lastAuto<120000))return
    const token=u.auto+'-'+s.now+'-'+s.seq+'-'+s.revision
    if(token===autoTag)return
    const ref=s,slot=u.auto
    autoPending++;lastAuto=now
    try{
      const t=s.now
      const meta=await db.save(s,v.cameraInfo(),'自动存档',slot,document.hidden,interactiveCapture(true))
      if(ref===s&&meta){autoTag=token;autoAt=t}
      // A real command invalidated an in-progress snapshot. Retain the
      // previous file, then try another stable minute soon.
      else if(!meta&&ref===s&&lastAuto===now)lastAuto=performance.now()-116000
    }catch(e){if(ref===s)toast('自动存档失败，请手动导出。'+e.message,'warning',5500)}
    finally{autoPending--}
  }
  async function writeCity(label,slot=null){
    const meta=await db.save(s,v.cameraInfo(),label,slot,false,interactiveCapture(false))
    if(!meta)throw new Error('写入期间城市已变化，请再次保存。')
    return meta
  }
  function saveDialog(){
    const label=s.name+' · '+stamp(s.now)+(s.projects.find(p=>p.type==='bridge'&&p.status==='plan')?' · 桥梁规划':'')
    dialog('save','另存分支',field('存档名称',`<input type="text" id="saveName" maxlength="40" autocomplete="off" value="${h(label)}">`)+
      stats(['日期',stamp(s.now)],['人口',n(s.population)],['工程',s.projects.filter(alive).length])+
      hint(storage==='memory'?'此浏览器暂时无法保持存档。请导出独立城市文件。':'新的手动分支会保留在本机浏览器。需要在别的浏览器继续时，请导出文件。')+
      (typeof CompressionStream==='function'&&typeof DecompressionStream==='function'?row('export:gz','压缩导出','包含完整行程和账本，可直接导入','.json.gz','download'):''),
      actions(btn('export','导出文件','download'),btn('files','存档列表','folder'),btn('write','保存','save','primary')))
  }
  function slotSize(b){return b>1048576?n(b/1048576,1)+' MB':Math.ceil(b/1024)+' KB'}
  async function saveList(){
    // The user can open another dialog, dismiss this one or start an
    // import before IndexedDB answers. Never replace their newer action.
    const prior=++dialogGeneration,origin=stage
    const slots=await db.list()
    if(dialogGeneration!==prior||stage!==origin||loading)return
    files=slots
    const html=files.length?'<div class="list saves">'+files.map((m,i)=>
      '<div class="saveRow">'+row('load:'+i,m.label,m.name+' · '+m.stamp+' · '+n(m.population)+' 人',slotSize(m.bytes),String(m.slot).startsWith('auto-')?'time':'branch')+
      sym('delete:'+i,'delete','删除 '+m.label,'negative')+'</div>').join('')+'</div>':empty('没有本地城市。可以导入先前导出的文件。')
    dialog('files','载入存档',html+hint('最近保存的城市在上方。可导入 .json 或 .json.gz 城市文件，载入前会自动校验。'),actions(btn('import','导入城市','upload'),s&&btn('save','另存当前城市','save','primary')))
  }
  async function load(slot,file=null){
    if(loading)return
    loading=true
    try{
      const q=await openArchive(notify=>file?db.import(file,notify):db.load(slot,notify),v.prepare)
      if(s)await saveAuto(true)
      begin(q.s,q.camera,slot||'file',q.ready)
    }finally{loading=false}
  }
  function loadSelected(index){
    const slot=files[index]
    if(!slot)return
    if(s)confirm('载入另一座城市',para('将打开「'+slot.label+'」。'+(settings.autosave?'当前进度会保留一份自动存档。':'当前城市未保存的进度将丢失。')),'载入',()=>load(slot.slot),!settings.autosave)
    else return load(slot.slot)
  }
  function update(){
    if(!s)return
    hud(s,u);paintPanel()
    if(!u.tool||u.view==='site')$('siteTip').hidden=true
    lastDraw=lastPanel=performance.now()
    mapUpdate=''
  }
  function forecastDraft(){
    u.result=recalc(s,u.draft)
    const direct=u.result.items.some(q=>q.site.type!=='zone')
    v.blueprint(direct&&u.renderPlan==='off'?[]:u.result.items,u.renderPlan==='actual')
    if(u.lesson)hud(s,u)
  }
  function paintPanel(reset=false,scroll=null){
    if(!s)return
    const old=panel.querySelector('.scroll')
    const at=scroll??(reset?0:old?.scrollTop||0)
    const wasHidden=panel.hidden
    if(!u.view){
      if(!panel.hidden){
        panel.hidden=true;panel.innerHTML='';v.offset(0);panel.dataset.view=''
      }
      return
    }
    const [title,i,body,foot,extra]=pageRenderers[u.view](s,u)
    const bodyHTML=panelBox(title,i,body,foot,!!u.trail.length||u.view==='site',(extra||'')+bookmark(s,u))
    if(reset||bodyHTML!==panel._html||wasHidden){
      const opened=reset?[]:[...panel.querySelectorAll('details')].map(x=>x.open)
      panel.innerHTML=bodyHTML;panel._html=bodyHTML
      panel.dataset.view=u.view
      if(opened.length)panel.querySelectorAll('details').forEach((el,k)=>{el.open=!!opened[k]})
      panel.hidden=false;panel.setAttribute('aria-label',title)
      panel.querySelector('.scroll').scrollTop=at
    }
    if(wasHidden||reset)v.offset(panel.offsetWidth,panel.offsetHeight)
    lastPanel=performance.now()
  }
  function clearSite(){
    u.group='';u.tool='';u.design={};u.hover=null;u.selectedSite=null;u.siteName=''
    $('siteTip').hidden=true;v.configure('')
  }
  function resetSelection(){
    u.view='';u.id='';u.tab='';u.page=0;u.month=0;u.query='';u.refinance=false;u.loan=0;u.method='grant';u.entry=null
    routePins=[];v.select(0);v.clear('blueprint');v.clear('itinerary');v.clear('polls');v.clear('study')
  }
  function dismiss(){
    clearSite()
    resetSelection();u.trail=[];u.result=null;u.draft=null;u.fronts=null
    update()
  }
  function closePage(){
    if(u.view==='site'&&u.tool){
      resetSelection();u.trail=[];v.unlock();u.selectedSite=null
      displaySurvey()
      update();return
    }
    dismiss()
  }
  function info(){
    const out={}
    for(const k of ['view','id','tab','page','month','method','mode','loan','refinance','query','entry','paint','draft','draftArea','fronts','renderPlan','selectedSite','siteName','result'])out[k]=u[k]
    out.scroll=panel.querySelector('.scroll')?.scrollTop||0
    return out
  }
  const participationView=()=>u.view==='voices'||u.view==='voiceHome'
  function pollBoxes(){
    if(u.view==='forum')return forumMap(s,u)
    if(u.view==='objections')return moveMap(s,u)
    if(participationView())return u.view==='voiceHome'||u.tab==='map'?signatureMap(s,u):[]
    if(u.view!=='booth'&&!(u.view==='ballot'&&u.tab==='precincts'))return []
    const e=pollHistory(s,u.id)
    return (e?.precincts||[]).filter(b=>b.home&&project(s,b.home)&&(u.view!=='booth'||+u.tab===b.home))
  }
  function pollFrame(){
    v.clear('polls')
    mapUpdate=''
    const boxes=pollBoxes()
    if(!boxes.length)return
    v.polls(boxes)
    v.fitSites(boxes.map(b=>project(s,b.home)),true,null,null,116)
  }
  function focusQuery(){
    if(u.view==='register'&&!u.query&&u.tab!=='saved'&&innerWidth>=710)$('query')?.focus({preventScroll:true})
  }
  function focusPage(reset=true,scroll=null){
    if(u.view==='project'||u.view==='dock'&&u.id)v.select(+u.id)
    if(u.view==='blueprint')forecastDraft()
    if(u.view==='paint')streetPreview(s,u,v)
    if(u.view==='siting')siteFrame(s,u,v)
    if(u.view==='site'&&!u.tool&&u.selectedSite)v.blueprint([u.selectedSite.q.site])
    if(u.view==='motion'){
      const m=s.motions[+u.id-1]
      if(m?.type==='capital'&&!m.data.project&&['queued','passed'].includes(m.status)){
        const q=quote(s,m.data.spec)
        if(q.ok){v.blueprint([q.site]);v.locate(q.site)}
      }
    }
    if(u.view==='news')u.lastSeen=s.seq
    if(visitedLessonPage(u))rememberLesson()
    hud(s,u);paintPanel(reset,scroll)
    focusQuery()
    if(u.view==='ballot'||u.view==='booth'||u.view==='objections'||u.view==='forum'||participationView())pollFrame()
    if(u.view==='trunk')showLinePreview()
    if(u.view==='line'&&busMap(s).byId.has(u.id))markLine()
    if(!u.tool||u.view==='site')$('siteTip').hidden=true
    mapUpdate=''
  }
  function open(view,id='',tab='',root=false,entry=null){
    check(Object.hasOwn(pageRenderers,view),'未找到该页')
    if(u.jump)return
    if(u.follow&&!['person','family','journey','layers','jump','news'].includes(view))endFollow()
    const starting=u.view
    if(root&&u.view===view&&u.id===String(id)&&!tab&&view!=='project'){dismiss();return}
    if(root||!starting||starting==='site'&&view!=='site')u.trail=[]
    else if(starting!==view||String(u.id)!==String(id)||tab!==u.tab){
      u.trail.push(info())
      if(u.trail.length>16)u.trail.shift()
    }
    if(['streets','paint','blueprint','site','jump','trunk','land','objections','forum','confer','contract','source','annual','register','siting','clinics','clinicChanges'].includes(view))stop()
    if(view!=='site'&&u.tool||view!=='site'&&u.group)clearSite()
    resetSelection()
    u.view=view;u.id=String(id);u.tab=tab;u.entry=entry
    if(view==='project'){
      const p=project(s,+id)
      u.mode=p?.fund||suggestFunding(s,p)
    }
    if(view==='paint'&&!u.paint)u.paint=streetDraft(s,+id)
    if(view==='blueprint'){
      u.renderPlan='ghost'
      if(id)layOut(s,u,{id:+id})
      else{u.draftArea='start';u.draft=createDraft(s);u.fronts=null}
    }
    focusPage()
    if(view==='blueprint'&&starting!=='blueprint')id?v.fitSites(frontageCamera(s,u)):overview()
  }
  function back(){
    if(modal){closeDialog();return}
    if(!s){if(stage==='new')showMenu();return}
    if(u.photo){photo(false);return}
    if(u.jump){abortJump();return}
    if(u.trail.length&&u.view){
      const before=u.trail.pop()
      resetSelection()
      Object.assign(u,before)
      focusPage(true,before.scroll)
      return
    }
    if(u.view){closePage();return}
    if(u.tool&&v.anchor){v.unlock(true);u.hover=null;displaySurvey();return}
    if(u.tool&&u.design.edition){dismiss();return}
    if(u.tool){u.tool='';u.hover=null;v.configure('');$('siteTip').hidden=true;update();return}
    if(u.group){dismiss();return}
    if(u.follow){endFollow();update();return}
    gameMenu()
  }
  function cmd(c,text){
    const r=apply(s,c)
    if(text)toast(text)
    lastNews=s.seq
    if(s.interrupt&&!s.pending.length){
      u.notice=s.interrupt;lastAlert=performance.now()
      apply(s,{kind:'alert'})
      stop()
    }
    if(s.pending.length)stop()
    return r
  }
  function endFollow(){
    if(!u.follow)return
    u.follow=0;u.reframe=false;$('residentPin').hidden=true
    if(u.speed==='watch')stop()
    if(u.lastSpeed==='watch')u.lastSpeed=u.restoreSpeed||1
  }
  function follow(id){
    const a=person(s,id)
    check(a?.local&&a.alive,'这位居民不在本市')
    stop();endFollow()
    u.follow=id;u.reframe=true;u.restoreSpeed=u.lastSpeed;u.lastSpeed='watch'
    dismiss()
    toast('已暂停。慢放每秒经过 1 个游戏分钟，可随时切换速度。','',2600)
  }
  function pointFollower(point){
    const pin=$('residentPin')
    if(!point||u.photo||u.jump){pin.hidden=true;return}
    const [x,y,z]=v.pointAt(point.x,point.z,point.y+(point.moving?3.1:1.3))
    pin.hidden=z>=1||z<=0||x<0||x>innerWidth||y<0||y>innerHeight
    if(!pin.hidden)pin.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)'
  }
  function overview(){
    endFollow()
    const items=u.view==='blueprint'?u.result.items:[]
    v.fitSites([...s.projects.filter(alive),...items])
  }
  function photo(on=true){
    if(modal)closeDialog()
    u.photo=on
    game.classList.toggle('photo',on)
    v.offset(on?0:panel.hidden?0:panel.offsetWidth,panel.offsetHeight)
    if(on)toast('按 H 或 Esc 恢复界面。触屏可轻点地图。','',2050)
  }
  function displaySurvey(){
    $('siteTip').hidden=!u.tool||v.locked||u.view==='site'
    if(!$('siteTip').hidden)render('siteTip',surveyLine(u.tool,v.anchor,v.locked,u.hover,u.design))
  }
  function mapEvent(e){
    if(e.kind==='contextLost')driving.flush()
    else if(driving.busy){driving.after(()=>mapEvent(e));return}
    if(e.kind==='contextLost'){
      lost=true;walk?.pause();stop()
      $('notice').hidden=false;$('notice').textContent='图形设备暂时不可用，已暂停城市时间，等待恢复。'
      if(s)saveAuto(true)
      return
    }
    if(e.kind==='restored'){
      lost=false;$('notice').hidden=true
      toast('三维画面已恢复，城市仍处于暂停状态。')
      return
    }
    if(!s||stage!=='play'||modal||u.jump)return
    if(u.photo){if(e.kind==='pick'||e.kind==='back')photo(false);return}
    if(e.kind==='site'){u.hover=e;displaySurvey()}
    if(e.kind==='anchor'){u.hover=null;displaySurvey()}
    if(e.kind==='invalid'){
      if(u.view==='site'){
        v.unlock();resetSelection();update()
      }
      displaySurvey()
      toast(e.error,'warning')
    }
    if(e.kind==='confirmSite'){
      u.selectedSite=e
      u.mode=u.view==='site'?u.mode:suggestFunding(s,e.spec)
      const loan=u.loan
      if(u.view!=='site')open('site')
      else{u.loan=loan;update()}
    }
    if(e.kind==='back'){back();return}
    if(e.kind==='pick'){
      if(u.view==='siting'){
        const {options,pick}=currentStudy(s,u)
        const k=e.projected?pick:options.findIndex(({site:p})=>p.rect&&e.point&&e.point.x>=p.rect[0]&&e.point.z>=p.rect[1]&&e.point.x<=p.rect[2]&&e.point.z<=p.rect[3])
        if(k>=0){dispatch(k===pick?'studyLocate':'studyPick:'+k);return}
      }
      if((u.view==='objections'||u.view==='forum')&&u.tab==='map'&&e.id&&pollBoxes().some(b=>b.home===e.id)){open('project',e.id);return}
      if(pollBoxes().some(b=>b.home===e.id)){open(participationView()?'voiceHome':'booth',u.id,String(e.id));return}
      if(u.view==='blueprint'){
        const adds=u.result.items.filter(q=>q.site.type!=='zone')
        const lot=e.projected?adds[e.id-s.projects.length-1]:
          e.point&&u.renderPlan!=='off'&&u.result.items.find(q=>{
            const r=q.site.rect
            return r&&e.point.x>=r[0]&&e.point.x<=r[2]&&e.point.z>=r[1]&&e.point.z<=r[3]
          })
        if(lot){
          const i=u.draft.findIndex(q=>q.spec===lot.spec)
          const el=panel.querySelector('[data-choose="'+i+'"]')
          if(el){el.scrollIntoView({block:'center'});el.focus({preventScroll:true})}
          return
        }
        if(u.draftArea==='street'){
          const road=u.fronts.roads.find(a=>a.id===e.id&&(!e.point||
            (a.axis?e.point.z:e.point.x)>=a.a-2&&(a.axis?e.point.z:e.point.x)<=a.b+2))
          if(road&&road.key!==u.fronts.options.section){
            layOut(s,u,{...u.fronts.options,section:road.key})
            forecastDraft();paintPanel(true);v.fitSites(frontageCamera(s,u))
          }
          return
        }
      }
      if(e.projected)return
      if(e.id)open('project',e.id,'',true)
      else if(u.view||u.group)dismiss()
    }
  }
  function chooseTool(t,extra={}){
    stop();resetSelection();u.trail=[]
    u.group=catalog[t].group;u.tool=t;u.design={...defaultDesign(t),...extra};u.siteName=extra.label||'';u.hover=null;u.selectedSite=null
    v.configure(t,u.design)
    displaySurvey();update()
  }
  function changeTool(k,value){
    const d=u.design
    d[k]=value
    if(k==='landUse')d.cap=catalog[value].levels[2]
    v.refresh(d,v.locked)
    displaySurvey();update()
  }
  function suggestion(spec){
    const q=quote(s,spec)
    check(q.ok,q.error)
    stop()
    u.selectedSite={spec,q};u.siteName=spec.label||''
    open('site','')
    u.mode=suggestFunding(s,spec);u.loan=0
    v.blueprint([q.site])
    v.locate(q.site)
    update()
  }
  function submitSite(planOnly){
    const {spec}=u.selectedSite
    const next={...spec,label:u.siteName.trim()||spec.label}
    if((spec.type==='clinic'||spec.type==='safety')&&u.siteName.trim()&&next.label!==spec.label)next.namedByPlayer=true
    const result=cmd(planOnly?{kind:'plan',spec:next}:{kind:'place',spec:next,mode:u.mode,loan:loanValue()})
    dismiss();open('project',result.id,'',true)
    toast(result.name+(result.type==='monument'?' · 已免费摆放':result.status==='plan'?' · 规划已保留，未动用资金':result.status==='zone'?' · 已委托市场评估':' · 已提交'))
  }
  function loanValue(){
    const v=Math.round(fieldNumber('loan')*10000)
    check(v>=0,'贷款金额须为非负数')
    return v
  }
  function startSpeed(rate){
    if(!s||modal||u.jump||lost)return
    if(s.pending.length){decisionDialog();return}
    if(u.group||['paint','site','blueprint','siting'].includes(u.view))dismiss()
    frameAt=performance.now()
    u.resume=null;setRate(u,rate);update()
  }
  function startJump(kind,id){
    if(s.pending.length){decisionDialog();return}
    const j=kind==='resume'?u.resume:jumpGoal(s,kind,id)
    check(j&&j.at>s.now,'先前的推进目标已结束')
    u.resume=null
    if(['paint','site','jump','blueprint','siting'].includes(u.view)||u.tool)dismiss()
    stop()
    u.notice=null;u.jump=j
    $('jump').hidden=false
    $('jump').innerHTML='<div class="progress"><b>'+h(j.title)+'</b><span id="jumpDate"></span><div class="bar"><i id="jumpFill"></i></div></div>'+btn('abort','暂停','pause','small')
    hud(s,u)
    frameAt=performance.now()
    updateProgress()
  }
  function updateProgress(){
    const j=u.jump
    if(!j)return
    $('jumpDate').textContent=stamp(s.now,true)+'　'+n(j.processed)+' 个事件'
    $('jumpFill').style.width=clamp(100*(s.now-j.start)/(j.at-j.start),0,100)+'%'
  }
  function abortJump(){
    if(!u.jump)return
    u.resume=u.jump.at>s.now&&!terminal(s,u.jump)?u.jump:null
    stop();update()
    toast('快进已停止 · '+stamp(s.now,true))
  }
  function complete(result){
    if(result.alert){
      const j=result.finished
      u.resume=j&&j.at>s.now&&!terminal(s,j)?j:null
      u.notice={text:result.alert.text};lastAlert=performance.now()
      if(!s.pending.length)toast((result.finished?'快进已暂停，':'已恢复正常速度，')+result.alert.text,'warning',6000)
    }else if(result.finish)toast(result.finish)
    $('jump').hidden=true
    update()
    if(u.follow)u.reframe=true
    if((u.view==='objections'||u.view==='forum')&&u.tab==='map')pollFrame()
    if(s.pending.length){u.photo=false;game.classList.remove('photo');decisionDialog()}
    else if(result.finished&&!result.alert){
      const j=result.finished
      if(!u.view&&j.kind==='study')open('compare')
      else if(j.kind==='pilot'&&s.population&&!u.view)open('family',(s.families.find(f=>f.pilot)||s.families[0]).id)
      else if(j.kind==='election'&&!u.view)open('council','','elections')
      if(s.now-autoAt>day*30)saveAuto(true)
    }
    lastNews=s.seq
  }
  function enableLens(key){
    u.analysis=sceneKeys.has(key)?key:''
    v.toggleAnalysis(u.analysis,u.rainTest)
    update()
  }
  // Following a project link keeps the sheet and its back history. Only
  // an explicit map-focus request may dismiss the sheet on a small screen.
  function locate(id,mapOnly=false){
    if(u.follow){endFollow();hud(s,u)}
    const p=project(s,id)
    if(p){v.select(p.id);v.locate(p)}
    if(mapOnly&&innerWidth<780&&u.view){dismiss();v.select(p?.id)}
  }
  function showLinePreview(){
    const {result,plan}=trunkDraft(s,u)
    routePins=[];mapUpdate=''
    if(!result?.keys){v.clear('itinerary');return}
    routePins=[plan.from,...plan.via,plan.to]
    const step={mode:'bus',sections:sections(s,result)}
    v.route([step]);v.fitSites(usedSections(s,step))
  }
  function markLine(){
    const line=busMap(s).byId.get(u.id)
    check(line,'这条线路已经调整。')
    const pref=s.traffic.trunk
    routePins=line.pattern&&pref?[pref.from,...pref.via||[],pref.to]:[]
    if(line.branch)routePins.reverse()
    const step={mode:'bus',sections:sections(s,line)}
    v.route([step])
    v.fitSites(usedSections(s,step))
  }
  function markRoute(){
    if(u.follow){endFollow();hud(s,u)}
    const b=u.view==='batch'?batchBy(s,+u.id):null
    const steps=b?batchSteps(s,b):u.entry?.steps||[]
    const paths=steps.flatMap(r=>usedSections(s,r))
    check(paths.length,'暂时还没有经过可查看的路段。')
    const x=b||u.entry||{}
    v.route(steps);v.fitSites([...paths,project(s,x.from),project(s,x.to)].filter(Boolean))
    toast('金色标记为本次实际经过的路段。')
  }
  function purchaseTerms(){
    return offerTo(s,+u.id,fieldNumber('fromPort'),fieldValue('bulkMaterial'),fieldNumber('orderSize'))
  }
  function refreshOffer(){
    const out=$('assessment'),button=panel.querySelector('[data-a^="broker:"]')
    if(!out||!button)return
    try{
      const q=purchaseTerms()
      out.innerHTML=reviewOffer(q)
      u.entry={depot:q.depot,good:q.good,amount:q.amount}
      button.disabled=!!q.why
    }catch(error){out.innerHTML=hint(error.message,'warn');button.disabled=true}
  }
  function confirmAction(title,detail,accept,command,callback=null,warn=false){
    confirm(title,para(detail),accept,()=>{
      const result=cmd(command)
      closeDialog(false)
      if(callback)callback(result)
      else update()
    },warn)
  }
  function motionResult(m){
    if(m?.id&&s.motions[m.id-1]===m)open('motion',m.id)
    else update()
  }
  function selectTab(value){
    u.tab=value;u.page=0
    if(visitedLessonPage(u)){rememberLesson();hud(s,u)}
    if(u.view!=='register'||value==='saved')u.query=''
    paintPanel(true)
    focusQuery()
    if(u.view==='ballot'||u.view==='voices'||u.view==='objections'||u.view==='forum')pollFrame()
  }
  function walkCity(id=0,section=''){
    if(!s||studio||modal||u.jump||walk||s.pending.length||stage!=='play')return
    if(u.tool||u.view==='paint'||u.view==='blueprint'||u.view==='site'||u.photo){
      toast('请先退出当前工具或纯净视图，再进入街景。');return
    }
    const p=project(s,id||v.selected)
    const walkable=s.projects.some(r=>r.status==='open'&&['road','avenue','bridge'].includes(r.type)&&
      !(r.closedUntil>s.now)&&!r.broken&&!r.embargo)
    if(!walkable){toast('街道交付通车后即可进入街景。');return}
    stop();endFollow()
    $('toast').hidden=true
    walk=inspectStreet(s,v,p,()=>{
      walk=null
      v.offset(panel.hidden?0:panel.offsetWidth,panel.offsetHeight)
      update()
    },section)
    if(!walk)toast('当前没有可通行的街段。')
    else hud(s,u)
  }
  async function handle(actionId){
    const [op,key,arg,extra]=actionId.split(':')
    const id=Number(key)
    if(walk||u.jump&&op!=='abort')return
    switch(op){
      case 'lessonStart':
        closeDialog(false);stop()
        u.lesson={visit:0,short:!!s.population}
        rememberLesson()
        if(u.follow)endFollow()
        dismiss();return
      case 'lessonSkip':case 'lessonFinish':
        u.lesson=null;rememberLesson();update()
        if(op==='lessonFinish')saveDialog()
        else toast('已跳过教学，可在游玩指南里重开。')
        return
      case 'lessonNext':{
        if(!u.lesson)return
        const q=lessonStep(s,u)
        if(!q.label)return
        if(q.target==='lessonReset'){open('blueprint');return}
        return handle(q.target)
      }
      case 'library':library();return
      case 'beauty':library(id);return
      case 'paintStreet':paintStreet(id);return
      case 'paintLook':{
        const p=project(s,id),change=streetChanges(s,u).find(r=>r.id===id)
        if(p)v.fitSites([change&&!u.paint.original?{...p,edition:change.next}:p])
        return
      }
      case 'paintFrame':streetPreview(s,u,v,true);return
      case 'paintBefore':case 'paintVary':revisePaint(op);return
      case 'paintApply':{
        const changed=cmd({kind:'restyle',changes:streetChanges(s,u)})
        dismiss();toast('已美化 '+changed+' 栋 · 建筑库中可撤销')
        return
      }
      case 'undoPaint':{
        const n=cmd({kind:'undoPaint'})
        if(u.view==='paint')dismiss()
        else update()
        toast('已还原 '+n+' 栋建筑的外观')
        return
      }
      case 'lockLook':{
        const locked=cmd({kind:'lockLook',id})
        update();toast(locked?'已锁定，整街美化时默认跳过':'已解除锁定')
        return
      }
      case 'removeScenery':
        confirm('移除地标',para('移除「'+project(s,id).name+'」并释放用地，可在建筑库中重新摆放。'),'移除',()=>{cmd({kind:'removeScenery',id});closeDialog(false);dismiss();toast('已移除观赏地标')},true)
        return
      case 'studio':exhibit();return
      case 'inspect':exhibit(true);return
      case 'menu':showMenu();return
      case 'new':setupForm(true);return
      case 'cases':dialog('cases','接手城市',caseMenu(),actions(btn('dialogClose','返回','back')));return
      case 'tourLook':{
        dismiss();v.fitSites(tourSites(s,id))
        return
      }
      case 'beginCase':{
        if(s||loading)return
        loading=true
        const target=$('dialog')
        target.setAttribute('aria-busy','true')
        try{
          const tour=key==='city'&&arg==='tour'
          const file=await openArchive(async notify=>{
            const record=await readCase(key,notify)
            if(tour){
              const world=record.s
              apply(world,{kind:'restyle',changes:tourChanges(world)})
              world.name='青麓五街';world.casefile.showcase=true
            }
            return record
          },v.prepare)
          begin(file.s,file.camera,'',file.ready)
          if(tour)v.fitSites(tourSites(s,+extra))
          if(key==='ferry')follow(1)
        }finally{target.removeAttribute('aria-busy');loading=false}
        return
      }
      case 'map':{
        if(setup.name===naming[setup.map])setup.name=naming[key]
        setup.map=key;setupForm(true);return
      }
      case 'mapHome':v.region(setup.map);return
      case 'system':case 'background':setup[op]=key;setupForm();return
      case 'create':{
        setup.name=fieldValue('cityName').trim()
        const world=foundCity(setup),selected=setup.edition
        writeSetting('qichuan-start-v2',setup.map)
        begin(world,null,'',null,setup.teach)
        if(selected)pickDesign(selected)
        return
      }
      case 'resume':await loadSelected(0);return
      case 'help':help(key||'start');return
      case 'pauseMenu':gameMenu();return
      case 'dialogClose':closeDialog();return
      case 'options':options();return
      case 'quality':case 'autosave':
        settings[op]=op==='autosave'?key==='on':key
        writeSetting(userSettings,JSON.stringify(settings))
        options();return
      case 'leave':confirm('返回主菜单',para(settings.autosave?'将自动保存当前城市。':'自动存档已关闭，未保存的进度将丢失。'),'返回主菜单',async()=>{
        loading=true
        try{
          if(settings.autosave)await writeCity('自动存档',u.auto)
          await menu()
        }finally{loading=false}
      },!settings.autosave);return
      case 'yes':if(yesAction)await yesAction();return
      case 'report':if(s){report=reviewDraft(s);reportPage()}return
      case 'reportPick':if(s)await referenceList();return
      case 'reportBase':await pairWith(key);return
      case 'reportTab':if(report){report.tab=key;reportPage('[data-a="reportTab:'+key+'"]')}return
      case 'save':if(s)saveDialog();return
      case 'write':{
        const label=fieldValue('saveName').trim()||s.name
        loading=true
        const el=$('dialog')
        el.setAttribute('aria-busy','true')
        try{
          const meta=await writeCity(label)
          closeDialog()
          toast(storage==='memory'?'已临时保存，请在关闭页面前导出。':'已保存「'+meta.label+'」')
        }finally{
          el.removeAttribute('aria-busy');loading=false
        }
        return
      }
      case 'files':await saveList();return
      case 'delete':{
        const m=files[id]
        confirm('删除存档',para('确定删除「'+m.label+'」吗？此操作无法撤销。'),'删除',async()=>{await db.remove(m.slot);await saveList()},true)
        return
      }
      case 'load':await loadSelected(id);return
      case 'import':$('import').click();return
      case 'export':{
        loading=true
        const el=$('dialog')
        el.setAttribute('aria-busy','true')
        try{await db.export(s,v.cameraInfo(),key==='gz');toast(key==='gz'?'已生成压缩城市文件。':'已生成独立城市文件。')}
        finally{el.removeAttribute('aria-busy');loading=false}
        return
      }
      case 'photo':photo(!u.photo);return
      case 'back':back();return
      case 'dismiss':closePage();return
      case 'clear':dismiss();return
      case 'open':case 'go':
        if(key==='project'&&arg&&op==='go'){
          open(key,arg,extra||'');locate(+arg)
        }else open(key,arg||'',extra||'',op==='open')
        return
      case 'more':open('city','','',true);return
      case 'minimise':u.goalHidden=true;update();return
      case 'notice':u.notice=null;open('news','','',true);return
      case 'lookup':u.query=key||'';u.page=0;paintPanel(true);focusQuery();return
      case 'watch':{
        const kind=arg,command={kind:'watch',mode:key,record:kind,id:Number(extra)}
        if(key==='reset'){
          confirmAction('重设对照日期','以 '+stamp(s.now,true)+' 为新的对照起点。原来的关注时点将被替换。城市历史不受影响。','重设起点',command)
          return
        }
        cmd(command,key==='add'?'已关注。可在全城检索中对照变化。':'已取消关注。')
        if(key==='remove')open('register','','saved',true)
        else update()
        return
      }
      case 'studyPick':u.tab=String(id);u.page=0;focusPage(false);return
      case 'studyFrame':siteFrame(s,u,v);mapUpdate='';return
      case 'studyLocate':v.locate(currentStudy(s,u).item.site);return
      case 'useStudy':suggestion(currentStudy(s,u).item.spec);return
      case 'pollFrame':pollFrame();return
      case 'tab':selectTab(key);return
      case 'page':u.page=id;paintPanel(true);return
      case 'month':u.month=id;paintPanel(true);return
      case 'pause':startSpeed(u.speed?0:u.lastSpeed);return
      case 'pauseNow':startSpeed(0);return
      case 'follow':follow(id);return
      case 'endFollow':endFollow();update();return
      case 'watchPlay':startSpeed(u.speed==='watch'?0:'watch');return
      case 'speed':startSpeed(key?id:({watch:1,0.25:1,1:4,4:16,16:64,64:1})[u.speed||u.lastSpeed]);return
      case 'jump':startJump('days',id);return
      case 'resumeJump':startJump('resume');return
      case 'dropJump':u.resume=null;update();return
      case 'forumHours':
        if(project(s,id)?.forum?.slot!==arg)cmd({kind:op,id,slot:arg},'已调整议事廊开放时间')
        update();return
      case 'until':startJump(key,arg);return
      case 'skip':{
        const t=(Date.parse(fieldValue('date')+'T'+fieldValue('hour')+':00Z')-epoch)/60000
        startJump('date',t)
        return
      }
      case 'abort':abortJump();return
      case 'district':dismiss();v.position((id%3-1)*1000,(Math.floor(id/3)-1)*1000,true,1240);return
      case 'home':if(s.projects.some(alive))overview();else v.home();hud(s,u);return
      case 'framing':overview();return
      case 'north':v.north();return
      case 'flat':v.north(true);return
      case 'locate':locate(id,true);return
      case 'zoomIn':v.zoom(.77);return
      case 'zoomOut':v.zoom(1.3);return
      case 'rename':{
        const p=project(s,id)
        dialog('rename','项目更名',field('新名称','<input type="text" id="newName" maxlength="18" value="'+h(p.name)+'">')+
          para('工程编号和原有记录都会保留。项目名称不影响企业登记或合同。'),yesNo('保存名称','renameTo:'+p.id))
        return
      }
      case 'renameTo':{
        const p=cmd({kind:'rename',id,name:fieldValue('newName')})
        closeDialog()
        update()
        toast('已保存「'+p.name+'」')
        return
      }
      case 'walk':walkCity(id||0,arg);return
      case 'snapshot':v.saveImage(s.name+' '+stamp(s.now));return
      case 'plants':u.showPlants=!u.showPlants;v.visible('plants,wild',u.showPlants);update();return
      case 'labels':u.labels=!u.labels;update();return
      case 'light':u.light=settings.light=key;writeSetting(userSettings,JSON.stringify(settings));v.setTime(key);update();return
      case 'grid':{
        const g=s.service.grids.find(x=>x.id===id)
        if(g?.sites.length){
          enableLens('utility')
          const p=project(s,g.sites[0])
          v.position(p.x,p.z,true)
        }
        return
      }
      case 'lens':enableLens(key);return
      case 'stressRain':
        if([30,46,75,105].includes(id)){u.rainTest=id;enableLens('flood')}
        return
      case 'floodSite':suggestion(floodSite(s,u.rainTest,key));return
      case 'group':{
        endFollow()
        const next=u.group===groups[id]?'':groups[id]
        dismiss();u.group=next;update();return
      }
      case 'enableSociety':cmd({kind:'enableSociety'});update();return
      case 'enableResponse':cmd({kind:'response',op:'enable'});update();return
      case 'responseBuild':chooseTool(key==='hospital'?'clinic':'safety',key==='police'?{}:{response:key});return
      case 'equip':motionResult(cmd({kind:'response',op:'equip',id}));return
      case 'drill':{
        const r=cmd({kind:'response',op:'drill',id:fieldNumber('drillSite'),type:key})
        open('responseCall',r.id);return
      }
      case 'enableCycle':cmd({kind:'enableCycle'});update();return
      case 'streetSet':cmd(streetCommand(key,arg,fieldNumber));update();return
      case 'metroTool':chooseTool('rail',{underground:true});return
      case 'tool':chooseTool(key);return
      case 'rotate':{
        if(!u.tool)return
        if(['road','avenue'].includes(u.tool))changeTool('bend',!u.design.bend)
        else if(!catalog[u.tool].linear){
          const t=u.design.turn
          changeTool('turn',t===3?null:t===null?0:t+1)
        }
        return
      }
      case 'mode':u.mode=key;u.loan=0;paintPanel();return
      case 'plan':case 'place':submitSite(op==='plan');return
      case 'renderPlan':u.renderPlan=key;forecastDraft();paintPanel();return
      case 'frontFrame':v.fitSites(frontageCamera(s,u));return
      case 'frontInspect':exhibit(true,'',u.draft[id]);return
      case 'frontFocus':{
        const lot=u.result.items.find(q=>q.spec===u.draft[id]?.spec)?.site
        if(lot)v.fitSites([lot],false,null,null,62)
        return
      }
      case 'draftToggle':{
        const active=u.draft.some(a=>a.include&&!a.extension)
        for(const part of u.draft)if(!part.extension&&!part.existing)part.include=!active
        forecastDraft();update();return
      }
      case 'suggest':suggestion(u.draft[id].spec);return
      case 'blueSubmit':{
        const selection=u.draft.filter(a=>a.include)
        const count=cmd({kind:'blueprint',selection})
        dismiss()
        toast('已提交 '+count+' 项工程，开始分别审议。')
        open('jump')
        return
      }
      case 'bridge':{
        const p=s.projects.find(x=>alive(x)&&x.type==='bridge')
        if(p){open('project',p.id);locate(p.id)}
        else suggestion(layouts[s.map].bridge)
        return
      }
      case 'fund':{
        const p=cmd({kind:'fund',id,mode:u.mode,loan:loanValue()})
        u.refinance=false;u.loan=0
        toast(p.status==='bid'?'已发布招商。':'拨款申请已列入议程。')
        paintPanel(true);hud(s,u);return
      }
      case 'refinance':u.refinance=!u.refinance;u.mode='city';paintPanel(true);return
      case 'terms':{
        cmd({kind:'terms',id,terms:readTerms(fieldNumber)},'经营条款已送审。')
        paintPanel(true);hud(s,u);return
      }
      case 'takeover':motionResult(cmd({kind:'takeover',id}));return
      case 'amend':motionResult(cmd({kind:'amend',id,terms:readTerms(fieldNumber)}));return
      case 'price':{
        const r=cmd({kind:'price',id,price:fieldNumber('newPrice')})
        if(!r.immediate)open('motion',r.motion)
        else{toast('价格已按合同调整。');update()}
        return
      }
      case 'cancel':{
        const p=project(s,id)
        confirmAction('撤回规划','撤回「'+p.name+'」和未决议案，解除保留款。已施工项目不能撤回。','撤回',{kind:'cancel',id},()=>{dismiss();open('projects')},true)
        return
      }
      case 'inquire':{
        const purpose=fieldValue('purpose')
        const result=cmd({kind:'inquire',id})
        toast(result.all?'产权人愿按评估价转让。':'部分产权人拒绝转让，可按制度提请征收。')
        update()
        if($('purpose'))$('purpose').value=purpose
        return
      }
      case 'sales':motionResult(cmd({kind:'sales',id,allow:!project(s,id).housing.sell}));return
      case 'reviewLand':{
        const m=s.motions[id-1]
        confirmAction('复核征收异议',m.land.claims.length+' 户已提交意见。表决顺延三天，核对住户登记时的空房、就学安排与成交凭证。拨款仍须表决。','提请复核',{kind:'reviewLand',id},()=>{
          toast('复核完成，已更新待表决方案。');update()
        })
        return
      }
      case 'acquire':{
        const p=project(s,id)
        confirmAction('确认征收方案','预算 '+exact(acquisitionCost(p,s))+'。影响 '+p.households.length+' 户，产权所有者获得补偿，租户自行另找住所。通过拨款后开始清场。','提请审议',{kind:'acquire',id,purpose:fieldValue('purpose')},motionResult,true)
        return
      }
      case 'shutdown':{
        const p=project(s,id)
        dialog('shutdown','临时停用',closureForm(s,p),yesNo('确定停用','stop:'+p.id,true))
        renderWindow(s,$)
        return
      }
      case 'stop':{
        const {key,at,minutes}=readWindow(s,$)
        cmd({kind:key==='now'?'close':'scheduleClosure',id,at,minutes},key==='now'?'已临时停用。':'已预约 '+stamp(at,true)+' 停用。')
        closeDialog(false);update();return
      }
      case 'cancelClosure':cmd({kind:'cancelClosure',id,plan:+arg},'已撤销停用预约。');update();return
      case 'urgent':motionResult(cmd({kind:'repair',id,urgent:true}));return
      case 'priority':case 'upgrade':case 'repair':motionResult(cmd({kind:op,id}));return
      case 'confer':cmd({kind:'confer',id,party:+arg,position:+extra});update();return
      case 'hearing':cmd({kind:'hearing',id},'听证结束，表决顺延两天。');update();return
      case 'recalcAnnual':paintPanel(true);return
      case 'annualBill':motionResult(cmd({kind:'annual',year:id,lines:readLines(fieldNumber),allocations:readAllocations(fieldNumber)}));return
      case 'policy':motionResult(cmd({kind:'policy',key,value:fieldNumber('policy-'+key)}));return
      case 'reform':
        confirmAction('提出制度改革','将改行'+systems[key].name+'的动议送交议会。若公投通过，将按过渡期生效，你不能单方面否决。','提交议案',{kind:'reform',system:key},motionResult)
        return
      case 'recall':confirmAction('更换行政负责人','将依现行制度启动动议。现有合同继续有效。','提请表决',{kind:'recall'},motionResult);return
      case 'connectAll':
        confirm('启用全部新系统',para('启用街道信号与停车、分设部门、应急联动、本地信贷和居民生活。现有合同与过往记录保留，之后的交通、开支和投票会改变。原存档不覆盖，可另存分支。'),'启用',()=>{
          connectServices(s);closeDialog(false);update();toast('新系统已接入')
        })
        return
      case 'expandCabinet':cmd({kind:'expandCabinet'},'分设十二部门，原有授权不变。');update();return
      case 'present':motionResult(cmd({kind:'present',key}));return
      case 'rank':cmd({kind:'delegate',key:u.tab||'transport',rank:id},'授权已更新。');update();return
      case 'appoint':cmd({kind:'appoint',key:u.tab||'transport',choice:id},'行政人事变更已生效。');update();return
      case 'setCampus':{
        const mode=fieldValue('campusMode')
        const target=project(s,id)
        const text=$('campusMode').selectedOptions[0].textContent
        if((target.nextCampus??target.campus??'all')===mode){toast('已采用该招生方案');return}
        confirmAction('调整招生方案',target.name+'将在下次晨间登记时执行「'+text+'」。学位将重新分配，部分学生可能需要转校或暂停学业。','确定调整',{kind:'campus',id,mode})
        return
      }
      case 'clinicBill':{
        const proposal=projectClinics(s,id)
        confirmAction('提交门诊分配议案','改为'+clinicRules[id]+'。按今天的容量测算，预计 '+n(proposal.gained.length)+' 户获得名额，'+n(proposal.lost.length)+' 户失去名额。通过后从下一次登记开始执行。','提交议会',
          {kind:'policy',key:'clinicRule',value:id},motionResult)
        return
      }
      case 'presentPetition':{
        const r=s.community.cases.find(v=>v.id===id),o=reconsideration(s,r)
        check(o&&!o.reason,o?.reason||'没有可补提的方案。')
        confirmAction('补提居民诉求',o.title+'。你将以规划者名义提请议会审议。表决前仍按现行政策执行。','送交议会',
          {kind:'presentPetition',id},motionResult)
        return
      }
      case 'aid':motionResult(cmd({kind:'aid',id,percent:+arg}));return
      case 'reserve':motionResult(cmd({kind:'reserve',amount:fieldNumber('reserve')}));return
      case 'broker':{
        const q=purchaseTerms()
        check(!q.why,q.why)
        confirmAction('转交区域报价',firm(s,q.id).name+'愿意预付 '+exact(q.value)+' 购买 '+q.amount+' 吨原料，从'+project(s,q.depot).name+'分批装运。运费与仓储费由企业承担。','转交报价',{...q,kind:'broker'},b=>open('order',b.id))
        return
      }
      case 'relet':motionResult(cmd({kind:'relet',id}));return
      case 'relief':motionResult(cmd({kind:'relief',id,method:u.method,amount:fieldNumber('amount')}));return
      case 'review':decisionDialog();return
      case 'inspectDecision':closeDialog(false);open(key,arg);return
      case 'decide':{
        cmd({kind:'decision',id,index:+arg},'已记录终审决定。')
        closeDialog(false)
        if(s.pending.length)decisionDialog()
        update();return
      }
      case 'journey':case 'track':{
        const a=op==='track'?null:person(s,id)
        const r=a?.journeys.find(r=>r.id===+arg)||s.traffic.past.find(r=>r.id===+(arg||key))||s.traffic.lost.find(r=>r.id===+(arg||key))
        if(u.speed)stop()
        open('journey',r?.id||0,'',false,r)
        return
      }
      case 'route':markRoute();return
      case 'lineMap':markLine();return
      case 'trunk':{
        const auto=key==='auto'
        const {plan,result}=trunkDraft(s,u)
        check(auto||result?.keys,result?.error||'请先选站。')
        cmd({kind:'trunk',...(auto?{from:0,to:0}:plan)},auto?'已恢复自动调度。':'已调整直达优先线路。')
        open('traffic','','lines',true)
        return
      }
      default:throw Error('此操作尚不可用')
    }
  }
  function dispatch(code){
    if(loading)return
    driving.after(()=>{if(!loading)handle(code).catch(fail)})
  }
  game.addEventListener('click',e=>{
    const b=e.target.closest('button[data-a]')
    if(b&&!b.disabled){
      if(e.detail&&b.matches(':focus'))b.blur()
      dispatch(b.dataset.a)
    }else if(e.target===shade&&!loading)closeDialog()
  })
  // Text inputs, form controls and hidden tabs can read or save the
  // world directly. Give them the same complete transaction as buttons.
  for(const type of ['input','submit','change'])game.addEventListener(type,driving.flush,true)
  game.addEventListener('submit',e=>{
    e.preventDefault()
    if(e.target.hasAttribute('data-search')){
      u.query=fieldValue('query').trim();u.page=0
      paintPanel(true)
    }
  })
  game.addEventListener('input',e=>{
    const k=e.target.id
    if(k==='reportCursor'&&report){showDay(report,+e.target.value);return}
    if(u.view==='annual'&&(k?.startsWith('line-')||k?.startsWith('office-'))){
      const out=$('programmeCheck'),submit=panel.querySelector('[data-a^="annualBill:"]')
      if(out&&submit){
        try{
          const calculation=lineSummary(s,readLines(fieldNumber))
          out.innerHTML=calculation.html;submit.disabled=updateCeiling(fieldNumber)||!!calculation.warning
        }catch(error){out.innerHTML=hint(error.message,'warn');submit.disabled=true}
      }
      return
    }
    if(['bulkMaterial','fromPort','orderSize'].includes(k)&&u.view==='source'){refreshOffer();return}
    const out=$('pricing')
    if(out&&s&&panel.contains(e.target)){
      const p=project(s,+u.id)
      try{out.innerHTML=pricing(s,p,termsFor(p,p.contract||p.offer,readTerms(fieldNumber)))}
      catch(err){out.innerHTML=hint(err.message,'warn')}
    }
    if(k==='cityName'&&setup)setup.name=e.target.value
    if(k==='siteName')u.siteName=e.target.value
    if(k==='loan'&&Number.isFinite(+e.target.value))u.loan=Math.max(0,Math.round(10000*e.target.value))
    if(k==='query'&&!e.target.value&&u.query){u.query='';u.page=0;paintPanel(true);focusQuery()}
  })
  game.addEventListener('change',e=>{
    const el=e.target,k=el.id,value=el.value
    try{
      if(report&&(k==='reportDuration'||k==='reportVariable')){
        if(k==='reportDuration')report.count=+value
        else report.variable=value
        reportPage('#'+k);return
      }
      if(k==='teach'&&setup){setup.teach=el.checked;return}
      if(k==='import'){
        const file=el.files?.[0];el.value=''
        if(!file)return
        if(s)confirm('导入城市文件',para('检查「'+file.name+'」并载入。'+(settings.autosave?'当前城市会自动保存。':'当前城市未保存的进度将丢失。')),'导入',()=>load('',file),!settings.autosave)
        else load('',file).catch(fail)
        return
      }
      if(!s)return
      if(modal==='shutdown'&&['stopWhen','stopTime','stopDate','stopHour'].includes(k)){
        renderWindow(s,$);return
      }
      if(k?.startsWith('trunk')&&u.view==='trunk'){
        u.entry={from:fieldNumber('trunkFrom'),to:fieldNumber('trunkTo'),
          via:[0,1,2].map(i=>+($('trunkVia'+i)?.value||0)).filter(Boolean),
          out:fieldValue('trunkOut'),back:fieldValue('trunkBack')}
        u.entry=trunkDraft(s,u).plan
        paintPanel();$(k)?.focus({preventScroll:true})
        if(k!=='trunkOut'&&k!=='trunkBack')showLinePreview()
        return
      }
      if(u.view==='paint'&&k.startsWith('paint')){
        if(k.startsWith('paintLot-'))revisePaint('paintToggle',{id:+k.slice(9),enable:el.checked})
        else revisePaint(k,value)
        return
      }
      if(k==='studyType'){u.id=value;u.tab='';u.page=0;focusPage();return}
      if(k==='reliefType'){u.method=value;paintPanel();return}
      if(k==='benefitYear'){u.id=value;u.month=0;u.page=0;paintPanel(true);return}
      if(k==='benefitMonth'){u.month=+value;u.page=0;paintPanel(false);return}
      if(k==='month'){u.month=+value;paintPanel(true);return}
      if(['response','shape','sector','landUse','cap','skin','style','floors'].includes(k)){
        changeTool(k,['response','shape','sector','landUse'].includes(k)?value:+value)
        return
      }
      if(k==='loan'){
        const p=u.view==='site'?u.selectedSite?.q.site:project(s,+u.id)
        if(p){
          const f=fundingPlan(s,p,u.mode,0)
          const amount=clamp(u.loan,0,Math.min(loanCapacity(s),f.publicCost))
          if(amount!==u.loan)toast('贷款已限制在项目公共出资和现有额度内。')
          u.loan=amount
          el.value=String(amount/10000)
          // Keep the current pointer target alive through the ensuing click.
          setTimeout(()=>{if(s&&!modal&&['project','site'].includes(u.view))paintPanel()},170)
        }
        return
      }
      if((k==='draftArea'&&value==='street')||el.dataset.front!==undefined){
        const next=el.dataset.front
        layOut(s,u,next?{...u.fronts.options,[next]:next==='space'?+value:value}:{})
        forecastDraft();paintPanel(!next)
        if(!next||['section','side'].includes(next))v.fitSites(frontageCamera(s,u))
        $(k)?.focus({preventScroll:true})
        return
      }
      if(k==='draftArea'){
        u.fronts=null
        const next=createDraft(s,value)
        u.draft=next;u.draftArea=value
        forecastDraft();paintPanel(true)
        const items=[...u.result.items,...next.filter(a=>a.existing).map(a=>project(s,a.existing))]
        if(value==='start'||!items.length)overview()
        else v.fitSites(items)
        return
      }
      if(el.dataset.limit!==undefined)u.draft[+el.dataset.limit].spec.cap=+value
      else if(el.dataset.industry!==undefined)u.draft[+el.dataset.industry].spec.sector=value
      else if(el.dataset.mode!==undefined)u.draft[+el.dataset.mode].mode=value
      else if(el.dataset.choose!==undefined)u.draft[+el.dataset.choose].include=el.checked
      else return
      forecastDraft();paintPanel()
    }catch(e){fail(e)}
  })
  function isInput(el){return /^(INPUT|SELECT|TEXTAREA|SUMMARY)$/.test(el?.tagName)||el?.isContentEditable}
  document.addEventListener('keydown',e=>{
    if($('reading').open)return
    if(studio){studio.keyboard(e);return}
    if(walk){walk.keyboard(e);return}
    if(e.isComposing||e.keyCode===229||e.defaultPrevented)return
    const key=e.key.toLowerCase()
    if(modal&&key==='tab'){
      const buttons=[...$('dialog').querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href]')]
      const at=buttons.indexOf(document.activeElement)
      if(at===-1||e.shiftKey&&at===0||!e.shiftKey&&at===buttons.length-1){
        e.preventDefault();buttons[e.shiftKey?buttons.length-1:0]?.focus()
      }
      return
    }
    if(key==='escape'){e.preventDefault();dispatch('back');return}
    if(key==='enter'&&!e.isComposing&&e.target.id==='newName'){e.preventDefault();dispatch('renameTo:'+u.id);return}
    if(key==='enter'&&e.target.id==='saveName'){e.preventDefault();dispatch('write');return}
    if(key==='enter'&&e.target.id==='cityName'){e.preventDefault();dispatch('create');return}
    if(!modal&&s&&!u.jump&&!u.photo&&(e.ctrlKey||e.metaKey)&&key==='k'){
      e.preventDefault()
      if(u.view==='register'&&$('query'))$('query').select()
      else dispatch('go:register')
      return
    }
    if(modal||isInput(e.target)||e.altKey)return
    if(e.ctrlKey||e.metaKey){
      if(key==='s'&&s){e.preventDefault();dispatch('save')}
      return
    }
    if(e.repeat)return
    if(key==='?'){dispatch('help');return}
    if(!s)return
    if(u.jump&&key===' '){e.preventDefault();dispatch('abort');return}
    if(key===' '&&e.target.tagName==='BUTTON')return
    const code=({' ':'pause',0:'speed:0.25',1:'speed:1',2:'speed:4',3:'speed:16',4:'speed:64',h:'photo',v:'walk',j:'library',b:'open:blueprint',r:'rotate',
      l:'open:layers','/':'go:register',n:'north',t:'flat',home:'home',f:v.selected?'locate:'+v.selected:'home','+':'zoomIn','=':'zoomIn','-':'zoomOut'})[key]
    if(code){e.preventDefault();dispatch(code)}
  })
  panel.addEventListener('focusin',e=>{
    if(s&&u.speed&&isInput(e.target)){
      driving.flush();stop();hud(s,u);lastPanel=performance.now()
    }
  })
  new ResizeObserver(()=>{if(s&&!u.photo&&!panel.hidden)v.offset(panel.offsetWidth,panel.offsetHeight)}).observe(panel)
  addEventListener('resize',()=>{
    v.resize()
    if(s&&!panel.hidden)v.offset(u.photo?0:panel.offsetWidth,panel.offsetHeight)
    mapUpdate=''
  })
  document.addEventListener('visibilitychange',()=>{
    driving.flush()
    if(!s)return
    if(document.hidden){
      stop();wasRunning=0;update();saveAuto()
    }
    frameAt=performance.now()
  })
  addEventListener('pagehide',()=>{driving.flush();if(s)saveAuto(true)})
  function labels(){
    const el=$('mapTags')
    const routing=routePins.length&&(u.view==='trunk'||u.view==='line'&&busMap(s).byId.has(u.id))
    const boxes=s?pollBoxes():[]
    const studying=u.view==='siting'
    if(!s||!u.labels&&!routing&&!boxes.length&&!studying||u.photo||u.tool||u.jump||u.view==='paint'||u.view==='blueprint'){
      if(el.childNodes.length)el.replaceChildren()
      return
    }
    const nodes=[],used=[]
    const width=panel.hidden||innerWidth<930?innerWidth:innerWidth-panel.offsetWidth
    if(routing)for(let j=0;j<routePins.length;j++){
      const p=project(s,routePins[j]),[x,z,y]=p.access
      const [a,b,d]=v.pointAt(x,z,y+.85)
      if(d>1||d<0||a<13||a>width-13||b<72||b>innerHeight-26)continue
      const marker=j===0?'起':j===routePins.length-1?'终':String(j)
      let top=b-16
      while(used.some(r=>Math.abs(r[0]-a)<26&&Math.abs(r[1]-top)<25))top-=26
      used.push([a,top])
      const style='left:'+Math.round(a)+'px;top:'+Math.round(top)+'px;--stem:'+Math.round(b-top)+'px'
      nodes.push('<span class="linePin '+(Number(marker)?'via':'')+'" aria-hidden="true" style="'+style+'">'+marker+'</span>')
    }
    for(const box of boxes){
      const p=project(s,box.home)
      const [a,b,d]=v.pointAt(p.x,p.z,p.y+Math.max(8,roofHeight(p)+1))
      if(d>1||d<0||a<56||a>width-58||b<114||b>innerHeight-87)continue
      let y=b-5
      while(y>119&&used.some(r=>Math.abs(r[0]-a)<116&&Math.abs(r[1]-y)<35))y-=36
      if(y<114||used.some(r=>Math.abs(r[0]-a)<116&&Math.abs(r[1]-y)<35))continue
      used.push([a,y])
      const pos=`left:${Math.round(a)}px;top:${Math.round(y)}px;--stem:${Math.round(b-y)}px`
      if(u.view==='forum'){
        const desc=h(p.name)+' · '+box.label+' '+n(box.count)+' / '+n(box.total)
        const attr=`style="${pos};--party:${box.color}" title="${desc}" aria-label="${desc}"`
        nodes.push(action('go:project:'+box.home,box.label+' <b>'+box.count+'/'+box.total+'</b>','mapLabel pollTag',attr))
        if(nodes.length>=32)break
      }else if(u.view==='objections'){
        const unit=box.label==='在建'||box.label==='可租'?' 套':' 户'
        const attr=`style="${pos};--party:${box.color}" title="${h(p.name)} · ${box.label} ${n(box.count)}${unit}"`
        nodes.push(action('go:project:'+box.home,h(box.label)+' <b>'+n(box.count)+unit+'</b>','mapLabel pollTag',attr))
        if(nodes.length>=32)break
      }else if(participationView()){
        const desc=h(p.name)+' · '+box.total+' 人受影响，'+box.voices+' 人联署'
        const attr=`style="${pos};--party:${box.color}" title="${desc}" aria-label="${desc}"`
        nodes.push(action('go:voiceHome:'+u.id+':'+box.home,'联署 <b>'+n(box.voices)+'/'+n(box.total)+'</b>','mapLabel pollTag',attr))
        if(nodes.length>=32)break
      }else{
        const high=Math.max(...box.votes),i=box.votes.indexOf(high)
        const leading=box.ballots&&box.votes.lastIndexOf(high)===i?parties[i]:null
        const label=leading?.name||(box.ballots?'并列':'无人投票')
        const attr=`style="${pos};--party:${leading?.color||'#53666a'}" title="${h(p.name)} · ${box.ballots} 人投票"`
        nodes.push(action('go:booth:'+u.id+':'+box.home,h(label)+(high?' <b>'+n(high)+' 票</b>':''),'mapLabel pollTag',attr))
      }
    }
    if(studying)nodes.push(siteLabels(s,u,v,width))
    if(u.labels&&!boxes.length&&!studying)for(const p of s.projects.filter(alive).slice().sort((a,b)=>Number(!!a.points)-Number(!!b.points))){
      if(nodes.length>=38)break
      let x=p.x,z=p.z
      if(p.points){x=(p.x+p.endX)*.5;z=(p.z+p.endZ)*.5}
      const [a,b,d]=v.pointAt(x,z,p.y+(p.points?2:Math.max(8,roofHeight(p)+.51)))
      if(d>1||d<0||a<68||a>width-73||b<94||b>innerHeight-110||used.some(r=>Math.abs(r[0]-a)<119&&Math.abs(r[1]-b)<30))continue
      used.push([a,b])
      nodes.push(action('open:project:'+p.id,h(p.name),'mapLabel',`style="left:${Math.round(a)}px;top:${Math.round(b)}px"`))
    }
    const text=nodes.join('')
    if(text!==mapUpdate||!el.childNodes.length){el.innerHTML=text;mapUpdate=text}
  }
  function halt(e){
    stop();halted=true
    if(s){
      try{hud(s,u)}catch{}
    }
    console.error(e)
    toast('已暂停。请先另存进度，再重新载入。'+e.message,'warning',10000)
  }
  function committed(r){
    const t=performance.now()
    if(r?.finish||r?.alert)complete(r)
    if(u.jump)updateProgress()
    if(!u.jump&&s.seq!==lastNews){
      if(t-lastAlert>9000){
        const notice=s.news.findLast(e=>e.id>lastNews&&e.level>0)
        if(notice){u.notice=notice;lastAlert=t}
      }
      lastNews=s.seq
    }
    if(t-lastDraw>220){hud(s,u);lastDraw=t}
    if(!u.jump&&u.view&&t-lastPanel>1200&&!isInput(document.activeElement)&&!panel.matches(':hover'))paintPanel()
    if(!u.jump&&s.now>autoAt)saveAuto()
  }
  function frame(t){
    if(driving.busy){
      try{if(!lost&&!document.hidden)v.reproject()}catch(e){driving.flush();halt(e)}
      requestAnimationFrame(frame)
      return
    }
    const delta=Math.min(.3,Math.max(0,t-frameAt)*.001)
    frameAt=t
    try{
      if(!studio&&!lost&&!halted&&!document.hidden){
        if(s&&!modal&&checkpoint?.city!==s&&(u.speed||u.jump)){
          driving.begin(s,u,delta)
          if(driving.busy||halted){
            requestAnimationFrame(frame)
            return
          }
        }
        if(s&&u.notice&&lastAlert&&t-lastAlert>8300){u.notice=null;hud(s,u)}
        if(!s||!u.jump){
          const fraction=s&&u.target?clamp(u.target-s.now,0,.999):0
          let point=null
          if(s&&u.follow){
            point=followPosition(s,u.follow,s.now+fraction)
            if(!point){endFollow();hud(s,u);toast('已结束跟拍，这位居民暂时不在本市。')}
            else{v.lockOn(point,u.reframe,delta);u.reframe=false}
          }
          if(walk)walk.tick(t)
          const fresh=v.tick(t,fraction,s?u.speed:0)
          if(u.follow)pointFollower(point)
          if(s&&!walk&&(fresh||!mapUpdate))labels()
        }
      }
    }catch(e){halt(e)}
    requestAnimationFrame(frame)
  }
  await menu()
  v.tick(performance.now())
  const params=new URLSearchParams(location.search)
  if(params.has('studio'))exhibit(false,params.get('studio'))
  else if(Object.hasOwn(regions,params.get('map')))setupForm(true,params.get('map'))
  requestAnimationFrame(frame)
}
