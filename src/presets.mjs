import {escarpment} from './models/talus.mjs'
import {settle} from './models/contact.mjs'
import {kit,rng,shade,mix} from './mesh.mjs'
import {plant} from './landscape.mjs'

// Positive Y is up, in metres. The three basins share a water datum but
// have different transverse profiles, sediment bands and plant communities.
const {sin,cos,exp,abs,min,max,sqrt,floor,hypot,tanh}=Math
const seed=rng(706517)
const field=Float32Array.from({length:65536},()=>seed()*2-1)
const clip=t=>max(0,min(1,t))
const s=t=>t*t*(3-2*t)
const ramp=(a,b,x)=>s(clip((x-a)/(b-a)))
const bell=t=>exp(-t*t)
function grain(x,z){
  const i=floor(x),j=floor(z),u=s(x-i),v=s(z-j)
  const a=(j&255)<<8,b=((j+1)&255)<<8,c=i&255,d=(i+1)&255
  return (1-v)*(field[a+c]*(1-u)+field[a+d]*u)+v*(field[b+c]*(1-u)+field[b+d]*u)
}

// Distance to the banks of two distributaries. A positive distance is dry.
function alluvial(u,v){
  const x=u+13*grain(u/81,v/94)
  const y=v+8*grain(u/81+44,v/55)+3*grain(u/23,v/30)
  const meander=78*sin(x/151+.25)+31*sin(x/77-.23)-.17*x
  const fork=bell((x+25)/238)
  const channel=abs(y-meander-92*fork)-52-13*sin(x/97+.2)-7*grain(x/52,1)
  const branch=abs(y-meander+150*fork)-31-6*sin(x/51)
  const creek=abs(y-meander-49-142*bell((x+329)/145))-10-7*grain(x/72,4)
  const bar=47*(1-((x-223)/81)**2-((y-meander-92*fork-21)/22)**2)
  const bank=min(max(channel,bar),branch,creek)
  const far=ramp(340,800,hypot(u*.74,v))
  const marsh=bell((x+259)/165)*bell((y-63)/135)+bell((x-198)/175)*bell((y+93)/124)
  const hummock=grain(x/56,y/34)+.38*grain(x/19,y/18)+.1*grain(x/8,y/6)
  const dry=6.6+1.4*grain(x/112,y/138)+.37*hummock-marsh*(7.9+4*hummock)
  const back=far*(62+35*grain(u/219,v/151)+19*grain(u/83,v/67)+8*grain(u/33,v/32))
  return -5+11*tanh(min(bank,0)/26)+ramp(-4,34,bank)*dry+back*ramp(14,145,bank)+.24*hummock
}

// A flooded glacial trough. The flank height is eroded locally by two side
// valleys. Glaciofluvial terraces at their mouths sit just above the water.
function inlet(u,v){
  const x=u+14*grain(u/74,v/90)+4*grain(u/28,v/25)+1.5*grain(u/9,v/14)
  const y=v+25*grain(u/97,v/69)
  const axis=83*sin(v/139+.6)+37*sin(v/76-.25)-.12*v-47
  const fan=bell((y-37-.17*x)/135)*bell((x-156)/244)
  const spit=bell((y-249+.08*x)/85)*bell((x+170)/153)
  const w=68+13*cos(v/86)+.095*max(0,v)+8*grain(v/54,20)
  const bank=abs(x-axis)-w+42*fan+57*spit
  const shelf=bank-264*fan-162*spit-10
  const lift=ramp(-25,204,shelf)
  const ridge=u+.39*v+47*grain(u/145,v/166)
  const strata=grain(ridge/130,y/165)*53+grain(ridge/53,y/92)*25+
    grain(ridge/23,y/48)*11+grain(ridge/11,y/20)*5+grain(ridge/6,y/7)*2.1
  const peaks=128+45*sin(ridge/154-y/270)+57*grain(x/304,y/225)
    +126*ramp(360,885,-v)+46*ramp(400,880,abs(x))
  const wall=max(28,peaks+strata-29*abs(grain(ridge/45,y/110)))
  const cone=3.6+max(0,bank)*.032+.48*grain(x/48,y/40)
  return -5+38*tanh(min(bank,0)/48)+ramp(-3,20,bank)*cone+
    lift*wall+ramp(2,71,shelf)*(5*grain(x/36,y/24)+2*grain(x/15,y/14))+.3*grain(x/12,y/11)
}

