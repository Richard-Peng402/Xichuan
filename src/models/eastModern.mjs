// Contemporary blocks are assembled from habitable floor stacks. Storeys
// share a datum even across setbacks, double-height portals and sky bridges.
import {mix,shade} from '../mesh.mjs'
import {pair,row,transform,atelier} from './craft.mjs'
import {face,mat,garden,pave,steps,nameboard,lanternPost} from './eastDetail.mjs'

const pi=Math.PI
const jade=0x436862,ink=0x333b3b,limestone=0xeee9dd,bronze=0x96653e
const walls=[0xe4e4d9,0xeae4d7,0xcdd6ce,0xe6dec8,0xf1efe9,0x394848,0xe3dcc7,0xdad5ca,0xbecdc9,0x455559]
const cedar=[0xcc955e,0xa56c3f,0xa5734c,0xcaa876,0x735442,0xaa7141,0xb78959,0xbe9966,0x996b36,0x674d3e]

function palette(a){
  const {jp,e:{floors,serial:s,type},v}=a
  const office=type==='office',H=office?3.871:3.257
  const panel=jp?mix(walls[v],0xf6efe0,.31):walls[v]
  const frame=jp?0x503d2c:s===47||s===50?0x8b653a:ink
  const brass=jp?cedar[v]:s===43||s===48?jade:bronze
  const glass=jp?(office?0x45737c:0x405e66):office?0x447481:0x436571
  return {...a,office,H,panel,brass,frame,glass,floors,s}
}
// Fins, horizontal rails and recessed glazing are independently shadowed.
// Only the main glass strips run floor by floor in the distant model.
function skin(a,f,w,n,o,front,back){
  const {R,H,panel,frame,brass,glass,jp,low,office,s}=a,b=f.box
  const walkway=o.decks&&(front||back&&o.through)
  const timber=jp?o.light?limestone:brass:o.dark?ink:panel
  const span=w-.366
  const count=Math.max(1,Math.round(span/(office?2.191:2.964)))
  const pitch=span/count,h=H*n
  const slats=o.slats&&(front||back||o.all)
  const wide=o.ribbons||office
  const light=o.light?0xe1d3b6:timber
  const band=o.dark?0x2f3e40:frame
  for(let j=0;j<n;j++){
    const y=H*j,lower=j===0&&o.entry&&front
    const opening=lower?H-.361:office?H*.793:walkway?H*.744:H*.619
    const centre=lower?H*.456:y+H*.498
    if(low){
      face(f,0,centre,.035,span,opening,shade(glass,j%2?.91:1.04))
      if(!office&&!walkway)for(let i=1;i<count;i++)face(f,i*pitch-span*.5,centre,.054,.25,opening,panel)
    }else{
      row(count,pitch,(u,i)=>{
        const width=pitch*(wide?.971:walkway?.891:.802)
        face(f,u,centre,.026,width+.089,opening+.086,band)
        const c=shade(glass,.792+.46*R())
        const panes=wide?2:pitch<2.4?2:3
        row(panes,width/panes,v=>face(f,u+v,centre,.051,width/panes-.061,opening,c))
        if(!office||front){
          face(f,u,centre+opening*.286,.071,width,.068,band)
          if(!wide)b(u,centre-opening*.5-.035,.108,width+.078,.081,.211,light)
        }
        if(i&&office&&front)b(u-pitch*.5,y+H*.5,.103,.079,H-.013,.125,frame)
        if(front&&!walkway&&!office&&!slats){
          const width=pitch*.872
          b(u,centre+opening*.5+.082,.193,width,.116,.422,frame)
        }
      })
    }
    if(walkway&&!lower){
      const depth=o.decks
      b(0,y+.071,depth*.5,w+.178,.167,depth+.141,light)
      const color=jp?brass:shade(glass,1.028)
      face(f,0,y+.596,depth,w-.131,.79,color)
      b(0,y+1.014,depth,w+.114,.1,.118,band)
      if(!low){
        pair(t=>b(t*w*.495,y+.556,depth*.5,.119,.988,depth,band))
        row(count*2,span/(count*2),u=>b(u,y+.572,depth+.036,.052,.888,.059,band))
        face(f,0,y+.321,depth+.05,w-.174,.047,limestone)
        if(s===44||jp)row(count,pitch,u=>b(u-pitch*.5,y+H*.5,depth*.5,.12,H-.139,depth*.694,light))
      }
    }
    if(o.belt&&((j+1)%o.belt===0||j===n-1)){
      const ledge=o.belt===1?.358:.651
      b(0,y+H-.16,ledge*.5,w+.218,.213,ledge+.064,o.light?limestone:band)
    }
  }
  if(slats){
    const nFins=Math.max(3,Math.round(span/(jp?.916:1.932)))
    row(nFins,span/(nFins-1),(u,i)=>{
      if(o.entry&&front&&Math.abs(u)<2.364)return
      const length=h+(jp?.27:.827)
      if(low&&i%2)return
      b(u,length*.5,.244,jp?.132:.253,length,.508,brass)
      if(!low&&jp)b(u+.237,length*.5,.194,.086,length,.407,0xd4ab74)
    })
  }
  if(!low&&o.grid){
    const repeat=n%3===0?3:2
    row(Math.ceil(w/5)+1,w/Math.ceil(w/5),u=>b(u,h*.5,.249,.201,h,.566,brass))
    for(let j=0;j<=n;j+=repeat)b(0,j*H,.236,w+.223,.198,.579,brass)
    // An odd-height office retrofit leaves one bay above the last brace.
    if(s===47&&n%repeat)b(0,h,.236,w+.223,.198,.579,brass)
    if(jp)for(let j=0;j+repeat<=n;j+=repeat){
      const width=w/Math.ceil(w/5)
      row(Math.ceil(w/5),width,(u,i)=>{
        const sign=(j/repeat+i)%2?1:-1
        f.beam([u-width*.5*sign,j*H,.292],[u+width*.5*sign,(j+repeat)*H,.292],.113,0xcf9654,5)
      })
    }
  }
  pair(t=>b(t*(w*.5-.106),h*.5,.053,.246,h,.156,o.light?limestone:frame))
}
function lobby(a,z){
  const {k,low,H,glass,brass,frame,jp}=a,b=k.box
  const h=H-.531
  b(0,h*.5,z+.339,4.569,h,.593,frame)
  pair(t=>{
    face(k,t*1.036,h*.482,z+.673,1.949,h-.327,shade(glass,.687))
    b(t*2.587,h*.5,z+1.916,.211,h,.206,frame)
    if(!low){
      b(t*.143,1.348,z+.731,.061,.731,.078,0xe3bf81)
      row(3,.231,u=>b(t*2.841+u,h*.5,z+.283,.122,h,.604,brass))
    }
  })
  b(0,h,z+1.038,jp?7.413:6.636,.244,2.398,brass)
  b(0,h+.166,z+1.073,jp?7.584:6.815,.121,2.419,ink)
  nameboard(a,k,0,h-.058,z+2.276,4.013,.443)
  if(!low)k.light(0,h-.122,z+1.195,.059,4.312,1)
  steps(a,0,z+.656,5.159)
}
function block(a,x,z,w,d,from,to,o={}){
  const {k,H,panel,jp}=a,h=(to-from)*H,F=from*H
  const f=transform(k,x,F,z),b=f.box
  const color=o.dark?0x404848:o.light?limestone:panel
  b(0,h*.5,0,w,h,d,color)
  for(let i=0;i<4;i++){
    if(o.omit?.includes(i))continue
    const angle=i*pi*.5,t=(i%2?w:d)*.5
    const wall=transform(f,t*Math.sin(angle),0,t*Math.cos(angle),angle)
    skin(a,wall,i%2?d:w,to-from,o,i===0,i===2)
  }
  const lip=o.lip??(o.decks?.263:.159)
  b(0,h-.129,0,w+lip*2,.259,d+lip*2,o.dark?ink:jp?a.frame:color)
  b(0,h+.047,0,w+lip*2+.067,.103,d+lip*2+.067,o.dark?a.brass:shade(color,.91))
  mat(f,0,0,w-.345,d-.343,h+.107,0x88877a)
  if(o.entry)lobby(a,z+d*.5)
  if(o.rim){
    pair(t=>{
      b(t*w*.499,h+.423,0,.165,.777,d,color)
      b(0,h+.423,t*d*.498,w,.777,.172,color)
    })
  }
  return {x,z,w,d,front:z+d*.5,height:to*H}
}
// Service core is screened by narrow boards, with a ventilated top.
function crown(a,lot,wide=1){
  const {k,jp,low,brass}=a
  const {x,z,w,d}=lot,b=k.box
  const height=lot.height+(a.s===46&&!jp?.682:0)
  const W=Math.min(w*.641,7.296*wide),D=Math.min(d*.511,5.441*wide)
  if(!low&&w>9&&d>10){
    const v=a.v
    if((v===1||v===3||v===7||v===9)&&w>14){
      // Raised timber pergola beside the lift headhouse.
      const X=x+w*.341,length=d*.556
      pair(t=>pair(u=>b(X+t*1.121,height+1.284,z+u*length*.473,.128,2.369,.148,ink)))
      pair(t=>b(X+t*1.128,height+2.457,z,.158,.18,length+.517,brass))
      row(12,length/11,u=>b(X,height+2.615,z+u,3.019,.134,.16,jp?brass:limestone))
      b(X,height+.392,z,1.24,.567,length*.774,0x607d48)
    }else{
      // Arrays tilt toward the entry court. Modules share the same runners.
      const n=Math.floor((w-2)/1.541)
      pair(t=>row(n,1.541,u=>{
        const Z=z+t*(d*.5-1.644)
        b(x+u,height+.497,Z,1.497,.109,1.883,ink,0,.221)
        b(x+u,height+.559,Z,1.396,.052,1.78,0x315569,0,.221)
        b(x+u,height+.377,Z-.745,1.212,.462,.123,ink)
      }))
    }
  }
  b(x,height+.984,z,W,1.801,D,jp?brass:ink)
  b(x,height+1.984,z,W+.448,.208,D+.433,jp?ink:limestone)
  if(low)return
  pair(t=>{
    const X=x+t*W*.245
    k.cyl(X,height+2.184,z,.762,.792,.211,ink,12)
    k.cyl(X,height+2.297,z,.646,.648,.059,0x697474,10)
    row(7,.139,u=>b(X+u,height+2.341,z,.043,.039,1.133,ink))
    row(Math.ceil(W/.254),W/Math.ceil(W/.254),u=>b(x+u,height+1.011,z+t*(D*.5+.069),.079,1.528,.153,jp?0x624734:brass))
  })
}
function roofBed(a,x,z,w,d,level,tree=false){
  const y=level*a.H+.193
  garden(a,x,z,w,d,tree,.691,y,a.jp)
  if(a.low)return
  row(Math.ceil(w/1.192),w/Math.ceil(w/1.192),u=>a.k.box(x+u,y+.442,z,w/Math.ceil(w/1.192)-.026,.531,d-.309,shade(0x6c8448,.931+.149*a.R())))
}
function moonGate(a,z){
  const {k,low}=a,b=k.box
  const n=low?10:28,r=1.944,h=1.821,arc=Math.PI*.766
  const p=(i,r,v)=>[Math.sin(i*arc/n)*r,h+Math.cos(i*arc/n)*r,z+v]
  for(let i=-n;i<n;i++){
    const P=(u,v)=>p(i,u,v),Q=(u,v)=>p(i+1,u,v)
    k.quad(P(r,.243),Q(r,.243),Q(r+.348,.243),P(r+.348,.243),ink)
    k.quad(P(r,-.243),P(r+.348,-.243),Q(r+.348,-.243),Q(r,-.243),ink)
    k.quad(P(r,-.243),Q(r,-.243),Q(r,.243),P(r,.243),a.brass)
    k.quad(P(r+.348,-.243),P(r+.348,.243),Q(r+.348,.243),Q(r+.348,-.243),limestone)
  }
  pair(t=>{
    b(t*1.472,.253,z,.886,.514,.687,ink)
    b(t*3.016,.997,z,2.934,1.918,.371,limestone)
    b(t*3.016,1.967,z,3.043,.136,.491,ink)
  })
}
function foreground(a,front){
  const {office,jp,k,low,s}=a
  const end=office?14.956:12.956
  pave(a,0,(front+end)*.5,6.117,end-front,3)
  pair(t=>{
    garden(a,t*9.012,end-2.417,8.11,3.084,jp?(t>0?2:3):t>0?0:1,1.101,0,jp)
    if(low)return
    if(s===41&&!jp)lanternPost(a,t*4.924,end-1.038,1.58)
    else{
      const A=atelier(k,s,false)
      A.bench(t*6.378,end-.522)
      A.lamp(t*3.721,end-1.096,3.034)
    }
  })
  if(s===41&&!jp)moonGate(a,end-1.973)
}

