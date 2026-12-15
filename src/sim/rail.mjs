// Two terminal stations, double track. Passenger slots are interleaved
// with separate freight paths, so a late truck never occupies a passenger seat.
import {border,catalog,step} from './defs.mjs'
import {day,dayStart,check,alive,project} from './common.mjs'

export const railSeats=84
export const railWagons=3
export const metroSeats=168
export const railPassenger=(s,underground=false)=>underground?Math.ceil((s.policy.railHeadway??12)/2):s.policy.railHeadway??12
export const railway=mode=>mode==='rail'||mode==='railCargo'
export const railMinutes=length=>1+Math.ceil((length-75)/490)
export function nextTrain(s,mode,ready,underground=false){
  const freight=mode==='railCargo',interval=railPassenger(s,underground)
  const start=dayStart(ready)
  // The operating day is anchored to 05:00. Night freight slots alternate
  // from the same origin, including when the headway doesn't divide an hour.
  if(freight){
    const period=2*interval
    const offset=(300+Math.floor(interval/2))%period
    let n=offset+Math.max(0,Math.ceil((ready-start-offset)/period))*period
    if(n>=day||n+4>day+offset)n=day+offset
    return start+n
  }
  const base=start+300,at=base+Math.max(0,Math.ceil((ready-base)/interval))*interval
  return at<=start+1380?at:start+day+300
}
export function prepareRail(s){
  s.policy.railHeadway??=12;s.policy.railFare??=2
  const st=s.stats
  st.railPassengers??=0;st.railLoads??=0;st.railTonnes??=0
}
export function verifyRail(s){
  for(const p of s.projects){
    if(p.underground){
      verifyMetro(p)
      continue
    }
    if(p.type!=='rail')continue
    const [a,b]=p.points
    check(p.points.length===2&&Number.isSafeInteger(p.length)&&p.length>=120&&p.length<=border*2&&
      (a[0]===b[0]||a[1]===b[1])&&Math.hypot(b[0]-a[0],b[1]-a[1])===p.length,'铁路长度不符')
    check(Number.isFinite(p.deck)&&p.deck>=Math.max(a[2],b[2])+8&&p.deck<320&&p.piers.length<=Math.ceil(border*2/30)+1&&
      p.piers.every(([d,y])=>Number.isFinite(y)&&y>=-180&&y<p.deck&&d>=9&&d<=p.length-9),'铁路桥墩或净空异常')
    check(!p.on||p.powered&&p.connected,'运营铁路未接电或缺少接驳')
  }
  for(const r of Object.values(s.traffic.runs)){
    if(!r.part?.underground&&!project(s,r.project)?.underground)continue
    check(project(s,r.project)?.underground&&r.part.underground===true&&r.part.mode==='rail'&&r.capacity===metroSeats&&r.tonnes===0,'地铁班次或载客量异常')
  }
}

