import {forumCard,paintForumCard} from '../src/models/forumCards.mjs'
// Render the same enamel artwork as in WebGL. Positions and UVs remain
// relative to the parent mesh so users can move a shop without leaving its
// lettering behind. No font data or references to a local URL are shipped.
import {createHash} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {paintPlate,inscribed} from '../src/models/plaques.mjs'
import {coachBoard,displayCoach} from '../src/models/departureBoard.mjs'
import {dockDisplay,paintDock} from '../src/models/loadingDock.mjs'

const path=new URL('../src/baked/nameplates.json',import.meta.url)
const cache=existsSync(path)?JSON.parse(readFileSync(path,'utf8')):{}
const keep={}
let browser,page
const pad=6
const paint=[paintPlate,displayCoach,paintDock,paintForumCard].map(f=>f.toString()).join('\n')
async function raster(tiles,w,h){
  const key=createHash('sha256').update(paint).update(JSON.stringify([tiles,w,h])).digest('hex')
  let png=cache[key]
  if(!png){
    if(!browser){
      const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
      browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_EXECUTABLE||undefined})
      const context=await browser.newContext({offline:true})
      page=await context.newPage()
      await page.addScriptTag({content:paint})
    }
    png=await page.evaluate(({tiles,w,h})=>{
      const canvas=document.createElement('canvas')
      canvas.width=w;canvas.height=h
      const ctx=canvas.getContext('2d',{alpha:false})
      ctx.fillStyle='#194448';ctx.fillRect(0,0,w,h)
      for(const t of tiles){
        ctx.save();ctx.translate(t.x,t.y)
        if(t.role==='forum')paintForumCard(ctx,t.data,t.w,t.h)
        else if(t.role==='loading')paintDock(ctx,t.data,t.w,t.h)
        else if(t.role==='departures')displayCoach(ctx,t.data,t.w,t.h)
        else paintPlate(ctx,t,t.w,t.h)
        ctx.restore()
      }
      return canvas.toDataURL().split(',')[1]
    },{tiles,w,h})
  }
  keep[key]=png
  return Buffer.from(png,'base64')
}
export async function closePress(complete){
  if(browser)await browser.close()
  browser=page=null
  if(complete&&JSON.stringify(cache)!==JSON.stringify(keep))writeFileSync(path,JSON.stringify(keep)+'\n')
}
function plateMesh(plates,w,h,title){
  const p=[],n=[],uv=[],i=[]
  for(const {plate:a,tile:t} of plates){
    const offset=p.length/3,c=Math.cos(a.heading),s=Math.sin(a.heading)
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      const dx=(u-.5)*a.w
      p.push(a.x+c*dx,a.y+(v-.5)*a.h,a.z-s*dx)
      n.push(s,0,c)
      uv.push((t.x+u*t.w)/w,(t.y+(1-v)*t.h)/h)
    }
    i.push(offset,offset+1,offset+2,offset,offset+2,offset+3)
  }
  return {name:'标识 · '+title,p:new Float32Array(p),n:new Float32Array(n),uv:new Float32Array(uv),
    c:new Uint8Array(p.length/3*4).fill(255),i:new Uint16Array(i)}
}
const dimension=n=>2**Math.ceil(Math.log2(n))
export async function castSigns(entries,s){
  const jobs=[],tiles=new Map()
  for(const e of entries){
    if(!e.g.plates)continue
    for(let i=0;i<e.poses.length;i++){
      const shapes=e.g.plates.filter(g=>g.role!=='shop'||e.names?.[i])
      if(!shapes.length)continue
      const stamps=inscribed([{...e,names:[e.names?.[i]],poses:[e.poses[i]],ids:[e.ids?.[i]]}])
      assert.equal(stamps.length,shapes.length)
      const plates=stamps.map(({title,role,compass,project},j)=>{
        const data=role==='forum'?forumCard(s,project,title):role==='departures'?coachBoard(s,project):role==='loading'?dockDisplay(s,project,title):null
        const key=JSON.stringify([title,role,compass,data])
        const plate=shapes[j],aspect=plate.w/plate.h
        const w=role==='forum'?352:role==='bus'?160:role==='departures'?400:role==='shop'?560:460
        if(!tiles.has(key))tiles.set(key,{w,h:Math.round(w/aspect),title,role,compass,data})
        return {plate,tile:tiles.get(key)}
      })
      jobs.push({e,i,plates})
    }
  }
  if(!jobs.length)return
  const bits=Array.from(tiles.values()).sort((a,b)=>b.h-a.h||b.w-a.w)
  const area=bits.reduce((v,b)=>v+(b.w+2*pad)*(b.h+2*pad),0)
  const w=dimension(Math.max(Math.min(4096,Math.sqrt(area)),...bits.map(t=>t.w+pad*2)))
  let x=pad,y=pad,tall=0
  for(const t of bits){
    if(x+t.w+pad>w){x=pad;y+=tall+pad*2;tall=0}
    t.x=x;t.y=y;tall=Math.max(tall,t.h)
    x+=t.w+pad*2
  }
  const h=dimension(y+tall+pad)
  assert(h<=4096,'Add a new atlas page for this city')
  const map=await raster(bits,w,h),models=new Map()
  for(const {e,i,plates} of jobs){
    if(!models.has(e))models.set(e,[])
    models.get(e)[i]=plateMesh(plates,w,h,e.names?.[i]||e.g.name)
  }
  return {map,models,count:jobs.reduce((v,j)=>v+j.plates.length,0),tiles:tiles.size,w,h}
}
