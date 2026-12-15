// The previous game stays mounted and unmodified until a validated load
// returns. A short delay prevents the progress view flashing on tiny files.
export async function openArchive(read,prepare=null){
  const $=id=>document.getElementById(id)
  const modal=$('reading'),label=$('readState'),number=$('readValue'),meter=$('readPercent'),button=$('readAbort')
  let interrupted=false
  const cancel=e=>{
    e.preventDefault()
    interrupted=true;button.disabled=true;label.textContent='正在取消…'
  }
  // scheduler.yield continuations can outrank a pending timer for the
  // entire read. Also check elapsed time on each progress notification.
  const start=performance.now()
  const reveal=()=>{if(!modal.open)modal.showModal()}
  const report=(message,ratio)=>{
    if(interrupted)throw new DOMException('已取消载入，原城市未更改。','AbortError')
    if(ratio<1&&performance.now()-start>=154)reveal()
    if(label.textContent!==message)label.textContent=message
    const value=Math.floor(100*ratio)
    if(meter.value!==value){meter.value=value;number.textContent=value+'%'}
  }
  button.disabled=false
  report('打开本地存档',.01)
  button.addEventListener('click',cancel)
  modal.addEventListener('cancel',cancel)
  const timer=setTimeout(reveal,154)
  try{
    const portion=prepare?.62:1
    const data=await read((label,n)=>report(label,n*portion))
    if(prepare)data.ready=await prepare(data.s,data.camera,(label,n)=>report(label,portion+(1-portion)*n))
    report('准备城市场景',1)
    return data
  }finally{
    clearTimeout(timer)
    if(modal.open)modal.close()
    button.removeEventListener('click',cancel)
    modal.removeEventListener('cancel',cancel)
  }
}
