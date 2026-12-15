// A double-track viaduct with two street-facing headhouses. Local +Z
// runs from the first road node to the second. Only the piers touch the
// surveyed bed. Rails, train wheels, contact wire and platforms share a datum.
import {appendMetro} from './subway.mjs'
import {kit} from '../mesh.mjs'
import {clamp} from '../sim/common.mjs'
import {pose,entry} from './parcels.mjs'
import {localAxis} from './streets.mjs'
import {atelier,transform,palette as C,pair,row} from './craft.mjs'

const track=2.18,railTop=.381,stop=35,ballast=0x676b6d,deep=0x284f54
export function trainPose(p,f,forward=true){
  const {pt,r,len}=localAxis(...p.points)
  const t=clamp(f,0,1),ease=t*t*(3-2*t)
  const z=stop+(len-2*stop)*(forward?ease:1-ease)
  return pose(...pt(forward?-track:track,z,p.deck+railTop),r+(forward?0:Math.PI))
}
function pier(g,z,floor,wide,low,progress){
  const b=g.box,W=wide?14.9:9.66,foot=floor-1.9
  const top=-2.052,H=top-foot
  b(0,foot+.163,z,W*.875,1.95,4.742,C.base)
  pair(t=>{
    const x=t*(wide?4.803:2.59)
    const h=Math.max(.34,H*Math.min(1,progress*2.5))
    b(x,foot+h*.5,z,2.036,h,2.353,C.stone)
    if(!low){
      pair(u=>{
        g.cyl(x,foot+h*.5,z+u*1.103,1.022,1.09,h,C.stone,12)
        b(x+t*1.011,foot+h*.5,z+u*.57,.187,h,.196,C.cream)
      })
      b(x,foot+.48,z,2.411,.65,4.406,C.grey)
    }
    if(progress>=.4){
      b(x,top-.317,z,2.805,.89,3.591,C.grey)
      b(x,top-.72,z,2.567,.154,3.18,C.ivory)
      b(x,top+.875,z,1.348,.311,1.427,C.iron)
    }
  })
  if(progress>=.4)b(0,top+.332,z,W,.8,2.69,C.cream)
}
function headhouse(g,level,floor,low,width){
  // The entrance points towards the road. Side light wells illuminate the
  // two lift/stair cores, with doors opening on each outer platform.
  const rise=level+1.46
  const a=atelier(transform(g,0,0,13.473,Math.PI),3,low)
  const {b,roofHip,entry:door,window,arched,wall,clock,arcade}=a
  const h=rise+3.727,w=14.33,d=6.831
  b(0,(floor+.62)/2,0,w+.42,.62-floor,d+.452,C.base)
  b(0,h*.5,0,w,h,d,C.cream)
  b(0,.674,0,w+.447,.436,d+.47,C.stone)
  b(0,h-.284,0,w+.509,.505,d+.378,C.ivory)
  b(0,rise-.155,0,w+.691,.471,d+.562,C.stone)
  b(0,rise+.081,0,w+.733,.152,d+.599,C.ivory)
  roofHip(0,h+.078,0,15.734,8.162,1.989,C.roof,.491)
  const front=wall(0,0,w,d,0),back=wall(0,0,w,d,2)
  for(const t of [-1,1]){
    const side=wall(0,0,w,d,t)
    arched(side,0,1.538,3.361,rise-2.432,C.ivory)
    window(side,0,rise+1.807,3.427,2.158,4,C.bronze,false)
    const x=t*5.51
    arched(front,x,1.356,1.841,rise-2.264,C.ivory)
    window(front,x,rise+1.772,1.923,2.277,2,C.bronze)
    door(back,x,rise+.037,2.642,2.975)
    front.box(t*6.93,h*.5,.061,.416,h-.209,.287,C.ivory)
    if(!low){
      for(let i=0;i<4;i++){
        const y=.861+(rise-1.4)*(i+1)/5
        side.box(0,y,.19,3.473,.104,.129,C.bronze)
      }
      front.box(t*4.064,rise*.514,.043,.561,rise-.589,.329,C.ivory)
      front.box(t*4.064,.933,.135,.85,.49,.452,C.stone)
      front.box(t*4.064,rise-.587,.121,.842,.316,.519,C.stone)
    }
  }
  // The narrow rear service facade is visible from boats and platforms.
  // Recess the twin lift shafts between deep stone ribs under the span.
  pair(t=>{
    const x=t*3.51
    arched(back,x,1.381,3.456,rise-4.565,C.stone)
    window(back,t*2.116,rise+1.729,2.753,1.997,4,C.bronze)
    back.box(t*6.426,(rise-1.04)*.5,.127,.873,rise-1,.448,C.ivory)
    back.box(t*.819,(rise-1.04)*.5,.099,.534,rise-1,.333,C.stone)
    if(!low){
      const count=Math.max(1,Math.floor((rise-3)/3.6))
      row(count,(rise-5.438)/count,y=>back.box(x,y,.168,3.475,.133,.096,C.bronze),rise*.417)
      back.box(x,1.103,.079,4.246,.225,.454,C.ivory)
      back.box(t*6.427,1.049,.228,1.157,.532,.532,C.stone)
    }
  })
  back.box(0,rise+1.763,.132,.721,3.486,.286,C.ivory)
  // Central glazed stair, bronze ribs and a low covered vestibule.
  arched(front,0,4.039,5.433,rise-4.873,C.ivory)
  if(!low)row(4,1.079,x=>front.box(x,(rise+1.014)*.5,.111,.084,rise-6.7,.174,C.bronze))
  row(3,2.139,x=>door(front,x,.262,1.779,2.73))
  const vestibule=Math.max(.81,10.04-width)
  b(0,-.557,3.335+vestibule*.48,13.875,1.64,vestibule+.249,C.ground)
  arcade(0,3.31+vestibule*.78,6.574,3.29,3.035,4)
  a.canopy(0,3.643,3.375+vestibule*.48,8.174,vestibule+.831,C.eave)
  const crown=transform(front,0,rise+1.994,.385)
  crown.box(0,.137,0,5.678,4.607,1.111,C.ivory)
  crown.box(0,-1.842,.156,6.124,.212,1.339,C.stone)
  crown.box(0,2.227,.127,6.127,.319,1.506,C.stone)
  a.clock(0,rise+2.081,4.39,1.536)
  pair(t=>{
    crown.box(t*2.533,.196,.598,.364,3.825,.339,C.stone)
    if(!low){
      crown.box(t*2.533,.216,.776,.186,3.617,.073,C.ivory)
      crown.box(t*2.533,1.922,.558,.53,.257,.623,C.ivory)
    }
  })
  roofHip(0,rise+4.477,3.897,6.583,2.529,1.209,C.eave,.414)
  if(low)return
  row(7,.93,x=>front.box(x,3.167,.135,.724,.173,.161,C.glow))
  pair(t=>g.light?.(t*2.237,3.457,9.414,.264,5.431,1))
  b(0,h+2.673,0,.074,2.114,.084,C.bronze)
  b(.648,h+3.211,.033,1.286,.694,.064,C.brass)
}
function platform(g,low,t){
  const b=g.box,A=atelier(g,1,low),cx=t*5.752
  b(cx,.644,35.442,3.839,1.349,37.655,C.stone)
  b(cx,1.391,35.442,3.887,.189,37.766,C.ivory)
  b(t*4.099,1.494,35.426,.238,.033,37.632,C.yellow)
  b(t*7.586,1.759,35.463,.264,.613,37.621,C.stone)
  b(t*7.582,2.603,35.469,.12,.09,37.715,C.eave)
  row(low?8:28,37.395/(low?7:27),z=>b(t*7.592,2.257,z,.104,.724,.096,C.frame),35.463)
  b(cx,2.104,54.176,3.801,1.295,.183,C.cream)
  b(cx,2.789,54.211,3.878,.117,.317,C.eave)
  row(6,5.81,z=>{
    const x=t*6.098
    b(x,3.076,z,.181,3.204,.164,C.eave)
    b(x,1.77,z,.338,.549,.314,C.base)
    b(cx,4.678,z,3.924,.148,.174,C.eave)
    if(!low){
      pair(u=>g.beam([x,3.771,z],[x+u*1.477,4.685,z],.07,C.eave,5))
      b(x-.799*t,4.502,z,.883,.111,.221,C.glow)
    }
    g.light?.(x-.799*t,4.371,z,1.498,3.754,1)
  },33.44)
  A.roofHip(cx,5.057,33.377,4.166,34.048,.922,t<0?0x438780:0x3c817a,.689)
  if(low)return
  row(9,4.138,z=>{
    b(t*7.669,.941,z,.174,1.417,.311,C.cream)
    b(t*7.723,1.517,z,.178,.224,.451,C.ivory)
  },35.443)
  row(17,2.112,z=>b(cx,1.488,z,3.821,.017,.04,0xc7bda4),35.141)
  row(3,11.626,z=>{
    atelier(transform(g,0,1.495,0)).bench(t*6.931,z,-Math.PI*.5*t)
    b(t*6.221,4.127,z,2.171,.747,.122,C.navy)
    b(t*6.232,4.133,z,1.661,.163,.137,C.glow)
    b(t*6.193,4.491,z,.072,.514,.07,C.bronze)
  },30.419)
  b(t*6.562,2.52,52.207,1.264,2.068,1.246,C.frame)
  b(t*6.563,2.691,52.207,1.332,1.325,1.026,C.blue)
}
function overhead(g,len,low){
  const posts=Math.max(2,Math.ceil((len-39)/26)),pitch=(len-39)/posts
  const b=g.box
  for(let i=0;i<=posts;i++){
    const z=19.5+i*pitch
    b(0,3.249,z,.193,6.464,.223,C.slate)
    b(0,.396,z,.571,.72,.623,C.grey)
    b(0,6.484,z,5.736,.158,.186,C.slate)
    pair(t=>{
      b(t*track,6.147,z,.083,.699,.107,C.navy)
      if(!low){
        g.beam([0,5.603,z],[t*1.753,6.503,z],.051,C.slate,5)
        b(t*track,6.367,z,.213,.281,.221,C.iron)
      }
    })
  }
  if(!low)pair(t=>{
    b(t*track,5.869,len/2,.042,.041,len-33.7,C.iron)
    b(t*track,6.197,len/2,.029,.034,len-33.68,C.slate)
    row(posts*3,pitch/3,z=>b(t*track,6.011,z,.031,.336,.027,C.iron),len/2)
  })
}
function trackway(g,len,low){
  const b=g.box
  pair(t=>{
    const x=t*track
    b(x,.064,len/2,3.612,.168,len-33.68,ballast)
    if(!low){
      const n=Math.floor((len-34)/.792)
      row(n,(len-34)/n,(z,i)=>b(x,.182,z,2.526,.147,.247,i%3?C.grey:C.metal),len/2)
    }
    pair(u=>{
      const X=x+.7175*u
      b(X,.304,len/2,.136,.154,len-33.93,low?C.metal:C.slate)
      if(!low)b(X,.365,len/2,.154,.032,len-33.92,C.metal)
      const z=u===1?17.41:len-17.41
      b(x,.906,z,2.297,.294,.252,C.clay)
      pair(v=>b(x+v*.703,.572,z,.241,.681,.357,C.frame))
    })
  })
  if(len>109){
    const between=len-108.4
    pair(t=>{
      b(t*4.777,.372,len/2,.372,.74,between,C.grey)
      b(t*4.71,1.236,len/2,.154,.119,between,C.eave)
      if(low)return
      const count=Math.floor(between/2.57)
      row(count,between/count,z=>b(t*4.723,.909,z,.086,.682,.119,C.frame),len/2)
    })
  }
  overhead(g,len,low)
}

