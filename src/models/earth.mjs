import {roots,clearance} from './contact.mjs'
// Construction-only cut/fill. Sculpt a working copy at the network and lot
// grades. The source survey is immutable, even across saves and demolitions.
import {preset,presetHeight} from '../presets.mjs'
import {catalog} from '../sim/defs.mjs'
import {clamp} from '../sim/common.mjs'
import {street,nodeKey,inside,junctions,streetHeight,approaches,frontage} from '../sim/land.mjs'
import {bridgeDeck,ferryEnds,rampHeight} from './crossings.mjs'
import {localAxis} from './streets.mjs'

import {heightAt,lower} from '../heightfield.mjs'
export function sampleGrid(g,x,z){return heightAt(g,x,z)}
export function occupied(p){
  return p.status==='open'||p.status==='building'&&p.progress>0
}
export function preparedLandscape(base,projects){
  const sites=projects.filter(occupied)
  if(!sites.length)return base
  const land=base.find(e=>e.layer==='terrain'),original=land.g
  const g={...original,p:original.p.slice(),n:original.n.slice(),c:original.c.slice()}
  const p=g.p,n=Math.round(Math.sqrt(p.length/3))
  const weight=new Float32Array(n*n),height=new Float32Array(n*n),zones=[]
  const affected=new Set()
  const add=(bounds,walk,test,pad=4)=>{
    const [x0,z0,x1,z1]=bounds
    zones.push([x0-walk,z0-walk,x1+walk,z1+walk])
    const l=Math.max(1,lower(p,n,x0-pad-7)),r=Math.min(n-2,lower(p,n,x1+pad+7)+1)
    const start=Math.max(1,lower(p,n,z0-pad-7)),end=Math.min(n-2,lower(p,n,z1+pad+7)+1)
    for(let j=start;j<=end;j++)for(let i=l;i<=r;i++){
      const v=j*n+i,x=p[v*3],z=p[v*3+2],y=p[v*3+1]
      const dx=Math.max(x0-x,0,x-x1),dz=Math.max(z0-z,0,z-z1)
      const outside=Math.hypot(dx,dz)
      const f=clamp(1-(outside-1.72)/pad,0,1)
      if(f<=0)continue
      const proposed=test(x,z,y)
      if(proposed==null)continue
      const amount=f*f*(3-2*f),target=y+(proposed-y)*amount
      // Shared kerbs must never crop through either neighbour's surface.
      if(amount>weight[v]+.001||amount>=weight[v]-.001&&target<height[v])height[v]=target
      weight[v]=Math.max(weight[v],amount)
      affected.add(v);affected.add(v-1);affected.add(v+1);affected.add(v-n);affected.add(v+n)
    }
  }
  const lines=sites.filter(p=>p.points&&p.type!=='rail')
  const joints=junctions(lines)
  const radius=pos=>joints.get(nodeKey(...pos)).radius
  for(const p of sites){
    if(p.type==='rail'){
      if(p.underground)continue
      // Keep the river and the natural slopes below the deck. Remove any
      // trees in the train's clearance envelope, no kilometre-wide grading.
      const [a,b]=p.points,w=catalog.rail.w*.5
      zones.push([Math.min(a[0],b[0])-w,Math.min(a[1],b[1])-w,Math.max(a[0],b[0])+w,Math.max(a[1],b[1])+w])
      for(const [i,q] of p.points.entries()){
        const {pt}=localAxis(q,p.points[1-i])
        const [x0,,z0]=pt(-7,7),[x1,,z1]=pt(7,16.82)
        add([Math.min(x0,x1),Math.min(z0,z1),Math.max(x0,x1),Math.max(z0,z1)],1.24,(x,z,y)=>Math.min(y,q[2]-.194),2.79)
      }
      continue
    }
    if(p.rect){
      add(p.rect,2.5,()=>p.y-.136,5)
      if(p.walk){
        const [dx,dz]=p.door,[x,z]=p.walk
        const [fx,fz]=frontage(p.turn)
        for(const [off,width] of approaches(p)){
          const l=width*.5+.11,ax=off*fz,az=-off*fx
          add([Math.min(dx,x)+ax-l*Math.abs(fz),Math.min(dz,z)+az-l*Math.abs(fx),Math.max(dx,x)+ax+l*Math.abs(fz),Math.max(dz,z)+az+l*Math.abs(fx)],1.71,()=>p.y-.127,2.7)
        }
      }
      continue
    }
    for(let i=1;i<p.points.length;i++){
      const a=p.points[i-1],b=p.points[i],r=p.type==='ferry'?10.8:catalog[p.type].w/2
      const {len,cos,sin}=localAxis(a,b),l=radius(a),u=len-radius(b)
      const bounds=[Math.min(a[0],b[0])-r,Math.min(a[1],b[1])-r,Math.max(a[0],b[0])+r,Math.max(a[1],b[1])+r]
      const ends=p.type==='ferry'?ferryEnds(p):null
      add(bounds,2.04,(x,z,y)=>{
        const t=(x-a[0])*sin+(z-a[1])*cos
        if(p.type==='bridge')return y>bridgeDeck(p,t)-.534?bridgeDeck(p,t)-.534:null
        if(p.type==='ferry'){
          if(t>ends[0]&&t<ends[1])return Math.min(y,-6.417)
          const far=t>ends[0]
          return Math.min(y,rampHeight(p,far?1:0,far?len-t:t)-.49)
        }
        const h=streetHeight(a,b,l,u,t)
        // The upper deck has its own supports. Raising the terrain here
        // would bury the ground-level street below the overpass.
        if(p.shape==='flyover')return y>h-.26?h-.26:null
        return h-.246
      },3.72)
    }
  }
  for(const v of affected){
    if(weight[v]<.001)continue
    p[v*3+1]=height[v]
    const land=height[v]>-4.81
    if(land&&weight[v]>.62&&original.p[v*3+1]<-4.6)g.c.set([117,92,53,255],v*4)
  }
  for(const v of affected){
    if(v<n||v>=n*(n-1))continue
    const a=(p[(v-1)*3+1]-p[(v+1)*3+1])/(p[(v+1)*3]-p[(v-1)*3])
    const b=(p[(v-n)*3+1]-p[(v+n)*3+1])/(p[(v+n)*3+2]-p[(v-n)*3+2])
    const scale=1/Math.hypot(a,1,b)
    g.n.set([a*scale,scale,b*scale],v*3)
  }
  // A cut may uncover one end of a rush bed or a stone without affecting
  // its centre. Test each rooted part around the changed cells. Leave the
  // original placements intact for removing the road and reloading saves.
  const disturbed=new Uint8Array(n*n)
  for(const v of affected){
    if(weight[v]===0)continue
    const i=v%n,j=(v-i)/n
    const a=Math.max(0,i-5),b=Math.min(n,i+6)
    for(let row=Math.max(0,j-5);row<Math.min(n,j+6);row++)disturbed.fill(1,row*n+a,row*n+b)
  }
  // A boulevard can have dozens of road segments. Limit exact footprint
  // tests to the bins touched by a tree or rock, including its own radius.
  // Keep the inclusive inside() test at both sides of a bin boundary.
  const cell=x=>Math.floor(x/32),bins=new Map()
  for(const rect of zones){
    const a=cell(rect[0]),b=cell(rect[1]),c=cell(rect[2]),d=cell(rect[3])
    for(let j=b;j<=d;j++)for(let i=a;i<=c;i++){
      const key=i+4096*j
      if(!bins.has(key))bins.set(key,[])
      bins.get(key).push(rect)
    }
  }
  function encroaches(x,z,r){
    const a=cell(x-r-1e-7),b=cell(z-r-1e-7),c=cell(x+r+1e-7),d=cell(z+r+1e-7)
    for(let j=b;j<=d;j++)for(let i=a;i<=c;i++){
      const candidates=bins.get(i+4096*j)
      if(candidates)for(const box of candidates)if(inside(box,x,z,r))return true
    }
    return false
  }
  return base.map(e=>{
    if(e===land)return {...e,g}
    if(e.layer!=='wild')return e
    const contacts=roots(e.g)
    const poses=e.poses.filter(where=>{
      if(encroaches(where.x,where.z,where.s*.67))return false
      const x=lower(p,n,where.x),z=lower(p,n,where.z)
      if(!disturbed[x+n*z])return true
      return Math.abs(sampleGrid(g,where.x,where.z)-sampleGrid(original,where.x,where.z))<.18&&clearance(g,contacts,where)<=0
    })
    return {...e,poses}
  })
}