const skerries=[
  [-310,277,65,27,21,-.39],[-224,304,22,12,9,-.34],[-391,244,17,10,7,.35],
  [224,202,67,34,27,.58],[285,161,27,19,12,.82],[146,231,20,11,10,-.42],
  [352,287,38,17,12,.53],[420,329,18,13,8,.42],[469,341,12,9,6,-.22],
  [664,305,104,55,43,-.3],[-596,251,111,56,51,.6]
].map(([a,b,r,t,h,d])=>[a,b,r,t,h,cos(d),sin(d)])
function littoral(u,v){
  const x=u+14*grain(u/86,v/54)+5*grain(u/38,v/33)
  const y=v+6*grain(u/58,v/37)+2*grain(u/15,v/21)
  const cape=bell((x+357)/117)+.79*bell((x-343)/108)
  const shore=33-137*bell((x+34)/234)+188*cape+33*sin(x/202)
  const bank=shore-y
  const step=ramp(14,69,bank)
  const ledge=6.4+1.33*grain(x/107,y/94)+.68*grain(x/61,y/68)
  const hill=ramp(173,393,bank)*ramp(210,528,abs(x*.6)+max(0,-y))
  const rock=grain(x/74,y/56)+.39*grain(x/33,y/26)+.17*grain(x/14,y/11)
  const ridge=max(7,68+46*grain(x/198,y/147)+24*rock+56*ramp(508,890,bank))
  const rim=ramp(.24,.94,cape)*ramp(-10,109,bank)
  let h=31*tanh(min(bank,0)/131)+step*ledge+.089*max(0,min(36,bank))+
    .34*rock+hill*ridge+rim*(57+15*rock)*bell((bank-81)/133)
  // Fade the submerged apron into the seabed so no bounding box can
  // introduce a step when sampling the coast from outside an island.
  if(y>0&&y<550)for(const [a,b,r,t,peak,c,d] of skerries){
    const X=x-a,Y=y-b
    if(abs(X)>r*2||abs(Y)>r*2)continue
    const radial=hypot((X*c-Y*d)/r,(Y*c+X*d)/t)
    const island=peak*(1-radial*radial)+4*rock
    h+=max(0,island-h)*ramp(2,1.36,radial)
  }
  return h-5
}
const types={delta:alluvial,fjord:inlet,bay:littoral}
export function presetHeight(id,x,z){
  // A winding river should cross the view, while the fjord opens towards it.
  const height=types[id](.866025403784*x-.5*z,.5*x+.866025403784*z)
  // Keep the historic square intact. Distant lowland terraces make room
  // for secondary town centres without filling any of the river channels.
  const blend=ramp(535,880,max(abs(x),abs(z)))*ramp(-.2,12,height)
  if(blend===0)return height
  const shelf=9+grain(x/315,z/302)*8+grain(x/88,z/92)*1.75
  const ridge=grain(x/590+11,z/570)
  const highland=id==='fjord'?.83:id==='bay'?.6:.42
  return height+blend*(shelf-height)*(1-highland*ramp(.05,.66,ridge))
}

const palettes={
  delta:[0x7b994d,0xbdc274,0x457346,0x968b6c,0xe0cda5,0x226473,0x75b6a4],
  fjord:[0x5d845f,0x9fa966,0x375e51,0x918f87,0xb9b29c,0x14455c,0x4b9a98],
  bay:[0x829c4e,0xc3c77b,0x447958,0x968773,0xf3dca9,0x12587d,0x62c8bc]
}
function thicket(x,z){
  return grain(x/105+14,z/118)*.76+grain(x/49,z/38)*.52+grain(x/17+10,z/23)*.23
}
function cover(id,x,z,h,g){
  const [low,grass,pines,stone,sand]=palettes[id],t=h+5
  const patch=grain(x/76,z/63)*.58+grain(x/21,z/32)*.32+grain(x/9,z/12)*.19
  const f=thicket(x,z)
  let col=mix(low,grass,clip(.54+patch))
  col=mix(col,pines,clip(ramp(-.11,.6,f)*.73+ramp(16,97,h)*.42))
  const high=id==='fjord'
  if(high)col=mix(col,0x978e75,ramp(93,162,h+patch*37))
  const steep=ramp(.35,1.22,g+patch*.36)
  const crag=shade(stone,1+.19*patch+.13*grain(x/7,z/12))
  col=mix(col,crag,max(steep,high?ramp(133,202,h+patch*40):0))
  if(high)col=mix(col,0xe2eceb,ramp(210,272,h+patch*38)*(1-.81*steep))
  if(id==='delta'){
    col=mix(col,0x96a54a,.76*ramp(5.1,.6,t))
    col=mix(col,sand,ramp(2.1+patch,.3,t))
  }else{
    col=mix(col,mix(sand,crag,ramp(.22,.74,g)),ramp((high?3.3:5.8)+patch*1.9,high?.62:2.35,t))
  }
  col=mix(col,0x917f64,.49*ramp(.85,-.4,t))
  return shade(col,1+.049*grain(x/3,z/4))
}

const cells=768
// Original 2.96 m centre, 5.6 m outer cells, then a backdrop beyond the city.
function coord(i){
  const cell=i-cells/2,d=abs(cell),rim=max(0,d-359)
  return Math.sign(cell)*(min(d,168)*2.96+max(0,d-168)*5.6+rim*rim*2.8)
}
function waters(id,x,z,h){
  const color=palettes[id],depth=max(0,-5-h)
  const plume=grain(x/56,z/47)*.52+grain(x/22,z/23)*.26+grain(x/89,z/121)*.38
  const maxDepth=id==='fjord'?29:id==='bay'?17:10
  const k=ramp(maxDepth,.2,depth+plume*maxDepth*.16)
  let c=mix(color[5],color[6],.04+.93*k)
  if(id==='bay')c=mix(c,0xd8edce,.82*ramp(1.4,.01,depth))
  return shade(c,1+.058*plume)
}