// Cast from the abutments in surveyed bays. During construction a girder
// stops on a completed pier, even on a highly asymmetric riverbed.
export function railGeometry(p,low=false,work=false){
  const k=kit(p.name+' · Railway'),[a,b]=p.points,{len,r}=localAxis(a,b)
  const progress=work?p.progress:1,level=p.deck,g=transform(k,a[0],level,a[1],r)
  const B=g.box
  for(const [z,h] of p.piers){
    pier(g,z,h-level,z<54.25||len-z<54.25,low,progress)
  }
  for(const [i,pos] of p.points.entries()){
    const end=transform(g,0,0,i?len:0,i?Math.PI:0)
    const H=level-pos[2],abut=transform(end,0,-H,0)
    const floor=Math.min(-.47,(i?p.piers.at(-1):p.piers[0])[1]-pos[2]-1.386)
    if(!work){
      headhouse(abut,H,floor,low,p.kerbs?.[i]||6)
      pair(t=>platform(end,low,t))
    }else{
      const h=H*clamp(progress+.11,.19,1)
      abut.box(0,(floor+h)*.5,13.492,14.327,h-floor,7.041,C.base)
      abut.box(0,h+.051,13.474,14.736,.382,7.133,C.stone)
      row(6,2.23,x=>abut.box(x,h+1.213,10.614,.109,2.133,.133,C.copper))
      abut.box(0,1.085,9.423,13.813,2.214,.121,C.pine)
      abut.box(0,1.918,9.347,13.826,.169,.069,C.yellow)
    }
  }
  if(progress>=.42){
    const bays=p.piers.length-1
    const limit=work?p.piers[Math.min(bays,Math.floor(bays*(progress-.42)/.366))][0]:len-13
    const span=limit-13
    if(span>0){
      const mid=13+span/2
      B(0,-.285,mid,9.753,.569,span,C.cream)
      pair(t=>{
        B(t*3.134,-.854,mid,2.695,.709,span,deep)
        B(t*3.127,-1.157,mid,2.891,.144,span,C.roof)
        B(t*4.818,-.341,mid,.306,.531,span,deep)
        B(t*4.951,-.163,mid,.124,.108,span,C.ivory)
      })
      for(let i=0;i<2;i++){
        const l=Math.max(16.713,i?len-54.35:16.713),u=Math.min(limit,i?len-16.713:54.35)
        if(u<=l)continue
        pair(t=>{
          const z=(l+u)/2
          B(t*6.184,-.359,z,3.224,.691,u-l,C.cream)
          B(t*6.647,-.878,z,1.474,.695,u-l,C.eave)
          B(t*7.748,-.22,z,.233,.316,u-l,C.roof)
          if(!low)row(6,(u-l)/6,d=>g.beam([t*4.289,-1.11,d],[t*7.536,-.497,d],.19,C.stone,5),z)
        })
      }
    }
  }
  if(!work||progress>.83)trackway(g,len,low)
  return k.finish()
}
export function appendRail(entries,p,low,zone,work=false){
  if(p.underground)return appendMetro(entries,p,low,zone,work)
  entries.push(entry(railGeometry(p,low,work),'roads',pose(),p.id,zone))
}
