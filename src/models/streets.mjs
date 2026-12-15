import {streetSpecies} from '../botany.mjs'
import {stormGrate} from './ornaments.mjs'
import {shelter} from './shelters.mjs'
// All geometry is generated from the same [east,south,height] civil survey
// used by routing. Local Z follows the centre line, Y stays vertical.
import {kit,shade} from '../mesh.mjs'
import {catalog} from '../sim/defs.mjs'
import {street,nodeKey,distance,frontage,junctions,streetHeight,approaches} from '../sim/land.mjs'
import {clamp} from '../sim/common.mjs'
import {entry,pose,grow} from './parcels.mjs'
import {transform,pair,row,palette} from './craft.mjs'

export const paving={asphalt:0x565e64,edge:0x757e80,median:0xe3b953,line:0xeee8d2,kerb:0xd7d1bb,slab:0xc3c1b2,brick:0xb4ac98,iron:0x415159,signal:0x263c43}
export function localAxis(a,b){
  const r=Math.atan2(b[0]-a[0],b[1]-a[1]),len=distance(a,b),sin=Math.sin(r),cos=Math.cos(r)
  const pt=(x,z,y)=>[a[0]+x*cos+z*sin,y,a[1]+z*cos-x*sin]
  const height=z=>a[2]+(b[2]-a[2])*z/len
  return {r,len,pt,height,cos,sin}
}
export function strip(k,x0,x1,z0,z1,y0,y1,thickness,col,wall=col){
  if(z1-z0<.002||x1-x0<.002)return
  const U=(x,z,y)=>[x,y,z],q=k.quad
  const a=U(x0,z1,y1),b=U(x1,z1,y1),c=U(x1,z0,y0),d=U(x0,z0,y0)
  q(a,b,c,d,col)
  if(!thickness)return
  const A=U(x0,z1,y1-thickness),B=U(x1,z1,y1-thickness),C=U(x1,z0,y0-thickness),D=U(x0,z0,y0-thickness)
  q(A,B,b,a,wall);q(B,C,c,b,wall);q(C,D,d,c,wall);q(D,A,a,d,wall);q(D,C,B,A,wall)
}
export function boulevardLamp(k,x,y,z,tall=false,slope=0){
  const C=paving,S=x>0?-1:1,top=y+(tall?8.741:6.631)
  k.cyl(x,y+.401,z,.149,.212,.792,C.iron,8)
  k.cyl(x,(top+y)*.5,z,.058,.098,top-y,C.signal,8)
  k.beam([x,top-.271,z],[x+S*1.024,top+.097,z],.071,C.iron,6)
  k.beam([x+S*1.024,top+.097,z],[x+S*1.743,top+.11,z],.066,C.iron,6)
  k.box(x+S*1.888,top+.077,z,1.025,.131,.339,C.iron)
  k.box(x+S*1.93,top-.007,z,.801,.059,.307,0xffedc1)
  k.light?.(x+S*1.93,top-.03,z,y-.112,tall?9.6:7.48,0,0,slope)
}
function signal(f,x,y,z,direction,name,k,key){
  const ranges=[]
  k.signals??=[]
  k.signals.push({key,east:!!(direction%2),ranges})
  const C=paving,b=f.box
  f.cyl(x,y+1.724,z,.057,.093,3.417,C.iron,8)
  b(x,y+3.15,z,.53,1.27,.249,C.signal)
  for(let j=0;j<3;j++){
    const a=j===(direction%2?0:2),start=k.colorSize()
    f.beam([x,y+3.536-j*.383,z+.117],[x,y+3.536-j*.383,z+.172],.139,a?(j?0x43c482:0xe7714e):0x354e55,10)
    ranges.push([start,k.colorSize()])
    b(x,y+3.729-j*.383,z+.218,.402,.038,.308,C.iron)
  }
  b(x,y+1.359,z+.119,.22,.351,.174,C.median)
  if(!name)return
  // Reflective street-name blade. The signal faces traffic entering from
  // this arm, so the name belongs to the transverse street.
  f.cyl(x,y+3.994,z,.056,.061,.556,C.iron,8)
  b(x,y+4.253,z,2.764,.739,.143,C.iron)
  b(x,y+4.253,z+.071,2.715,.681,.051,0xebe9d4)
  b(x,y+4.253,z+.098,2.633,.596,.029,direction%2?0x385875:0x116462)
  for(const h of [-1,1]){
    b(x+h*1.209,y+4.253,z-.092,.052,.614,.064,C.iron)
    b(x+h*.088,y+4.253,z-.093,.044,.704,.05,C.signal)
  }
  f.plaque(x,y+4.253,z+.119,2.621,.583,0,direction%2?'blue':'green',name)
}
function junction(k,n,low,names){
  const C=paving,[x,z,y]=n.a,g=transform(k,x,y,z),r=n.radius
  g.box(0,-.211,0,r*2,.532,r*2,C.asphalt)
  const arms=new Set(n.arms.map(q=>q.dir))
  const half=n.width===18?6.61:3.63
  for(let i=0;i<4;i++){
    const t=transform(g,0,0,0,i*Math.PI/2)
    if(!arms.has(i)){
      // A closed-facing side of a T or L carries an uninterrupted pavement.
      t.box(0,.123,(half+r)/2,half*2,.155,r-half,C.slab)
      t.box(0,.154,half,half*2,.152,.214,C.kerb)
    }
    const wide=n.arms.find(a=>a.dir===i)?.type==='avenue'
    const width=wide?6.61:3.63,other=n.arms.find(a=>a.dir===(i+1)%4)?.type==='avenue'?6.61:3.63
    const ix=arms.has(i)?width:half,iz=arms.has((i+1)%4)?other:half
    const p=(a,b,h)=>[a,h,b]
    const a=p(ix+1.051,iz,.201),b=p(r,iz,.201),c=p(r,r,.201),d=p(ix,r,.201),e=p(ix,iz+1.051,.201)
    t.quad(d,c,b,a,C.slab);t.tri(d,a,e,C.slab)
    t.quad(p(ix,iz+1.051,.047),p(ix+1.051,iz,.047),a,e,C.kerb)
    t.box(ix,.139,(r+iz+1.051)/2,.14,.161,r-iz-1.051,C.kerb)
    t.box((r+ix+1.051)/2,.139,iz,r-ix-1.051,.161,.14,C.kerb)
    if(!low&&n.arms.length>=3&&arms.has(i)){
      const cross=n.arms.find(q=>q.dir===(i+1)%4)||n.arms.find(q=>q.dir===(i+3)%4)
      signal(t,ix+.916,.203,iz+1.078,i,names.get(cross?.id),k,n.key)
    }
  }
}
const paint=(k,h,x,z,w,d,c,offset=.069)=>strip(k,x-w/2,x+w/2,z-d/2,z+d/2,h(z-d/2)+offset,h(z+d/2)+offset,0,c)
function crossing(k,h,at,sign,half,low){
  const line=(x,z,w,d,c)=>paint(k,h,x,z,w,d,c,.076)
  const n=half>5?17:10
  row(n,(2*half-.45)/n,x=>line(x,at+sign*1.179,.399,1.933,paving.line))
  line(sign*half*.51,at+sign*2.728,half*.931,.267,paving.line)
  if(low)return
  for(const t of [-1,1]){
    const x=(half+.65)*t
    row(5,.29,u=>paint(k,h,x,at+sign*1.109+u,.846,.208,0xe6bb65,.221))
  }
}
export function pavements(projects){
  const access=[]
  for(const p of projects){
    if(p.underground){
      if(p.status==='open'||p.status==='building')for(const [x,z,,r] of p.portals)
        access.push({x,z,dx:Math.sin(r),dz:Math.cos(r),w:4.8,cars:false,id:p.id})
      continue
    }
    if(p.type==='rail'&&p.status==='open')for(const [i,a] of p.points.entries()){
      const {sin,cos}=localAxis(a,p.points[1-i]),w=p.kerbs?.[i]||6
      access.push({x:a[0]+sin*w,z:a[1]+cos*w,dx:-sin,dz:-cos,w:8.62,cars:false,id:p.id})
    }
    if(!p.walk||p.status!=='open'&&!(p.status==='building'&&p.progress>0))continue
    const [dx,dz]=frontage(p.turn)
    for(const [x,w,cars] of approaches(p))access.push({x:p.walk[0]+dz*x,z:p.walk[1]-dx*x,dx,dz,w,cars,id:p.id})
  }
  return access
}
export function curbCuts(access,a,b,w,side,left,right){
  const {cos,sin}=localAxis(a,b)
  const intervals=[]
  for(const v of access){
    if((v.dx*cos-v.dz*sin)*side>-.99)continue
    const sideX=((v.x-a[0])*cos-(v.z-a[1])*sin)*side
    if(Math.abs(sideX-w)>3.09)continue
    const pos=(v.x-a[0])*sin+(v.z-a[1])*cos
    const l=pos-v.w*.5,r=pos+v.w*.5
    if(r<left-.02||l>right+.02)continue
    intervals.push({l:Math.max(l,left),r:Math.min(r,right),cars:v.cars,id:v.id})
  }
  return intervals.sort((m,n)=>m.l-n.l)
}
function ramp(k,t,h,inner,outer,l,r){
  const pt=(u,z,y)=>[u*t,h(z)+y,z]
  const a=pt(inner,l,.071),b=pt(inner,r,.071),c=pt(outer,r,.198),d=pt(outer,l,.198)
  if(t>0)k.quad(a,b,c,d,paving.slab)
  else k.quad(d,c,b,a,paving.slab)
  const A=pt(inner,l,.04),B=pt(inner,r,.04),C=pt(outer,r,.04),D=pt(outer,l,.04)
  k.quad(a,d,D,A,paving.edge);k.quad(c,b,B,C,paving.edge)
  k.quad(b,a,A,B,paving.kerb)
}