export function preset(id){
  if(!Object.hasOwn(types,id))throw Error('Unknown landscape '+id)
  const land=kit('Terrain '+id),water=kit('Water '+id)
  const coords=Array.from({length:cells+3},(_,i)=>coord(i-1))
  const H=coords.map(z=>Float32Array.from(coords,x=>presetHeight(id,x,z)))
  land.grid(cells,cells,(i,j)=>{
    i++;j++
    const x=coords[i],z=coords[j],y=H[j][i]
    const a=(H[j][i-1]-H[j][i+1])/(coords[i+1]-coords[i-1])
    const b=(H[j-1][i]-H[j+1][i])/(coords[j+1]-coords[j-1])
    const l=sqrt(1+a*a+b*b)
    return [[x,y,z],[a/l,1/l,b/l],cover(id,x,z,y,sqrt(a*a+b*b))]
  })
  water.grid(cells/2,cells/2,(i,j)=>{
    const x=coords[i*2+1],z=coords[j*2+1]
    return [[x,-5,z],[0,1,0],waters(id,x,z,H[2*j+1][2*i+1])]
  })
  const single=(layer,k)=>({layer,g:k.finish(),poses:[{x:0,y:0,z:0,s:1,ry:0}]})
  const entries=[single('terrain',land),single('water',water)]
  // Place instances on the actual rendered triangle, including the coarse fringe.
  const groups=Array.from({length:6},(_,i)=>{
    const k=kit('Vegetation '+id+' '+(i+6))
    plant(k,i+6)
    return {layer:'wild',g:k.finish(),poses:[]}
  })
  const R=rng({fjord:325,bay:784,delta:529}[id])
  const lower=x=>{
    let a=1,b=cells+1
    while(b-a>1){let m=(a+b)>>1;if(coords[m]>x)b=m;else a=m}
    return a
  }
  let trees=0,rocks=0
  for(let attempt=0;attempt<98000&&(trees<5420||rocks<1190);attempt++){
    const x=(R()-.5)*1790,z=(R()-.5)*1790
    if(hypot(x,z)>622+R()*332)continue
    const a=lower(x),b=lower(z)
    const dx=coords[a+1]-coords[a],dz=coords[b+1]-coords[b]
    const tx=(x-coords[a])/dx,tz=(z-coords[b])/dz
    const q=H[b][a],r=H[b][a+1],t=H[b+1][a],u=H[b+1][a+1]
    const gx=(tx>tz?r-q:u-t)/dx,gz=(tx>tz?u-r:t-q)/dz
    const h=q+gx*tx*dx+gz*tz*dz
    if(h<-7.2)continue
    const steep=hypot(gx,gz),f=thicket(x,z)
    if(rocks<1190&&(steep>.68||h< -3.1)&&(id!=='bay'||steep>.29||f>.37)){
      const scale=.6+R()**2*(id==='fjord'?5.8:3.1)
      const type=R()<.5?4:5,ry=6.28*R()
      // Loose blocks come to rest on benches and on the shore.
      if(steep<.83||h<-.36)groups[type].poses.push({x,y:h-.28*scale,z,ry,s:scale})
      rocks++
    }else if(trees<5420&&h>(id==='bay'?.12:-2.6)&&steep<.84&&h<136+R()*33){
      const green=f+(h>12?.05:.0)+(id==='delta'&&h<1?.21:0)
      if(green<R()*.55+.04)continue
      const needle=R()<(id==='fjord'?.92:id==='delta'?.14:.36)
      const idx=(needle?0:2)+(R()<.54?1:0)
      const scale=(.61+R()*.86+max(0,green)*.53)*(needle?1.16:1)
      groups[idx].poses.push({x,y:h-(needle?.18:.54)*scale,z,ry:6.28*R(),s:scale})
      trees++
    }
  }
  for(let j=0;j<34000;j++){
    const x=(R()-.5)*3240,z=(R()-.5)*3240
    if(hypot(x,z)<660+R()*210||thicket(x,z)<.28+R()*.31)continue
    const a=lower(x),b=lower(z)
    const tx=(x-coords[a])/(coords[a+1]-coords[a]),tz=(z-coords[b])/(coords[b+1]-coords[b])
    const q=H[b][a],r=H[b][a+1],t=H[b+1][a],u=H[b+1][a+1]
    const y=q+(tx>=tz?(r-q)*tx+(u-r)*tz:(t-q)*tz+(u-t)*tx)
    if(y<.2||y>128||max(abs(q-u),abs(r-t))>2.4)continue
    const needle=R()<(id==='fjord'?.85:.23),scale=.85+R()*.84
    groups[(needle?0:2)+(R()<.5?0:1)].poses.push({x,y:y-(needle?.18:.54)*scale,z,ry:6.28*R(),s:scale})
  }
  for(const rocks of groups.slice(4))settle(entries[0].g,rocks,.423,true)
  for(const group of groups)if(group.poses.length)entries.push(group)
  return entries.concat(escarpment(entries[0].g,id,grain))
}
