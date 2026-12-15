import {heightAt} from '../heightfield.mjs'

// One contact per disjoint rooted part of a plant or group of stones. Weld
// only for this test so sharp edges with split normals remain sharp in play.
export function roots(g){
  const {p,i}=g,locations=new Map(),parent=[]
  function root(a){
    while(parent[a]!==a)a=parent[a]=parent[parent[a]]
    return a
  }
  for(let j=0;j<p.length;j+=3){
    const k=p[j]+','+p[j+1]+','+p[j+2]
    if(!locations.has(k))locations.set(k,j/3)
    parent.push(locations.get(k))
  }
  for(let j=0;j<i.length;j+=3){
    const a=root(i[j])
    parent[root(i[j+1])]=a
    parent[root(i[j+2])]=a
  }
  const contacts=new Map()
  for(let j=0;j<parent.length;j++){
    const id=root(j)
    if(!contacts.has(id)||p[3*j+1]<p[contacts.get(id)+1])contacts.set(id,3*j)
  }
  return [...contacts.values()].filter(k=>p[k+1]<=.001).map(j=>[p[j],p[j+1],p[j+2]])
}
// Rotate the local Y axis onto the site normal, after the authored yaw.
// Store a single quaternion per sloping placement, shared by WebGL and glTF.
function align(terrain,p){
  const {x,z,s,ry}=p,d=.42*s
  const gx=(heightAt(terrain,x+d,z)-heightAt(terrain,x-d,z))/(2*d)
  const gz=(heightAt(terrain,x,z+d)-heightAt(terrain,x,z-d))/(2*d)
  if(gx*gx+gz*gz<1e-5)return
  const w=1+Math.hypot(1,gx,gz),norm=1/Math.hypot(gx,gz,w)
  const a=Math.cos(ry*.5)*norm,b=Math.sin(ry*.5)*norm
  p.qx=-gz*a-gx*b;p.qy=w*b;p.qz=gx*a-gz*b;p.qw=w*a
}
export function clearance(terrain,support,p){
  const {x,y,z,s,qx:a=0,qy:b=Math.sin(p.ry/2),qz:c=0,qw:d=Math.cos(p.ry/2)}=p
  let gap=-Infinity
  for(const [u,h,v] of support){
    const i=2*(b*v-c*h),j=2*(c*u-a*v),k=2*(a*h-b*u)
    const xx=x+s*(u+d*i+b*k-c*j),zz=z+s*(v+d*k+a*j-b*i)
    const yy=y+s*(h+d*j+c*i-a*k)
    gap=Math.max(gap,yy-heightAt(terrain,xx,zz))
  }
  return gap
}
export function settle(terrain,group,maxDrop,tilt){
  const contacts=roots(group.g)
  group.poses=group.poses.filter(p=>{
    if(tilt)align(terrain,p)
    const drop=clearance(terrain,contacts,p)+.002
    if(drop>maxDrop*p.s)return false
    if(drop>0)p.y-=drop
    return true
  })
}
