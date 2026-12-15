// Photograph the shipped game without changing its scene, lights or meshes.
import {createRequire} from 'node:module'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {sample} from '../tools/assetSets.mjs'
import {encode} from '../src/sim/archive.mjs'
import {frontage} from '../src/sim/land.mjs'

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const s=sample('civic')
const folder=process.argv[2]
assert(folder,'请提供截图目录')
await mkdir(folder,{recursive:true})
const url=pathToFileURL(resolve(process.env.PLAY_ENTRY||'index.html')).href
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_EXECUTABLE,args:['--enable-unsafe-swiftshader']})
try{
  const errors=[]
  for(const p of s.projects.filter(p=>p.response)){
    const [fx,fz]=frontage(p.turn)
    const views=[['front',41,19,23,7],['side',31,-38,18,7],['above',-42,22,45,7]]
    for(const [label,f,h,v,t] of views.slice(0,Number(process.env.VIEWS)||3)){
      const camera={target:[p.x,p.y+t,p.z],eye:[p.x+fx*f+fz*h,p.y+v,p.z+fz*f-fx*h]}
      const ctx=await browser.newContext({viewport:{width:1440,height:900},offline:true,reducedMotion:'reduce'})
      const page=await ctx.newPage()
      page.on('pageerror',e=>errors.push(e.message))
      await page.goto(url)
      await page.locator('[data-a="files"]:visible').first().click()
      await page.locator('#import').setInputFiles({name:'city.qichuan.json',mimeType:'application/json',buffer:Buffer.from(encode(s,camera))})
      await page.locator('#top:visible').waitFor()
      await page.keyboard.press('h')
      await page.locator('#toast').waitFor({state:'hidden'})
      const path=resolve(folder,p.response+'-'+label+'.png')
      await page.screenshot({path})
      console.log(path)
      await ctx.close()
    }
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
