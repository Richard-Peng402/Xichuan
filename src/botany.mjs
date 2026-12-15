import {ledges} from './baked/ledges.mjs'
import {crowns,sprays,leafMasks} from './baked/plants.mjs'

// Blender writes Y-up positions to 1/2048 m. Both the static mesh and its
// foliage use the same origin. A close-up changes detail, never the seed.
const read=str=>Uint8Array.fromBase64?Uint8Array.fromBase64(str):Uint8Array.from(atob(str),v=>v.charCodeAt(0))
const samples=stream=>new Int16Array(read(stream).buffer)
const cache=new Map()
function expand(key,[points,normals,tints,faces,uv]){
  if(cache.has(key))return cache.get(key)
  const p=Float32Array.from(samples(points),x=>x/2048)
  const n=Float32Array.from(samples(normals))
  for(let j=0;j<n.length;j+=3){
    const t=1/Math.hypot(n[j],n[j+1],n[j+2])
    n[j]*=t;n[j+1]*=t;n[j+2]*=t
  }
  const rgb=read(tints),i=new Uint16Array(read(faces).buffer)
  const mesh={p,n,rgb,i}
  if(uv)mesh.uv=Float32Array.from(read(uv),x=>x/254)
  cache.set(key,mesh)
  return mesh
}
// Rock and wetland meshes have no separate leafy crown. Street forms
// start after the seven wetland types and share their index with Blender.
export const streetSpecies=19
export function crownFor(name,forest=false){
  const match=/^(?:Species |Vegetation \w+ )(\d+)$/.exec(name)
  if(!match)return null
  const id=Number(match[1])
  return (forest||id<6||id>=streetSpecies)&&sprays[id]?id:null
}
export function ledgeCore(k,id){
  k.component(expand(id+128,ledges[id]))
}
export function treeCore(k,id){
  k.component(expand(id,crowns[id]))
}
export function sprayData(id){
  const [kind,...streams]=sprays[id]
  return {kind,...expand(64+id,streams)}
}
export function leafPixels(kind){
  const bytes=read(leafMasks[kind])
  const pixels=new Uint8Array(4*bytes.length)
  for(let j=0;j<bytes.length;j++){
    const t=bytes[j],a=j*4
    const x=(t&15)/15
    pixels[a]=pixels[a+1]=pixels[a+2]=Math.round(255*(.19+.81*x*x))
    pixels[a+3]=(t>>4)*17
  }
  return pixels
}
const collection=new WeakMap()
function fronds(T,kind){
  if(!collection.has(T))collection.set(T,[])
  const shelf=collection.get(T)
  if(!shelf[kind]){
    const map=new T.DataTexture(leafPixels(kind),256,256,T.RGBAFormat)
    map.generateMipmaps=true
    map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.anisotropy=2
    map.needsUpdate=true
    shelf[kind]=new T.MeshLambertMaterial({map,vertexColors:true,alphaToCoverage:true,alphaTest:.34,side:T.DoubleSide})
  }
  return shelf[kind]
}
const linear=Array.from({length:256},(_,v)=>v<11?v/3294.6:((v/255+.055)/1.055)**2.4)
export function treeSpray(T,id){
  const {kind,p,n,rgb,i,uv}=sprayData(id)
  const geometry=new T.BufferGeometry()
  const color=Float32Array.from(rgb,v=>linear[v])
  for(const [key,data,size] of [['position',p,3],['normal',n,3],['color',color,3],['uv',uv,2]]){
    geometry.setAttribute(key,new T.BufferAttribute(data,size))
  }
  geometry.setIndex(new T.BufferAttribute(i,1))
  return {geometry,material:fronds(T,kind)}
}