// Street inspection and mesh generation share the survey. No guessed
// roadside clearances in the camera code.
const clearOfDoors=(slots,left,right)=>(z,pad)=>z>left+pad&&z<right-pad&&!slots.some(s=>z>s.l-pad&&z<s.r+pad)
function furniture(first,last,left,right,index,t,free,stops){
  const L=right-left
  const hasStop=stops?.has(t<0?first.key+'>'+last.key:last.key+'>'+first.key)
  if(hasStop&&L>6.7){
    const candidates=[Math.min(5.66,L*.5),8.6,11.9,14.7,16.9,3.1].map(d=>t<0?left+d:right-d)
    let stop=candidates.find(u=>free(u,2.47))
    if(stop==null){
      for(let d=2.5;d<L-2.47;d+=.2){
        const u=t<0?left+d:right-d
        if(free(u,2.47)){stop=u;break}
      }
    }
    if(stop!=null){
      const p=t<0?right-2.6:left+2.6
      const route=stops.get?.(t<0?first.key+'>'+last.key:last.key+'>'+first.key)
      return {stop,route,lamp:L>13&&free(p,.67)&&Math.abs(stop-p)>2.65?p:null}
    }
  }
  const p=left+L*.607,q=left+L*(t===1?.311:.76)
  return {lamp:L>7&&(index+(t===1?1:0))%2===0&&free(p,.74)?p:null,tree:L>9&&free(q,1.46)?q:null}
}
export function stopSites(projects){
  const roads=projects.filter(p=>p.points&&p.status==='open')
  const out=new Set()
  const objects=streetObjects(roads,junctions(roads),pavements(projects),{has:()=>true})
  for(const q of objects)if(q.kind==='shelter')
    out.add(q.side>0?q.segment:q.segment.split('>').reverse().join('>'))
  return out
}
export function streetObjects(roads,nodes,access,stops){
  const out=[]
  for(const p of roads){
    if(!street(p))continue
    const wide=p.type==='avenue',w=wide?9:6,half=wide?6.61:3.63
    for(let i=1;i<p.points.length;i++){
      const a=p.points[i-1],b=p.points[i],{len,pt}=localAxis(a,b)
      const first=nodes.get(nodeKey(...a)),last=nodes.get(nodeKey(...b)),left=first.radius,right=len-last.radius
      if(right<=left)continue
      function add(x,t,r,kind){
        const [px,,pz]=pt(x,t,0)
        out.push({x:px,z:pz,r,kind,segment:first.key+'>'+last.key,u:t,side:-Math.sign(x)})
      }
      for(const side of [-1,1]){
        const free=clearOfDoors(curbCuts(access,a,b,w,side,left,right),left,right)
        const {stop,lamp,tree}=furniture(first,last,left,right,i,side,free,p.shape?null:stops)
        if(tree!=null&&!p.shape)add(side*(w-.827),tree,.47,'tree')
        if(lamp!=null)add(side*(half+.589),lamp,.27,'lamp')
        if(stop!=null){
          for(const d of [-1.5,0,1.5])add(side*(w-.731),stop+d,.89,'shelter')
        }
      }
    }
  }
  return out
}
// At a bend, planes through the angular bisectors cut the ends of each
// ribbon. Carry the kerbs and paint through the same cut as the asphalt.
// Keep posts vertical and the measured grade unchanged along the centre.
export function roadFrame(k,p,index,r,len){
  const a=p.points[index-1],b=p.points[index],g=transform(k,a[0],0,a[1],r)
  if(p.shape!=='curve')return g
  const start=index>1?Math.tan((r-localAxis(p.points[index-2],a).r)*.5):0
  const end=index<p.points.length-1?Math.tan((r-localAxis(b,p.points[index+1]).r)*.5):0
  if(Math.abs(start)+Math.abs(end)<1e-6)return g
  const map=([x,y,z])=>[x,y,z+x*(start+(end-start)*z/len)]
  return {...g,quad:(a,b,c,d,col)=>g.quad(map(a),map(b),map(c),map(d),col),
    tri:(a,b,c,col)=>g.tri(map(a),map(b),map(c),col)}
}
export function flyoverPiers(k,p,low){
  const [x,z]=p.points[0],{r}=localAxis(p.points[0],p.points.at(-1))
  const g=transform(k,x,0,z,r),w=catalog[p.type].w
  const wall=0xc0beb1,shadow=0x878f8e,steel=0x395960
  for(const [d,base] of p.supports){
    const at=p.points[(d-10)/20],seat=at[2]-1.04,top=seat-.76
    const pier=transform(g,0,0,d)
    pier.box(0,seat-.391,0,w*.85,.762,1.503,wall)
    pair(t=>{
      const x=t*w*.244
      pier.box(x,(base+top)/2,0,1.993,top-base,1.402,wall)
      pier.box(x,base+.32,0,2.275,.65,1.691,shadow)
      pier.box(x,seat+.047,0,1.331,.202,1.079,steel)
      if(low)return
      for(const b of [-1,1]){
        pier.box(x+b*.714,(base+top)*.5,-.697,.092,top-base,.03,shadow)
        pier.box(x+b*.714,(base+top)*.5,.697,.092,top-base,.03,shadow)
      }
    })
  }
}
function flyoverSpan(g,h,l,r,w,low){
  const stripAt=(x,half,depth,offset,c,side=c)=>strip(g,x-half,x+half,l,r,h(l)+offset,h(r)+offset,depth,c,side)
  const steel=0x42676a
  pair(t=>{
    stripAt(w*t*.488,.913,.713,-.315,steel,0x4c7373)
    stripAt(w*t*.488,1.13,.117,-.928,0x91afaa)
    stripAt(t*(w-.095),.095,.43,.484,0xccc9b9,0xaeb5ad)
    stripAt(t*(w-.072),.083,.095,1.36,paving.iron)
    const n=Math.ceil((r-l)/(low?4.1:1.82))
    for(let j=0;j<n;j++){
      const z=l+(j+.5)*(r-l)/n
      g.box(t*(w-.082),h(z)+.886,z,.087,.883,.099,steel)
      if(!low&&!(j%3))g.box(t*(w-.177),h(z)+.422,z,.087,.113,.217,0xe8b143)
    }
    if(!low)stripAt(t*(w-.062),.038,.063,.886,0x688c87)
  })
}
function roadPiece(k,entries,p,a,b,first,last,index,low,zone,stops,access){
  const {r,len,pt,height}=localAxis(a,b)
  const C=paving,wide=p.type==='avenue',w=wide?9:6,half=wide?6.61:3.63
  const left=first.radius,right=len-last.radius,L=right-left
  const g=roadFrame(k,p,index,r,len)
  if(L<=0)return
  const h=t=>streetHeight(a,b,left,right,t)
  const pave=(x,breadth,up,depth,color,wall=color)=>strip(g,x-breadth*.5,x+breadth*.5,left,right,h(left)+up,h(right)+up,depth,color,wall)
  const line=(x,start,end,width,color,up=.068)=>{
    if(end>start)paint(g,h,x,(start+end)*.5,width,end-start,color,up)
  }
  pave(0,w*2,.055,.386,C.asphalt,C.edge)
  if(p.shape==='flyover')flyoverSpan(g,h,left,right,w,low)
  const xb=first.arms.length>=3&&L>7,xe=last.arms.length>=3&&L>7
  const from=left+(xb?3:0),end=right-(xe?3:0)
  if(xb)crossing(g,h,left,1,half,low)
  if(xe)crossing(g,h,right,-1,half,low)
  pair(t=>{
    const slots=curbCuts(access,a,b,w,t,left,right)
    const free=clearOfDoors(slots,left,right)
    const apron=(l,r,lowered)=>{
      if(r-l<.002)return
      const start=lowered?half+.871:half
      strip(g,Math.min(t*start,t*w),Math.max(t*start,t*w),l,r,h(l)+.198,h(r)+.198,.168,C.slab,C.edge)
      if(lowered)ramp(g,t,h,half,start,l,r)
      else{
        const x=(half+.024)*t
        strip(g,x-.096,x+.096,l,r,h(l)+.218,h(r)+.218,.173,C.kerb)
        if(!low)line(t*(half+.444),l,r,.212,0xd2b77e,.213)
      }
    }
    let lip=left
    for(const v of slots)if(v.cars){
      apron(lip,v.l,false);apron(Math.max(lip,v.l),v.r,true);lip=Math.max(lip,v.r)
    }
    apron(lip,right,false)
    line(t*(half-.247),from,end,.119,C.line)
    line(t*.122,from,end,.093,C.median,.074)
    if(p.busPriority)line(t*(half-.405),from,end,.19,0xb9604b)
    if(wide){
      for(let u=from;u<end;u+=5.5)line(t*3.36,u,Math.min(u+2.9,end),.148,C.line)
    }
    if(!low){
      for(let u=left+1.73;u<right;u+=1.77)if(free(u,.01))paint(g,h,(half+w+.13)*.5*t,u,w-half-.17,.037,C.brick,.211)
      const drain=left+L*.279
      const x=t*(half-.141)
      if(L>6&&free(drain,.5)){
        stormGrate(g,x,drain,h)
      }
      if(wide&&L>12&&xb&&t>0){
        const x=1.751
        paint(g,h,x,from+4,.165,2.612,C.line)
        const z=from+2.213
        g.tri([x,h(z)+.074,z],[x-.449,h(z+.97)+.074,z+.97],[x+.449,h(z+.97)+.074,z+.97],C.line)
      }
    }
    const {stop:pos,lamp,tree,route}=furniture(first,last,left,right,index,t,free,p.shape?null:stops)
    if(pos!=null){
      shelter(g,t*(w-.731),h(pos)+.199,pos,t,low,(b[2]-a[2])/L,route)
      if(!low){
        const sideX=(half-.491)*t
        for(let j=-2;j<=2;j++)paint(g,h,sideX,pos+j*1.068,.134,.792,0xfbc05c,.101)
      }
    }
    if(lamp!=null)boulevardLamp(g,t*(half+.589),h(lamp)+.21,lamp,wide,(b[2]-a[2])/L)
    if(tree!=null&&!p.shape){
      const u=tree,x=(w-.827)*t
      const y=h(u)+.199
      const xyz=pt(x,u,y)
      const border=wide?1.49:1.161
      // Keep the frontage clear at street nodes, where the walking access lands.
      if(!low){
        paint(g,h,x,u,border,1.757,C.kerb,.211)
        paint(g,h,x,u,border-.155,1.51,0x6f8149,.23)
      }
      grow(entries,pose(...xyz,(index*37+t*479)%6,(wide?.862:.713)+(index%4)*.039),streetSpecies+(wide?index%5:index%3===0?5:(index+1)%5),zone)
    }
  })
}
export function appendStreets(...args){
  const work=streetChunks(...args)
  let step
  do step=work.next();while(!step.done)
  return step.value
}
export function* streetChunks(entries,projects,low=false,zone='city',stops=null){
  const roads=projects.filter(p=>p.points&&p.status==='open')
  const nodes=junctions(roads),access=pavements(projects)
  const names=new Map(roads.map(p=>[p.id,p.name]))
  let index=0
  for(const p of roads){
    index++
    if(!street(p))continue
    const k=kit(p.name+' · Street')
    if(p.shape==='flyover')flyoverPiers(k,p,low)
    for(let i=0;i<p.points.length;i++){
      const a=p.points[i],n=nodes.get(nodeKey(...a))
      if(n.radius&&n.owner===p.id)junction(k,n,low,names)
      if(i){
        const prev=p.points[i-1],from=nodes.get(nodeKey(...prev))
        roadPiece(k,entries,p,prev,a,from,n,i,low,zone,stops,access)
      }
    }
    const geometry=k.finish(k.signals)
    entries.push(entry(geometry,'roads',pose(),p.id,zone))
    yield .3*index/roads.length
  }
  return nodes
}
// Derive every driveway lip from the adjoining road profile. The back lip
// stays flush with the lot, while the street lip follows the sloping kerb.
export function roadSampling(projects,nodes){
  const sections=[]
  for(const p of projects){
    if(!street(p)||p.status!=='open')continue
    for(let i=1;i<p.points.length;i++){
      const a=p.points[i-1],b=p.points[i],{cos,sin,len}=localAxis(a,b)
      sections.push({a,b,cos,sin,len,w:catalog[p.type].w*.5,l:nodes.get(nodeKey(...a)).radius,r:len-nodes.get(nodeKey(...b)).radius})
    }
  }
  return sections
}
export function lipAt(sections,p,x){
  const [dx,dz]=frontage(p.turn),u=p.walk[0]+x*dz,v=p.walk[1]-x*dx
  let nearest=Infinity,result={height:p.y,z:0}
  for(const e of sections){
    const {a,b,cos,sin,w,len,l,r}=e
    const edge=(u-a[0])*cos-(v-a[1])*sin
    const t=(u-a[0])*sin+(v-a[1])*cos
    if(Math.abs(dx*cos-dz*sin)<.999||Math.abs(edge)<w-3.1||Math.abs(edge)>w+3.1||t<-w-.02||t>len+w+.02)continue
    const score=Math.abs(Math.abs(edge)-w)+Math.max(-t,t-len,0)
    if(score<nearest){
      result={height:streetHeight(a,b,l,r,t),z:Math.abs(edge)-w}
      nearest=score
    }
  }
  return result
}
export function footway(k,p,sections=[]){
  const {door,walk,turn}=p
  const len=Math.hypot(door[0]-walk[0],door[1]-walk[1])
  if(len<.03)return false
  const g=transform(k,door[0],p.y,door[1],turn*Math.PI/2)
  const top=p.status==='building'?.064:p.type==='factory'?0:.195
  function slab(a,b,color,lift=0){
    const l=lipAt(sections,p,a),r=lipAt(sections,p,b)
    const A=[a,top+lift,-.026],B=[b,top+lift,-.026]
    const C=[b,r.height-p.y+.198+lift,Math.max(.02,len+r.z)+.016]
    const D=[a,l.height-p.y+.198+lift,Math.max(.02,len+l.z)+.016]
    g.tri(D,C,B,color);g.tri(B,A,D,color)
    if(lift)return
    const low=([x,y,z])=>[x,Math.min(-.427,y-.426),z]
    g.quad(D,low(D),low(C),C,paving.edge)
    g.quad(A,low(A),low(D),D,paving.edge)
    g.quad(C,low(C),low(B),B,paving.edge)
    g.quad(B,low(B),low(A),A,paving.edge)
  }
  for(const [x,w,cars] of approaches(p)){
    const n=Math.ceil(w/.84)
    for(let i=0;i<n;i++){
      const a=x-w/2+i*w/n
      slab(a,a+w/n,cars?paving.asphalt:paving.kerb)
    }
    if(cars)pair(t=>{
      const c=x+t*(w/2-.24)
      slab(c-.057,c+.057,paving.line,.02)
    })
  }
  return true
}

