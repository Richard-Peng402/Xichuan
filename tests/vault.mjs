import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {vault} from '../src/game/vault.mjs'
import {compact,unpackSave} from '../src/game/storageCodec.mjs'
import {encode,decode,maxBytes} from '../src/sim/archive.mjs'
const input=await readFile(new URL('../examples/city.qichuan.json',import.meta.url),'utf8')
assert.equal(await unpackSave(input),input)
for(const mode of ['indexed','local','memory']){
  const archived=await compact(input,mode)
  assert.equal(archived.original,Buffer.byteLength(input))
  if(mode!=='memory'){
    assert(archived.bytes<archived.original*.3)
    const clone=structuredClone(archived.body)
    await assert.rejects(()=>unpackSave({...clone,size:clone.size-1}),/不完整/)
    await assert.rejects(()=>unpackSave({...clone,data:clone.data.slice(0,-25)}),/不完整/)
    await assert.rejects(()=>unpackSave({...clone,size:maxBytes+1}),/异常/)
  }
  assert.equal(await unpackSave(archived.body)===input,true)
  console.log(mode,archived.bytes,'bytes for',archived.original)
}
assert.equal((await compact(input,'indexed',true)).body===input,true)
assert.equal((await compact('abc','local')).body,'abc')
const codec=globalThis.CompressionStream
globalThis.CompressionStream=undefined
assert.equal((await compact(input,'indexed')).body===input,true)
globalThis.CompressionStream=codec

// Fallback test. Model a 5 MiB localStorage, then replace the same auto slot
// twice while the first write is pending. Each call must freeze its own state.
const disk=new Map()
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  key:i=>[...disk.keys()][i],
  get length(){return disk.size},
  setItem(k,v){
    let size=v.length
    for(const [key,old] of disk)if(k!==key)size+=old.length
    if(size>5*1024*1024)throw new Error('quota exceeded')
    disk.set(k,v)
  },
  getItem:k=>disk.get(k)??null,removeItem:k=>disk.delete(k)
}})
const db=vault()
assert.equal(await db.mode(),'local')
const {s,camera}=decode(input)
const first=db.save(s,camera,'开始','manual')
s.name='青麓 · 甲'
const second=db.save(s,camera,'自动','auto-1')
s.name='青麓 · 乙'
const third=db.save(s,camera,'自动','auto-1')
s.name='游戏已继续'
await Promise.all([first,second,third])
assert.equal((await db.list()).length,2)
const manual=await db.load('manual')
assert.equal(encode(manual.s,manual.camera)===input,true)
assert.equal((await db.load('auto-1')).s.name,'青麓 · 乙')
await db.remove('manual')
assert.equal((await db.list()).length,1)
const listed=[...disk.keys()][0],meta=JSON.parse(disk.get(listed)).meta
disk.set(listed,JSON.stringify({meta,body:input}))
assert.equal((await db.load('auto-1')).s.name,manual.s.name)
await db.remove('auto-1')
assert.equal(disk.size,0)
console.log('✓ old JSON, bounded gzip, simultaneous writes, 5 MiB fallback, automatic and manual saves')
