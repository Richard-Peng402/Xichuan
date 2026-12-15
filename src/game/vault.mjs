import {cityInfo,readArchive,encode,snapshot} from '../sim/archive.mjs'
import {compact,unpackSave,cityText,gzipCity} from './storageCodec.mjs'
import {check} from '../sim/common.mjs'

const table='qichuan.saves.v1',prefix=table+'.'
const temporary=new Map()
function openIndex(){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(table,1)
    request.onblocked=()=>reject(Error('存档库被其他窗口占用'))
    request.onupgradeneeded=()=>{
      const db=request.result
      db.createObjectStore('list',{keyPath:'slot'})
      db.createObjectStore('files')
    }
    request.onerror=()=>reject(request.error)
    request.onsuccess=()=>resolve(request.result)
  })
}
function transact(db,fn,write=false){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(['list','files'],write?'readwrite':'readonly')
    const request=fn(tx.objectStore('list'),tx.objectStore('files'))
    tx.oncomplete=()=>resolve(request?.result)
    tx.onerror=tx.onabort=()=>reject(tx.error||Error('本地存储空间不足'))
  })
}
function fallback(store){
  return {
    mode:store?'local':'memory',
    list:async()=>{
      const items=[]
      if(!store)return [...temporary.values()].map(v=>v.meta)
      for(let i=0;i<store.length;i++){
        const key=store.key(i)
        if(!key?.startsWith(prefix))continue
        try{items.push(JSON.parse(store.getItem(key)).meta)}catch{}
      }
      return items
    },
    get:async slot=>(store?JSON.parse(store.getItem(prefix+slot)):temporary.get(slot))?.body,
    put:async(meta,body)=>{
      if(store)store.setItem(prefix+meta.slot,JSON.stringify({meta,body}))
      else temporary.set(meta.slot,{meta,body})
    },
    remove:async slot=>store?store.removeItem(prefix+slot):temporary.delete(slot)
  }
}
async function storage(){
  try{
    const db=await openIndex()
    await transact(db,t=>t.count())
    db.onversionchange=()=>db.close()
    return {mode:'indexed',
      list:()=>transact(db,t=>t.getAll()),
      get:slot=>transact(db,(t,b)=>b.get(slot)),
      put:(meta,body)=>transact(db,(t,b)=>{b.put(body,meta.slot);t.put(meta)},true),
      remove:slot=>transact(db,(t,b)=>{b.delete(slot);t.delete(slot)},true)}
  }catch{
    try{
      const k=table+'-test'
      localStorage.setItem(k,'1');localStorage.removeItem(k)
      return fallback(localStorage)
    }catch{return fallback(null)}
  }
}
let sequence=0
export function vault(){
  const db=storage()
  let serial=Promise.resolve()
  function write(fn){
    const task=serial.then(fn)
    serial=task.catch(()=>{})
    return task
  }
  return {
    mode:async()=>(await db).mode,
    list:async()=>{
      await serial
      const items=await (await db).list()
      return items.filter(m=>m&&m.slot).sort((a,b)=>b.updated-a.updated)
    },
    save:(s,camera,label,slot=null,urgent=false,capture=null)=>{
      // Normal calls freeze their input synchronously. Large interactive
      // saves get an explicit revision guard from the paused game clock.
      const body=capture?null:encode(s,camera)
      const updated=Date.now()
      const meta={...cityInfo(s),updated,slot:slot||'city-'+updated+'-'+(++sequence)+'-'+Math.random().toString(36).slice(2,8),
        label:String(label||s.name).trim().slice(0,40)}
      return write(async()=>{
        let input=body
        if(capture){
          try{
            if(!capture.active())return null
            input=await snapshot(s,camera,capture.active)
            if(input===null)return null
          }finally{capture.resume()}
        }
        const store=await db
        const packed=await compact(input,store.mode,urgent)
        meta.bytes=packed.bytes;meta.original=packed.original
        await store.put(meta,packed.body)
        return meta
      })
    },
    load:async(slot,notify)=>{
      await serial
      return readArchive(await unpackSave(await (await db).get(slot),notify),notify)
    },
    remove:slot=>write(async()=>{await (await db).remove(slot)}),
    import:async(file,notify)=>readArchive(await cityText(file,notify),notify),
    export:async(s,camera,compress=false)=>{
      const body=s.people.length>=2500?await snapshot(s,camera):encode(s,camera)
      check(body,'保存时城市已变化，请重试')
      const content=compress?await gzipCity(body):body instanceof Blob?body:new Blob([body],{type:'application/json;charset=utf-8'})
      const url=URL.createObjectURL(content)
      const a=document.createElement('a')
      a.href=url;a.download=s.name+' · '+cityInfo(s).stamp+'.qichuan.json'+(compress?'.gz':'');document.body.append(a);a.click();a.remove()
      setTimeout(()=>URL.revokeObjectURL(url),20000)
    }
  }
}
