import {maxBytes} from '../sim/archive.mjs'
import {check} from '../sim/common.mjs'

// Keep the normal JSON envelope and its checksum intact. Local storage can
// only store strings, while IndexedDB can persist the binary member directly.
function to64(data){
  const bytes=new Uint8Array(data),parts=[]
  for(let i=0;i<bytes.length;i+=16384)parts.push(String.fromCharCode(...bytes.subarray(i,i+16384)))
  return btoa(parts.join(''))
}
function from64(value){
  const decoded=atob(value),out=new Uint8Array(decoded.length)
  for(let j=0;j<out.length;j++)out[j]=decoded.charCodeAt(j)
  return out
}
// A native CompressionStream can still occupy the caller for hundreds of
// milliseconds on a city with millions of entries. Transfer a Blob to a
// short-lived local worker. Its input is immutable and no URLs are fetched.
function deflateWorker(){
  self.onmessage=async e=>{
    try{
      const stream=e.data.stream().pipeThrough(new CompressionStream('gzip'))
      const data=await new Response(stream).arrayBuffer()
      self.postMessage(data,[data])
    }catch{self.postMessage(null)}
  }
}
async function deflate(raw){
  if(raw.size>1600000&&typeof Worker==='function'){
    let worker,url,timeout
    try{
      url=URL.createObjectURL(new Blob(['('+deflateWorker.toString()+')()'],{type:'text/javascript'}))
      worker=new Worker(url)
      const result=await new Promise(resolve=>{
        worker.onmessage=e=>resolve(e.data)
        worker.onerror=e=>{e.preventDefault();resolve(null)}
        worker.onmessageerror=()=>resolve(null)
        timeout=setTimeout(()=>resolve(null),30000)
        worker.postMessage(raw)
      })
      if(result?.byteLength)return result
    }catch{
      // Some local web views do not allow blob workers.
    }finally{
      clearTimeout(timeout)
      worker?.terminate()
      if(url)URL.revokeObjectURL(url)
    }
  }
  const stream=raw.stream().pipeThrough(new CompressionStream('gzip'))
  return new Response(stream).arrayBuffer()
}
export async function compact(body,mode,urgent=false){
  const raw=body instanceof Blob?body:new Blob([body]),size=raw.size
  check(size<=maxBytes,'存档内容超过 256 MiB')
  const original=async()=>({body:body instanceof Blob?await body.text():body,bytes:size,original:size})
  if(size<65536||mode==='memory'||urgent&&mode==='indexed'||
     typeof CompressionStream!=='function'||typeof DecompressionStream!=='function')return original()
  try{
    const data=await deflate(raw)
    if(data.byteLength*1.4>=size)return original()
    const local=mode==='local',payload=local?to64(data):data
    return {body:{codec:'gzip',size,data:payload},bytes:local?payload.length:data.byteLength,original:size}
  }catch{
    return original()
  }
}
export async function unpackSave(body,notify=()=>{}){
  if(typeof body==='string')return body
  check(body?.codec==='gzip'&&Number.isSafeInteger(body.size)&&body.size>0&&body.size<=maxBytes,'找不到存档或存档格式异常')
  check(typeof DecompressionStream==='function','此浏览器无法解压本地存档。请在保存时使用的浏览器内导出 JSON。')
  try{
    const data=typeof body.data==='string'?from64(body.data):body.data
    check(data?.byteLength>0&&data.byteLength<=maxBytes,'无效的本地存档')
    const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip')).getReader()
    const parts=[],decoder=new TextDecoder('utf-8',{fatal:true})
    let bytes=0,last=0
    try{
      for(;;){
        const buf=await reader.read()
        if(buf.done)break
        bytes+=buf.value.byteLength
        check(bytes<=body.size,'文件长度超出记录')
        parts.push(decoder.decode(buf.value,{stream:true}))
        if(bytes-last>=1048576){last=bytes;notify('解压城市资料',.02+.065*bytes/body.size)}
      }
      check(bytes===body.size,'文件长度与记录不符')
      parts.push(decoder.decode())
    }finally{
      await reader.cancel().catch(()=>{})
    }
    return parts.join('')
  }catch(e){
    if(e?.name==='AbortError')throw e
    throw new RangeError('本地压缩存档不完整，当前城市未更改。请尝试其他分支。')
  }
}

// Transfers use the same bytes as a .json export, within a single gzip
// member. Limit the decompressed size *while* reading even when the stated
// trailer length was truncated. unpackSave checks it again at EOF.
export async function cityText(file,notify){
  check(file&&file.size>0&&file.size<=maxBytes,'文件为空或超过 256 MiB')
  if(file.size>=18&&file.slice){
    const bytes=new Uint8Array(await file.slice(0,2).arrayBuffer())
    if(bytes[0]===31&&bytes[1]===139){
      const size=new DataView(await file.slice(-4).arrayBuffer()).getUint32(0,true)
      check(size&&size<=maxBytes,'压缩档无效或展开后超过 256 MiB')
      return unpackSave({codec:'gzip',size,data:await file.arrayBuffer()},notify)
    }
  }
  return file.text()
}
export async function gzipCity(body){
  check(typeof CompressionStream==='function','当前浏览器不支持压缩导出，请使用普通导出。')
  const raw=body instanceof Blob?body:new Blob([body])
  check(raw.size>0&&raw.size<=maxBytes,'存档内容超过 256 MiB')
  const member=await deflate(raw)
  check(member.byteLength<=maxBytes,'压缩文件过大，请使用普通导出。')
  return new Blob([member],{type:'application/gzip'})
}
