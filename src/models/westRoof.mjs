import {shade,mix} from '../mesh.mjs'
import {pair,row,tau,transform} from './craft.mjs'
import {pane,line,disc,rim,rose,pediment,arch} from './westShape.mjs'

export function towerCap(a,k,x,y,z,r,h,c,onion=false){
  const n=a.low?10:18
  const levels=onion?[[0,1],[.09,.96],[.22,1.027],[.41,.94],[.62,.72],[.737,.46],[.865,.188],[1,.124]]:
    [[0,1],[.086,.934],[.292,.868],[.476,.771],[.665,.624],[.832,.421],[.928,.258],[1,.134]]
  const pt=(t,l)=>[x+r*l[1]*Math.sin(t),y+h*l[0],z+r*l[1]*Math.cos(t)]
  for(let q=0;q<n;q++){
    const t=q*tau/n,u=(q+1)*tau/n
    for(let i=1;i<levels.length;i++){
      const l=levels[i-1],m=levels[i]
      k.quad(pt(t,l),pt(u,l),pt(u,m),pt(t,m),i===1?shade(c,.69):c)
      if(!a.low&&q%2===0)k.beam(pt(t,l),pt(t,m),.042,shade(c,1.13),4)
    }
  }
  k.cyl(x,y-.066,z,r,r,.142,a.trim,n)
  k.cyl(x,y+h+.052,z,r*.108,r*.171,.236,a.wood,n)
  k.cyl(x,y+h+.605,z,.021,.114,.932,0xd1a055,6)
}
export function spire(a,k,x,y,z,s){
  const {trim,stone}=a
  k.box(x,y+.316*s,z,.558*s,.632*s,.558*s,stone)
  k.box(x,y+.662*s,z,.706*s,.128*s,.706*s,trim)
  k.cyl(x,y+1.623*s,z,.021,.425*s,1.913*s,trim,4,Math.PI/4)
  if(!a.low)for(const v of [.249,.49,.735]){
    const w=.629*(1-v)*s
    k.box(x,y+(.661+1.872*v)*s,z,w+.081,.093*s,w+.081,stone)
  }
  k.cyl(x,y+2.646*s,z,.049,.114,.401*s,a.accent,6)
}
function pot(a,k,x,y,z,col,s=1){
  k.box(x,y,z,1.142*s,2.978*s,.727*s,col)
  k.box(x,y+1.372*s,z,1.338*s,.223*s,.944*s,a.stone)
  pair(t=>k.cyl(x+t*.327*s,y+1.736*s,z,.172*s,.15*s,.508*s,col,a.low?5:10))
}
function dormer(a,k,x,y,z,w,h,c){
  const f=transform(k,x,y,z),b=f.box
  b(0,h*.485,-.587,w,h,1.368,c)
  pane(f,0,h*.507,.117,w*.721,h*.761,0x365261)
  if(a.low)return
  pane(f,0,h*.484,.129,.053,h*.777,c)
  pane(f,0,h*.591,.134,w*.721,.061,c)
  b(0,.06,.042,w+.149,.126,.314,a.stone)
  pediment(f,0,h+.081,.237,w+.225,.419,1.766,c)
}
function mansard(a,k,w,d,y,v,c){
  const {low,roof,trim,other}=a
  const X=w*.5+.211,Z=d*.5+.199
  const rise=2.492+.213*(v%4)
  const feet=Math.min(1.728,X*.46,Z*.5)
  const p=(u,t,l)=>[(X-feet*l)*u,y+rise*l,(Z-feet*l)*t]
  k.box(0,y-.098,0,X*2+.133,.228,Z*2+.157,trim)
  pair(s=>{
    k.quad(p(-s,s,0),p(s,s,0),p(s,s,1),p(-s,s,1),c)
    k.quad(p(s,s,0),p(s,-s,0),p(s,-s,1),p(s,s,1),shade(c,.93))
    for(const t of [-1,1])k.beam(p(s,t,0),p(s,t,1),.081,shade(c,.68),5)
    if(!low){
      const cap=shade(c,.681)
      for(let j=1;j<X*2/.863;j++){
        const u=j*.863/X-1
        k.beam(p(u,s,0),p(u,s,1),.021,cap,4)
      }
      for(let j=1;j<Z*2/.874;j++){
        const u=j*.874/Z-1
        k.beam(p(s,u,0),p(s,u,1),.021,cap,4)
      }
    }
  })
  k.box(0,y+rise-.044,0,(X-feet)*2+.112,.139,(Z-feet)*2+.112,shade(roof,1.19))
  const count=Math.max(1,Math.floor((w-1)/3.13))
  for(const f of [k,transform(k,0,0,0,Math.PI)]){
    row(count,(w-1.112)/count,u=>dormer(a,f,u,y+.142,Z-.141,1.243,1.539,trim))
  }
  if(d>8.9&&!low){
    for(const t of [-1,1])row(2,d*.361,u=>dormer(a,transform(k,0,0,0,t*Math.PI*.5),u,y+.119,X-.164,1.177,1.63,trim))
  }
  pair(s=>pot(a,k,s*(X-feet-.287),y+rise-.248,-Z*.26,other,.863))
}
function pitched(a,k,w,d,y,h,c){
  const b=k.box,rise=Math.atan2(h,d*.5)
  pair(t=>{
    const u=transform(k,0,0,0,t*Math.PI*.5)
    u.tri([-d*.5,y,w*.5],[d*.5,y,w*.5],[0,y+h,w*.5],a.wallColour)
    b(0,y+h*.5,t*d*.25,w+.67,.211,Math.hypot(h,d*.5)+.464,c,0,t*rise)
    b(0,y-.108,t*(d*.5+.114),w+.702,.238,.159,shade(c,.687))
    pair(s=>b((w*.5+.208)*s,y+h*.503,t*d*.25,.144,.247,Math.hypot(h,d*.5)+.541,a.stone,0,t*rise))
    if(!a.low){
      const n=Math.floor(w/.801)
      row(n,w/n,u=>b(u,y+h*.5+.061,t*(d*.25+.031),.048,.121,Math.hypot(h,d*.5)+.332,shade(c,.758),0,t*rise))
    }
  })
  b(0,y+h+.036,0,w+.831,.182,.216,shade(c,.81))
}
// A shallow decorated end wall is capped by a true two-pitch roof
// running back from each house, rather than a flat painted gable.
function merchant(a,k,w,d,y,v,index,kind){
  const {mode,trim,low,base,stone,ink,roof}=a,b=k.box
  const c=mix(a.wallColour,a.other,(index*3+v*2)%7*.087)
  const brick=mode===14
  const h=Math.min(brick?5.372:3.794,w*(brick?.751:.588))
  const W=w*.996
  pitched(a,transform(k,0,0,0,Math.PI*.5),d-.533,W-.577,y,h*.784,roof)
  const f=transform(k,0,y,d*.5+.229)
  const top=kind===0||brick
  if(top){
    const n=brick?5:4
    for(let j=0;j<n;j++){
      const width=W*(1-j*.846/(n-1)),height=h/n,U=height*(j+.5)
      f.box(0,U,-.128,width,height+.019,.497,c)
      f.box(0,(j+1)*height,-.11,width+.082,.143,.596,brick?base:trim)
      if(brick)pair(t=>{
        const u=t*(width*.5-.125)
        f.box(u,(j+.837)*height,.18,.146,height+.236,.218,base)
        f.cyl(u,(j+1.478)*height,.18,.024,.135,.552,ink,4,Math.PI/4)
      })
    }
  }else{
    const n=low?9:18
    // Dutch neck gables have a narrow shoulder and bell gables taper continuously.
    const contour=t=>kind===1?.321+.679*(1-t)**3:.251+.749*Math.cos(t*Math.PI*.5)**2
    for(let i=0;i<n;i++){
      const a=i/n,b=(i+1)/n,Y=a*h*.822,Z=b*h*.822
      const x=contour(a)*W*.5,u=contour(b)*W*.5
      f.quad([-x,Y,.111],[x,Y,.111],[u,Z,.111],[-u,Z,.111],c)
      f.quad([x,Y,-.373],[-x,Y,-.373],[-u,Z,-.373],[u,Z,-.373],c)
      pair(s=>{
        if(s===1)f.quad([x,Y,.111],[x,Y,-.373],[u,Z,-.373],[u,Z,.111],stone)
        else f.quad([-x,Y,-.373],[-x,Y,.111],[-u,Z,.111],[-u,Z,-.373],stone)
        f.beam([x*s,Y,.131],[u*s,Z,.131],.101,trim,low?4:6)
      })
    }
    pediment(f,0,h*.847,.243,W*contour(1)+.384,h*.189,.652,trim)
    if(!low)pair(t=>{
      const X=W*.393*t
      disc(f,X,.282,.229,.279,.166,trim,12)
      disc(f,X,.282,.245,.127,0,stone,10)
    })
  }
  if(brick){
    pair(s=>{
      const height=.339*h
      const x=s*w*.212
      pane(f,x,height*.5,.168,.673,height,trim)
      arch(f,x,height,.193,.672,.494,.077,.038,'point',base,trim,low?4:8)
    })
  }else if(kind===2){
    disc(f,0,h*.353,.232,.511,.144,trim,12)
    disc(f,0,h*.353,.238,.362,0,0x3b5b61,12)
    if(!low)pane(f,0,h*.353,.25,.063,.778,stone)
  }
  if(kind!==2||brick){
    const w=Math.min(1.141,W*.186)
    const H=h*.496
    pane(f,0,H*.568,.197,w+.147,H+.131,trim)
    pane(f,0,H*.568,.219,w,H,0x405662)
    if(!low){
      pane(f,0,H*.56,.241,.067,H,trim)
      pane(f,0,H*.637,.238,w,.057,trim)
      if(!brick){
        f.box(0,h*.779,.479,.144,.153,.793,ink)
        f.beam([0,h*.786,.818],[0,h*.582,.189],.034,ink,4)
      }
    }
  }
  b(0,y+.019,d*.5+.37,W,.169,.268,brick?a.wood:trim)
}
function baroque(a,k,w,d,y,v){
  const {trim,stone,low,wood,roof}=a
  const R=Math.min(w*.176,d*.271,3.368)
  const z=d*.5-R-.587
  const rise=R*1.124
  k.cyl(0,y+1.329,z,R*.893,R*.927,2.693,trim,low?10:20)
  towerCap(a,k,0,y+2.715,z,R,rise,roof,v%2===0)
  if(!low)for(let j=0;j<12;j++){
    const t=tau*j/12
    k.box(R*.904*Math.sin(t),y+2.147,z+R*.904*Math.cos(t),.343,.729,.087,wood,t)
  }
  const W=Math.min(9.658,w*.65)
  const f=transform(k,0,y,d*.5+.031)
  const n=low?12:24
  const top=t=>.274+2.646*(1-t*t)**3+.317*Math.sin(t*6.29)**2
  for(let i=0;i<n;i++){
    const u=2*i/n-1,v=2*(i+1)/n-1,x=u*W*.5,X=v*W*.5,h=top(u),H=top(v)
    f.quad([x,-.082,.259],[X,-.082,.259],[X,H,.259],[x,h,.259],a.wallColour)
    f.quad([X,-.082,-.292],[x,-.082,-.292],[x,h,-.292],[X,H,-.292],a.wallColour)
    f.quad([x,h,.259],[X,H,.259],[X,H,-.292],[x,h,-.292],trim)
    f.beam([x,h,.269],[X,H,.269],.118,trim,low?4:6)
  }
  for(const s of [-1,1]){
    const x=W*.253*s
    f.box(x,.416,.213,.386,1.362,.316,trim)
    f.cyl(x,1.312,.207,.025,.205,.568,trim,8)
    disc(f,x,.693,.483,.235,.188,trim,10)
    f.box(x*.635,.421,.272,.232,.844,.239,stone)
  }
  disc(f,0,1.214,.412,.893,.166,trim,16)
  disc(f,0,1.214,.434,.691,.056,wood,16)
  if(!low){
    rim(f,0,1.214,.446,.531,.061,a.accent,16)
    for(let j=0;j<8;j++)line(f,0,1.214,Math.sin(j*tau/8)*.429,1.214+Math.cos(j*tau/8)*.429,.46,.052,a.accent)
    disc(f,0,1.214,.472,.188,.056,a.accent,10)
  }
}
function steelRoof(a,k,w,d,y){
  const {wood,trim,stone,low}=a
  k.box(0,y+.03,0,w+.463,.236,d+.32,wood)
  k.box(0,y+.173,0,w-.192,.121,d-.221,0x9b8f7d)
  for(const z of [-1,1]){
    k.box(0,y+.38,z*d*.49,w,.431,.176,trim)
    k.box(z*w*.491,y+.38,0,.199,.431,d,trim)
  }
  if(!low){
    const a=transform(k,w*.238,y+.278,-d*.235)
    a.box(0,.584,0,2.492,1.179,2.11,stone)
    a.box(0,1.188,0,2.88,.117,2.536,wood)
    row(7,.103,v=>a.box(0,.578+v,1.075,2.132,.069,.062,0x716f62))
  }
}
function gable(a,k,w,d,y,v){
  const {mode,stone,trim,roof,wood,low}=a
  const frontage=mode===12||mode===16
  const width=Math.min(w*(mode===12?.511:.327),mode===12?10.869:8.328)
  const H=Math.min(width*.58,6.54)
  const x=mode===16?w*.267:0
  const g=transform(k,x,y,d*.5+.242)
  if(frontage){
    g.tri([-width*.5,-.082,0],[width*.5,-.082,0],[0,H,0],mode===16?a.trim:a.wallColour)
    pair(t=>{
      const X=t*width*.5
      if(t===1)g.quad([X,-.08,0],[X,-.08,-d*.643],[0,H,-d*.643],[0,H,0],roof)
      else g.quad([X,-.08,-d*.643],[X,-.08,0],[0,H,0],[0,H,-d*.643],roof)
      if(t>0)g.tri([0,H,-d*.643],[X,-.08,-d*.643],[0,0,-d*.643],a.wallColour)
      else g.tri([0,H,-d*.643],[0,0,-d*.643],[X,-.08,-d*.643],a.wallColour)
      const tilt=Math.atan2(H,width*.5)
      g.box(X*.5,H*.5,.054,Math.hypot(width*.5,H)+.426,.203,.263,mode===16?wood:trim,0,0,-t*tilt)
    })
    if(mode===12){
      rose(a,g,0,H*.31,.174,Math.min(1.341,H*.252),v%2?10:8)
      pair(t=>spire(a,g,t*width*.494,-.268,.105,.914))
      spire(a,g,0,H-.375,0,.816)
    }else{
      row(7,width/8,u=>{
        const h=H*(1-Math.abs(u)*2/width)
        g.box(u,h*.5,.092,.114,h,.201,wood)
      })
      pair(t=>{
        g.beam([0,.117,.066],[width*.244*t,H*.459,.066],.097,wood,4)
        pane(g,t*width*.114,H*.236,.214,width*.142,H*.313,0x3d5665)
        if(!low){
          pane(g,t*width*.114,H*.236,.23,.052,H*.313,trim)
          pane(g,t*width*.114,H*.262,.235,width*.142,.052,trim)
        }
      })
      g.box(0,.031,.153,width,.318,.27,wood)
    }
  }
}
// The converted mill school retains the asymmetric sawtooth roof.
// The steep face of each truss is glazed across the depth of the wing.
function sawtooth(a,k,w,d,y){
  const {trim,wood,low,roof,wallColour}=a
  const count=Math.max(1,Math.round(w/6.012)),pitch=w/count
  const h=Math.min(3.119,pitch*.466)
  row(count,pitch,u=>{
    const X=u-pitch*.5,R=u+pitch*.5,Z=d*.5+.128
    k.quad([X,y,Z],[R,y+h,Z],[R,y+h,-Z],[X,y,-Z],roof)
    k.box(R-.042,y+h*.5,0,.143,h,d,0x52717e)
    k.box(R,y+h,0,.274,.164,d+.483,wood)
    pair(t=>{
      const g=transform(k,u,y,t*Z,t===1?0:Math.PI),p=pitch*.5
      g.tri([-p,0,0],[p,0,0],[t*p,h,0],wallColour)
      g.beam([-t*p,0,.041],[t*p,h,.041],.127,trim,6)
      g.box(t*(p-.138),h*.5,.041,.291,h,.201,trim)
      pane(g,p*.446*t,h*.261,.057,1.274,h*.346,wood)
      if(!low)row(4,.16,v=>pane(g,p*.446*t,h*.261+v,.061,1.058,.053,a.stone))
    })
    if(!low)row(Math.ceil(d/1.49),d/Math.ceil(d/1.49),z=>{
      k.box(R,y+h*.5,z,.162,h,.094,trim)
      k.beam([X,y+.043,z],[R,y+h+.043,z],.05,wood,4)
    })
  })
}
export function roofline(a,k,w,d,y,main=true){
  const {mode,low,v,roof,trim,wood,stone}=a,b=k.box
  b(0,y-.084,0,w+.377,.183,d+.393,trim)
  if(!low)b(0,y-.225,0,w+.199,.119,d+.254,stone)
  if(mode===0)mansard(a,k,w,d,y,v,roof)
  else if(mode===2||mode===14||mode===9){
    const count=Math.max(1,Math.round(w/(mode===9?9.15:mode===2?5.82:8.64)))
    const gap=w/count
    if(mode===9&&a.e.type==='school')sawtooth(a,k,w,d,y)
    else row(count,gap,(x,j)=>{
      const g=transform(k,x,0,0)
      if(mode===9){
        const h=Math.min(3.29,gap*.396)
        pitched(a,transform(g,0,0,0,Math.PI*.5),d-.037,gap-.528,y,h,roof)
        const f=transform(g,0,y,d*.5+.046)
        disc(f,0,h*.377,.079,.54,.126,stone,12)
        disc(f,0,h*.377,.134,.361,.067,0x3e545b,12)
        if(!low)row(4,.137,u=>pane(f,0,h*.377+u,.148,.648,.055,wood))
      }else merchant(a,g,gap,d,y,v,j,(j+v)%3)
    })
    if(mode===9&&main){
      const x=-w*.363,z=-d*.291
      const height=5.131+v*.465
      k.cyl(x,y+height*.5,z,.616,1.12,height,a.wallColour,low?8:12)
      for(const h of [height-.902,height-.159])k.cyl(x,y+h,z,.759,.759,.173,stone,12)
      k.cyl(x,y+height+.018,z,.462,.462,.108,0x403b38,8)
    }
  }else if(mode===1||mode===4||mode===15){
    a.withHip(k,w,d,y,Math.min(3.144,Math.min(w,d)*.257),mode===4?0xa45333:roof)
    if(main&&mode===4)baroque(a,k,w,d,y,v)
    if(mode===15&&main)pair(t=>pot(a,k,w*.374*t,y+1.389,-d*.279,a.wallColour,.759))
  }else if(mode===3||mode===6||mode===12||mode===13||mode===16){
    pitched(a,k,w,d,y,Math.min(d*(mode===3?.131:mode===6?.233:.339),5.53),roof)
    if(main&&[12,16].includes(mode))gable(a,k,w,d,y,v)
    if(mode===3||mode===6||mode===13){
      const cnt=Math.max(2,Math.floor(w/6.28))
      row(cnt,(w-1.071)/cnt,u=>pot(a,k,u,y+Math.min(d*(mode===3?.131:mode===6?.233:.339),5.53),-.633,a.wallColour,.91))
    }
    if(mode===3){
      pair(t=>b(0,y+.298,d*.5*t,w+.116,.568,.223,a.wallColour))
      pair(t=>b(0,y+.616,d*.5*t,w+.21,.117,.315,stone))
    }
  }else{
    steelRoof(a,k,w,d,y)
    if(mode===7&&main){
      const n=3+v%2
      const W=w*.548,D=d*.511
      for(let j=0;j<n;j++){
        b(0,y+.549+j*.887,0,W-j*1.228,1.06,D-j*.644,j%2?trim:a.wallColour)
        b(0,y+1.069+j*.887,0,W-j*1.228+.067,.167,D-j*.644+.068,wood)
      }
      b(0,y+n*.892+1.233,0,W*.321,2.571,D*.351,wood)
      row(5,W*.069,(u,i)=>b(u,y+n*.892+1.316,D*.18,.124,2.97-Math.abs(i-2)*.344,.214,a.accent))
      k.cyl(0,y+n*.892+3.483,0,.021,.118,2.493,a.accent,6)
    }
    if(mode===10){
      const n=Math.max(1,Math.floor(w/5.712))
      row(n,w/n,u=>{
        const W=w/n-.261
        const f=transform(k,u,y,d*.5)
        f.box(0,.526,0,W,1.06,.219,trim)
        f.box(0,1.039,0,W+.11,.161,.313,wood)
        row(5,W/5,x=>pane(f,x,.653,.124,W*.132,.319,a.wallColour))
        pediment(f,0,1.19,.174,W*.674,.639,.388,trim)
        disc(f,0,1.461,.222,.209,.087,a.wood,10)
      })
    }
  }
}

