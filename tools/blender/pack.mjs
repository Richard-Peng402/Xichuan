// Store one independent record per *shape*. A case never needs to inflate
// hundreds of office blocks just to open a landscape. Keys are not asset names.
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {strict as assert} from 'node:assert'
import {inflatePiece} from '../../src/unpack.mjs'
const dir=process.argv[2]
const document=JSON.parse(readFileSync(join(dir,'source.json')))
const output=join(dir,process.argv[3]||'baked')
const atlas=Object.create(null)
const summary={input:0,hidden:0,degenerate:0,vertices:0,used:0,shaded:0,raw:0,packed:0,baselinePacked:0,smaller:0}
const bins={}
// Four-bit lengths, 16-bit distances. A length nibble of 15 is extended
// by one byte per additional 255 bytes and a final (possibly zero) remainder.
// Keep the original single-candidate encoding as a size ceiling. A
// bounded chain finds longer repeated facade, leaf and roof patterns
// without adding anything to the game's decoder or runtime work.
const last=new Int32Array(32768),history=new Int32Array(65536)
function pack(b,depth=1){
  const v=new DataView(b.buffer,b.byteOffset,b.length)
  const length=b.length,r=[]
  let anchor=0
  last.fill(-1)
  function lengthCode(n){if(n>=15){n-=15;while(n>=255){r.push(255);n-=255}r.push(n)}}
  function token(i,prev,k){
    const raw=i-anchor
    r.push(16*Math.min(15,raw)+Math.min(15,k))
    lengthCode(raw)
    for(let j=anchor;j<i;j++)r.push(b[j])
    if(i===length)return
    const d=i-prev;r.push(d&255,d>>>8)
    lengthCode(k)
  }
  function record(i){
    const h=Math.imul(v.getUint32(i,true),0x9e3779b1)>>>17
    const prev=last[h]
    if(depth>1)history[i&65535]=prev
    last[h]=i;return prev
  }
  for(let i=0;i+4<=length;){
    let prev=-1,k=0,candidate=record(i)
    const word=v.getUint32(i)
    for(let t=0;t<depth&&candidate>=0&&i-candidate<=65535;t++){
      if(v.getUint32(candidate)===word){
        let len=4
        while(i+len<length&&b[candidate+len]===b[i+len])len++
        if(len>k){k=len;prev=candidate}
        if(k>=256||i+k===length)break
      }
      candidate=history[candidate&65535]
    }
    if(prev<0){i++;continue}
    token(i,prev,k-4)
    for(let q=i+1;q<i+k&&q+4<=length;q++)record(q)
    anchor=i+=k
  }
  if(anchor<length)token(length,0,0)
  return Buffer.from(r)
}
function runs(data){
  const out=[]
  for(let start=0;start<data.length;){
    let end=start+1
    const val=data[start]
    while(end<data.length&&data[end]===val&&end-start<32)end++
    out.push(val+8*(end-start-1));start=end
  }
  return Buffer.from(out)
}
for(const m of document.meshes){
  const stats=JSON.parse(readFileSync(join(output,m.key+'.json')))
  assert.equal(stats.key,m.key);assert.equal(stats.input,m.f);assert.equal(stats.vertices,m.v)
  const raw=readFileSync(join(output,m.key+'.bin')),boundary=Math.ceil(m.f/8)
  assert.equal(raw.length,stats.used+boundary)
  const colors=raw.subarray(boundary)
  assert.ok(colors.every(v=>v<=7))
  const compact=Buffer.concat([raw.subarray(0,boundary),runs(colors)])
  const a=pack(compact),b=pack(raw)
  const baseline=Math.min(a.length,b.length)
  const [data,runsLength]=[[a,compact.length],[b,0],[pack(compact,12),compact.length],[pack(raw,12),0]]
    .reduce((best,next)=>next[0].length<best[0].length?next:best)
  summary.baselinePacked+=baseline
  if(data.length<baseline)summary.smaller++
  const record=[runsLength,stats.used,m.f-stats.hidden,data.toString('base64')]
  assert.deepEqual(Buffer.from(inflatePiece(record,boundary)),raw,m.name)
  atlas[m.key]=record
  const totals=bins[m.layer]??={meshes:0,input:0,hidden:0,vertices:0,used:0}
  totals.meshes++
  for(const k of ['input','hidden','degenerate','vertices','used','shaded']){
    summary[k]+=stats[k]
    if(k in totals)totals[k]+=stats[k]
  }
  summary.raw+=raw.length;summary.packed+=data.length
}
const path=new URL('../../src/baked/atlas.mjs',import.meta.url)
const header='// Generated in Blender with tools/blender/{collect.mjs,bake.py,pack.mjs}. One lazy record per distinct geometry.\n'
writeFileSync(path,header+'export const atlas='+JSON.stringify(atlas,null,1)+'\n')
const galleryKeys=[...new Set(['riverside','delta','fjord','bay'].flatMap(k=>document.keys[k]))]
writeFileSync(new URL('../../src/baked/gallery-keys.json',import.meta.url),JSON.stringify(galleryKeys)+'\n')
const info={parcels:document.stats.parcels,meshes:document.meshes.length,...summary,bins}
writeFileSync(new URL('../../models/playable/bake-stats.json',import.meta.url),JSON.stringify(info,null,2)+'\n')
console.log('Packed',Object.keys(atlas).length,'shapes',summary)
