// Offline WebGL plates. The game embeds WebP and opens without a server.
import {createRequire} from 'node:module'
import {mkdtempSync,writeFileSync,rmSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {bundle} from './bundle.mjs'
import {editions,refits} from '../src/sim/editions.mjs'

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const work=mkdtempSync(join(tmpdir(),'qichuan-plates-')),file=join(work,'stage.html')
const dest=process.env.PLATES||'previews/collections/thumbs'
mkdirSync(dest,{recursive:true})
const only=process.argv.slice(2).map(Number)
const html='<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;overflow:hidden}main{width:100vw;height:100vh}</style></head><body><main></main><div id="notice" hidden></div><script type="module">/* CONTENT */</script></body></html>'
bundle(html,['studio/stage.mjs','sim/editions.mjs'],`
const stage=mod_studio_stage.modelStage(THREE,OrbitControls,document.querySelector('main'),()=>{throw Error('WebGL lost')},true)
window.snap=({id,floors})=>{
  const A=mod_sim_editions,e=A.fitted(id,floors)
  const m=stage.install({...A.scheme(e),sector:'',vacant:false,upgrade:false})
  if(!m.triangles)throw Error('No triangles in '+id)
  return stage.poster(360,252)
}`,file)
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_EXECUTABLE,args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({offline:true,viewport:{width:600,height:420}})
const thumbs=[],adjusted={},seen=new Set()
page.on('pageerror',e=>console.error(e))
page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
try{
  for(const e of [...editions,...refits]){
    if(only.length&&!only.includes(e.id))continue
    if(!seen.size||seen.size%60===0){
      await page.goto(pathToFileURL(file).href+'?i='+e.id)
      await page.waitForFunction(()=>!!window.snap)
    }
    const data=await page.evaluate(i=>window.snap(i),e)
    if(data.length<2000||seen.has(data)||!data.startsWith('data:image/webp;base64,'))throw Error('Invalid or duplicate thumbnail '+e.id)
    seen.add(data)
    if(e.adapted){adjusted[e.id+'-'+e.floors]=data;continue}
    thumbs.push(data)
    writeFileSync(join(dest,String(e.id).padStart(3,'0')+'.webp'),Buffer.from(data.split(',')[1],'base64'))
    if(e.id%20===0||only.length)console.log(e.id,e.name,data.length)
  }
  if(!only.length&&thumbs.length===editions.length&&Object.keys(adjusted).length===refits.length){
    writeFileSync('src/baked/plates.mjs','// Built with tools/thumbnails.mjs\nexport const thumbs='+JSON.stringify(thumbs)+'\nexport const adjusted='+JSON.stringify(adjusted)+'\n')
    console.log(thumbs.length,'catalogue views,',refits.length,'refits')
  }
}finally{
  await browser.close()
  rmSync(work,{recursive:true,force:true})
}
