// PLAY_CITY=/tmp/test-city-start.qichuan.json.gz node tests/metro-browser.mjs /tmp/metro-shots
// PLAY_ENTRY overrides index.html. PLAY_SKIP_ADVANCE=1 tests the unchanged
// 07:00 city. PLAY_POPULATION overrides the expected count for smoke tests.
// Only the offline game opens the archive. Node checks what a player can see.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdir,mkdtemp,stat} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {isAbsolute,join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const city=process.env.PLAY_CITY
assert(city&&isAbsolute(city),'PLAY_CITY must be the absolute path to a city archive')
const expected=Number(process.env.PLAY_POPULATION||300000)
assert(Number.isInteger(expected)&&expected>0&&expected<=300000)
const skip=process.env.PLAY_SKIP_ADVANCE==='1',date=process.env.PLAY_DATE||'2028-01-01'
const entry=process.env.PLAY_ENTRY?pathToFileURL(process.env.PLAY_ENTRY).href:new URL('../index.html',import.meta.url).href
const dir=process.argv[2]?resolve(process.argv[2]):await mkdtemp(join(tmpdir(),'metro-browser-'))
await mkdir(dir,{recursive:true})
const report=(stage,data={})=>console.log(JSON.stringify({stage,...data}))
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_EXECUTABLE,args:['--enable-unsafe-swiftshader']})
let page,fail
const failure=new Promise((_,reject)=>{fail=message=>reject(new Error(message))})
const button=action=>page.locator('[data-a="'+action+'"]:visible').first()
const click=action=>button(action).click()
async function openMenu(context){
  page=await context.newPage()
  page.on('pageerror',e=>fail(e.message))
  page.on('console',m=>{if(m.type()==='error')fail(m.text().slice(0,500))})
  page.on('request',r=>{if(/^https?:/.test(r.url()))fail('External request '+r.url())})
  page.on('crash',()=>fail('The game page crashed'))
  await page.goto(entry)
  await button('new').waitFor()
  await click('files')
  await page.locator('#dialog [data-a="import"]').waitFor()
}
async function status(hour){
  await page.locator('#time .clock:visible, #formError:visible, #toast.warning:visible').first().waitFor()
  const issue=page.locator('#formError:visible, #toast.warning:visible').first()
  if(await issue.count())throw new Error(await issue.innerText())
  const state=await page.evaluate(()=>{
    const label=selector=>document.querySelector(selector).textContent.trim()
    return {
      name:label('#top .cityBtn strong'),
      population:Number(label('#top [data-a="open:population"] strong').replaceAll(',','')),
      date:label('#time .clock strong'),time:label('#time .clock small').slice(0,5)
    }
  })
  assert(state.name.length)
  assert.equal(state.date,date.replaceAll('-','.'))
  assert.equal(state.time,hour)
  assert.equal(state.population,expected)
  return state
}
async function shot(label){
  const path=join(dir,label+'.png')
  const screen=await page.locator('body').innerText()
  assert.doesNotMatch(screen,/NaN|\[object Object\]|undefined|未能启动|已暂停。请先另存|此操作尚不可用/)
  await page.screenshot({path})
  assert((await stat(path)).size>30000,'Unexpectedly small screenshot '+path)
  return path
}
// Count animation-frame intervals, including stalls. This is browser timing,
// not a measurement of the player's physical GPU or number of scene draws.
async function measure(){
  await page.evaluate(()=>{
    const x=window.metroTiming={start:performance.now(),frames:[],tasks:[]}
    function frame(t){
      if(x.last!==undefined)x.frames.push(t-x.last)
      x.last=t
      x.tick=requestAnimationFrame(frame)
    }
    x.tick=requestAnimationFrame(frame)
    x.observer=new PerformanceObserver(events=>{
      for(const e of events.getEntries())x.tasks.push(e.duration)
    })
    x.observer.observe({type:'longtask'})
  })
}
async function finish(){
  return page.evaluate(async()=>{
    await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))
    const x=window.metroTiming
    cancelAnimationFrame(x.tick)
    x.observer.disconnect()
    const ms=Math.round(performance.now()-x.start)
    const sorted=x.frames.sort((a,b)=>a-b)
    const percentile=p=>Math.round((sorted[Math.ceil(sorted.length*p)-1]||0)*10)/10
    return {ms,intervals:sorted.length,medianMs:percentile(.5),p95Ms:percentile(.95),worstMs:percentile(1),
      longTasks:x.tasks.length,longestTaskMs:Math.round(x.tasks.reduce((m,t)=>Math.max(m,t),0))}
  })
}
async function drag(){
  const patch=()=>page.screenshot({clip:{x:460,y:280,width:360,height:200}})
  await page.mouse.move(510,350)
  assert(await page.evaluate(()=>document.elementFromPoint(510,350)?.matches('canvas[data-role="map"]')))
  const before=await patch()
  await measure()
  await page.mouse.down()
  await page.mouse.move(790,455,{steps:36})
  await page.mouse.up()
  const timing=await finish()
  assert(timing.intervals>0)
  assert(!before.equals(await patch()),'Map view did not change after dragging')
  report('drag',timing)
}
async function advance(){
  await click('open:jump')
  await page.fill('#date',date)
  await page.fill('#hour','08:00')
  await measure()
  await click('skip')
  await page.locator('#jump').waitFor({state:'hidden'})
  for(let i=0;i<10&&await button('resumeJump').count();i++){
    await click('resumeJump')
    await page.locator('#jump').waitFor({state:'hidden'})
  }
  const after=await status('08:00')
  report('advance',{...after,...await finish()})
  return after
}
async function run(){
  const context=await browser.newContext({offline:true,viewport:{width:1280,height:800},reducedMotion:'reduce'})
  context.setDefaultTimeout(300000)
  report('start',{entry,expected,skip,dir,bytes:(await stat(city)).size,chromium:browser.version()})
  await openMenu(context)
  await measure()
  await page.locator('#import').setInputFiles(city)
  const initial=await status('07:00')
  report('import',{...initial,...await finish(),screenshot:await shot('01-import')})
  if(process.env.PLAY_CLOSE){
    // Coordinates are on the first line of waterfront flats in metroScale.
    await page.mouse.click(594,223)
    await page.locator('#panel[data-view="project"]').waitFor({timeout:10000})
    await page.locator('#panel [data-a^="locate:"]:visible').first().click({timeout:10000})
    await page.waitForTimeout(880)
    report('close',{screenshot:await shot('04-close')})
    if(await button('dismiss').count())await click('dismiss')
  }
  await drag()
  const target=skip?await status('07:00'):await advance()
  assert.equal(target.name,initial.name)
  const label='澄浦市政存档 '+target.time
  await click('save')
  await page.fill('#saveName',label)
  await measure()
  await click('write')
  await page.waitForFunction(()=>document.querySelector('#shade').hidden||document.querySelector('#formError')?.offsetWidth)
  assert(await page.locator('#shade').isHidden(),'Local save failed')
  report('save',{...target,...await finish()})

  // A new document in the same isolated browser profile must find the
  // persisted branch without keeping the import tab or its live city around.
  await page.close()
  await openMenu(context)
  const row=page.locator('.saveRow').filter({hasText:label})
  await row.waitFor()
  const branch=await row.innerText()
  assert(branch.includes(target.name)&&branch.includes(expected.toLocaleString('zh-CN')))
  report('branch',{branch,screenshot:await shot('02-saved')})
  await measure()
  await row.locator('.line').first().click()
  const restored=await status(target.time)
  assert.deepEqual(restored,target)
  report('reload',{...restored,...await finish(),screenshot:await shot('03-reopened')})
  report('passed',{...restored,advanced:!skip})
}
try{
  await Promise.race([run(),failure])
}catch(e){
  const message=await page?.locator('body').innerText({timeout:2000}).catch(()=>'')
  report('failed',{error:e.message,screen:message?.slice(-800)})
  throw e
}finally{
  await browser.close()
}
