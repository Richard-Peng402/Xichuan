// Run with Node.js. All assets use glTF's metre scale and Y-up coordinates.
// The same mesh is referenced from many named TRS nodes so standard importers
// can edit individual buildings and trees without requiring a glTF extension.
import {mkdirSync, writeFileSync} from 'node:fs'
import {endianness} from 'node:os'
import {strict as assert} from 'node:assert'
import {crc32,deflateSync} from 'node:zlib'
import {sprayData,leafPixels,crownFor} from '../src/botany.mjs'

export const directory=new URL('../models/playable/', import.meta.url)
mkdirSync(directory,{recursive:true})
assert.equal(endianness(), 'LE', 'The exporter requires little-endian vertex data')

function pad(size) {return (4 - size%4)%4}
function header(...words) {
  const b = Buffer.alloc(words.length*4)
  words.forEach((word,i)=>b.writeUInt32LE(word,4*i))
  return b
}

export function bounds({name,p,n,i,c}) {
  assert(p.length && p.length%3===0 && n.length===p.length && c.length===4*p.length/3,name)
  assert(i.length && i.length%3===0 && i.every(index=>index<p.length/3),name)
  const min=[Infinity,Infinity,Infinity], max=[-Infinity,-Infinity,-Infinity]
  for (let j=0;j<p.length;j+=3) {
    assert(Math.abs(Math.hypot(n[j],n[j+1],n[j+2])-1)<1e-5, name+' normal '+j/3)
    for (let a=0;a<3;a++) {
      min[a]=Math.min(min[a],p[j+a])
      max[a]=Math.max(max[a],p[j+a])
    }
  }
  assert([...min,...max].every(Number.isFinite),name)
  return {min,max}
}

