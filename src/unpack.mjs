// Decode an internal mesh record, independent of web streams and Node.
export function inflatePiece(record,boundary){
  const [runs,live,,str]=record
  const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(str):null
  const s=bytes||atob(str)
  let i=0,j=0
  function next(){return bytes?bytes[i++]:s.charCodeAt(i++)}
  function length(n){
    if(n===15){
      let x
      do{x=next();n+=x}while(x===255)
    }
    return n
  }
  const packed=new Uint8Array(runs||boundary+live)
  while(i<s.length){
    const h=next(),end=j+length(h>>>4)
    while(j<end)packed[j++]=next()
    if(i===s.length)break
    const distance=next()+(next()<<8),last=j+4+length(h&15)
    while(j<last){packed[j]=packed[j-distance];j++}
  }
  if(j!==packed.length)throw Error('网格压缩记录有误')
  if(!runs)return packed
  const raw=new Uint8Array(boundary+live)
  raw.set(packed.subarray(0,boundary))
  j=boundary
  for(let k=boundary;k<packed.length;k++){
    const t=packed[k],end=j+(t>>>3)+1
    raw.fill(t&7,j,end);j=end
  }
  if(j!==raw.length)throw Error('网格光照记录长度有误')
  return raw
}