// The local tunnel and tracks never reserve surface land. Elevator kiosks
// fit the rear strip of an existing pavement, facing the street. Prefer an
// arm without a driveway or a neighbouring entrance. Reuse of a node
// allows passengers to change trains, with each boarding separately timed.
function portal(s,node){
  const [x,z,h]=node.pt
  let best,score=Infinity
  for(const id of node.streets){
    const p=project(s,id),w=catalog[p.type].w/2
    const j=p.points.findIndex(a=>x===a[0]&&z===a[1])
    for(const q of [p.points[j-1],p.points[j+1]]){
      if(!q)continue
      const dx=q[0]-x,dz=q[1]-z,d=Math.hypot(dx,dz)
      if(d<step-.01)continue
      const run=10,base=h+(q[2]-h)*run/d
      for(const k of [-1,1]){
        const nx=dz*k/d,nz=-dx*k/d
        const X=x+dx*run/d+nx*(w-.72),Z=z+dz*run/d+nz*(w-.72)
        let value=Math.abs(q[2]-h)
        for(const old of s.projects)if(alive(old)){
          if(old.walk&&Math.hypot(old.walk[0]-X,old.walk[1]-Z)<4.5)value+=10
          if(old.underground&&old.portals.some(a=>Math.hypot(a[0]-X,a[1]-Z)<4.5))value+=100
        }
        if(value<score){best=[X,Z,base+.2,Math.atan2(-nx,-nz)];score=value}
      }
    }
  }
  check(best&&score<100,'该路段没有可用的地铁站口位置，请选择附近节点')
  return best
}
const orient=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
function tunnelLimit(s,a,b,deck){
  const levels=[]
  for(const p of s.projects){
    if(!alive(p)||!p.underground)continue
    const [c,d]=p.points
    const ca=orient(a,b,c),da=orient(a,b,d),ac=orient(c,d,a),bc=orient(c,d,b)
    if(!ca&&!da){
      const i=a[0]!==b[0]?0:1
      const r=Math.min(Math.max(a[i],b[i]),Math.max(c[i],d[i]))
      const l=Math.max(Math.min(a[i],b[i]),Math.min(c[i],d[i]))
      check(r<=l,'与已有地铁隧道重合，请从站点向外延伸')
    }else if(ca*da<=0&&ac*bc<=0)levels.push(p.deck)
  }
  for(const y of levels.sort((x,y)=>y-x))if(Math.abs(deck-y)<9)deck=y-9
  return deck
}
export function surveyMetro(s,form,u,v,sk,elevation){
  const {x,z}=form,A=sk.nodes.get(x+','+z),B=sk.nodes.get(u+','+v)
  check(A?.streets.length&&B?.streets.length,'地铁两站须各接一处已有街道节点')
  const a=A.pt.slice(),b=B.pt.slice(),length=Math.round(Math.hypot(u-x,v-z))
  check(length>=120,'地铁站距须至少 120 米，可斜向跨越地块与河道')
  let ground=Math.min(a[2],b[2]),wet=0
  const n=Math.ceil(length/4)
  for(let i=0;i<=n;i++){
    const y=elevation(s.map,x+(u-x)*i/n,z+(v-z)*i/n)
    ground=Math.min(y,ground)
    if(y< -5)wet++
  }
  const deck=tunnelLimit(s,a,b,Math.floor(ground)-12)
  const depth=Math.ceil(Math.max(a[2],b[2])-deck)
  check(depth<=88,'地铁竖井超过 88 米，请绕开深槽或选择低处的站点')
  const shafts=a[2]+b[2]-deck*2,underwater=Math.round(length*wet/(n+1))
  const portals=[portal(s,A),portal(s,B)]
  const cost=6800000+length*68300+shafts*38200+underwater*9900
  const days=127+Math.ceil(length/6+shafts*.58+underwater*.11)
  return {...form,endX:u,endZ:v,bend:false,underground:true,points:[a,b],length,deck,depth,portals,grade:0,y:deck,
    excavation:Math.ceil(length*57+shafts*63),cost:Math.round(cost/100)*100,tonnes:Math.ceil(length*25+shafts*9+1510),days,
    upkeep:Math.round(1560+length*4.9),kw:310+2*Math.ceil(length/75),water:0,passengers:0,loads:0,railGoods:0}
}
function verifyMetro(p){
  check(p.type==='rail'&&p.underground===true&&p.points?.length===2,'地铁线路类型异常')
  const [a,b]=p.points
  check(p.length===Math.round(Math.hypot(a[0]-b[0],a[1]-b[1]))&&p.length>=120&&p.length<=Math.ceil(border*2*Math.SQRT2)&&
    p.x===a[0]&&p.z===a[1]&&p.endX===b[0]&&p.endZ===b[1],'地铁站点或长度不符')
  check(Number.isFinite(p.deck)&&p.deck<=Math.min(a[2],b[2])-12&&p.depth===Math.ceil(Math.max(a[2],b[2])-p.deck)&&p.depth<=88&&
    p.portals?.length===2&&p.portals.every((q,i)=>Array.isArray(q)&&q.length===4&&q.every(Number.isFinite)&&
      Math.hypot(q[0]-p.points[i][0],q[1]-p.points[i][1])<17&&Math.abs(q[2]-p.points[i][2])<5&&Math.abs(q[3])<=Math.PI),'地铁井深或出入口异常')
  check(Number.isSafeInteger(p.passengers)&&p.passengers>=0&&p.passengers===(p.lifetimeUsers??0),'地铁客流不符')
  check(p.kw===310+2*Math.ceil(p.length/75)&&p.loads===0&&p.railGoods===0&&(!p.on||p.powered&&p.connected),'地铁不承接货运且须两端供电')
}