// Embed mask textures so the glTF and Blender library work off-line.
function png(kind){
  const pixels=leafPixels(kind),data=Buffer.alloc((256*4+1)*256)
  let j=0,k=0
  for(let y=0;y<256;y++){
    data[k++]=0
    for(let x=0;x<256;x++){
      const srgb=Math.round(255*(1.055*(pixels[j]/255)**(1/2.4)-.055))
      data[k++]=srgb;data[k++]=srgb;data[k++]=srgb;data[k++]=pixels[j+3]
      j+=4
    }
  }
  function be(n){const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
  function chunk(name,body){
    const bytes=Buffer.concat([Buffer.from(name,'ascii'),body])
    return Buffer.concat([be(body.length),bytes,be(crc32(bytes))])
  }
  const hdr=Buffer.concat([be(256),be(256),Buffer.of(8,6,0,0,0)])
  return Buffer.concat([Buffer.of(137,80,78,71,13,10,26,10),chunk('IHDR',hdr),chunk('IDAT',deflateSync(data,{level:9})),chunk('IEND',Buffer.alloc(0))])
}
const linear=Array.from({length:256},(_,v)=>Math.round(255*(v<11?v/3294.6:((v/255+.055)/1.055)**2.4)))
function foliage(id){
  const {kind,p,n,i,uv,rgb}=sprayData(id),c=new Uint8Array(p.length/3*4)
  for(let j=0,k=0;j<p.length;j+=3,k+=4){
    c[k]=linear[rgb[j]];c[k+1]=linear[rgb[j+1]];c[k+2]=linear[rgb[j+2]];c[k+3]=255
  }
  return {kind,p,n,i,c,uv,name:'Spray '+id}
}
export function encode(name,entries,{title=name,trees='urban',out=directory,signage}={}){
  const roots=[],layers=new Map(),meshes=[],nodes=[],accessors=[],bufferViews=[]
  const binary=[],meshIds=new Map(),materials=[],materialIds=new Map(),textures=[],images=[]
  let offset=0,instances=0,triangles=0,placed=0
  function buffer(array,target){
    const view={buffer:0,byteOffset:offset,byteLength:array.byteLength,target}
    const padding=pad(array.byteLength)
    binary.push(Buffer.from(array.buffer,array.byteOffset,array.byteLength),Buffer.alloc(padding))
    offset+=array.byteLength+padding
    return bufferViews.push(view)-1
  }
  function add(array,componentType,type,props={}){
    const count=array.length/({SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[type])
    const bufferView=buffer(array,type==='SCALAR'?34963:34962)
    return accessors.push({bufferView,componentType,count,type,...props})-1
  }
  function surface(layer,kind){
    const label=kind===undefined?layer:'foliage-'+kind
    if(!materialIds.has(label)){
      const pbr={metallicFactor:0,roughnessFactor:({water:.145,glass:.205,pond:.14,cars:.31})[layer]||.84}
      const m={name:label,doubleSided:true,pbrMetallicRoughness:pbr}
      if(layer==='glass'||layer==='pond'){
        m.alphaMode='BLEND'
        pbr.baseColorFactor=[1,1,1,layer==='glass'?.46:.63]
      }
      if(layer==='signs'){
        const source=images.push({name:'signs-'+name,mimeType:'image/png',bufferView:buffer(signage.map)})-1
        const index=textures.push({source})-1
        pbr.baseColorTexture={index}
        m.emissiveTexture={index};m.emissiveFactor=[.19,.19,.19]
        m.doubleSided=false
      }else if(kind!==undefined){
        const source=images.push({mimeType:'image/png',bufferView:buffer(png(kind))})-1
        pbr.baseColorTexture={index:textures.push({source})-1}
        m.alphaMode='MASK';m.alphaCutoff=.34
      }
      materialIds.set(label,materials.push(m)-1)
    }
    return materialIds.get(label)
  }
  function primitive(g,layer){
    const attributes={
      POSITION:add(g.p,5126,'VEC3',bounds(g)),
      NORMAL:add(g.n,5126,'VEC3'),
      COLOR_0:add(g.c,5121,'VEC4',{normalized:true})
    }
    if(g.uv)attributes.TEXCOORD_0=add(g.uv,5126,'VEC2')
    if(g.radiance){
      const rgba=new Uint8Array(g.radiance.length/3*4)
      for(let t=0,k=0;t<g.radiance.length;t+=3,k+=4){
        rgba[k]=g.radiance[t];rgba[k+1]=g.radiance[t+1];rgba[k+2]=g.radiance[t+2];rgba[k+3]=255
      }
      attributes._RADIANCE=add(rgba,5121,'VEC4',{normalized:true})
    }
    const indices=add(g.i,g.i instanceof Uint16Array?5123:5125,'SCALAR')
    return {attributes,indices,material:surface(layer,g.kind)}
  }
  const counts=[]
  for(const source of entries){
    const {layer,g,poses,ids=[]}=source
    if(!poses.length)continue
    if(!layers.has(layer)){
      const children=[]
      roots.push(nodes.push({name:layer,children})-1)
      layers.set(layer,children)
    }
    if(!meshIds.has(g)){
      const primitives=[primitive(g,layer)]
      const kind=crownFor(g.name,trees==='all')
      if(kind!=null&&(trees==='all'||trees==='urban'))primitives.push(primitive(foliage(kind),layer))
      const extras={bake:g.bake?.key,clock:g.dials,lights:g.lights}
      meshIds.set(g,meshes.push({name:g.name,primitives,extras})-1)
      counts.push(primitives.reduce((n,t)=>n+accessors[t.indices].count/3,0))
    }
    const mesh=meshIds.get(g)
    for(let j=0;j<poses.length;j++){
      const {x,y,z,ry,s,qx,qy,qz,qw}=poses[j]
      assert([x,y,z,ry,s].every(Number.isFinite)&&s>0,g.name)
      const node={name:poses.length===1?g.name:g.name+'_'+(++instances),mesh}
      if(x||y||z)node.translation=[x,y,z]
      if(qw!==undefined){
        assert(Math.abs(Math.hypot(qx,qy,qz,qw)-1)<.00001)
        node.rotation=[qx,qy,qz,qw]
      }else if(ry)node.rotation=[0,Math.sin(ry/2),0,Math.cos(ry/2)]
      if(s!==1)node.scale=[s,s,s]
      if(ids[j])node.extras={project:ids[j]}
      const plate=signage?.models.get(source)?.[j]
      if(plate){
        const sign=meshes.push({name:plate.name,primitives:[primitive(plate,'signs')],extras:{signs:plate.i.length/6}})-1
        counts.push(plate.i.length/3)
        node.children=[nodes.push({name:plate.name,mesh:sign})-1]
        triangles+=counts[sign];placed++
      }
      layers.get(layer).push(nodes.push(node)-1)
      triangles+=counts[mesh];placed++
    }
  }
  const payload={
    asset:{version:'2.0',generator:'栖川 · Blender / Three.js'},scene:0,
    scenes:[{name:title,nodes:roots}],nodes,meshes,materials,
    ...(images.length?{images,textures}:{}),accessors,bufferViews,buffers:[{byteLength:offset}]
  }
  const json=Buffer.from(JSON.stringify(payload),'utf8'),spaces=pad(json.length)
  const size=28+json.length+spaces+offset
  const glb=Buffer.concat([
    header(0x46546c67,2,size),
    header(json.length+spaces,0x4e4f534a),json,Buffer.alloc(spaces,0x20),
    header(offset,0x004e4942),...binary
  ])
  assert.equal(glb.length,size)
  writeFileSync(new URL(name+'.glb',out),glb)
  return {name,title,bytes:size,meshes:meshes.length,placements:placed,uniqueTriangles:counts.reduce((a,b)=>a+b,0),triangles}
}
