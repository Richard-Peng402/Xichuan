import {treeCore} from './botany.mjs'
import {rng,shade,mix} from './mesh.mjs'
const sat=t=>Math.min(1,Math.max(0,t))
const smooth=t=>sat(t)**2*(3-2*sat(t))
const {sin,cos,sqrt,abs,max,min,exp}=Math
const R=rng(519),noise=Float32Array.from({length:65536},()=>R()*2-1)
function N(x,z){
  const a=Math.floor(x),b=Math.floor(z),s=smooth(x-a),t=smooth(z-b)
  const v=(x,z)=>noise[(x&255)+((z&255)<<8)]
  return (1-t)*(v(a,b)*(1-s)+v(a+1,b)*s)+t*(v(a,b+1)*(1-s)+v(a+1,b+1)*s)
}
function river(x){
  const u=smooth((abs(x)-45)/370)
  return 105+u*(108*sin(x/172-0.5)+39*sin(x/88)+14*N(x/58,14))
}
function width(x){return 45+smooth((abs(x)-105)/240)*(14*sin(x/89)+8*sin(x/39)+15*N(x/70,0)+7)}
// Extend the buildable terrace only under the mill and its perimeter.
// Keep the same setback for the ground mesh and the wild vegetation pass.
const foot=(x,z)=>min(max(abs(x)-211,-z-164,z-61),max(abs(x-48.5)-42.5,abs(z+178)-34))
const south=(x,z)=>max(abs(x)-118,z-219,-z+144)
export function height(x,z){
  const bank=abs(z-river(x))-width(x)
  const build=min(foot(x,z),south(x,z))
  let water=-9+9*smooth((bank+16)/32)
  // Level the full street footprint first. Feather it into the natural banks
  // beyond the ends of the quay, including the concave bend in the west.
  const corner=abs(x)-189,excess=max(0,z-48)
  const quay=1-smooth((corner+excess*excess*.05-11)/20)
  const near=smooth((z-59)/.9)
  water+=(-9*near-water)*quay*(1-smooth((z-75)/25))
  const offset=(sin(.154*x)+.71*sin(.23*x)+.51*sin(.4*x))*2.33*smooth((abs(x)-10)/24)
  const far=smooth((z-138-offset)/min(14,14-offset))
  const q=(1-smooth((abs(x)-111)/39))*smooth((z-91)/32)
  water+=(-9*(1-far)-water)*q
  const flats=smooth(build/24)
  const high=smooth((build-4)/290)*smooth((bank-10)/135)
  const hills=0.36+0.54*exp(-((z+338)**2)/46000)+0.23*cos(x/104)
  const shape=100+69*N(x/175,z/168)+31*N(x/79,z/95)+18*N(x/44,z/40)+9*N(x/22,z/18)+3*N(x/9,z/8)
  return min(0,water)+smooth((bank-1)/42)*flats*(1.5+1.1*N(x/18,z/18)+1.6*N(x/55,z/51))+high*hills*max(9,shape)
}
function ramp(v){return (v<0?-1:1)*(abs(v)+Math.max(0,abs(v)-260)**2/170)}
export function terrain(k,w){
  const nx=440,nz=416
  const pos=(i,j)=>[ramp(i*2-440),ramp(j*2-416)]
  const h=(i,j)=>height(...pos(i,j))
  k.grid(nx,nz,(i,j)=>{
    const [x,z]=pos(i,j),e=h(i,j)
    const a=(h(i-1,j)-h(i+1,j))/(pos(i+1,j)[0]-pos(i-1,j)[0])
    const b=(h(i,j-1)-h(i,j+1))/(pos(i,j+1)[1]-pos(i,j-1)[1])
    const l=Math.hypot(a,b,1)
    const f=N(x/53,z/44)*0.54+N(x/13,z/25)*0.27+N(x/7,z/7)*0.19
    let color=mix(0x718e4e,0xb1be74,sat(.47+f))
    color=mix(color,0x537550,sat((e-8)/60+f*0.24))
    color=mix(color,0x85847a,sat((l-1.15)*1.75+max(0,e-95)/90+f*.3))
    color=mix(color,0xb6a588,smooth((-e+1)/5))
    return [[x,e,z],[a/l,1/l,b/l],shade(color,1+.038*N(x*1.3,z*1.3))]
  })
  w.grid(440,52,(i,j)=>{
    const x=ramp(i*2-440),z=river(x)+(j-26)*3.9
    const t=sat(0.76+(abs(z-river(x))-width(x))/30+N(x/63,z/25)*.21)
    return [[x,-5,z],[0,1,0],mix(0x226774,0x55a098,t)]
  })
}
export function plant(k,id){treeCore(k,id)}
export function wild(place) {
  const R=rng(1075),random=(a,b)=>a+(b-a)*R()
  for(let i=0;i<22000;i++){
    const x=random(-560,560),z=random(-510,506),y=height(x,z)
    if(y<-5.7||foot(x,z)<2||south(x,z)<2||abs(x)<205&&z>35&&z<71)continue
    const cliff=Math.abs(height(x+2,z)-y)>2.3||Math.abs(height(x,z+2)-y)>2.3
    const f=N(x/63,z/71)+.42*N(x/19,z/22)
    if(y<-.4||cliff){
      if(R()<.53)place(10+Math.floor(2*R()),x,y-.52,z,random(1.24,4.3),R()*6)
    }else if(f+R()*.79>.31)place(6+Math.floor(4*R()),x,y-1.25,z,random(.75,1.88),R()*6)
  }
}
