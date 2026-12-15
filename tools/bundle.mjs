// Tiny static dependency walker for the named ES modules in this project.
// Browser builds run from file:// with networking disabled. No npm step.
import fs from 'node:fs'
import path from 'node:path'
import {Script} from 'node:vm'
export const read=f=>fs.readFileSync(f,'utf8')
const embed=f=>Buffer.from(read(f)).toString('base64')
const id=f=>'mod_'+f.replace(/\.mjs$/,'').replace(/\W/g,'_')
export function modules(roots){
  const written=new Set(),visiting=new Set(),names=new Map(),code=[]
  function visit(file){
    if(written.has(file))return id(file)
    if(visiting.has(file))throw Error('Circular local import at '+file)
    visiting.add(file)
    let body=read('src/'+file)
    // The legacy district viewer only instantiates the waterfront and
    // the three presets. Keep the full set of parcel variations in the game.
    if(file==='baked/atlas.mjs'&&roots.length===1&&roots[0]==='viewer.mjs'){
      const atlas=JSON.parse(body.split('export const atlas=')[1])
      const keys=JSON.parse(read('src/baked/gallery-keys.json'))
      if(keys.some(key=>!atlas[key]))throw Error('Missing gallery mesh')
      body='export const atlas='+JSON.stringify(Object.fromEntries(keys.map(key=>[key,atlas[key]])))
    }
    const exported=[...body.matchAll(/^export (?:const|(?:async )?function\*?|class) (\w+)/gm)].map(m=>m[1])
    names.set(file,new Set(exported))
    const local=body.replace(/^import\s*\{([^}]+)\}\s*from\s*['"](\.{1,2}\/[^'"]+\.mjs)['"];?\s*$/gm,(_,list,source)=>{
      const dep=path.posix.join(path.posix.dirname(file),source)
      const symbol=visit(dep)
      for(const token of list.split(',')){
        const [name]=token.trim().split(/\s+as\s+/)
        if(name&&!names.get(dep).has(name))throw Error(file+' imports missing '+name+' from '+dep)
      }
      return 'const {'+list.replace(/\s+as\s+/g,':')+'}='+symbol+';\n'
    }).replace(/^export /gm,'')
    if(/^import |^export /m.test(local))throw new Error('Unexpected import in '+file)
    code.push('const '+id(file)+'=(()=>{\n'+local+'\nreturn {'+exported.join(',')+'}})();')
    visiting.delete(file);written.add(file)
    return id(file)
  }
  for(const f of roots)visit(f)
  return code.join('\n')
}
export function bundle(html,roots,launch,filename){
  const code=`
try {
  const threeURL=URL.createObjectURL(new Blob([atob("${embed('vendor/three.mjs')}")],{type:'text/javascript'}))
  const THREE=await import(threeURL)
  const controlsURL=URL.createObjectURL(new Blob([atob("${embed('vendor/OrbitControls.mjs')}").replace("'three'",JSON.stringify(threeURL))],{type:'text/javascript'}))
  const {OrbitControls}=await import(controlsURL)
  ${modules(roots)}
  URL.revokeObjectURL(threeURL)
  URL.revokeObjectURL(controlsURL)
  ${launch}
} catch(error) {
  console.error(error)
  const el=document.getElementById('notice')
  el.hidden=false
  el.textContent='未能启动栖川。请在支持 WebGL 2 的 Chrome 或 Safari 中打开，并启用硬件加速。 '+error.message
}
`
  const license='<!--\n'+read('vendor/Three-LICENSE.txt')+'-->\n'
  new Script('(async()=>{"use strict";\n'+code+'\n})', {filename:filename+'.mjs'})
  if(!html.includes('/* CONTENT */'))throw Error('Missing script slot')
  fs.writeFileSync(filename,html.replace('<head>','<head>\n'+license).replace('/* CONTENT */',()=>code.replace(/<\/script/gi,'<\\/script')))
}
