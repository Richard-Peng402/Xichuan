// Refresh the five editable collections after the Blender atlas is packed.
// BLENDER=/path/to/Blender node tools/blender/collections.mjs
// node tools/blender/collections.mjs --sample 5 --out /tmp/qichuan-sample --preview
import {mkdirSync,writeFileSync,mkdtempSync,rmSync,renameSync,readFileSync,existsSync,statSync,copyFileSync} from 'node:fs'
import {homedir,tmpdir,endianness} from 'node:os'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {parseArgs} from 'node:util'
import assert from 'node:assert/strict'
import {themes,editions,scheme,programs} from '../../src/sim/editions.mjs'
import {catalog} from '../../src/sim/defs.mjs'
import {parcelModel} from '../../src/models/parcels.mjs'

const {values}=parseArgs({options:{
  sample:{type:'string'},theme:{type:'string'},out:{type:'string'},preview:{type:'boolean'},emergency:{type:'boolean'}
}})
const python=fileURLToPath(new URL('collections.py',import.meta.url))
const sample=values.sample===undefined?null:Number(values.sample)
if(sample!==null){
  assert.ok(editions.some(e=>e.id===sample),'--sample needs a valid building ID')
  assert.ok(values.out,'Supply --out for a sample file')
}
const chosen=values.theme===undefined?null:Number(values.theme)
if(chosen!==null){
  assert.ok(themes[chosen],'--theme takes a catalogue index from 0 through 4')
  if(sample)assert.equal(editions[sample-1].theme,chosen,'--sample and --theme conflict')
}
const target=values.out?resolve(values.out):fileURLToPath(new URL('../../models/collections',import.meta.url))
const executable=process.env.BLENDER||[join(homedir(),'Applications/Blender.app/Contents/MacOS/Blender'),'/Applications/Blender.app/Contents/MacOS/Blender'].find(existsSync)||'blender'
assert.equal(endianness(),'LE')
mkdirSync(target,{recursive:true})

const emergency=[
  {id:301,code:'ER-01',type:'clinic',name:'北门综合医院',response:'hospital',purpose:'综合医院'},
  {id:302,code:'ER-02',type:'safety',name:'北门消防站',response:'fire',purpose:'消防站'}
].map(e=>({...e,group:0,family:'应急设施',skin:0,floors:1,style:0}))
if(values.emergency)assert(!sample&&chosen===null,'--emergency is separate from the style library')

function writeModel(folder,models,theme){
  const meshes=[],seen=new Map()
  function store(g){
    if(seen.has(g))return seen.get(g)
    const id=meshes.length
    const file=String(id)+'.raw'
    // A per-face flag preserves smooth tubing while keeping masonry flat.
    const smooth=new Uint8Array(g.i.length/3)
    for(let t=0;t<g.i.length;t+=3){
      const a=3*g.i[t],b=3*g.i[t+1],c=3*g.i[t+2]
      for(let i=0;i<3;i++){
        if(g.n[a+i]!==g.n[b+i]||g.n[a+i]!==g.n[c+i]){smooth[t/3]=1;break}
      }
    }
    const chunks=[g.p,g.c,new Uint32Array(g.i),smooth]
    writeFileSync(join(folder,file),Buffer.concat(chunks.map(b=>Buffer.from(b.buffer,b.byteOffset,b.byteLength))))
    const plates=(g.plates||[]).filter(p=>p.text&&['shop','terminal'].includes(p.role))
    meshes.push({file,count:g.p.length/3,triangles:g.i.length/3,plates})
    seen.set(g,id)
    return id
  }
  const lots=models.map(e=>{
    const p=e.response?e:scheme(e)
    const entries=parcelModel(p.type,p.skin,p.floors,false,'',p.style,false,p.edition,p.response)
    const body=entries.find(r=>r.layer==='buildings')?.g
    assert.ok(body?.i.length,e.name)
    if(!sample)assert.ok(body.bake,'Rebuild the Blender atlas for '+e.code+' '+e.name)
    const {name:use,w,d}=catalog[e.type]
    const purpose=e.purpose||(e.group===7&&programs[e.use]?programs[e.use][0]:use)
    const parts=entries.map(({g,poses,layer})=>({mesh:store(g),poses,layer}))
    return {...e,purpose,w,d,parts,bake:body.bake?.key||'预检'}
  })
  writeFileSync(join(folder,'scene.json'),JSON.stringify({lots,meshes,theme,pitch:values.emergency?61:108}))
}

for(const [index,title] of (values.emergency?['应急设施']:themes).entries()){
  if(chosen!==null&&index!==chosen)continue
  const models=values.emergency?emergency:editions.filter(e=>e.theme===index&&(!sample||e.id===sample))
  if(!models.length)continue
  assert.equal(models.length,values.emergency?2:sample?1:60)
  const name=values.emergency?title:sample?models[0].code+'-'+models[0].name:'0'+(index+1)+'-'+title
  const dir=mkdtempSync(join(tmpdir(),'qichuan-collection-'))
  try{
    writeModel(dir,models,title)
    const args=['--background','--factory-startup','--python-exit-code','1','--python',python,'--',dir]
    if(values.preview)args.push('--preview')
    const run=spawnSync(executable,args,{stdio:'inherit'})
    if(run.error)throw run.error
    assert.equal(run.status,0,'Blender failed to export '+name)
    const stats=JSON.parse(readFileSync(join(dir,'verified.json'),'utf8'))
    assert.equal(stats.lots,models.length)
    const dest=join(target,name+'.blend'),partial=dest+'.tmp-'+process.pid
    try{
      copyFileSync(join(dir,'collection.blend'),partial)
      renameSync(partial,dest)
    }finally{rmSync(partial,{force:true})}
    if(values.preview)copyFileSync(join(dir,'preview.png'),join(target,name+'.png'))
    console.log(dest,{...stats,bytes:statSync(dest).size})
  }finally{
    rmSync(dir,{recursive:true,force:true})
  }
}
