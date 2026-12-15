// Optional browser checks. Run with local Playwright, or point PLAYWRIGHT_MODULE at it.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdtemp,stat} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const folder=await mkdtemp(join(tmpdir(),'qichuan-views-'))
const browser=await chromium.launch({executablePath:process.env.CHROME_EXECUTABLE,headless:true,args:['--enable-unsafe-swiftshader']})
try{
  const ctx=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true,offline:true})
  const page=await ctx.newPage(),failures=[]
  page.on('pageerror',err=>failures.push(err.message))
  page.on('console',msg=>{if(msg.type()==='error')failures.push(msg.text().slice(0,200))})
  page.on('request',r=>{if(/^https?:/.test(r.url()))failures.push(r.url())})
  const ready=async()=>page.locator('#notice').waitFor({state:'hidden',timeout:15000})
  async function shot(name){
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
    await page.screenshot({path:join(folder,name+'.png')})
  }
  await page.goto(new URL('../gallery.html',import.meta.url).href)
  await ready()
  const buttons=page.locator('#views button')
  assert.equal(await buttons.count(),8)
  // Include the animated flyover and a trip back across the river.
  for(const idx of [7,8]){
    await buttons.nth(idx-1).click()
    await page.waitForTimeout(1000)
    assert.equal(await buttons.nth(idx-1).getAttribute('aria-pressed'),'true')
    await shot('view-'+idx)
  }
  await page.emulateMedia({reducedMotion:'reduce'})
  for(let i=1;i<=8;i++){
    await page.keyboard.press(String(i))
    assert.equal(await buttons.nth(i-1).getAttribute('aria-pressed'),'true')
    await shot('key-'+i)
  }
  await page.click('#layerToggle')
  const inputs=page.locator('#layers input')
  assert.equal(await inputs.count(),7)
  for(let i=0;i<7;i++)await inputs.nth(i).click()
  await page.click('#showAll')
  assert.equal(await page.locator('#layers input:checked').count(),7)
  await page.keyboard.press('Escape')
  await page.click('#info')
  await page.locator('body > canvas').click({position:{x:350,y:250}})
  assert(await page.locator('#help').isHidden())
  for(const b of ['near','far','light'])await page.click('#'+b)
  await page.keyboard.press('7')
  await shot('factory-evening')
  const [download]=await Promise.all([page.waitForEvent('download'),page.click('#capture')])
  assert(download.suggestedFilename().includes('轻工厂'))
  assert((await stat(await download.path())).size>50000)
  await page.click('#light')
  await page.mouse.move(500,400);await page.mouse.down();await page.mouse.move(620,420,{steps:4});await page.mouse.up()
  await page.mouse.dblclick(630,450)
  await page.click('#home')
  await page.click('#atlas')
  await ready()
  for(const id of ['delta','fjord','bay']){
    await page.click('[data-key="'+id+'"]')
    await ready()
    assert.equal(await page.locator('#choices [aria-pressed=true]').getAttribute('data-key'),id)
    await shot(id)
  }
  await page.click('#choose')
  assert(await page.isDisabled('#choose'))
  await page.reload();await ready();await page.click('#atlas');await ready()
  assert.equal(await page.locator('#choices [aria-pressed=true]').getAttribute('data-key'),'bay')
  await page.click('#atlas');await ready()
  for(const width of [1060,881,790,390,364,320]){
    await page.setViewportSize({width,height:844})
    for(const id of [7,8]){
      await buttons.nth(id-1).click()
      await shot(width+'-'+id)
    }
    const nav=await page.locator('#views').boundingBox(),zoom=await page.locator('.zoom').boundingBox()
    const brand=await page.locator('.brand').boundingBox(),toolbar=await page.locator('.toolbar').boundingBox()
    assert(brand.x+brand.width<=toolbar.x,'brand overlaps toolbar at '+width)
    assert(nav.x>=0&&nav.x+nav.width<=width)
    assert(nav.x+nav.width<=zoom.x||zoom.y+zoom.height<=nav.y,'navigation overlaps zoom at '+width)
  }
  await page.keyboard.press('h');assert(await page.locator('#views').isHidden())
  await page.keyboard.press('h');assert(await page.locator('#views').isVisible())
  await page.setViewportSize({width:1280,height:800})
  await page.click('#atlas');await ready()
  await page.click('#continueSetup')
  await page.waitForSelector('[data-a="map:bay"][aria-pressed=true]')
  assert.equal(await page.locator('#cityName').inputValue(),'青岬')
  await page.goto(new URL('../gallery.html',import.meta.url).href);await ready()
  await page.click('#toGame')
  await page.waitForSelector('[data-a="new"]')
  assert.deepEqual(failures,[])
  console.log('Passed offline preview: cameras, navigation, lighting, layers, PNG, terrain selection and reload.')
}finally{
  console.log('Screenshots:',folder)
  await browser.close()
}
