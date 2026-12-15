import {surveyMetro} from './rail.mjs'
import {edition} from './editions.mjs'
import {responsePlan,equip} from './responsePlan.mjs'
import {catalog,step,border,sectors} from './defs.mjs'
import {alive,clamp,check,number,money} from './common.mjs'
import {presetHeight} from '../presets.mjs'

export const snap=(v,grid=step)=>Math.round(v/grid)*grid||0
export const nodeKey=(x,z)=>x+','+z
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export const street=p=>p.type==='road'||p.type==='avenue'
export const crossing=p=>p.type==='ferry'||p.type==='bridge'
export const blocksSite=p=>alive(p)&&!!catalog[p.type]
export const frontage=turn=>[[0,1],[1,0],[0,-1],[-1,0]][turn]
export function extent(type,turn=0){
  const {w,d}=catalog[type]
  return turn%2?[d,w]:[w,d]
}
export function rectangle(x,z,w,d){return [x-w*.5,z-d*.5,x+w*.5,z+d*.5]}
export function intersects(a,b,gap=.15){
  return a[0]<b[2]+gap&&a[2]+gap>b[0]&&a[1]<b[3]+gap&&a[3]+gap>b[1]
}
export function inside(box,x,z,margin=0){return x>=box[0]-margin&&x<=box[2]+margin&&z>=box[1]-margin&&z<=box[3]+margin}
export function corridor(a,b,width){
  return [Math.min(a[0],b[0])-width/2,Math.min(a[1],b[1])-width/2,Math.max(a[0],b[0])+width/2,Math.max(a[1],b[1])+width/2]
}
// Station entrances face the street. Only the width projects sideways,
// never beyond the kerb into the block opposite the headhouse.
function terminalArea(a,b,w){
  const rect=corridor(a,b,w)
  const axis=a[0]===b[0]?1:0
  rect[axis]+=w/2
  rect[axis+2]-=w/2
  return rect
}
export function streetAxis(p){
  const pts=p.points
  return pts[0][0]===pts[1][0]?'z':'x'
}
const hCache=new Map()
export function elevation(region,x,z){
  let field=hCache.get(region)
  if(!field){field=new Map();hCache.set(region,field)}
  const k=nodeKey(x,z)
  if(!field.has(k)){
    if(field.size>80000)field.clear()
    field.set(k,presetHeight(region,x,z))
  }
  return field.get(k)
}
export function lotAt(s,x,z,ignore=0){
  return s.projects.find(p=>p.id!==ignore&&blocksSite(p)&&!p.points&&inside(p.rect,x,z))
}
// Positions are in metres. Geometry samples on a bend or elevated ramp
// participate in routing, but only the two portals can take new junctions.
export function skeleton(s,ignore=0){
  const nodes=new Map(),edges=new Map(),boxes=[],lots=[],spans=[]
  for(const p of s.projects){
    if(!blocksSite(p)||p.id===ignore)continue
    if(!p.points){lots.push(p);continue}
    const w=catalog[p.type].w
    if(p.type==='rail'){
      if(p.underground)continue
      const [a,b]=p.points,box={p,rect:terminalArea(a,b,w),a,b}
      boxes.push(box);spans.push(box)
      continue
    }
    for(let i=0;i<p.points.length;i++){
      const a=p.points[i],k=nodeKey(...a)
      if(!p.shape||i===0||i===p.points.length-1){
        if(!nodes.has(k))nodes.set(k,{pt:a,w:0,links:[],streets:[]})
        const n=nodes.get(k)
        n.w=Math.max(n.w,w)
        n.links.push(p.id)
        if(street(p))n.streets.push(p.id)
      }
      if(i){
        const b=p.points[i-1],other=nodeKey(...b)
        edges.set(k+'|'+other,p);edges.set(other+'|'+k,p)
        const rect=p.type==='ferry'?terminalArea(a,b,21.6):corridor(a,b,w)
        const box={p,rect,a,b}
        if(crossing(p)||p.shape)spans.push(box)
        boxes.push(box)
      }
    }
  }
  return {nodes,edges,boxes,lots,spans}
}
function streetPoints(spec){
  const {x,z,endX:u,endZ:v}=spec
  const path=[[x,z]]
  function line(dx,dz){
    const n=(Math.abs(dx)+Math.abs(dz))/step
    for(let i=0;i<n;i++){
      const a=path[path.length-1]
      path.push([a[0]+step*Math.sign(dx),a[1]+step*Math.sign(dz)])
    }
  }
  if(spec.bend){line(0,v-z);line(u-x,0)}
  else{line(u-x,0);line(0,v-z)}
  if(spec.shape!=='curve')return path
  const dx=Math.abs(u-x),dz=Math.abs(v-z)
  check(Math.min(dx,dz)>=60,'圆弧弯道的东西、南北跨度都至少需要 60 米')
  // One grid length of straight tangent on either end. Both ends can
  // therefore meet a normal junction without an oblique kerb opening.
  const radius=Math.min(100,Math.min(dx,dz)-step)
  const corner=(spec.bend?dz:dx)/step
  const first=corner-radius/step,last=corner+radius/step
  const [a,b]=path[first],turn=Math.ceil(Math.PI*radius/14),arc=[]
  const cm=v=>Math.round(v*100)/100
  for(let j=1;j<turn;j++){
    const t=Math.PI*.5*j/turn
    const along=radius*Math.sin(t),across=radius*(1-Math.cos(t))
    arc.push([cm(a+Math.sign(u-x)*(spec.bend?across:along)),cm(b+Math.sign(v-z)*(spec.bend?along:across))])
  }
  return [...path.slice(0,first+1),...arc,...path.slice(last)]
}
export function junctions(open){
  const nodes=new Map()
  for(const p of open){
    if(p.type==='rail')continue
    for(let i=0;i<p.points.length;i++){
      const a=p.points[i],key=nodeKey(...a)
      const data=nodes.get(key)||{key,a,arms:[],radius:0,width:0,owner:0}
      if(p.shape&&i&&i<p.points.length-1)data.continuous=true
      if(!data.owner||street(p)&&!data.street)data.owner=p.id
      // Bridge shoulders sit outside the roadway. They do not widen the
      // at-grade junction on a built street or shorten that street's slope.
      if(street(p)){
        data.width=data.street?Math.max(data.width,catalog[p.type].w):catalog[p.type].w
        data.street=true
      }else if(!data.street)data.width=Math.max(data.width,catalog[p.type].w)
      for(const j of [i-1,i+1]){
        const b=p.points[j]
        if(!b)continue
        const dir=(Math.round(Math.atan2(b[0]-a[0],b[1]-a[1])/(Math.PI/2))+4)%4
        data.arms.push({dir,id:p.id,type:p.type})
      }
      nodes.set(key,data)
    }
  }
  for(const n of nodes.values()){
    if(n.continuous)continue
    const a=n.arms
    if(a.length!==2||Math.abs(a[0].dir-a[1].dir)!==2||a[0].type!==a[1].type)n.radius=n.width*.5
  }
  return nodes
}

