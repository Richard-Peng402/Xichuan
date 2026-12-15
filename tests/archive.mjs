import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gzipSync,gunzipSync} from 'node:zlib'
import {vault} from '../src/game/vault.mjs'
import {gzipCity,cityText} from '../src/game/storageCodec.mjs'
import {readArchive,decode,encode,maxBytes,digest} from '../src/sim/archive.mjs'

const load=key=>readFile(new URL('../examples/'+key+'.qichuan.json',import.meta.url),'utf8')
const db=vault()
for(const key of ['ferry','city','south','pension']){
  const input=await load(key)
  const stages=new Set()
  let previous=0
  const v=await readArchive(input,(label,progress)=>{
    assert(progress>=previous&&progress>0&&progress<=1)
    previous=progress;stages.add(label)
  },async()=>{})
  if(input.length>3145728){
    assert(stages.has('检查工程和市政记录'))
    await assert.rejects(()=>readArchive(input,t=>{if(t==='检查工程和市政记录')throw new DOMException('已取消','AbortError')}),{name:'AbortError'})
  }
  assert(encode(v.s,v.camera)===input)
  const gz=await gzipCity(input)
  assert(gz.size<Buffer.byteLength(input)*.25)
  assert(gunzipSync(new Uint8Array(await gz.arrayBuffer())).toString()===input)
  const replay=await db.import(gz)
  assert(encode(replay.s,replay.camera)===input)
  assert((await cityText(new Blob([input])))===input)
  assert((await cityText(new Blob([gzipSync(input)])))===input)
  console.log('✓ local gzip and standard gzip',key,Buffer.byteLength(input),'→',gz.size,'bytes,',stages.size,'load stages')
}
const text=await load('city')
const {s,camera}=decode(text)
const name='无害标记 "],[{"name":😀 \\ 地图\n新行'
s.name=name;s.people[1].name=name
const strange=encode(s,camera)
assert.equal((await readArchive(strange)).s.name,name)
assert((await readArchive('  '+strange+'\n')).s.name===name)
for(const bad of [text.replace('"林岚"','"林云"'),text.replace('"林岚家"','"林云家"'),text.slice(0,-3),text.replace('"people":[','"people":[null,')]){
  assert(bad!==text)
  await assert.rejects(()=>readArchive(bad))
}
const tree=JSON.parse(text).payload
tree.city.people[1].constructor=1
const body=JSON.stringify(tree)
await assert.rejects(()=>readArchive('{"check":"'+digest(body)+'","payload":'+body+'}'),/非法字段/)
const gz=gzipSync(text)
for(const size of [22,maxBytes+1,0]){
  const fake=Buffer.from(gz)
  fake.writeUInt32LE(size,fake.length-4)
  await assert.rejects(()=>db.import(new Blob([fake])))
}
await assert.rejects(()=>db.import(new Blob([gz.subarray(0,-19)])))
await assert.rejects(()=>db.import(new Blob()))
await assert.rejects(()=>cityText({size:maxBytes+10}))
await assert.rejects(()=>db.import(new Blob([gzipSync(text.replace('"林岚"','"林云"'))])),/校验未通过/)
console.log('✓ unicode and delimiter strings, legacy whitespace, cancellation, malformed city, truncated member, forged size, checksum and forbidden field')
