import {clockChunks} from './runner.mjs'

// Keep the previous committed HUD and meshes visible while a citywide job
// is in progress. One iterator owns the event queue. UI commands wait until
// it finishes and unloading drains it synchronously before any last save.
// A previously scheduled callback cannot resume a completed or newer job.
export function clockDriver(defer,commit,onError,now=()=>performance.now()){
  let task=null
  const work=(job,urgent=false)=>{
    if(task!==job)return
    try{
      const end=now()+job.slice
      let r
      do{r=job.steps.next()}while(!r.done&&(urgent||now()<end))
      if(!r.done){
        defer(()=>work(job))
        return
      }
      task=null
      commit(r.value)
      for(const action of job.queue)action()
    }catch(error){
      task=null
      onError(error)
    }
  }
  return {
    get busy(){return !!task},
    begin(s,u,seconds){
      if(task)throw Error('当前时段尚未结算完成')
      const slice=u.jump?12:7
      task={steps:clockChunks(s,u,seconds,slice),queue:[],slice}
      work(task)
    },
    after(action){
      if(task)task.queue.push(action)
      else action()
    },
    flush(){if(task)work(task,true)}
  }
}
