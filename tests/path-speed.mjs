import assert from 'node:assert/strict'
import {graph,edgeMinutes,ticket} from '../src/sim/network.mjs'
import {nativeRoute} from '../src/native/paths.mjs'
import {newCity} from '../src/sim/world.mjs'
import {referenceRoutes} from '../src/sim/network.mjs'
const sizes=[9,18,38,72]
for (const width of sizes){
  const s=newCity()
  for(let i=0;i<width;i++)for(const horizontal of [true,false]){
    const points=Array.from({length:width},(_,j)=>horizontal?[20*j,20*i,1]:[20*i,20*j,1])
    s.projects.push({type:'road',status:'open',id:s.projects.length+1,condition:100,points})
  }
  const g=graph(s),n=g.index.length,samples=width>50?140:450
  const solve=(native,j)=>{
    const a=g.index[j*13%n],b=g.index[(31*j+27)%n]
    const tree=native?nativeRoute(s,g,a,b,'car',.8,false,edgeMinutes,ticket):referenceRoutes(s,g,a,b,false,'',false,'car',.8,false)
    let x=b.index,key=''
    while(x!==a.index){key+=tree[x].key;x=tree[x].source}
    return key
  }
  const compiled=n>=200
  if(compiled)for(let j=0;j<samples;j++)assert.equal(solve(true,j),solve(false,j))
  const run=native=>{
    const t=performance.now()
    for(let j=0;j<samples;j++)solve(native,j)
    return Math.round((performance.now()-t)*10)/10
  }
  console.log('junctions',n,'queries',samples,'JS ms',run(false),'C ms',compiled?run(true):'JS only')
}
