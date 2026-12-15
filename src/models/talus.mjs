import {kit,rng} from '../mesh.mjs'
import {ledgeCore} from '../botany.mjs'
import {heightAt} from '../heightfield.mjs'
import {settle} from './contact.mjs'

// On a steep wall the exposed edge follows the contour. A cluster continues
// across several samples, with loose debris at a shallower angle below it.
// The original height survey remains the source of engineering quantities.
export function escarpment(land,id,noise){
  if(id==='delta')return []
  const groups=Array.from({length:8},(_,i)=>{
    const k=kit('Crag '+['shelves','fracture','schist','flute','buttress','spur','scree','fan'][i])
    ledgeCore(k,i)
    return {g:k.finish(),layer:'wild',poses:[]}
  })
  const mountain=id==='fjord',r=rng(mountain?38161:18487)
  const {p,n}=land
  for(let j=0;j<p.length;j+=3){
    const x=p[j],y=p[j+1],z=p[j+2],up=n[j+1]
    if(y<-.87||up>.925||Math.hypot(x,z)>786||Math.abs(x)>634||Math.abs(z)>634)continue
    const base=up>.774
    const density=base?.016:up>.682?.042:up>.552?.067:.085
    if(r()>density)continue
    const strike=noise(.012*x+.003*z,.023*z)
    const rock=.68*strike+.62*noise(.034*x+.013*y,.032*z+.005*x)+.38*noise(.01*z+.13,.05*y)
    if(rock<r()*.81-.57+(up-.53)*.47)continue
    const yaw=Math.atan2(-n[j],-n[j+2])
    const sx=Math.sin(yaw),sz=Math.cos(yaw)
    const size=base?3+6*r():(.86+r()*.26)*(mountain?8.4:6.3)*(1+.52*r()+.43*rock)
    const pitch=strike*.25
    const count=base?1+Math.floor(r()*3):2+Math.floor(r()*(1.83+rock))
    const run=r()>.6
    for(let i=0;i<count;i++){
      const loose=base||i>1&&up>.618&&r()<.32
      const along=i?(r()-.5)*size*(run?1.79:.85):0
      const climb=i?(r()-.5)*size*(run?.94:2.13)*up:0
      const a=x+sz*along+sx*climb,b=z-sx*along+sz*climb,h=heightAt(land,a,b)
      const s=size*(i?.42+.54*r():1)
      if(h<1.53+.4*s)continue
      const choose=loose?6+(r()<.5?0:1):Math.floor(3*r())+(r()+strike*.35>.52?3:0)
      const ry=yaw+pitch+(r()-.5)*(loose?5.9:.62)
      const depth=(loose?.02:(.062+.072*r())/Math.max(.46,up))*s
      groups[choose].poses.push({x:a,z:b,y:h-depth,ry,s})
    }
  }
  for(const g of groups)settle(land,g,.145,true)
  return groups.filter(e=>e.poses.length)
}