function dwellings(a){
  const {s,jp,floors:n}=a
  let base,top
  if(s===41){
    base=top=block(a,0,-2.798,jp?20.784:15.178,15.311,0,n,{entry:true,decks:1.278,through:true,belt:jp?2:0,rim:true})
    if(jp){
      block(a,-11.847,-1.174,3.101,13.467,0,n-1,{slats:true,omit:[1],dark:true})
    }else{
      pair(t=>block(a,10.785*t,-2.226,6.537,12.084,0,n-1,{slats:true,omit:[t>0?3:1],light:true}))
    }
  }else if(s===42){
    if(jp){
      base=block(a,0,-2.183,24.336,16.865,0,2,{dark:true,entry:true})
      top=block(a,-2.086,-3.418,18.145,13.843,2,n,{slats:true,all:true,light:true,belt:3,rim:true})
      block(a,9.306,-5.082,4.094,10.668,2,n-2,{dark:true,belt:2})
      roofBed(a,7.592,4.389,6.715,1.581,2,3)
    }else{
      for(let i=0;i<4;i++){
        top=block(a,0,-1.793-1.571*i,24.555-i*1.413,17.934-i*3.144,i*2,(i+1)*2,{entry:i===0,light:i!==0,belt:2})
        if(!i)base=top
        if(i<3)roofBed(a,0,top.front-1.337,top.w-1.492,1.447,(i+1)*2,i===1?0:false)
      }
    }
  }else if(s===43){
    base=block(a,0,-4.092,24.857,13.998,0,2,{entry:true,slats:!jp,dark:true})
    if(jp){
      top=block(a,-5.921,-4.427,10.962,12.978,2,n,{decks:1.297,light:true,through:true,rim:true})
      block(a,6.093,-3.549,9.842,12.412,2,n,{slats:true,all:true,belt:2,rim:true})
      block(a,.46,-7.241,2.183,6.512,2,n-1,{dark:true,omit:[1,3]})
    }else{
      top=block(a,-6.463,-3.981,11.316,12.817,2,n,{slats:true,belt:2,rim:true})
      block(a,6.319,-3.674,11.504,13.471,2,n-2,{slats:true,light:true,rim:true})
      block(a,0,-3.618,2.442,5.931,n-4,n-3,{omit:[1,3],dark:true})
    }
    const wingFloors=Math.round(n*(jp?.3:.4))
    pair(t=>block(a,10.195*t,4.633,4.344,3.943,0,wingFloors,{decks:1.038,dark:jp,omit:[2]}))
  }else if(s===44){
    if(jp){
      for(let i=0;i<3;i++){
        top=block(a,i===1?1.694:0,-2.707-i*.877,24.419-i*4.838,15.942-i*1.766,i*4,i*4+4,{entry:!i,decks:1.479,belt:2,through:true,light:i===1})
        if(!i)base=top
        if(i<2)roofBed(a,i===0?-10.148:9.535,-1.123,2.264,10.583,4+i*4,3)
      }
    }else{
      base=block(a,0,-2.654,23.464,15.575,0,n-1,{entry:true,decks:1.668,belt:1,through:true,lip:1.193})
      top=block(a,0,-3.145,19.143,12.063,n-1,n,{slats:true,dark:true,lip:1.731})
      roofBed(a,0,4.268,17.016,1.443,n-1,0)
    }
  }else{
    base=block(a,0,-2.396,25.843,16.268,0,2,{entry:true,dark:true,lip:.764})
    if(jp){
      for(let i=0;i<4;i++){
        top=block(a,-i*2.111,-2.644,24.743-i*4.575,15.667,2+i*3,5+i*3,{decks:1.239,light:i%2===1,belt:3,through:true})
        if(i<3)for(const z of [-6.641,.883])roofBed(a,10.539-i*4.457,z,2.172,5.951,5+i*3,z<0?0:3)
      }
    }else{
      top=block(a,0,-2.596,19.591,14.842,2,n,{light:true,grid:true,all:true,rim:true})
      pair(t=>block(a,t*10.719,-3.592,3.374,11.939,2,t<0?n-2:n-4,{slats:true,omit:[t<0?1:3],dark:true}))
    }
  }
  crown(a,top)
  foreground(a,base.front)
}
// Curved curtain walls on the book-shaped pair. The floor plate, mullions,
// crown and glazing use the same series of chord endpoints.
function leaf(a,x,z,w,d,from,to,s){
  const {k,H,low,frame,brass,glass}=a,n=to-from,h=n*H
  const f=transform(k,x,H*from,z),m=low?6:13
  const pts=[]
  for(const t of [1,-1]){
    for(let i=0;i<=m;i++){
      const q=2*i/m-1
      const u=t*q*w*.5,v=t*(d*.5+1.843*(1-q*q))+s*u*.127
      pts.push([u,v])
    }
  }
  for(let i=0;i<pts.length;i++){
    const [u,v]=pts[i],[U,V]=pts[(i+1)%pts.length]
    const width=Math.hypot(U-u,V-v),angle=Math.atan2(v-V,U-u)
    const g=transform(f,(u+U)*.5,0,(v+V)*.5,angle)
    f.tri([0,h,0],[u,h,v],[U,h,V],0x827f72)
    face(g,0,h*.5,0,width+.002,h,frame)
    const end=i===m||i===pts.length-1
    for(let j=0;j<n;j++){
      face(g,0,(j+.5)*H,.034,width-.086,H-.624,shade(glass,i%3*.091+.854))
      if(!low){
        if(end)row(7,width/7,y=>face(g,y,(j+.5)*H,.079,.072,H-.55,limestone))
        g.box(0,(j+.877)*H,.125,width+.158,.153,.26,limestone)
      }
    }
    if(!low)g.box(-width*.5,h*.5,.119,.083,h,.211,brass)
    g.box(0,h+.023,0,width+.253,.215,.386,limestone)
  }
  return {x,z,w,d,height:to*H}
}
function offices(a){
  const {s,k,jp,H,floors:n}=a
  let base,top
  if(s===46){
    base=block(a,0,-2.398,25.643,18.453,0,2,{entry:true,dark:!jp,slats:jp,lip:.812})
    top=block(a,jp?-2.134:1.581,-3.589,jp?17.161:19.572,14.29,2,n,{slats:jp,belt:jp?3:1,light:jp,rim:true})
    if(!jp){
      pair(t=>{
        pair(u=>k.box(1.594+9.872*t,5*H,-3.683+u*6.279,.892,H*6+.945,2.449,ink))
        row(5,2.033,v=>k.box(1.594+10.018*t,5*H,-3.683+v,.653,H*6+.461,.196,ink))
      })
      k.box(1.594,n*H+.418,-3.683,20.43,.552,14.963,ink)
      k.box(1.594,n*H+.442,-3.683,18.395,.592,12.784,0x84867e)
    }else{
      block(a,8.801,-4.576,4.119,11.129,2,n-1,{dark:true,belt:2})
    }
    roofBed(a,0,5.452,20.593,1.598,2,jp?3:0)
  }else if(s===47){
    if(jp){
      base=top=block(a,0,-2.493,19.926,17.582,0,n,{entry:true,grid:true,rim:true})
      block(a,-11.387,-4.725,3.392,11.183,0,n-1,{dark:true,slats:true,omit:[1]})
    }else{
      base=top=block(a,0,-2.097,18.866,17.191,0,n,{entry:true,slats:true,all:true,belt:2,rim:true})
      pair(t=>block(a,10.874*t,-2.601,3.125,12.941,0,t<0?n-3:n-1,{light:true,slats:true,omit:[t===1?3:1]}))
    }
  }else if(s===48){
    if(jp){
      base=block(a,0,-3.787,25.813,16.224,0,2,{entry:true,light:true,lip:.768})
      top=block(a,-6.109,-3.757,12.557,15.177,2,n,{slats:true,belt:3,rim:true})
      block(a,6.637,-4.935,10.556,12.443,2,n-5,{decks:1.071,light:true,rim:true})
      block(a,3.35,-4.296,6.704,9.123,n-3,n-2,{dark:true,omit:[3]})
      roofBed(a,6.471,-2.514,8.484,2.938,n-5,0)
    }else{
      for(let i=0;i<3;i++){
        top=block(a,[0,-1.629,1.083][i],-2.211-.717*i,25.428-i*3.761,18.526-i*1.934,i*4,i*4+4,
          {entry:!i,rim:i===2,dark:i!==1,belt:2,lip:.811})
        if(!i)base=top
        if(i<2)roofBed(a,i===0?10.657:-10.268,-2.879,2.266,12.538,4+i*4,0)
      }
    }
  }else if(s===49){
    base=block(a,0,-2.739,25.297,20.134,0,2,{entry:true,lip:.879,dark:true})
    if(jp){
      pair(t=>block(a,t*8.711,-3.769,6.717,15.762,2,n,{slats:true,all:true,light:true,rim:true}))
      for(let i=0;i<3;i++){
        top=block(a,0,-3.375,11.111,12.045,2+i*5,5+i*5,{omit:[1,3],dark:true,belt:1})
        if(i<2)roofBed(a,0,1.268,9.567,1.872,5+i*5,i?2:0)
      }
    }else{
      top=leaf(a,-6.093,-2.682,11.604,13.484,2,n,-1)
      const right=leaf(a,6.093,-2.682,11.604,13.484,2,n-2,1)
      crown(a,right,.873)
      block(a,0,-5.694,1.25,8.316,2,n-3,{omit:[1,3],dark:true})
    }
  }else{
    base=block(a,0,-2.746,25.23,18.438,0,2,{entry:true,dark:true,lip:.745})
    if(jp){
      top=block(a,-3.489,-3.346,15.126,16.323,2,n,{slats:true,all:true,belt:4,rim:true})
      // Keep daylight between the shorter tower's plant room and the
      // cantilever as the height of an existing office changes.
      const setback=Math.max(4,Math.round(n*5/18))
      const right=block(a,8.176,-5.256,7.799,12.109,2,n-setback,{light:true,belt:2,rim:true})
      crown(a,right,.748)
      block(a,6.403,-3.589,5.498,9.278,n-3,n-1,{light:true,omit:[3],slats:true})
      roofBed(a,8.177,1.645,7.821,1.768,2,3)
    }else{
      top=block(a,-7.673,-3.576,9.548,16.03,2,n,{light:true,belt:3,slats:true,rim:true})
      const right=block(a,7.738,-2.851,9.517,15.665,2,n-2,{light:true,belt:3,slats:true,rim:true})
      crown(a,right,.759)
      for(const start of [Math.round(n/3),n-4])block(a,0,-2.374,6.134,8.927,start,start+2,{omit:[1,3],dark:true,belt:2})
      roofBed(a,0,-.154,4.493,2.178,n-2,0)
    }
  }
  crown(a,top)
  foreground(a,base.front)
}
export function eastModern(a){
  const current=palette(a)
  if(current.office)offices(current)
  else dwellings(current)
}
