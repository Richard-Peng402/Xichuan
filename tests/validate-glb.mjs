// Optional dependency: Khronos glTF Validator.
import {readFileSync} from 'node:fs'
import {crownFor,sprayData} from '../src/botany.mjs'
import {atlas} from '../src/baked/atlas.mjs'
import {createRequire} from 'node:module'
import {strict as assert} from 'node:assert'
const check=createRequire(import.meta.url)(process.env.GLTF_VALIDATOR||'gltf-validator')
const base=new URL('../models/playable/',import.meta.url)
const library=JSON.parse(readFileSync(new URL('library.json',base)))
// Valid glTF can still reference a retired terrain or a pre-optimization
// building. Match every exported surface with the live application's atlas.
const shapes=new Set()
let errors=0,warnings=0,infos=0,files=0,meshes=0,signs=0,foliage=0
for(const {name} of library){
  if(process.argv.length>2&&!process.argv.slice(2).includes(name))continue
  const bytes=readFileSync(new URL(name+'.glb',base))
  const gltf=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
  for(const mesh of gltf.meshes){
    const label=name+' / '+mesh.name
    const [primitive]=mesh.primitives
    if(mesh.primitives.length>1){
      assert.equal(mesh.primitives.length,2,label)
      const id=crownFor(mesh.name,true)
      assert.notEqual(id,null,label)
      const leaves=mesh.primitives[1],data=sprayData(id)
      assert.equal(gltf.accessors[leaves.attributes.POSITION].count,data.p.length/3,label)
      assert.equal(gltf.accessors[leaves.attributes.TEXCOORD_0].count,data.uv.length/2,label)
      assert.equal(gltf.accessors[leaves.indices].count,data.i.length,label)
      foliage++
    }
    const vertices=gltf.accessors[primitive.attributes.POSITION].count
    const triangles=gltf.accessors[primitive.indices].count/3
    if(mesh.extras?.signs){
      assert.equal(vertices,mesh.extras.signs*4,label)
      assert.equal(triangles,mesh.extras.signs*2,label)
      signs++
      continue
    }
    const key=mesh.extras?.bake
    assert.ok(key&&Object.hasOwn(atlas,key),'Unbaked or obsolete '+label)
    assert.equal(vertices,atlas[key][1],label)
    assert.equal(triangles,atlas[key][2],label)
    meshes++
    shapes.add(key)
  }
  const {issues}=await check.validateBytes(new Uint8Array(bytes),{uri:name+'.glb',maxIssues:20})
  if(issues.numErrors||issues.numWarnings||issues.numInfos)console.log(name,JSON.stringify(issues).slice(0,820))
  errors+=issues.numErrors;warnings+=issues.numWarnings;infos+=issues.numInfos;files++
}
console.log('Khronos glTF Validator',check.version(),{files,errors,warnings,infos,meshes,signs,foliage,shapes:shapes.size})
assert(files&&errors===0&&warnings===0&&infos===0)
