// Exercise the visible model catalogue and its rendered file downloads.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdtemp,readFile,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {types,caption,factories} from '../src/studio/models.mjs'
import {upgrades} from '../src/sim/upgrades.mjs'
import {designs} from '../src/sim/defs.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_EXECUTABLE,args:['--enable-unsafe-swiftshader']})
const dest=await mkdtemp(join(tmpdir(),'qichuan-studio-'))
console.log('Screenshots',dest)
const url=process.env.GAME_ENTRY?pathToFileURL(process.env.GAME_ENTRY).href:new URL('../index.html',import.meta.url).href
const failures=[]
const ctx=await browser.newContext({offline:true,viewport:{width:1330,height:827},reducedMotion:'reduce',acceptDownloads:true})
const page=await ctx.newPage()
page.setDefaultTimeout(13000)
page.on('pageerror',m=>failures.push(m.message.slice(0,420)))
page.on('console',m=>{if(m.type()==='error'||/too many active/i.test(m.text()))failures.push(m.text().slice(0,420))})
page.on('request',r=>{if(/^https?:/.test(r.url()))failures.push(r.url())})
const loc=v=>page.locator(v)
const btn=v=>loc('[data-studio="'+v+'"]')
const call=v=>btn(v).click()
const card=loc('#modelCanvas canvas')
const option=k=>loc('[data-option="'+k+'"]')
const set=(k,v)=>option(k).selectOption(String(v))
const open=async()=>{
  await loc('[data-a=studio]').click()
  await card.waitFor()
  assert(await loc('#game').evaluate(e=>e.inert))
}
const redraw=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
async function shot(name){
  await redraw()
  await page.screenshot({path:join(dest,name+'.png')})
}
async function model(t){
  if(await btn('catalog').isVisible())await call('catalog')
  await call('model:'+t)
  assert.equal(await card.getAttribute('data-model'),t)
  assert.equal(await loc('#modelInfo h2').textContent(),caption(t))
  assert((await loc('#modelInfo p').textContent()).length>4)
  assert(await loc('#studioError').isHidden())
  assert(!await loc('.displayCase').evaluate(e=>e.inert))
}
let checks=0
async function clearControls(){
  await redraw()
  const bad=await page.evaluate(()=>{
    const problem=[]
    const root=document.getElementById('studio')
    const type=document.querySelector('#modelCanvas canvas').dataset.model
    for(const el of root.querySelectorAll('.displayCase button,.displayCase select,.displayCase input,.showHeader button,.showHeader a')){
      const a=el.getBoundingClientRect()
      if(!a.width||!a.height)continue
      const target=document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)
      if(a.x<-.1||a.y<-.1||a.right>innerWidth+.1||a.bottom>innerHeight+.1||!el.contains(target))
        problem.push([type,innerWidth,innerHeight,el.outerHTML.slice(0,70),a.toJSON(),target?.outerHTML.slice(0,100)])
    }
    const box=document.querySelector('#modelCanvas').getBoundingClientRect()
    if(box.width<270||box.height<116)problem.push([type,'canvas',box.toJSON()])
    return problem
  })
  if(bad.length)await shot('overlap')
  assert.deepEqual(bad,[])
  checks++
}
async function photo(id,name){
  const [download]=await Promise.all([page.waitForEvent('download'),call('photo')])
  assert.equal(download.suggestedFilename(),'栖川-'+caption(id)+'.png')
  const bytes=await readFile(await download.path())
  assert.equal(bytes.readUInt32BE(0),0x89504e47)
  assert(bytes.length>26000,'Unexpected PNG size '+bytes.length)
  const size=await card.evaluate(c=>[c.width,c.height])
  assert.deepEqual(size,[bytes.readUInt32BE(16),bytes.readUInt32BE(20)])
  await writeFile(join(dest,name+'.png'),bytes)
}
try{
  await page.goto(url)
  await open()
  assert.deepEqual(await loc('[data-model-key]').evaluateAll(a=>a.map(e=>e.dataset.modelKey)),types)
  const query=loc('#modelSearch')
  await query.fill('不存在的示例')
  assert(await loc('.noModel').isVisible())
  await query.fill('钢铁')
  assert.equal(await loc('[data-model-key]').count(),1)
  await page.keyboard.press('Escape')
  assert.equal(await query.inputValue(),'')
  for(const type of types){
    await model(type)
    await clearControls()
    if(process.env.STUDIO_SHOTS)await shot('sample-'+type)
    if(upgrades[type]){
      await call('upgrade:1')
      assert((await loc('#modelInfo p').textContent()).includes(upgrades[type].name))
    }
    if(type==='shop')await call('vacant:1')
    if(type==='factory')for(const sector of factories){
      await set('sector',sector)
      await set('stock',0);await set('stock',2)
      if(process.env.STUDIO_SHOTS)await shot('factory-'+sector)
    }
    if(designs[type])for(let i=0;i<designs[type].length;i++){
      await set('style',i)
      await set('skin',i+2)
      if(process.env.STUDIO_SHOTS)await shot(type+'-'+i)
    }
    if(type==='office'){
      await set('style',1);await set('floors',24);await set('skin',5)
      await call('light:night')
      await clearControls()
      await shot('office-night')
      await call('light:day')
    }
    if(['park','basin','office'].includes(type))for(let i=1;i<=4;i++){
      await set('construction',i)
      assert.equal(await option('construction').inputValue(),String(i))
    }
    if(type==='car')for(let j=0;j<6;j++)await set('skin',j)
    if(type==='freight')for(let j=1;j<=3;j++)await set('load',j)
    if(type==='road'||type==='avenue'){
      await call('priority:1');await call('view:top')
      assert.equal(await btn('priority:1').getAttribute('aria-pressed'),'true')
      await call('zoom');await call('out')
    }
    if(type==='hall'){
      await shot('hall')
      await loc('[data-time]').fill('1324')
      assert.equal(await loc('#dialDisplay').textContent(),'22:04')
      await call('light:sunset');await call('view:front')
      await photo('hall','clock')
      await call('rotate');await call('reset');await call('light:day')
    }
  }
  console.log('All',types.length,'models,',factories.length,'industries and PNG export OK')
  await page.keyboard.press('ArrowRight')
  assert.equal(await card.getAttribute('data-model'),'hall')
  for(const [width,height] of [[1470,956],[1024,704],[941,600],[820,520],[801,375],[800,369],[630,384],[571,805],[570,580],[390,844],[360,800],[320,640],[320,416]]){
    await page.setViewportSize({width,height})
    for(const type of ['basin','office','avenue','freight']){
      await model(type)
      if(type==='office')await set('style',1)
      await clearControls()
      if(width===390&&['office','basin'].includes(type))await shot(type+'-mobile')
    }
    if(width<=800){
      await call('catalog')
      assert(await loc('.displayCase').evaluate(e=>e.inert))
      await page.keyboard.press('Escape')
      assert(await btn('catalog').evaluate(el=>el===document.activeElement))
      await call('catalog')
      await call('dismiss')
      assert(!await loc('.displayCase').evaluate(e=>e.inert))
    }
  }
  await call('catalog')
  await page.setViewportSize({width:1024,height:720})
  await model('hall')
  await page.keyboard.press('Escape')
  assert(await loc('#studio').isHidden())
  assert(!await loc('#game').evaluate(e=>e.inert))
  const times=+process.env.REOPENS||18
  for(let j=0;j<times;j++){
    await open()
    await model(j%2?'train':'power')
    await call('exit')
  }
  await page.goto(url+'?studio=basin')
  await card.waitFor()
  assert.equal(await card.getAttribute('data-model'),'basin')
  await photo('basin','basin-auto')
  await call('exit')
  assert.deepEqual(failures,[])
  console.log('Controls clear',checks,'times, re-opened',times,'times, deep link OK')
}finally{
  if(failures.length)console.error(failures)
  await browser.close()
}
