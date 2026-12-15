import {wasm} from './wasm.mjs'

// Per-city road searches in C. Leave rail transfers, avoidance and unusual
// modes to the reference solver. There is no required file:// fetch.
const modes=['walk','car','taxi','truck','bus','coach']
function start(){
  try{
    const module=new WebAssembly.Module(Uint8Array.from(atob(wasm),c=>c.charCodeAt(0)))
    return new WebAssembly.Instance(module).exports
  }catch{return null}
}
const kernel=start()
export const routingStats={available:!!kernel,queries:0,graphs:0}
let owner,revision,edges,predecessors,prepared
export function nativeRoute(s,g,a,b,surface,value,all,minutes,ticket){
  const m=modes.indexOf(surface),n=g.index.length
  if(!kernel||m<0||n<200||n>32768||g.edges.length>131072)return
  const memory=kernel.memory.buffer
  if(owner!==g||revision!==g.flow){
    owner=g;revision=g.flow;edges=[];prepared=new Set()
    const offsets=new Uint32Array(memory,kernel.nodes(),n+1)
    const to=new Uint32Array(memory,kernel.edges(),g.edges.length)
    const waits=new Float64Array(memory,kernel.delays(),g.edges.length)
    predecessors=new Uint32Array(memory,kernel.result(),n)
    for(const node of g.index){
      offsets[node.index]=edges.length
      for(const e of node.next){
        if(e.type==='rail')continue
        to[edges.length]=e.destination
        waits[edges.length]=e.type==='ferry'?s.policy.ferryHeadway*.5+3:0
        edges.push(e)
      }
    }
    offsets[n]=edges.length
    routingStats.graphs++
  }
  if(!prepared.has(m)){
    const rates=new Float64Array(memory,kernel.times(m),edges.length)
    const prices=new Float64Array(memory,kernel.tolls(m),edges.length)
    for(let j=0;j<edges.length;j++){
      const e=edges[j]
      rates[j]=minutes(s,e,surface,g)
      prices[j]=e.type==='bridge'||e.type==='ferry'?ticket(s,s.projects[e.pid-1],surface):0
    }
    prepared.add(m)
  }
  if(!kernel.routes(n,a.index,all?n:b.index,m,Math.max(.04,value),surface==='bus'?s.policy.headway*.5:0))return
  routingStats.queries++
  if(!all&&a!==b&&!predecessors[b.index])return null
  const tree=all?Array(n):g.prev
  if(all){
    for(let j=0;j<n;j++)if(predecessors[j])tree[j]=edges[predecessors[j]-1]
  }else for(let j=b.index;j!==a.index;){
    const e=edges[predecessors[j]-1]
    tree[j]=e;j=e.source
  }
  return tree
}
