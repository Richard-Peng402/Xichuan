// Regenerate the five catalogues and the overview with node tools/contactSheets.mjs.
// Inputs are the exported city thumbnails and the live catalogue. No rendering
// assets, installed game, server, external fonts or network requests are needed.
import {createRequire} from 'node:module'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {editions,themes,programs} from '../src/sim/editions.mjs'

const folder=fileURLToPath(new URL('../previews/collections/',import.meta.url))
const out=join(folder,'图鉴')
const require=createRequire(import.meta.url)
function playwright(){
  try{return require('playwright')}
  catch{return require(join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'))}
}
const types={
  villa:'庭院住宅',residence:'公寓',office:'写字楼',shop:'沿街商铺',
  school:'社区学校',care:'托育园',clinic:'社区诊所',station:'公交换乘站',
  water:'净水站',recycle:'资源回收',power:'配电所',depot:'城际货站',
  monument:'观赏地标',hall:'市政厅'
}
function purpose(e){
  if(e.type==='venue')return programs[e.use][0]
  if(e.group===5)return e.floors+' 层'+types[e.type]
  return types[e.type]
}
const picks=[1,61,141,182,250,56,116,176,237,291]
const two=i=>String(i).padStart(2,'0')
const inventory=editions.filter(e=>e.serial<=60)
const names=themes.map((t,i)=>two(i+1)+'-'+t)
for(const [i,t] of themes.entries()){
  const list=inventory.filter(e=>e.theme===i)
  if(list.length!==60||list.some((e,j)=>e.serial!==j+1||!purpose(e)))throw Error('图鉴目录不完整 '+t)
  const expected=[8,8,8,8,8,10,5,5]
  if(expected.some((n,g)=>list.filter(e=>e.group===g).length!==n))throw Error('分组数量有误 '+t)
}
async function source(e){
  const path=join(folder,'thumbs',String(e.id).padStart(3,'0')+'.webp')
  const data=await readFile(path)
  return {...e,purpose:purpose(e),url:'data:image/webp;base64,'+data.toString('base64')}
}

// Executed wholly inside an empty Chromium page. Work at final print size
// and draw each WebP in full, including the parcel and its cast shadow.
async function compose({theme,themes,entries}){
  const selected=theme<0
  const W=1960,H=selected?1042:3198,M=52
  const canvas=document.createElement('canvas')
  canvas.width=W;canvas.height=H
  const c=canvas.getContext('2d',{alpha:false})
  const deep='#103936',ink='#133f3a',text='#1b3733',brass='#966829',gold='#e5bf7f'
  const paper='#faf8f0',edge='#d6d1bf',muted='#48615d'
  const serif='"Songti SC","STSong","Noto Serif CJK SC",serif'
  const sans='"PingFang SC","Noto Sans CJK SC",sans-serif'
  const numbers='Georgia,"Times New Roman",serif'
  const num=i=>String(i).padStart(2,'0')
  const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
  const stroke=(path,col,width=1)=>{
    c.strokeStyle=col;c.lineWidth=width
    c.stroke(new Path2D(path))
  }
  const line=(x,y,u,v,col,width=1)=>stroke('M'+x+' '+y+'L'+u+' '+v,col,width)
  const diamond=(x,y,r,col)=>{
    c.fillStyle=col
    c.fill(new Path2D('M'+x+' '+(y-r)+'l'+r+' '+r+' -'+r+' '+r+' -'+r+' -'+r+'Z'))
  }
  function label(value,x,y,px,col,weight=500,font=sans,align='left',limit=W){
    const content=String(value)
    c.font=weight+' '+px+'px '+font
    const size=c.measureText(content).width
    if(size>limit+.5)throw Error('文字越界 '+content+' '+Math.round(size)+' > '+limit)
    c.fillStyle=col;c.textAlign=align;c.textBaseline='middle'
    c.fillText(content,x,y)
    return size
  }
  const middle=(value,x,y,px,col,weight,font,limit)=>label(value,x,y,px,col,weight,font,'center',limit)
  const right=(value,x,y,px,col,weight,font,limit)=>label(value,x,y,px,col,weight,font,'right',limit)
  const items=await Promise.all(entries.map(async e=>{
    const image=new Image()
    image.src=e.url
    await image.decode()
    if(image.width!==360||image.height!==252)throw Error(e.code+' 缩略图尺寸错误')
    return {...e,image}
  }))
  c.imageSmoothingEnabled=true
  c.imageSmoothingQuality='high'
  box(0,0,W,H,paper)

  // Five small elevation sketches make a single continuous brass engraving.
  // The pagination mark and all labels are separate, live catalogue data.
  function engraving(x,y){
    c.save()
    c.translate(x,y)
    c.lineJoin='round';c.lineCap='round'
    const pen=(path,t=1.7)=>stroke(path,'#e5c78d',t)
    for(let i=0;i<5;i++){
      c.save()
      c.globalAlpha=selected?.91:theme===i?1:.43
      c.translate(i*110,0)
      if(i===0){
        pen('M-48 -37 Q-41 -32 -21 -42 L-10 -55 H10 L21 -42 Q41 -32 48 -37 Q45 -27 34 -27 H-34 Q-45 -27 -48 -37 M-39 -61 Q-22 -57 -12 -71 L-5 -79 H5 L12 -71 Q22 -57 39 -61 L31 -53 H-31 Z M0 -79 V-87 M-28 -53 V-40 M28 -53 V-40')
        for(let k=-3;k<=3;k++)pen('M'+(11*k)+' -27 V-5')
        pen('M-39 -5 H39 L43 0 H-43 Z M-40 -24 H40')
      }else if(i===1){
        pen('M-43 0 V-36 H-22 V-42 H-18 V-51 A18 18 0 0 1 18 -51 V-42 H22 V-36 H43 V0 M-42 -32 H42 M-23 -42 H23 M-21 -51 H21 M-3 -69 V-76 H3 V-69 M0 -76 V-81 M-10 -51 Q-10 -64 0 -69 Q10 -64 10 -51')
        for(let k=-3;k<=3;k++)pen('M'+(11*k-4)+' 0 V-19 a4 4 0 0 1 8 0 V0')
        pen('M-43 -27 H43')
      }else if(i===2){
        pen('M-39 0 V-41 H-24 V-58 H-13 V-71 H-5 V-85 H5 V-71 H13 V-58 H24 V-41 H39 V0 M-24 -41 V-3 M24 -41 V-3 M-13 -58 V0 M13 -58 V0 M0 -85 V-94')
        for(const u of [-32,-18,-6,0,6,18,32])pen('M'+u+' -5 V'+(Math.abs(u)>24?-36:Math.abs(u)>13?-52:-65))
      }else if(i===3){
        pen('M-39 0 V-51 L-31 -84 L-23 -51 V-43 L0 -65 L23 -43 V-51 L31 -84 L39 -51 V0 M-40 -51 H-22 M22 -51 H40 M-22 0 V-44 M22 0 V-44 M-11 0 V-10 Q-10 -20 0 -24 Q10 -20 11 -10 V0 M0 -65 V-74')
        pen('M-10 -39 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0 M-10 -39 H10 M0 -49 V-29 M-31 -84 V-90 M31 -84 V-90 M-31 -43 V-7 M31 -43 V-7')
      }else{
        pen('M-26 0 V-16 H26 V0 M0 -77 V-93')
        for(let j=0;j<3;j++){
          c.save();c.translate(0,-j*22);c.scale(1-j*.151,1)
          pen('M-47 -23 Q-28 -22 -12 -33 H12 Q28 -22 47 -23 L38 -17 H-38 Z M-27 -21 H27 M-24 -33 V-40 M24 -33 V-40')
          c.restore()
        }
      }
      c.restore()
    }
    line(-78,.5,518,.5,'#c4a76c',1.65)
    diamond(-87,0,4.8,gold);diamond(527,0,4.8,gold)
    c.restore()
  }
  function header(){
    box(0,0,W,174,deep)
    box(0,173,W,4,'#c59c5b')
    label('栖 川',M+3,41,26,gold,600,serif)
    line(M+87,28,M+87,54,'#a68b58',1.5)
    label('城市建筑图鉴',M+110,42,22,'#e3eae0',500)
    const title=selected?'五种建筑风格精选':themes[theme]+'建筑'
    label(title,M,110,selected?64:72,'#fff8e6',700,serif)
    engraving(760,131)
    const stats=selected?[[250,'日常建筑'],[50,'特色地标']]:[[50,'日常建筑'],[5,'观赏地标'],[5,'功能地标']]
    if(selected)label('全系列',W-M-441,90,22,'#ccddce',500)
    stats.forEach(([count,name],j)=>{
      const x=W-M-76-(stats.length-1-j)*176
      if(j||selected)line(x-87,46,x-87,130,'#4e6a59',1)
      middle(num(count),x,70,52,gold,400,numbers)
      middle(name,x,120,21,'#f5f0df',500)
    })
  }
  function imageTile(item,x,y,w){
    const h=w*.7
    c.drawImage(item.image,x,y,w,h)
    c.strokeStyle='#1e443916';c.lineWidth=1
    c.strokeRect(x+.5,y+.5,w-1,h-1)
    return y+h
  }
  function strip(list,y,large=false){
    const w=large?360:218
    const gap=large?14:16
    for(const [i,item] of list.entries()){
      const x=M+(w+gap)*i,base=imageTile(item,x,y,w),mx=x+w/2
      middle(item.name,mx,base+(large?24:21),large?28:23,text,600,sans,w-6)
      const detail=item.purpose
      const px=large?21:19
      c.font='500 '+px+'px '+sans
      const sep=mx+(c.measureText(item.code).width-c.measureText(detail).width)*.5
      const at=base+(large?55:50)
      right(item.code,sep-12,at,px,brass,600,sans)
      diamond(sep,at-1,2.65,'#bb985e')
      label(detail,sep+12,at,px,muted,500)
    }
  }
  function collection(){
    let top=177
    for(let group=0;group<8;group++){
      const list=items.filter(item=>item.group===group)
      const title=list[0].family,large=group>=5
      const y=top+35
      label(num(group+1),M,y,29,brass,400,numbers)
      line(M+53,y-12,M+53,y+12,'#b99f69',2)
      const width=label(title,M+73,y,31,ink,700,serif)
      line(M+width+99,y,W-M-132,y,edge,1.5)
      right(list[0].code+' — '+num(list.at(-1).serial),W-M,y+1,20,muted,500)
      strip(list.slice(0,large?5:8),top+65,large)
      if(group===5)strip(list.slice(5),top+401,true)
      top+=large?(group===5?730:397):286
    }
    if(top>H-62)throw Error('图鉴行高超出版心')
  }
  function overview(){
    for(const [i,t] of themes.entries()){
      const x=M+374*i
      line(x,225,x+111,225,edge,2)
      line(x+249,225,x+360,225,edge,2)
      diamond(x+116,225,4,brass);diamond(x+244,225,4,brass)
      middle(t,x+180,225,40,ink,700,serif)
      for(let j=0;j<2;j++){
        const item=items[j*5+i]
        if(item.theme!==i||(item.serial>50)!==!!j)throw Error('精选位置有误 '+item.code)
        const base=imageTile(item,x,266+j*357,360)
        middle(item.name,x+180,base+27,32,ink,600,sans,354)
        middle(item.code+'   ·   '+item.family,x+180,base+62,23,muted,500,sans,354)
      }
    }
  }
  function footer(){
    const y=H-31
    line(M,y-31,W-M,y-31,edge,1.5)
    label('栖川',M,y,23,ink,700,serif)
    diamond(M+71,y-1,3.6,brass)
    label('游戏内建筑模型',M+90,y,19,muted)
    if(selected)right('上排为日常建筑，下排为地标',W-M,y,19,muted)
    else{
      middle('每栋建筑单独缩放，图间比例不同',W/2,y,19,muted)
      right('第 '+num(theme+1)+' 册   /   共 05 册',W-M,y,20,brass)
    }
  }
  header()
  if(selected)overview()
  else collection()
  footer()
  return canvas.toDataURL('image/webp',.931).split(',')[1]
}

const {chromium}=playwright()
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||
  (process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':undefined)})
try{
  await mkdir(out,{recursive:true})
  const page=await browser.newPage({offline:true})
  for(const theme of [-1,0,1,2,3,4]){
    const list=theme<0?picks.map(id=>inventory.find(e=>e.id===id)):inventory.filter(e=>e.theme===theme)
    const entries=await Promise.all(list.map(source))
    const data=await page.evaluate(compose,{theme,themes,entries})
    const file=(theme<0?'00-精选':names[theme])+'.webp'
    const bytes=Buffer.from(data,'base64')
    if(bytes.toString('ascii',8,12)!=='WEBP')throw Error('导出格式无效 '+file)
    await writeFile(join(out,file),bytes)
    console.log(file,Math.round(bytes.length/1024)+' KiB')
  }
}finally{
  await browser.close()
}
