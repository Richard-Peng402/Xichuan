import {settle} from './contact.mjs'
import {kit,rng} from '../mesh.mjs'
import {treeCore} from '../botany.mjs'
import {sampleGrid} from './earth.mjs'

// The lower shoots are dark and slightly submerged. Independent fans and a
// second, shorter species keep the contour visible at a grazing angle.
function margin(i){
  const k=kit('Water margin · '+['rush','sedge','marram','shingle','aster','driftwood','shells'][i])
  treeCore(k,12+i)
  return k.finish()
}
export function riparian(base,id){
  const terrain=base.find(e=>e.layer==='terrain').g
  const groups=Array.from({length:7},(_,i)=>margin(i)).map(g=>({g,layer:'wild',poses:[]}))
  const r=rng(id==='bay'?78520:id==='fjord'?35391:78116)
  const h=(x,z)=>sampleGrid(terrain,x,z)+5
  for(let i=0;i<terrain.p.length;i+=3){
    const y=terrain.p[i+1]+5
    if(y<-.96||y>2.28)continue
    const x=terrain.p[i],z=terrain.p[i+2]
    if(Math.abs(x)>623||Math.abs(z)>623)continue
    const tidal=id==='bay',rocky=terrain.n[i+1]<.95||id==='fjord'
    const f=Math.sin(x*.041+z*.083)+.56*Math.cos(x*.19+z*.038)+.41*Math.cos(x*.105-z*.27)
    if(r()>(f>0?(rocky?.47:.71):.193))continue
    const stone=rocky?r()<.59:r()<.23
    const count=stone?5:4+Math.floor(6*r())
    for(let j=0;j<count;j++){
      const a=r()*Math.PI*2,d=2.31*Math.sqrt(r()),u=x+d*Math.sin(a),v=z+d*Math.cos(a)
      const top=h(u,v)
      if(top<(stone?-.24:tidal?.49:-.29)||top>(stone?1.29:2.03))continue
      const species=stone?3:tidal||top>1.13?2:top<.44?0:1
      const scale=(.67+.77*r())*(rocky&&stone?1.54:1)
      if(!stone&&(Math.abs(top-h(u+.44,v))>.28||Math.abs(top-h(u,v+.44))>.28))continue
      groups[species].poses.push({x:u,y:top-5-scale*.043,z:v,ry:a,s:scale})
    }
  }
  // A second independent pass keeps the original rush beds stable. Align
  // stranded timber across the slope, set into the ground at both ends.
  const drift=rng(id==='bay'?6363:id==='fjord'?3921:12873)
  for(let i=0;i<terrain.p.length;i+=3){
    const x=terrain.p[i],z=terrain.p[i+2],y=terrain.p[i+1]+5
    if(Math.abs(x)>548||Math.abs(z)>548||y<.055||y>1.78)continue
    const a=h(x+.5,z)-h(x-.5,z),b=h(x,z+.5)-h(x,z-.5)
    const steep=Math.hypot(a,b)
    if(steep>.32)continue
    const tide=id==='bay',near=y<.82
    if(near&&drift()<(tide?.058:.0085)){
      const ry=Math.atan2(a,b)+.302*(drift()-.5),s=.65+drift()*.77
      const dx=Math.cos(ry)*s,dz=-Math.sin(ry)*s
      const ends=[h(x-dx,z-dz),h(x+dx,z+dz)]
      if(ends.every(v=>Math.abs(y-v)<.05*s)){
        groups[5].poses.push({x,y:y-5-s*.066,z,ry,s})
        continue
      }
    }
    if(tide&&near&&drift()<.33){
      groups[6].poses.push({x,y:y-5-.014,z,ry:drift()*6.28,s:.68+1.13*drift()})
    }else if(!near&&drift()<.24&&Math.sin(.12*x)+Math.cos(.082*z)>.113){
      for(let j=0;j<4;j++){
        const u=x+3.31*(drift()-.5),v=z+3.31*(drift()-.5),ground=h(u,v)
        if(ground>.78)groups[4].poses.push({x:u,y:ground-5-.036,z:v,ry:drift()*6.28,s:.64+drift()*.89})
      }
    }
  }
  for(const [i,group] of groups.entries())settle(terrain,group,[.14,.08,.068,.054,.047,.04,.025][i],i===3||i===6)
  return base.concat(groups.filter(e=>e.poses.length))
}

