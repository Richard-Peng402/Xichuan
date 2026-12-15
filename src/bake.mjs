import {atlas} from './baked/atlas.mjs'
import {inflatePiece} from './unpack.mjs'
// Match the shape, not its paint, caption, plot, rotation or place in an array.
// Positions are quantised to make the IDs stable across JS math libraries.
export function geometryKey(g){
  const p=g.p,i=g.i
  let hash=2166136261
  for(let j=0;j<p.length;j++)hash=Math.imul(hash^Math.floor(p[j]*1000+.5000001),16777619)
  for(let j=0;j<i.length;j+=71)hash=Math.imul(hash^i[j],16777619)
  if(/^Water (bay|delta|fjord)$/.test(g.name))hash=Math.imul(hash^g.name.charCodeAt(6),16777619)
  return (p.length/3).toString(36)+'-'+(i.length/3).toString(36)+'-'+(hash>>>0).toString(36)
}

// Drop interior triangles, then compact surviving vertices in original order.
// This preserves terrain sampling and the contiguous hand ranges for clocks.
// Bake using linear-light colour. Never classify a pane as masonry just
// because it is in shade, or alter the emission channel on a ferry.
const mul=[1,.982,.956,.921,.888,.847,.807,.768]
export function bakedMesh(g){
  const key=geometryKey(g),record=atlas[key]
  if(!record)return g
  const [,live,triangles]=record
  const count=g.p.length/3,total=g.i.length/3,boundary=Math.ceil(total/8)
  const raw=inflatePiece(record,boundary)
  if(live!==count||triangles!==total){
    const map=new Uint32Array(count+1),source=g.i
    const indices=live<65536?new Uint16Array(triangles*3):new Uint32Array(triangles*3)
    for(let t=0;t<total;t++){
      if(raw[t>>>3]&(1<<(t&7)))continue
      const k=t*3,a=source[k],b=source[k+1],c=source[k+2]
      map[a]=map[b]=map[c]=1
    }
    const p=new Float32Array(live*3),n=new Float32Array(live*3),c=new Uint8Array(live*4)
    const r=g.radiance&&new Uint8Array(live*3)
    let dest=0
    for(let k=0;k<count;k++){
      if(!map[k]){map[k]=dest;continue}
      map[k]=dest
      const i=k*3,a=k*4,b=dest*3,h=dest*4
      p[b]=g.p[i];p[b+1]=g.p[i+1];p[b+2]=g.p[i+2]
      n[b]=g.n[i];n[b+1]=g.n[i+1];n[b+2]=g.n[i+2]
      c[h]=g.c[a];c[h+1]=g.c[a+1];c[h+2]=g.c[a+2];c[h+3]=g.c[a+3]
      if(r){r[b]=g.radiance[i];r[b+1]=g.radiance[i+1];r[b+2]=g.radiance[i+2]}
      dest++
    }
    if(dest!==live)throw Error('顶点映射不一致 '+g.name)
    // map[k] also counts surviving vertices before k, even if k was
    // removed. Lens colours use half-open RGBA ranges, not XYZ offsets.
    map[count]=live
    if(g.signals)g.signals=g.signals.map(arm=>({...arm,
      ranges:arm.ranges.map(([a,b])=>[4*map[a/4],4*map[b/4]])}))
    for(const d of g.dials||[]){
      const len=d.end-d.first
      d.first=map[d.first/3]*3
      d.end=d.first+len
    }
    // The source can have >65535 vertices even when the result fits a
    // 16-bit buffer. Only narrow an index after looking it up in the map.
    let j=0
    for(let t=0;t<total;t++){
      if(raw[t>>>3]&(1<<(t&7)))continue
      const k=t*3
      indices[j++]=map[source[k]]
      indices[j++]=map[source[k+1]]
      indices[j++]=map[source[k+2]]
    }
    if(j!==indices.length)throw Error('网格面数与 Blender 记录不符 '+g.name)
    g.i=indices;g.p=p;g.n=n;g.c=c
    if(r)g.radiance=r
  }
  const col=g.c
  for(let j=0,k=0;j<live;j++,k+=4){
    const level=raw[j+boundary]
    if(!level)continue
    const t=mul[level]
    const red=col[k],green=col[k+1],blue=col[k+2]
    if(blue>red*1.22&&green>red*1.09&&blue>20&&blue<108)continue
    col[k]=Math.round(red*t);col[k+1]=Math.round(green*t);col[k+2]=Math.round(blue*t)
  }
  g.bake={key,before:count,removed:total-triangles}
  return g
}
