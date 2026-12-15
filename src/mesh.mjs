import {edgeProfile,tubes} from './baked/profiles.mjs'
import {bakedMesh} from './bake.mjs'
let workshop=null
// Optional authoring pass. No solid metadata is stored in a browser mesh.
export function inspectMeshes(visitor){workshop=visitor}
// All dimensions in metres. Positive Y is up, Z is south. Colours enter as sRGB.
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const sub = (a,b) => a.map((x,i)=>x-b[i])
const unit = v => {const n=Math.hypot(...v)||1;return v.map(x=>x/n)}
export function shade(hex,t) {
  const f = n=>Math.min(255,Math.max(0,Math.round((hex>>n&255)*t)))
  return (f(16)<<16)|(f(8)<<8)|f(0)
}
export function mix(a,b,t) {
  const f=n=>Math.round((a>>n&255)*(1-t)+(b>>n&255)*t)
  return (f(16)<<16)|(f(8)<<8)|f(0)
}
export function rng(seed) {
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}
const lut=Array.from({length:256},(_,v)=>Math.round(255*(v<11?v/3294.6:((v/255+0.055)/1.055)**2.4)))
export function kit(name,emissions=false) {
  let p=[],n=[],c=[],i=[]
  const solids=workshop?[]:null
  const simplified=name.endsWith(' distance')
  function pt(v,N,col) {
    p.push(v[0],v[1],v[2]);n.push(N[0],N[1],N[2]);c.push(lut[col>>16&255],lut[col>>8&255],lut[col&255],255)
  }
  function component({p:coords,n:normals,rgb,i:faces}){
    const first=p.length/3
    for(let j=0;j<coords.length;j+=3){
      pt(coords.subarray(j,j+3),normals.subarray(j,j+3),rgb[j]<<16|rgb[j+1]<<8|rgb[j+2])
    }
    for(const index of faces)i.push(first+index)
  }
  function face(a,b,d,e,col) {
    const normal=unit(cross(sub(b,a),sub(d,a))),j=p.length/3
    if(!normal.some(Boolean))return
    pt(a,normal,col);pt(b,normal,col);pt(d,normal,col)
    i.push(j,j+1,j+2)
    if(e){pt(e,normal,col);i.push(j,j+2,j+3)}
  }
  const tri=(a,b,c,color)=>face(a,b,c,null,color)
  const quad=(a,b,c,d,color)=>face(a,b,c,d,color)
  function box(x,y,z,w,h,d,col,ry=0,rx=0,rz=0) {
    const A=Math.cos(ry),B=Math.sin(ry),C=Math.cos(rx),D=Math.sin(rx),E=Math.cos(rz),F=Math.sin(rz)
    const X=A*E+B*D*F,Y=C*F,Z=A*D*F-B*E
    const U=B*D*E-A*F,V=C*E,W=A*D*E+B*F
    const J=B*C,K=-D,L=A*C
    const min=Math.min(w,h,d),max=Math.max(w,h,d)
    // Real-world edge widths, independent of aspect ratio. Leave rails,
    // boards, mullions and markings crisp. The far mesh keeps only the flats.
    const cut=simplified||min<.28||max<.88?0:Math.min(.072,.066*min,.024+max*.0023)
    const j=p.length/3,verts=edgeProfile.verts,faces=cut?edgeProfile.bevel:edgeProfile.flat
    if(solids&&min>.035)solids.push([x,y,z,w*.5,h*.5,d*.5,cut,X,Y,Z,U,V,W,J,K,L])
    const cr=lut[col>>16&255],cg=lut[col>>8&255],cb=lut[col&255]
    for(let t=0;t<verts.length;t+=3){
      const a=verts[t],b=verts[t+1],q=verts[t+2]
      const sx=a<0?-1:1,sy=b<0?-1:1,sz=q<0?-1:1
      const dx=sx*(w*.5-(a*sx===4?0:cut)),dy=sy*(h*.5-(b*sy===4?0:cut)),dz=sz*(d*.5-(q*sz===4?0:cut))
      p.push(x+X*dx+U*dy+J*dz,y+Y*dx+V*dy+K*dz,z+Z*dx+W*dy+L*dz)
      if(a*sx===4)n.push(X*sx,Y*sx,Z*sx)
      else if(b*sy===4)n.push(U*sy,V*sy,W*sy)
      else n.push(J*sz,K*sz,L*sz)
      c.push(cr,cg,cb,255)
    }
    for(let t=0;t<faces.length;t++)i.push(j+faces[t])
  }
  function tube(a,b,r0,r1,col,s,ry){
    const delta=sub(b,a),len=Math.hypot(...delta)
    if(len<1e-7||!r0&&!r1)return
    const N=unit(delta),u=unit(cross(N,Math.abs(N[2])<0.9?[0,0,1]:[1,0,0])),v=cross(N,u)
    const shell=tubes[s]
    if(!shell)throw Error('Missing Blender profile '+s+' in '+name)
    const [ring,cap]=shell,co=Math.cos(ry),si=Math.sin(ry)
    const smooth=s>=8&&r0&&r1,bottom=[],top=[]
    const j=p.length/3,taper=(r0-r1)/len,scale=1/Math.sqrt(1+taper*taper)
    for(let m=0;m<s;m++){
      const ta=ring[m*2]*co+ring[m*2+1]*si,tb=ring[m*2+1]*co-ring[m*2]*si
      const dx=ta*u[0]+tb*v[0],dy=ta*u[1]+tb*v[1],dz=ta*u[2]+tb*v[2]
      const low=r0?[a[0]+dx*r0,a[1]+dy*r0,a[2]+dz*r0]:a
      const high=r1?[b[0]+dx*r1,b[1]+dy*r1,b[2]+dz*r1]:b
      bottom.push(low);top.push(high)
      if(smooth){
        const outward=[(dx+N[0]*taper)*scale,(dy+N[1]*taper)*scale,(dz+N[2]*taper)*scale]
        pt(low,outward,col);pt(high,outward,col)
      }
    }
    for(let m=0;m<s;m++){
      const next=(m+1)%s
      if(smooth){
        const k=j+2*m,l=j+2*next
        i.push(k,l,l+1,k,l+1,k+1)
      }else if(r1&&r0)quad(bottom[m],bottom[next],top[next],top[m],col)
      else if(r0)tri(bottom[m],bottom[next],b,col)
      else tri(a,top[next],top[m],col)
    }
    // Blender triangulates the caps without a redundant centre vertex. Keep
    // one shared border per cap and separate normals on the rolled surface.
    if(r0){
      const k=p.length/3,inward=[-N[0],-N[1],-N[2]]
      for(const pos of bottom)pt(pos,inward,col)
      for(let m=0;m<cap.length;m+=3)i.push(k+cap[m],k+cap[m+2],k+cap[m+1])
    }
    if(r1){
      const k=p.length/3
      for(const pos of top)pt(pos,N,col)
      for(const vertex of cap)i.push(k+vertex)
    }
  }
  function cyl(x,y,z,rt,rb,h,col,s=12,ry=0){tube([x,y-h/2,z],[x,y+h/2,z],rb,rt,col,s,ry)}
  function beam(a,b,r,col,s=8){tube(a,b,r,r,col,s,0)}
  function grid(nx,nz,sample) {
    // Dedicated grids have exact sizes. Avoid growing four boxed arrays
    // and copying them again while a second city is still on screen.
    if(!p.length&&!i.length&&nx*nz>=30000){
      const count=(nx+1)*(nz+1)
      p=new Float32Array(3*count);n=new Float32Array(3*count);c=new Uint8Array(4*count)
      i=count<65536?new Uint16Array(6*nx*nz):new Uint32Array(6*nx*nz)
      let v=0,f=0
      for(let z=0;z<=nz;z++)for(let x=0;x<=nx;x++,v++){
        const [pos,normal,col]=sample(x,z)
        p.set(pos,v*3);n.set(normal,v*3)
        c[v*4]=lut[col>>16&255];c[v*4+1]=lut[col>>8&255];c[v*4+2]=lut[col&255];c[v*4+3]=255
        if(x&&z){
          i[f++]=v-nx-2;i[f++]=v-1;i[f++]=v
          i[f++]=v-nx-2;i[f++]=v;i[f++]=v-nx-1
        }
      }
      return
    }
    const offset=p.length/3
    for(let z=0;z<=nz;z++) for(let x=0;x<=nx;x++){
      const [pos,normal,color] = sample(x,z)
      pt(pos,normal,color)
      if(x&&z){const j=offset+z*(nx+1)+x;i.push(j-nx-2,j-1,j,j-nx-2,j,j-nx-1)}
    }
  }
  const lights=[],dials=[],lit=[],plates=[]
  function plaque(x,y,z,w,h,heading,role,text){
    plates.push({x,y,z,w,h,heading,role,text})
  }
  // Linear colour for small powered surfaces, packed only on vehicles.
  // Building windows use instance-specific data from the utility grid.
  function shine(color,draw){
    const first=p.length
    draw()
    if(emissions)lit.push({first,end:p.length,color})
  }
  // Keep the static hand meshes for Blender and record their exact vertex
  // spans. The game can then turn just those vertices in the facade plane.
  function hand(a,b,r,color,segments,angle,period){
    const first=p.length
    beam(a,b,r,color,segments)
    const c=Math.cos(angle),s=Math.sin(angle)
    const initial=Math.atan2(c*(b[0]-a[0])-s*(b[2]-a[2]),b[1]-a[1])
    dials.push({first,end:p.length,origin:a,c,s,initial,period})
  }
  function light(x,y,z,ground,radius=5,style=0,slopeX=0,slopeZ=0){
    lights.push({x,y,z,ground,radius,style,slopeX,slopeZ})
  }
  function finish(signals){
    if(!p.length||!p.every(Number.isFinite)||!n.every(Number.isFinite))throw Error('Bad mesh '+name)
    const g=p instanceof Float32Array?{name,p,n,c,i}:{name,p:new Float32Array(p),n:new Float32Array(n),c:new Uint8Array(c),i:p.length/3<65536?new Uint16Array(i):new Uint32Array(i)}
    if(lights.length)g.lights=lights
    if(plates.length)g.plates=plates
    if(dials.length)g.dials=dials
    if(signals)g.signals=signals
    if(lit.length){
      const v=g.radiance=new Uint8Array(p.length)
      for(const {first,end,color} of lit)for(let j=first;j<end;j+=3){
        v[j]=color>>16&255;v[j+1]=color>>8&255;v[j+2]=color&255
      }
    }
    p=n=c=i=null
    if(workshop){workshop(g,solids);return g}
    return bakedMesh(g)
  }
  return {component,tri,quad,box,cyl,beam,grid,light,hand,plaque,shine,finish,colorSize:()=>c.length}
}
