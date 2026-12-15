import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdtemp,readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {editions} from '../src/sim/editions.mjs'
import {decode} from '../src/sim/archive.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_EXECUTABLE,args:['--enable-unsafe-swiftshader']})
const dir=await mkdtemp(join(tmpdir(),'qichuan-library-'))
console.log('Screenshots',dir)
const url=process.env.PLAY_ENTRY?pathToFileURL(process.env.PLAY_ENTRY).href:new URL('../index.html',import.meta.url).href
let page
const failures=[]
const a=k=>page.locator('[data-a="'+k+'"]:visible').first()
const click=k=>a(k).click()
const lib=k=>page.locator('#library [data-lib="'+k+'"]')
const pick=k=>lib(k).click()
const text=()=>page.locator('#panel').innerText()
const step=async(w=1280,h=800)=>{
  if(page)await page.context().close()
  page=await browser.newPage({viewport:{width:w,height:h},offline:true,reducedMotion:'reduce',acceptDownloads:true})
  page.on('pageerror',error=>failures.push(error.message))
  page.on('console',m=>{if(m.type()==='error')failures.push(m.text().slice(0,300))})
  page.on('request',r=>{if(/^https?:/.test(r.url()))failures.push(r.url())})
  page.setDefaultTimeout(12000)
  await page.goto(url)
  await a('new').waitFor()
}
async function shot(name){
  await page.mouse.move(3,3)
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  await page.screenshot({path:join(dir,name+'.png')})
  const bad=await page.evaluate(()=>[...document.querySelectorAll('.libTop,.libBody,.libGrid,.libChoose,.libMeta,.libCount,.libBar,#panel .scroll,#dock,#choices')].filter(el=>el.offsetWidth&&el.scrollWidth>el.clientWidth+2).map(el=>[el.className,el.id,el.scrollWidth,el.clientWidth]))
  assert.deepEqual(bad,[],name)
  assert.doesNotMatch(await page.locator('body').innerText(),/NaN|undefined|未能启动|模型预览暂不可用|\[object Object\]/)
  assert.deepEqual(failures,[])
  console.log('✓',name)
}
async function archive(){
  if(!await a('save').count())await click('pauseMenu')
  await click('save')
  const [download]=await Promise.all([page.waitForEvent('download'),click('export')])
  const {s}=decode(await readFile(await download.path(),'utf8'))
  await click('dialogClose')
  return s
}
async function library(){
  await step()
  await shot('menu')
  await click('library')
  await shot('library')
  assert.equal(await page.locator('.libTile').count(),300)
  assert(await page.locator('.libTile').first().evaluate(el=>el.offsetHeight>130&&el.offsetHeight>=el.scrollHeight-2))
  assert.equal(await page.locator('.libTile img').evaluateAll(async imgs=>{
    for(const img of imgs)img.loading='eager'
    await Promise.all(imgs.map(img=>img.decode()))
    return new Set(imgs.filter(img=>img.naturalWidth===360&&img.naturalHeight===252).map(img=>img.src)).size
  }),300)
  for(let i=0;i<5;i++){
    await pick('theme:'+i)
    assert.equal(await page.locator('.libTile').count(),60)
    await page.selectOption('#libFamily','2')
    assert.equal(await page.locator('.libTile').count(),8)
    await page.selectOption('#libFamily','-1')
    await page.selectOption('#libUse','5')
    assert.equal(await page.locator('.libTile').count(),5)
    await pick('item:'+(i*60+57))
    await pick('rotate');await pick('iso');await pick('sunset')
    await shot('theme-'+i)
    await page.selectOption('#libUse','0')
  }
  await pick('theme:-1')
  await page.fill('.libFilters input','九层琉璃塔')
  await pick('bookmark');await pick('saved');await pick('night')
  await shot('favorite')
  await page.keyboard.press('Escape')
  await click('library');await pick('saved')
  assert.equal(await page.locator('.libTile').count(),1)
  await pick('apply');await click('create')
  await page.mouse.move(542,344)
  await shot('monument-tool')
  await page.mouse.click(542,344)
  await a('place').waitFor()
  assert.match(await text(),/免费摆放/)
  await click('place')
  await shot('monument-built')
  await click('beauty:1')
  assert.equal(await page.locator('.libTile').count(),25)
  await pick('item:112');await pick('apply')
  assert.match(await text(),/铜顶钟塔/)
  await click('undoPaint')
  await click('removeScenery:1');await click('yes')
  const s=await archive()
  assert.equal(s.projects[0].status,'removed')
  assert.equal(s.projects[0].edition,51)
}
async function oldCity(){
  await step();await click('cases');await click('beginCase:city')
  await page.locator('#tools [data-a=library]:visible').waitFor()
  await page.keyboard.press('j');await pick('street')
  await page.selectOption('#paintRoad','3')
  await page.selectOption('#paintTheme','2')
  await shot('street-preview')
  const checks=page.locator('.paintLine input:checked')
  const total=await checks.count()
  assert(total>=4)
  const id=(await checks.first().getAttribute('id')).slice(9)
  await page.locator('#paintLot-'+id).click()
  assert.equal(await page.locator('#paintLot-'+id).isChecked(),false)
  await click('paintVary')
  assert.equal(await checks.count(),total-1)
  const variant=page.locator('.paintLine select').first()
  if(await variant.count())await variant.selectOption({index:1})
  await click('paintBefore');await shot('street-before')
  await click('paintBefore')
  await shot('street-after')
  await click('paintApply')
  const s=await archive()
  assert.equal(s.lastPaint.length,total-1)
  assert(!s.lastPaint.find(r=>r.id===+id))
  assert(s.lastPaint.every(r=>editions[r.to-1].theme===2))
  await click('library');await pick('undo')
  assert.equal((await archive()).lastPaint,undefined)
  await click('open:projects')
  if(!await a('go:project:3').count())await click('page:1')
  await click('go:project:3')
  await click('paintStreet:3')
  await page.selectOption('#paintSide','1')
  await shot('street-side')
  await click('dismiss')
  await click('open:projects')
  if(!await a('go:project:'+id).count())await click('page:1')
  await click('go:project:'+id)
  await click('lockLook:'+id);await click('beauty:'+id)
  await shot('new-look')
  await pick('apply')
  await shot('repaint')
  const p=(await archive()).projects[+id-1]
  assert(p.keepFacade&&p.edition)
  await click('library');await pick('street');await page.selectOption('#paintRoad','3')
  assert.equal(await page.locator('#paintLot-'+id).isChecked(),false)
  await click('dismiss')
}
async function tour(){
  await step()
  await click('library');await pick('tour')
  await a('open:case').waitFor()
  await shot('tour')
  await click('open:case')
  await shot('tour-index')
  for(const i of [0,1,2,3,4]){
    if(i)await click('open:case')
    await click('tourLook:'+i);await shot('tour-'+i)
  }
  const s=await archive()
  assert.equal(s.population,415)
  assert.equal(new Set(s.lastPaint.map(r=>editions[r.to-1].theme)).size,5)
  await click('library');await pick('undo')
  const origin=await archive()
  assert.equal(origin.projects.filter(p=>p.edition).length,0)
}
async function refits(){
  await step()
  await click('cases');await click('beginCase:city')
  await a('open:projects').waitFor()
  for(const [id,choice,floors] of [[26,50,13],[25,102,9],[45,277,3]]){
    await click('open:projects')
    if(!await a('go:project:'+id).count())await click('page:1')
    await click('go:project:'+id);await click('beauty:'+id)
    await pick('item:'+choice)
    const title=await page.locator('.libData').innerText()
    assert(title.includes(floors+' 层')&&title.includes('按原楼层调整'),title)
    assert.equal(await page.locator('.libAlert:visible').count(),0)
    await shot('refit-'+id);await pick('apply')
    const p=(await archive()).projects[id-1]
    assert.equal(p.edition,choice);assert.equal(p.floors,floors)
    await click('dismiss')
  }
}
async function placement(){
  await step();await click('new');await click('create');await click('group:0');await click('tool:road')
  await page.mouse.click(452,265);await page.mouse.click(671,305);await click('place');await click('dismiss')
  await click('library');await pick('theme:3');await pick('item:222');await pick('apply')
  await page.mouse.click(549,342)
  await a('plan').waitFor()
  assert.match(await text(),/40 套/)
  await shot('site');await click('plan')
  const s=await archive()
  assert.equal(s.projects[1].edition,222);assert.equal(s.projects[1].floors,8)
}
async function mobile(){
  await step(390,844);await click('library');await pick('theme:4')
  await shot('phone')
  await pick('item:292');await shot('phone-tower')
  await page.setViewportSize({width:844,height:390})
  await shot('landscape')
  await page.setViewportSize({width:1024,height:700})
  await shot('tablet')
}
try{
  for(const [name,f] of Object.entries({library,oldCity,tour,refits,placement,mobile})){
    if(!process.env.PART||process.env.PART===name)await f()
  }
  assert.deepEqual(failures,[])
}catch(e){
  console.error('Failures',failures,(await page.locator('body').innerText()).slice(-500))
  await page.screenshot({path:join(dir,'failure.png')})
  throw e
}finally{await browser.close()}