export function streetHeight(a,b,l,r,t){
  return a[2]+(b[2]-a[2])*clamp((t-l)/Math.max(.01,r-l),0,1)
}
const drives={basin:[-10.77,8.24],station:[8.16,14.69],depot:[-5.29,17.493],factory:[23.61,8.41],clinic:[7.085,7.521],safety:[6.577,9.391],recycle:[-7.55,12.519]}
// Offsets in each local frontage frame. All consumers see the same widths.
export function setbackFor(type){
  return type==='factory'?8:drives[type]?7:2
}
export function approaches(p){
  if(p.status==='building')return [[0,Math.min(8,catalog[p.type].w*.149),true]]
  const entries={basin:8.64,station:-8.49,factory:-8.5,depot:7.1,recycle:14.57,clinic:-1.19,safety:-5.02}
  const base=[[entries[p.type]??0,p.type==='hall'?6:p.type==='clinic'?4.922:p.type==='factory'?2.71:2.34,false]]
  if(drives[p.type])base.push([...drives[p.type],true])
  // A converted cargo yard has two bus gates and a separate pedestrian
  // island. The same cross section drives grading, kerb cuts and street trees.
  if(p.type==='depot'&&p.upgrade)base.push([12.782,3.283,true],[17.541,5.947,false],[22.329,3.283,true])
  return base
}
function lineSurvey(region,points,width,radii){
  let excavation=0,steep=0,terrainMin=Infinity,maxCut=0
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],length=distance(a,b)
    const l=radii[i-1],r=length-radii[i]
    steep=Math.max(steep,Math.abs(b[2]-a[2])/(r-l))
    for(let j=0;j<=4;j++)for(const side of [-1,0,1]){
      const h=elevation(region,a[0]+dx*j/4+side*width*.45*dz/length,a[1]+dz*j/4-side*width*.45*dx/length)
      const diff=Math.abs(h-streetHeight(a,b,l,r,length*j/4))
      terrainMin=Math.min(terrainMin,h)
      excavation+=diff*width*length/15
      maxCut=Math.max(maxCut,diff)
    }
  }
  return {steep,terrainMin,maxCut,excavation:Math.round(excavation)}
}
function sharesEnd(a,b,c,d){return !distance(a,c)||!distance(a,d)||!distance(b,c)||!distance(b,d)}
function surveyRail(s,form,u,v,sk){
  const {x,z}=form,c=catalog.rail
  const length=Math.abs(u-x)+Math.abs(v-z)
  check((x===u||z===v)&&length>=120,'高架铁路需要至少 120 米的直线走廊')
  const A=sk.nodes.get(nodeKey(x,z)),B=sk.nodes.get(nodeKey(u,v))
  check(A?.streets.length&&B?.streets.length,'两端车站须接在现有街道节点上')
  const a=A.pt.slice(),b=B.pt.slice(),rect=terminalArea(a,b,c.w)
  check(rect.every(n=>Math.abs(n)<=border),'铁路站台超出城市边界')
  for(const lot of sk.lots)check(!intersects(rect,lot.rect),'铁路走廊经过「'+lot.name+'」，需先征收或改线')
  for(const old of sk.boxes){
    if(!intersects(rect,old.rect,0))continue
    const {a:r,b:t}=old
    const shared=sharesEnd(a,b,r,t)
    const parallel=(a[0]===b[0])===(r[0]===t[0])
    const overlap=(b[0]-a[0])*(t[0]-r[0])+(b[1]-a[1])*(t[1]-r[1])
    const toward=!distance(a,r)||!distance(b,t)
    check(shared&&street(old.p)&&(!parallel||(toward?overlap<0:overlap>0)),'站间走廊必须净空，避开道路、房屋与其他跨线工程')
  }
  const surface=d=>elevation(s.map,x+(u-x)*d/length,z+(v-z)*d/length)
  let high=Math.max(a[2],b[2]),low=high
  for(let d=0;d<=length;d+=2){
    const h=surface(d)
    high=Math.max(high,h);low=Math.min(low,h)
  }
  const deck=Math.ceil(Math.max(a[2]+9.8,b[2]+9.8,high+6.8)*10)/10
  check(deck-Math.min(a[2],b[2])<26,'站台与街面高差过大，请改选地势平缓的位置')
  const piers=[],gaps=Math.ceil((length-26)/30)
  let height=0,water=0
  for(let i=0;i<=gaps;i++){
    const d=13+(length-26)*i/gaps,h=surface(d)
    check(deck-h<66,'水下基础过深，请改选浅滩')
    if(h< -5)water++
    height+=deck-h
    piers.push([d,Math.round(h*100)/100])
  }
  const cost=c.cost*length+5420000+height*3850+water*97000
  const days=c.days+Math.ceil(length/6+water*2)
  return {...form,endX:u,endZ:v,bend:false,points:[a,b],length,deck,piers,kerbs:[A.w/2,B.w/2],grade:0,y:deck,excavation:Math.round(height*5.4),
    cost:Math.round(cost/100)*100,tonnes:Math.ceil(c.tonnes*length+height*1.3+1220),days,upkeep:Math.round(c.upkeep*length+1140),kw:c.kw,water:0,
    passengers:0,loads:0,railGoods:0}
}
function linkable(box,a,b){
  // A shaped road can share a junction only at one of its portals. Two
  // co-linear arms must approach one another, never cross on top of a ramp.
  const {p,a:c,b:d}=box
  const axis=(b[0]-a[0])*(d[0]-c[0])+(b[1]-a[1])*(d[1]-c[1])
  const end=q=>!p.shape||q===p.points[0]||q===p.points.at(-1)
  return end(c)&&(!distance(a,c)&&axis<=0||!distance(b,c)&&axis>=0)||
         end(d)&&(!distance(a,d)&&axis>=0||!distance(b,d)&&axis<=0)
}
function flyover(s,form,u,v,sk){
  const {x,z,type}=form,c=catalog[type],a=[x,z],b=[u,v],length=distance(a,b)
  check((x===u||z===v)&&length>=240,'上跨立交需要至少 240 米的直线，两侧各留至少 120 米')
  const dx=Math.sign(u-x),dz=Math.sign(v-z),axis=dx?0:1
  const envelope=corridor(a,b,c.w),under=new Map()
  for(const lot of sk.lots)check(!intersects(envelope,lot.rect),'立交走廊占用「'+lot.name+'」，请调整选址')
  for(const old of sk.boxes){
    if(!intersects(envelope,old.rect,0))continue
    if(linkable(old,a,b))continue
    check(street(old.p)&&!old.p.shape&&old.a[axis]===old.b[axis],'立交只能垂直上跨普通街道，不能重叠或跨越其他工程')
    const q=old.a[1-axis]===a[1-axis]?old.a:old.b
    const d=Math.abs(a[axis]-q[axis])
    check(q[1-axis]===a[1-axis]&&d>=120&&length-d>=120,'被跨道路距两端坡脚都需至少 120 米，请延长坡道')
    under.set(d,q[2])
  }
  check(under.size,'请先铺设桥下街道，再与它垂直布置上跨立交')
  const ground=(d,side=0)=>elevation(s.map,x+dx*d+dz*side,z+dz*d-dx*side)
  const end=(pt,d)=>sk.nodes.get(nodeKey(...pt))?.pt[2]??Math.round(ground(d)*100)/100
  const start=end(a,0),finish=end(b,length),first=Math.min(...under.keys())-10,last=Math.max(...under.keys())+10
  const top=Math.max(start,finish,Math.max(...under.values())+11.5)
  const ramp=Math.max((top-start)/(first-9),(top-finish)/(length-last-9))
  check(ramp<=.1249,'桥下净空不足，坡度将超过 12.5%，请延长坡道或换一处较平坦的街道')
  const deck=d=>d<first?start+(top-start)*Math.max(0,d-9)/(first-9):
    d>last?finish+(top-finish)*Math.max(0,length-d-9)/(length-last-9):top
  // Half-cell stations are separate graph vertices from every road below.
  // Each support is centred between the possible ground-level crossings.
  const points=[[x,z,start]],supports=[]
  let excavation=0,concrete=0
  for(let d=0;d<=length;d+=2){
    for(const off of [-.5,0,.5]){
      const h=ground(d,c.w*off),gap=deck(d)-h
      check(h>=-4.1,'上跨立交不跨水，请使用跨河桥')
      check(gap>=-1.6&&gap<=26,'坡道穿过高地或地基过深，请改线')
      if(gap<.7)excavation+=(.7-gap)*2*c.w/3
    }
  }
  for(let d=30;d<=length-30;d+=20){
    const y=Math.round(deck(d)*1000)/1000
    points.push([x+dx*d,z+dz*d,y])
    const base=Math.min(ground(d),ground(d,c.w*.25),ground(d,-c.w*.25))-.8
    if(y-base<2.3)continue
    if(!supports.length||d-supports.at(-1)[0]>=40||d===length-30){
      supports.push([d,Math.floor(base*100)/100])
      concrete+=(y-base)*4.6+c.w*1.13
    }
  }
  points.push([u,v,finish])
  const nodes=junctions([...new Set(sk.edges.values()),{id:-1,type,points,shape:'flyover'}])
  const radius=pt=>nodes.get(nodeKey(...pt)).radius
  for(const old of sk.boxes){
    if(!street(old.p)||!sharesEnd(a,b,old.a,old.b))continue
    const available=distance(old.a,old.b)-radius(old.a)-radius(old.b)
    check(Math.abs(old.a[2]-old.b[2])<=.125001*available,'立交接入口使「'+old.p.name+'」纵坡超过 12.5%，请移动坡脚')
  }
  const cost=c.cost*length*2.45+concrete*6820+excavation*85
  return {...form,shape:'flyover',endX:u,endZ:v,bend:false,points,length,y:start,grade:ramp,
    supports,crossings:under.size,clearance:Math.floor((top-Math.max(...under.values())-1.1)*10)/10,
    excavation:Math.round(excavation),cost:Math.round(cost/100)*100,days:65+Math.ceil(length/6+concrete/26),
    tonnes:Math.ceil(c.tonnes*length/3+concrete*2.4),upkeep:Math.ceil(c.upkeep*length*2.8)}
}
function surveyLine(s,spec,form,sk){
  const {type}=spec,c=catalog[type],isStreet=street(spec)
  const {x,z}=form,u=snap(number(spec.endX,-border,border,'终点横坐标')),v=snap(number(spec.endZ,-border,border,'终点纵坐标'))
  check(x!==u||z!==v,'请选择另一个终点，最短 20 米')
  if(type==='rail')return spec.underground===true?surveyMetro(s,form,u,v,sk,elevation):surveyRail(s,form,u,v,sk)
  if(!isStreet)check(x===u||z===v,'跨水工程需要直线，请选择水平或垂直方向的对岸')
  if(isStreet)check(!spec.shape||['grid','curve','flyover'].includes(spec.shape),'无效的道路线形')
  if(isStreet&&spec.shape==='flyover')return flyover(s,form,u,v,sk)
  const curve=isStreet&&spec.shape==='curve'
  if(curve)Object.assign(form,{shape:'curve',radius:Math.min(100,Math.min(Math.abs(u-x),Math.abs(v-z))-step)})
  const chain=isStreet?streetPoints({...form,endX:u,endZ:v,bend:spec.bend}):[[x,z],[u,v]]
  const points=chain.map(([a,b])=>{
    const existing=sk.nodes.get(nodeKey(a,b))
    const h=elevation(s.map,a,b)
    check(h>=-3.28,isStreet?'道路进入水域或滩涂，请缩短道路或改建跨河桥':'请将两端落在高出水面至少 1.72 米的岸上')
    return [a,b,existing?.pt[2]??Math.round(h*100)/100]
  })
  const length=curve?Math.round(points.reduce((n,q,j)=>j?n+distance(q,points[j-1]):n,0)*10)/10:Math.abs(x-u)+Math.abs(z-v)
  // A plateau through an intersection consumes part of a slope's run.
  // The same bounds drive cut/fill, kerbs, traffic positions and lot access.
  const pieces=Array.from(new Set(sk.edges.values()))
  const nodes=junctions([...pieces,{id:-1,type,points,shape:form.shape}])
  const radius=n=>nodes.get(nodeKey(...n)).radius
  const radii=points.map(radius),changed=new Set(points.map(p=>nodeKey(...p)))
  const rise=i=>Math.floor((distance(points[i],points[i+1])-radii[i]-radii[i+1])*12.5)/100
  for(const road of pieces){
    if(!street(road))continue
    for(let i=1;i<road.points.length;i++){
      const a=road.points[i-1],b=road.points[i]
      if(!changed.has(nodeKey(...a))&&!changed.has(nodeKey(...b)))continue
      const grade=Math.abs(a[2]-b[2])/(distance(a,b)-radius(a)-radius(b))
      check(grade<=.125001,'接入口使「'+road.name+'」纵坡超过 12.5%，请移动交叉口')
    }
  }
  // Quantise grades before committing them, retaining the exact height of shared junctions.
  if(isStreet){
    for(let pass=0;pass<4;pass++){
      const old=points.map(p=>p[2])
      for(let i=1;i<points.length-1;i++){
        const pt=points[i]
        if(!sk.nodes.has(nodeKey(...pt)))pt[2]=Math.round((old[i]*.5+(old[i-1]+old[i+1])*.25)*100)/100
      }
    }
    // Distribute cuts and fills along the profile. Existing junctions are fixed.
    // Bound each vertical adjustment so a steep hillside cannot vanish for free.
    const limits=points.map(([a,b,h])=>{
      if(sk.nodes.has(nodeKey(a,b)))return [h,h]
      const ground=elevation(s.map,a,b)
      return [Math.max(-3,Math.ceil((ground-2.35)*100)/100),Math.floor((ground+2.35)*100)/100]
    })
    for(let j=points.length-2;j>=0;j--){
      limits[j][0]=Math.max(limits[j][0],limits[j+1][0]-rise(j))
      limits[j][1]=Math.min(limits[j][1],limits[j+1][1]+rise(j))
    }
    for(let j=0;j<points.length;j++){
      let [min,max]=limits[j]
      if(j){min=Math.max(min,points[j-1][2]-rise(j-1));max=Math.min(max,points[j-1][2]+rise(j-1))}
      check(min<=max+1e-6,'坡面起伏过陡，请改沿等高线铺设')
      points[j][2]=Math.round(clamp(points[j][2],min,max)*100)/100
    }
  }
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i]
    const occupied=sk.edges.get(nodeKey(...a)+'|'+nodeKey(...b))
    check(!occupied,'与已有路段重合，请从端点或交叉口向外延伸')
    const rect=type==='ferry'?terminalArea(a,b,21.6):corridor(a,b,c.w)
    for(const lot of sk.lots)check(!intersects(rect,lot.rect),'线路将穿过「'+lot.name+'」，须先改线或完成征收')
    for(const old of isStreet&&!curve?sk.spans:sk.boxes){
      if(!intersects(rect,old.rect,0))continue
      if(old.p.shape||curve){
        const portal=!curve||i===1||i===points.length-1
        check(portal&&linkable(old,a,b),'弯道与上跨立交只在两端接入，请避开中段或改线')
        continue
      }
      const shared=sharesEnd(a,b,old.a,old.b)
      const onAxis=(a[0]===b[0])===(old.a[0]===old.b[0])
      const forward=(b[0]-a[0])*(old.b[0]-old.a[0])+(b[1]-a[1])*(old.b[1]-old.a[1])
      const sameStart=!distance(a,old.a)||!distance(b,old.b)
      check(shared&&(old.p.type!=='rail'||isStreet)&&(!onAxis||(sameStart?forward<0:forward>0)),'桥面、铁路或航道中途不能设置交叉口')
    }
  }
  let excavation=0,low=0,high=0,cost,days,tonnes,grade=0,shore=null,terminal=null
  if(isStreet){
    const result=lineSurvey(s.map,points,c.w,radii)
    grade=result.steep
    check(result.terrainMin>=-4.55,'道路边缘进入水面，请向内岸调整')
    check(grade<=.125001,'最大纵坡 '+(grade*100).toFixed(1)+'%，超过 12.5%，请沿等高线铺设')
    check(result.maxCut<=3.6,'路基挖填高度超过 3.6 米，请调整位置')
    excavation=result.excavation
    cost=c.cost*length+excavation*85;days=c.days+Math.ceil(length/27+excavation/170)
    tonnes=Math.ceil(c.tonnes*length/10+excavation*.22)
    if(curve){cost+=form.radius*2350;days+=4;tonnes+=Math.ceil(form.radius*.8)}
  }else{
    check(length>=60,'水上通道至少需要 60 米的跨度')
    const [a,b]=points
    const depths=[]
    for(let d=0;d<=length;d+=2)depths.push(elevation(s.map,x+(u-x)*d/length,z+(v-z)*d/length))
    const from=depths.findIndex(h=>h< -5.35),to=depths.length-1-depths.slice().reverse().findIndex(h=>h< -5.35)
    check(from>0&&to>from,'未跨越连续水面，请选择对岸')
    shore=[from*2,to*2];low=Math.min(...depths);high=Math.max(...depths)
    if(type==='ferry'){
      check(shore[0]<=84&&length-shore[1]<=84,'渡口离岸过远，请把两端移至岸边 84 米内')
      check(depths.slice(from,to+1).every(h=>h< -4.92),'航线穿过陆地，请选择连续水面')
      check((to-from)*2>=48,'水面太窄，双向汽车渡轮需要至少 48 米连续水面')
      const kerbs=points.map(pt=>(sk.nodes.get(nodeKey(...pt))?.w||12)*.5)
      const ramps=[shore[0],length-shore[1]].map((d,i)=>Math.max(d+5,kerbs[i]+5+Math.abs(points[i][2]+4.14)/.19))
      check(ramps[0]+ramps[1]+33<=length,'两岸坡陡，无法容纳引桥和双向泊位')
      grade=Math.max(...ramps.map((l,i)=>Math.abs(points[i][2]+4.14)/(l-kerbs[i]-5)))
      terminal={kerbs,ramps}
      cost=c.cost+length*3300;days=c.days+Math.ceil(length/35);tonnes=c.tonnes+length
    }else{
      grade=Math.abs(a[2]-b[2])/length
      check(grade<.063,'两岸高差过大，请选择更接近的桥头标高')
      check(depths.every((h,j)=>h<=a[2]+(b[2]-a[2])*j/(depths.length-1)+1.85),'线路中段穿过高地，请调整桥位')
      cost=c.cost*length+Math.max(0,-low-13)*32100+1830000
      days=c.days+Math.ceil(length/4.2+Math.max(0,-low-12)*1.1)
      tonnes=c.tonnes*length+Math.ceil(120*Math.max(0,-low-15))
    }
  }
  return {...form,endX:u,endZ:v,bend:!!spec.bend,points,shore,...(terminal||{}),length,excavation,grade,cost:Math.round(cost/100)*100,days,
    tonnes:Math.ceil(tonnes),upkeep:type==='ferry'?c.upkeep:Math.round(c.upkeep*length),y:points[0][2]}
}
// Snap a building's entrance to the near sidewalk, preserving the requested
// side of the road. A manually rotated site can also face a different street.
export function suggestSite(s,type,x,z,options={}){
  const c=catalog[type]
  if(!c||c.linear)return {type,x:snap(x),z:snap(z)}
  if(type==='monument')return {type,x:snap(x,1),z:snap(z,1),turn:options.turn??0}
  const sk=options.sk||skeleton(s)
  let best,score=Infinity
  for(const n of sk.nodes.values()){
    if(!n.streets.length)continue
    for(const turn of [0,1,2,3]){
      if(options.turn!=null&&options.turn!==turn)continue
      const [dx,dz]=frontage(turn),gap=n.w*.5+c.d*.5+setbackFor(type)
      const cx=n.pt[0]-dx*gap,cz=n.pt[1]-dz*gap
      const line=dx?(z-n.pt[1]):(x-n.pt[0])
      const value=Math.hypot(x-cx,z-cz)
      if(value<score&&value<36){
        const off=clamp(snap(line,2),-8,8)
        best={type,x:cx+(dx?0:off),z:cz+(dz?0:off),turn}
        score=value
      }
    }
  }
  return best||{type,x:snap(x,2),z:snap(z,2),turn:options.turn??0}
}
function surveyLot(s,spec,form,sk){
  const {x,z,type}=form,c=catalog[type]
  const turn=number(spec.turn??0,0,3,'朝向',true),[dx,dz]=frontage(turn)
  const [w,d]=extent(type,turn),rect=rectangle(x,z,w,d)
  check(rect.every(n=>Math.abs(n)<=border),'地块超出规划范围')
  const hit=sk.lots.find(p=>intersects(p.rect,rect))
  check(!hit,'与「'+hit?.name+'」用地重合，请调整位置')
  check(!sk.lots.some(p=>p.door&&p.walk&&intersects(corridor(p.door,p.walk,2.4),rect,.1)),'占用已有入户步道')
  for(const box of sk.boxes)check(!intersects(box.rect,rect),'地块压住道路、桥面、铁路或航道，请向后退让')
  const door=[x+dx*c.d*.5,z+dz*c.d*.5]
  const scenic=type==='monument'
  let nearest=null,dist=Infinity
  if(!scenic)for(const n of sk.nodes.values()){
    if(!n.streets.length)continue
    const a=n.pt[0]-door[0],b=n.pt[1]-door[1],along=a*dx+b*dz,across=Math.abs(a*dz-b*dx)
    if(along<n.w*.5||along>n.w*.5+17||across>11.5)continue
    const r=along+across*.25
    if(r<dist){nearest=n;dist=r}
  }
  check(scenic||nearest,'入口需朝向 17 米内的街道。请先规划道路，再沿街选址')
  const access=scenic?[x,z,elevation(s.map,x,z)]:nearest.pt.slice(),y=access[2]
  const setback=scenic?0:(access[0]-door[0])*dx+(access[1]-door[1])*dz-nearest.w*.5
  const walk=[door[0]+dx*setback,door[1]+dz*setback]
  const path=corridor(door,walk,2.4)
  check(scenic||!sk.lots.some(p=>intersects(p.rect,path,.1)),'入户步道被相邻地块阻挡')
  let min=Infinity,max=-Infinity,diff=0,n=0
  const gx=Math.ceil(w/4),gz=Math.ceil(d/4)
  for(let i=0;i<=gx;i++)for(let j=0;j<=gz;j++){
    const h=elevation(s.map,x-w*.5+w*i/gx,z-d*.5+d*j/gz)
    max=Math.max(max,h);min=Math.min(min,h);n++;diff+=Math.abs(h-y)
  }
  check(min>=-4.4,'地块含水面或潮滩，请移向内陆')
  check(max-min<=6.4&&Math.max(max-y,y-min)<=4.9,'地块与街道高差过大，请沿平缓地段选址')
  const excavation=Math.round(diff*w*d/n)
  const floors=c.levels?number(spec.floors??c.levels[2],c.levels[0],c.levels[1],'建筑层数',true):1
  const e=edition(spec.edition)
  if(spec.edition!==undefined||scenic||type==='venue')check(e&&e.type===type&&e.floors===floors,'请选择用途和层高相符的建筑')
  const ratio=c.levels?.length ? .26+.74*floors/c.levels[2] : 1
  const style=c.levels?number(spec.style??0,0,2,'建筑样式',true):0
  const skin=number(spec.skin??0,0,5,'外观编号',true)
  const sector=type==='factory'?(spec.sector||c.sector):c.sector
  if(type==='factory')check(Object.hasOwn(sectors,sector)&&!['retail','services'].includes(sector),'请选择生产行业')
  const landUse=type==='zone'?(spec.landUse??'residence'):null
  if(landUse)check(['residence','shop','office','villa'].includes(landUse),'该用地暂不允许指定的用途')
  const cap=landUse?number(spec.cap??catalog[landUse].levels[2],...catalog[landUse].levels.slice(0,2),'规划限高',true):0
  const site={...form,x,z,turn,w,d,rect,y,door,access,walk:scenic?null:walk,skin,...(e?{edition:e.id}:{}),...(style?{style}:{}),floors,landUse,cap,...(sector?{sector}:{}),
    excavation:scenic?0:excavation,cost:landUse||scenic?0:Math.round((c.cost*ratio+excavation*123)/100)*100,
    days:scenic?0:Math.ceil(c.days*(.49+.51*ratio)+excavation/146),tonnes:scenic?0:Math.ceil(c.tonnes*ratio+excavation*.15),
    upkeep:money(c.upkeep*ratio),units:type==='villa'?1:(c.units||0)*floors,
    jobs:Math.round((c.jobs||0)*(c.levels?floors/c.levels[2]:1)),kw:Math.ceil(c.kw*ratio),water:Math.ceil(c.water*ratio)}
  if(spec.response){
    const u=responsePlan[spec.response]
    check(typeof spec.response==='string'&&u?.type===type,'该建筑不支持此类应急服务')
    equip(site,spec.response)
    site.cost+=u.amount;site.days+=u.days;site.tonnes+=u.tonnes
  }
  return site
}
export function survey(s,spec,options={}){
  check(spec&&Object.hasOwn(catalog,spec.type),'请选择一种工程')
  const type=spec.type,c=catalog[type],grid=c.linear?step:1
  const x=snap(number(spec.x,-border,border,'横坐标'),grid),z=snap(number(spec.z,-border,border,'纵坐标'),grid)
  const form={type,x,z}
  const sk=options.sk||skeleton(s,options.ignore)
  return c.linear?surveyLine(s,spec,form,sk):surveyLot(s,spec,form,sk)
}
export function quote(s,spec,options){
  try{return {ok:true,site:survey(s,spec,options)}}
  catch(e){if(!(e instanceof RangeError))throw e;return {ok:false,error:e.message}}
}
export function verifyBypass(p){
  const {x,z,endX:u,endZ:v,points,length,shape}=p
  check(street(p)&&['curve','flyover'].includes(shape)&&
    [x,z,u,v].every(n=>Number.isFinite(n)&&Math.abs(n)<=border&&n%step===0)&&
    distance(points[0],[x,z])===0&&distance(points.at(-1),[u,v])===0,'道路端点或线形异常')
  if(shape==='curve'){
    const path=streetPoints(p)
    check(path.length===points.length&&path.every((q,i)=>distance(q,points[i])===0)&&
      p.radius===Math.min(100,Math.min(Math.abs(x-u),Math.abs(z-v))-step),'圆弧弯道线形异常')
    return
  }
  const dx=Math.sign(u-x),dz=Math.sign(v-z)
  check((x===u||z===v)&&length>=240&&length===Math.hypot(u-x,v-z)&&points.length===length/20&&
    points.slice(1,-1).every(([a,b],i)=>a===x+dx*(30+20*i)&&b===z+dz*(30+20*i)),'立交路线异常')
  check(Array.isArray(p.supports)&&p.supports.length<=points.length&&p.supports.every(([d,h])=>
    Number.isInteger(d)&&d>=30&&d<=length-30&&d%20===10&&Number.isFinite(h)&&
    h>=-200&&h<points[(d-10)/20][2]),'立交桥墩异常')
}
