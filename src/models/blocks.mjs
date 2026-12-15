import {raisedType} from './lettering.mjs'
// River-town infill. Metres, street at +Z. Near and distant variants use
// the same axes, apartment levels, roof profiles and setbacks.
import {shade} from '../mesh.mjs'
import {atelier,row,pair,transform,palette as C} from './craft.mjs'

const paint=[0x386e6b,0xd1b189,0xc27451,0x9f553d,0x487f91,0xdbb875]
function windowBand(a,f,x,y,w,h,n,tone=C.metal){
  const b=f.box
  // Only mullions and sills project. Hidden back faces on stacked window
  // panes would cost ten triangles per pane and fight at distant zooms.
  const pane=(u,v,depth,width,height,colour)=>{
    const t=width*.5,k=height*.5
    f.quad([u-t,v-k,depth],[u+t,v-k,depth],[u+t,v+k,depth],[u-t,v+k,depth],colour)
  }
  pane(x,y,.108,w,h,a.low?C.blue:C.navy)
  if(a.low)return
  row(n,w/n,u=>{
    pane(x+u,y,.163,w/n-.084,h-.117,a.glass())
    b(x+u+w/n*.5,y,.173,.062,h+.021,.133,tone)
    if(a.R()<.21)pane(x+u,y+h*.278,.184,w/n-.113,h*.36,0x92aaa8)
  })
  b(x-w*.5,y,.168,.071,h,.122,tone)
  b(x,y+h*.205,.187,w,.069,.145,tone)
  b(x,y-h*.5,.184,w+.132,.14,.339,C.stone)
}
function boxHedge(g,x,y,z,w,d,low,colour=C.hedge){
  const b=g.box
  b(x,y+.234,z,w,.445,d,C.stone)
  b(x,y+.614,z,w-.159,.459,d-.129,colour)
  if(low)return
  b(x,y+.431,z,w+.09,.074,d+.09,C.ivory)
  row(Math.ceil(w/.45),w/Math.ceil(w/.45),(u,i)=>{
    if(i%4===1||i%4===2)g.cyl(x+u,y+.855,z,.135,.143,.158,i%3?0x739753:0xd17a54,6)
  })
}
function trellis(a,x,y,z,w,d,h,colour=C.wood){
  const b=a.b
  pair(i=>{
    b(x,y+h,z+i*(d*.5-.244),w+.273,.214,.141,colour)
    pair(t=>b(x+(w*.5-.297)*t,y+h*.5,z+i*(d*.5-.244),.184,h,.184,colour))
  })
  const n=Math.ceil(w/(a.low?.78:.387))
  row(n,w/(n-1),u=>b(x+u,y+h+.16,z,.098,.194,d+.13,a.low?C.stone:C.cream))
}
function balcony(a,f,x,y,w,d,colour,garden=false){
  const b=f.box
  b(x,y,d*.5,w,.231,d+.109,C.pale)
  b(x,y+.538,d,w,.779,.101,garden?C.stone:C.glass)
  b(x,y+1.001,d,w+.075,.103,.143,colour)
  pair(t=>{
    const edge=x+t*(w*.5-.054)
    b(edge,y+.516,d*.5,.119,.926,d,C.cream)
    if(!a.low)b(edge,y+1.001,d*.5,.133,.104,d,colour)
  })
  if(a.low)return
  b(x,y+.184,d+.087,w,.064,.069,C.iron)
  const n=Math.max(2,Math.ceil(w/1.05))
  row(n+1,(w-.084)/n,u=>b(x+u,y+.572,d+.081,.051,.853,.056,colour))
  if(garden||a.R()<.34){
    const W=Math.min(w*.59,2.31),X=x+w*(a.R()-.5)*.31
    boxHedge(f,X,y+.611,d+.047,W,.407,false,a.R()>.6?0x739446:C.hedge)
    pair(t=>b(X+t*W*.375,y+.72,d+.136,.066,.444,.084,C.iron))
  }
}
function core(a,x,y,z,w,d,cladding=C.cream){
  const b=a.b
  b(x,y+1.157,z,w,2.32,d,cladding)
  b(x,y+2.369,z,w+.247,.215,d+.241,C.slate)
  a.beam([x,y+2.461,z],[x,y+4.787,z],.041,C.iron,6)
  if(a.low)return
  b(x,y+2.495,z,w+.287,.066,d+.271,C.metal)
  b(x-w*.24,y+1.117,z+d/2,1.012,2.093,.11,C.iron)
  pair(i=>b(x-w*.24+i*.235,y+1.693,z+d/2+.069,.398,.471,.048,C.blue))
  row(8,.117,v=>b(x+w*.212,y+1.39+v,z+d/2+.07,w*.338,.091,.166,C.post))
}
// Broad living rooms wrap the two garden terraces. The split top floors
// step back on three sides, leaving usable planted setbacks.
function terrace(a,n,tint){
  const {b,low,wall}=a
  const split=n<5?1:n<9?2:3,H=3.147,W=22.34
  for(let j=0;j<n;j++){
    const y=.163+j*H,top=y+H
    const retreat=Math.max(0,j-(n-split-1))
    const w=W-2.08*retreat,d=13.142-retreat*1.014,z=-.742-retreat*.507
    const front=z+d*.5
    b(0,y+H*.5,z,w,H,d,C.cream)
    b(0,y,z,w+.464,.281,d+.396,C.pale)
    b(0,top-.171,z,w+.226,.268,d+.27,C.stone)
    pair(t=>{
      b(t*(w/2-.825),y+1.565,z,1.693,H-.161,d+.303,tint)
      const f=wall(0,z,w,d,t<0?3:1)
      row(3,(d-2.5)/3,u=>a.window(f,u,y+1.698,1.798,1.952,2,C.slate,false))
      if(!low){
        b(t*(w*.5+.048),y+1.528,z-d*.38,.223,H-.096,.39,C.stone)
        b(t*(w*.5+.078),y+1.528,z+d*.38,.288,H-.08,.451,C.ivory)
      }
    })
    const f=wall(0,z,w,d,0),rear=wall(0,z,w,d,2)
    if(!j){
      a.entry(f,0,y+.15,3.69,2.718)
      a.canopy(0,2.997,front+1.437,5.743,3.073,tint)
      a.stairs(0,front+.112,4.16,.29,2)
      pair(t=>{
        b(t*2.414,1.481,front+2.462,.229,3.024,.189,C.iron)
        boxHedge(a.k,t*6.525,.056,front+1.428,5.168,.65,low)
      })
    }else{
      windowBand(a,f,0,y+1.562,2.129,2.65,2,C.iron)
      if(!low){
        row(5,.615,u=>f.box(u,y+.513,.258,.084,.95,.083,C.bronze))
        f.box(0,y+1.016,.238,3.416,.1,.101,C.iron)
      }
    }
    pair(t=>{
      const wing=w*.5-2.328,x=t*(2.08+wing*.5)
      windowBand(a,f,x,y+1.59,wing-.694,2.47,Math.ceil(wing/1.387),C.bronze)
      if(j){
        const stagger=j%2===(t>0?1:0)
        const depth=retreat?1.317:stagger?2.139:1.513
        balcony(a,f,x,y+.021,wing+.35,depth,C.pine,!!retreat||stagger&&j%4===0)
        if(!low)row(4,.169,u=>f.box(x+u+t*(wing*.5-.393),y+1.565,depth*.492,.089,H-.128,depth-.191,C.wood))
      }
      const group=wing*.413
      row(2,group+.261,u=>a.window(rear,x+u,y+1.744,group-.42,1.801,2,C.slate,false))
      if(!low){
        rear.box(x,y+.562,.186,1.451,.184,.473,C.stone)
        rear.box(x,y+.921,.253,.946,.653,.416,C.metal)
        rear.box(x,y+.94,.477,.636,.413,.06,C.frame)
        row(4,.086,v=>rear.box(x,y+.94+v,.524,.729,.033,.046,C.metal))
      }
    })
    rear.box(0,y+1.54,.138,3.623,H-.048,.376,tint)
    if(!j)a.entry(a.at(0,0,z-d*.5-.323,Math.PI),0,.176,1.863,2.465)
    else windowBand(a,a.at(0,0,z-d*.5-.321,Math.PI),0,y+1.494,1.772,2.326,2)
    if(j===n-1){
      a.flat(0,top,z,w,d)
      core(a,-2.276,top+.157,z-1.207,4.411,3.017,tint)
      a.vent(2.146,top+.193,z-2.133,2)
      trellis(a,w*.245,top+.241,z+1.811,w*.361,2.977,2.226,C.iron)
      boxHedge(a.k,-w*.213,top+.166,front-1.066,w*.48,.702,low)
      if(!low){
        row(4,.532,v=>b(-w*.267,top+.738,z+v+1.26,w*.32,.083,.457,C.blue,0,-.281))
        pair(t=>b(-w*.267+t*w*.111,top+.434,z+1.259,.129,.53,2.131,C.slate))
      }
    }
  }
}
function court(a,n,tint){
  const {b,wall,low}=a,H=3.158,h=n*H+.537,w=22.074,d=13.478,z=-.82
  a.shell(0,z,w,d,h,tint,.477)
  for(const side of [0,2]){
    const f=wall(0,z,w,d,side)
    pair(t=>{
      for(const u of [2.95,6.831,10.547]){
        f.box(t*u,h*.5,.176,.533,h-.299,.469,C.ivory)
        if(!low){
          f.box(t*u,.787,.239,.691,1.079,.487,C.stone)
          f.box(t*u,h-.723,.234,.753,.263,.539,C.cream)
          f.box(t*u,h-.482,.24,.932,.185,.589,C.pale)
        }
      }
      row(2,3.807,u=>{
        const x=t*(6.707+u)
        for(let j=0;j<n;j++){
          const base=j*H+.457
          if(!j)a.arched(f,x,base+.282,2.039,2.48)
          else{
            a.window(f,x,base+1.567,1.959,2.218,3,C.bronze,true)
            if(side===0&&Math.abs(x)>6.7&&j<n-1){
              balcony(a,f,x,base-.065,2.643,1.191,C.iron)
              if(!low)pair(v=>f.beam([x+v*.943,base-.693,.193],[x+v*.943,base-.17,1.132],.092,C.cream,5))
            }else if(!low&&j%3===1)f.box(x,base+.235,.144,2.596,.167,.394,C.pale)
          }
        }
      })
    })
    const projection=side===0?1.326:.621
    f.box(0,h*.5+.122,projection*.5,5.414,h+.243,projection+.043,C.cream)
    const door=transform(f,0,0,projection+.023)
    a.entry(door,0,.423,2.879,2.653)
    if(!side){
      a.stairs(0,z+d/2+projection+.013,4.98,.411,3)
      a.arcade(0,z+d/2+projection+1.412,4.568,3.59,3.237,2)
      a.canopy(0,3.629,z+d/2+projection+.83,5.983,2.119,C.roof)
    }
    for(let j=1;j<n;j++){
      const y=j*H+.458
      if(j===n-1)a.arched(door,0,y+.25,2.037,2.542,C.ivory)
      else a.window(door,0,y+1.552,1.631,2.071,2,C.bronze)
      pair(t=>door.box(t*1.895,y+1.498,.03,.779,2.931,.173,tint))
    }
    f.box(0,h+.267,projection*.448,5.831,.253,projection+.483,C.ivory)
  }
  for(const i of [1,3]){
    const f=wall(0,z,w,d,i)
    row(3,3.986,(x,k)=>{
      f.box(x,h*.49,-.003,3.344,h-.58,.073,a.ivory)
      for(let j=0;j<n;j++)a.window(f,x,j*H+2.076,k===1?1.491:1.811,2.125,2,C.bronze,false)
    })
    if(!low)row(4,3.981,x=>f.box(x,h*.49,.129,.282,h-.649,.312,C.stone))
  }
  b(0,h-.19,z,w+.861,.273,d+.828,C.ivory)
  a.roofHip(0,h+.313,z,w+1.386,d+1.412,2.819,a.roof,.683)
  for(const face of [0,Math.PI]){
    const g=atelier(a.at(0,h,z,face),0,low)
    for(const x of [-6.721,0,6.721]){
      g.b(x,1.025,5.242,2.388,1.772,2.724,C.cream)
      g.window(g.at(x,0,6.614),0,1.231,1.482,1.071,2,C.iron,false)
      g.roofHip(x,2.083,5.221,2.919,3.399,.744,C.slate,.62)
    }
    g.b(7.045,1.968,-.321,1.498,3.15,1.387,tint)
    g.b(7.045,3.575,-.321,1.707,.174,1.602,C.cream)
    if(!low)pair(v=>g.cy(7.045+v*.397,3.847,-.321,.236,.266,.499,C.clay,8))
  }
}

// Stepped commercial tower with vertical masonry piers, recessed spandrels,
// clock faces and a copper lantern. The highest tier is three floors deep.
function exchange(a,n,tint){
  const {b,low,wall}=a,H=3.687
  const upper=Math.ceil(n*.246)
  const tiers=[[0,2,23.36,19.863,0],[2,n-2-upper,20.31,16.49,-.66],[n-upper,upper,15.38,13.413,-1.125]]
  for(const [start,count,w,d,z] of tiers){
    const base=start*H,high=(start+count)*H,h=high-base
    b(0,base+h*.5,z,w,h,d,C.navy)
    for(const side of [0,1,2,3]){
      const f=wall(0,z,w,d,side)
      const bays=Math.floor((f.span-1.298)/2.542)|1
      const pitch=(f.span-1.498)/bays
      const w1=pitch-.498
      row(bays+1,pitch,(x,i)=>{
        const edge=i===0||i===bays
        const width=edge?1.371:.461
        f.box(x,base+h*.5,.146,width,h,.496,edge?tint:a.ivory)
        if(!low){
          f.box(x,base+h*.495,.428,edge?.676:.118,h-.511,.114,edge?C.ivory:C.stone)
          f.box(x,base+.378,.31,width+.136,.693,.348,C.stone)
          f.box(x,high-.473,.403,width+.148,.418,.323,C.cream)
        }
      })
      row(bays,pitch,(x,i)=>{
        if(start===0&&!side&&Math.abs(x)<1.188){
          a.entry(f,x,.351,2.204,3.21)
          a.arched(f,x,4.052,1.765,2.612)
          return
        }
        if(start===0&&(side===0||side===2)){
          a.arched(f,x,.699,w1-.213,5.861,shade(C.cream,.944))
          if(!low)f.box(x,3.493,.182,w1,.242,.127,C.bronze)
          return
        }
        // The daylight fins remain visible at grazing angles in the skyline.
        if(low){f.box(x,base+h*.5,.08,w1,h-.562,.168,C.blue);return}
        for(let j=0;j<count;j++){
          const y=base+j*H
          windowBand(a,f,x,y+1.966,w1-.319,2.779,2,C.bronze)
          f.box(x,y+.12,.117,w1,.546,.205,shade(tint,.723))
        }
      })
      for(let j=1;j<count;j++)if(low)f.box(0,base+j*H,.18,f.span,.31,.133,C.slate)
    }
    b(0,high-.275,z,w+1.122,.379,d+1.146,C.ivory)
    b(0,high-.481,z,w+.922,.131,d+.952,C.bronze)
    a.flat(0,high,z,w+.27,d+.28)
  }
  a.stairs(0,10.178,5.627,.344,3)
  a.canopy(0,4.036,11.113,7.975,2.793,C.pine)
  pair(t=>{
    b(t*2.965,2.084,12.055,.386,4.081,.371,C.bronze)
    b(t*2.965,.35,12.055,.643,.671,.661,C.stone)
    b(t*2.965,3.784,12.055,.561,.273,.624,C.ivory)
  })
  const H0=n*H
  b(0,H0+2.786,-1.125,7.292,5.442,7.264,C.stone)
  b(0,H0+5.081,-1.125,7.719,.315,7.741,C.cream)
  for(const side of [0,1,2,3]){
    const face=wall(0,-1.125,7.29,7.27,side)
    const rim=atelier(face,2,low)
    rim.clock(0,H0+2.652,.121,1.727)
    pair(t=>rim.b(t*3.196,H0+2.708,.096,.591,4.509,.563,C.ivory))
    if(!low)row(14,.385,x=>rim.b(x,H0+4.752,.04,.215,.295,.222,C.stone))
  }
  a.roofHip(0,H0+5.605,-1.125,8.419,8.48,2.114,C.roof)
  a.cy(0,H0+9.258,-1.125,.063,.186,3.776,C.brass,10)
  a.round(0,H0+8.109,-1.125,.319,.672,C.bronze,10)
  pair(t=>a.vent(t*5.422,H0+.29,-1.114,2))
}
// An offset glazed wing and a continuous stair shaft face different
// orientations. Vertical screens shade the exposed edges of the loggias.
function campus(a,n,tint){
  const {b,low,wall}=a,H=3.728,height=n*H
  b(0,.168,0,23.912,.334,19.67,C.stone)
  const group=n<13?3:4
  for(let j=0;j<n;j++){
    const y=j*H+.305,base=j<2,top=n-j<=group
    const left=Math.floor((j-2)/group)%2===0
    const x=base?0:left?-1.067:1.067
    const w=base?23.105:19.411,d=base?18.494:top?14.729:16.181,z=base?-.133:top?-1.159:-.465
    b(x,y+H*.49,z,w,H,d,C.blue)
    b(x,y+H-.211,z,w+.768,.438,d+.755,C.pale)
    const bay=base||j===n-1||(j-1)%group===0
    b(x,y+H-.52,z,w+.533,.227,d+.52,bay?tint:C.slate)
    if(bay)b(x,y+H-.107,z,w+1.589,.224,d+1.541,C.cream)
    for(const side of [0,1,2,3]){
      const f=wall(x,z,w,d,side)
      if(!j&&!side){
        a.entry(f,0,.411,4.387,2.847)
        pair(t=>windowBand(a,f,t*7.049,y+1.539,8.528,2.739,6,C.metal))
      }else windowBand(a,f,0,y+1.572,f.span-.259,2.864,Math.floor(f.span/1.491),C.metal)
      if(side===1||side===3){
        row(low?4:10,low?2.457:.817,u=>{
          f.box(u,y+1.613,.428,low?.239:.136,3.245,.693,tint,Math.PI*.138)
        },(side===1?1:-1)*1.623)
      }
    }
    if(!base&&bay&&j!==n-1){
      const f=wall(x,z,w,d,0)
      balcony(a,f,left?-3.48:3.48,y+H,10.294,1.613,tint,true)
      if(!low)pair(t=>f.box((left?-3.48:3.48)+4.86*t,y+H-.406,1.199,.062,.763,.062,C.iron))
    }
  }
  b(-5.676,height*.5+1.126,-7.144,5.641,height+1.731,5.83,tint)
  b(-5.676,height+2.152,-7.144,6.047,.391,6.122,C.ivory)
  const shaft=a.at(-5.676,0,-10.065,Math.PI)
  for(let j=0;j<n;j++)windowBand(a,shaft,0,.421+j*H+1.703,3.442,2.564,3,C.iron)
  row(4,1.45,x=>shaft.box(x,height*.5+.681,.145,.169,height+.892,.299,C.stone))
  a.stairs(0,9.292,5.632,.406,3)
  a.canopy(0,3.378,10.946,7.882,3.76,tint)
  pair(t=>b(3.36*t,1.719,12.232,.224,3.402,.248,C.post))
  core(a,3.08,height+.381,-3.269,6.09,4.322,C.metal)
  a.vent(2.618,height+.402,.79,3)
  trellis(a,-3.189,height+.461,2.633,6.548,3.862,2.402,C.bronze)
  boxHedge(a.k,0,height+.372,5.421,13.877,1.118,low)
}

function shutters(a,f,x,w){
  f.box(x,1.349,.465,w,2.641,.146,C.grey)
  pair(t=>f.box(x+t*w*.5,1.354,.55,.098,2.677,.13,C.iron))
  if(a.low)return
  row(18,.139,y=>f.box(x,1.329+y,.565,w,.039,.068,C.base))
  f.box(x,1.27,.631,1.091,.687,.053,C.ivory)
  f.box(x,1.27,.667,1.023,.618,.027,C.clay)
  raisedType(f,'招租',x,1.27,.696,.334,.48,C.ivory,.099)
  f.box(x,.081,.554,w,.112,.094,C.iron)
}
function storefront(a,f,x,w,tint,vacant,word){
  const b=f.box
  b(x,1.536,.057,w,3.019,.221,C.wood)
  if(vacant)shutters(a,f,x,w-.18)
  else{
    a.entry(transform(f,x-w*.244,0,.151),0,.016,1.732,2.545)
    windowBand(a,transform(f,x+w*.169,0,.179),0,1.388,w*.534,2.133,2,C.bronze)
    if(!a.low){
      const X=x+w*.181
      b(X,.506,.65,w*.437,.534,.614,C.wood)
      row(3,.417,(u,i)=>{
        b(X+u,.842,.65,.391,.196,.54,C.bronze)
        row(2,.159,y=>f.cyl(X+u+y,1.015,.681,.093,.135,.237,[C.clay,C.hedge,C.yellow][i],6))
      })
    }
  }
  b(x,2.943,.234,w-.165,.628,.268,tint)
  if(!a.low){
    raisedType(f,word,x,2.948,.389,.388,.551,C.ivory)
    if(Math.abs(x)<.01)f.plaque(x,2.944,.416,4.789,.555,0,'shop',word)
    pair(t=>{
      b(x+1.747*t,2.942,.376,1.133,.019,.01,C.brass)
      b(x+1.106*t,2.942,.384,.106,.106,.028,C.brass,0,0,Math.PI/4)
    })
    pair(t=>f.cyl(x+t*(w*.5-.38),2.956,.421,.106,.104,.178,C.brass,6))
  }
}
function backLane(a,z,w,vacant){
  const b=a.b
  a.entry(a.at(-w*.285,0,z,Math.PI),0,.051,1.785,2.345)
  b(-w*.285,2.711,z-.691,2.363,.153,1.696,C.roof)
  if(a.low)return
  pair(t=>a.beam([-w*.285+t*.812,3.314,z-.062],[-w*.285+t*.812,2.716,z-1.38],.041,C.iron,5))
  // Trolleys, a screened refuse bay and deliveries at the service door.
  const f=a.at(w*.302,0,z-1.28,Math.PI)
  for(const t of [-1,1]){
    f.box(t*.731,.536,0,1.244,.862,.911,t===1?C.teal:C.post)
    f.box(t*.731,1.027,0,1.281,.151,.977,C.slate)
    f.box(t*.731,.672,.452,.444,.227,.056,C.cream)
    pair(v=>f.cyl(t*.731+v*.437,.092,0,.088,.089,.162,C.navy,6))
  }
  row(6,.178,y=>f.box(0,.731+y,.766,3.397,.139,.114,C.wood))
  pair(t=>f.box(t*1.587,.699,.761,.101,1.429,.161,C.iron))
  if(!vacant)row(3,.981,(x,j)=>{
    const X=x-2.416
    b(X,.082,z-.752,.915,.154,1.09,C.bronze)
    for(let i=0;i<=j;i++){
      b(X,.342+i*.362,z-.751,.826,.346,.928,C.wood)
      row(3,.102,u=>b(X,.342+i*.362+u,z-1.252,.874,.073,.091,C.bronze))
    }
  })
  b(-w*.253,.028,z-2.713,7.533,.048,.095,C.pale)
}
function arcades(a,n,tint,vacant){
  const {b,wall,low}=a,H=3.147,h=(n-1)*H+4.021,w=17.81,d=10.488,z=-1.776
  a.shell(0,z,w,d,h,a.ivory,.193)
  const front=wall(0,z,w,d,0),back=wall(0,z,w,d,2)
  row(3,5.736,(x,j)=>storefront(a,front,x,5.552,j===1?C.pine:tint,vacant,['小川','白茶','木屋'][j]))
  for(const side of [1,3]){
    const f=wall(0,z,w,d,side)
    row(3,2.821,x=>a.arched(f,x,.612,1.736,2.644))
    for(let i=1;i<n;i++)row(3,3.06,x=>a.window(f,x,5.397+(i-1)*H,1.538,1.914,2,C.iron))
  }
  const publicFace=a.at(0,0,6.248)
  for(let i=1;i<n;i++){
    const y=3.874+(i-1)*H
    b(0,y+H*.5,4.614,w,H,3.264,tint)
    b(0,y,4.775,w+.357,.25,3.114,C.ivory)
    row(6,2.827,(x,j)=>{
      a.window(publicFace,x,y+1.657,1.527,1.951,2,C.bronze)
      if(j===1||j===4)balcony(a,publicFace,x,y+.272,2.174,.735,C.iron)
      else if(!low)pair(t=>publicFace.box(x+t*.941,y+1.612,.149,.279,1.924,.128,C.pine))
      a.window(back,x,y+1.571,1.541,1.814,2,C.iron,false)
    })
  }
  b(0,3.658,4.935,18.646,.351,3.595,C.cream)
  a.arcade(0,6.177,17.11,3.446,3.404,7)
  pair(t=>b(t*8.538,1.76,4.724,.492,3.577,2.996,C.stone))
  if(!low)row(6,2.861,x=>{
    for(let j=0;j<10;j++){
      const at=(i,r)=>[x+r*Math.cos(i*Math.PI/10),2.372+r*Math.sin(i*Math.PI/10),6.443]
      a.Q(at(j,1.049),at(j,1.279),at(j+1,1.279),at(j+1,1.049),j%3?C.cream:C.ivory)
    }
  })
  b(0,h-.089,-.202,w+.612,.329,13.713,C.cream)
  a.roofHip(0,h+.263,-.382,19.283,14.436,2.412,C.roof,.536)
  pair(t=>a.cy(t*6.178,h+1.772,-2.483,.325,.331,2.275,C.clay,8))
  backLane(a,z-d*.5,w,vacant)
}
// Glazed produce hall with north-facing roof lights, segmental facade,
// covered stalls and a separate service apron.
function market(a,n,tint,vacant){
  const {b,wall,low}=a,H=3.307,h=H*n+.521,w=17.934,d=11.744,z=-.96
  a.shell(0,z,w,d,h,C.brick,.282)
  const front=wall(0,z,w,d,0),back=wall(0,z,w,d,2)
  row(3,5.721,(x,j)=>{
    storefront(a,front,x,5.555,j===1?C.iron:C.pine,vacant,['米面','山水','云山茶'][j])
    a.canopy(x,3.468,6.518,5.43,3.256,C.pine)
    for(const t of [-1,1])b(x+2.559*t,1.676,7.687,.155,3.392,.155,C.post)
    if(!low)row(11,.474,(u,i)=>b(x+u,3.323,8.101,.471,.466,.081,i%2?C.pale:tint))
  })
  row(4,5.721,u=>front.box(u,h*.5,.14,.52,h,.456,C.cream))
  for(const side of [1,3]){
    const f=wall(0,z,w,d,side)
    row(3,3.472,x=>{
      f.box(x,h*.542,-.012,2.873,h-.936,.043,C.slate)
      for(let j=0;j<n;j++)windowBand(a,f,x,j*H+1.923,2.487,2.506,2,C.cream)
    })
  }
  for(let j=1;j<n;j++){
    row(3,5.721,u=>windowBand(a,front,u,j*H+2.061,4.781,2.398,5,C.bronze))
    row(5,3.34,x=>a.window(back,x,j*H+2.115,2.124,1.771,2,C.iron,false))
    b(0,j*H+.481,z,w+.401,.302,d+.407,tint)
  }
  a.flat(0,h,z,w,d,C.stone)
  row(3,5.543,x=>{
    const pt=(u,t)=>[x+u,h+.342+.847*(1-Math.abs(u)/2.523),z+t*5.59]
    for(const t of [-1,1]){
      a.Q(pt(0,t),pt(2.522*t,t),pt(2.522*t,-t),pt(0,-t),t===1?C.roof:C.glass)
      a.T(pt(-t*2.522,t),pt(t*2.522,t),pt(0,t),C.cream)
      if(!low)row(8,1.567,u=>a.beam([x,h+1.197,z+u],[x+t*2.531,h+.369,z+u],.067,C.frame,5))
    }
    b(x,h+1.233,z,.149,.133,11.342,C.stone)
  })
  backLane(a,z-d*.5,w,vacant)
}

function cottage(a,n,tint,modern){
  const {b,wall,low}=a,H=3.139,h=n*H+.511,d=9.813,w=12.11,z=-.697
  a.shell(0,z,w,d,h,modern?a.ivory:0xe9dabf,.393)
  const front=wall(0,z,w,d,0),back=wall(0,z,w,d,2)
  a.entry(front,0,.394,2.016,2.412)
  a.stairs(0,z+d*.5+.234,3.636,.393,2)
  a.canopy(0,3.095,z+d*.5+1.155,4.124,2.336,modern?C.slate:tint)
  pair(t=>{
    b(t*1.745,1.484,6.215,.174,3.018,.184,modern?C.iron:C.ivory)
    b(t*1.745,.341,6.215,.447,.668,.462,C.grey)
  })
  for(let j=0;j<n;j++){
    const y=1.996+H*j
    pair(t=>{
      const f=wall(0,z,w,d,t===1?1:3)
      row(2,4.837,x=>a.window(f,x,y,1.866,1.741,2,C.bronze))
      if(modern){
        windowBand(a,front,t*3.776,y,3.448,2.441,3,C.iron)
        windowBand(a,back,t*3.367,y,3.763,2.292,3,C.iron)
      }else{
        a.arched(front,t*3.733,y-1.135,2.072,2.257)
        pair(k=>front.box(t*3.733+k*1.405,y-.204,.13,.352,1.938,.237,tint))
        a.window(back,t*3.762,y,2.135,1.889,3,C.wood)
      }
      if(!low)pair(k=>b(t*(w*.5-.226),y,z+k*(d*.5-.173),.617,3.076,.606,modern?tint:C.ivory))
    })
    if(j){
      b(0,y+1.32,z,w+.414,.233,d+.4,C.ivory)
      a.window(front,0,y,1.741,2.063,2,C.wood)
      a.window(back,0,y,1.746,1.821,2,C.slate)
      if(modern)balcony(a,front,0,y-1.31,10.799,1.271,C.iron)
      else balcony(a,back,0,y-1.26,3.495,1.126,C.wood)
    }
  }
  if(modern){
    a.flat(0,h,z,w,d)
    core(a,2.539,h+.186,-2.351,3.538,3.711,tint)
    trellis(a,-2.568,h+.273,-.268,5.652,5.618,2.311,C.wood)
    boxHedge(a.k,0,h+.176,3.403,10.176,.614,low)
    a.vent(3.455,h+.21,1.396)
  }else{
    a.roofHip(0,h+.285,z,13.468,11.04,3.109,tint,.396)
    const r=2.111,c=4.659
    b(0,h+.563,3.268,r*2,1.074,2.78,C.ivory)
    a.T([-r,h+1.078,c],[r,h+1.078,c],[0,h+2.499,c],C.ivory)
    for(const t of [-1,1]){
      const q=(x,k)=>[x,h+2.534-1.532*Math.abs(x)/r,k]
      const coords=[q(0,c+.316),q(t*(r+.174),c+.316),q(t*(r+.174),c-3.486),q(0,c-3.486)]
      if(t<0)coords.reverse()
      a.Q(...coords,tint)
      a.beam(q(0,c+.316),q(t*(r+.174),c+.316),.127,C.ivory,6)
    }
    a.window(a.at(0,0,c+.071),0,h+.963,1.399,1.092,2,C.iron,false)
    b(3.714,h+2.455,-1.721,.851,2.698,1.047,C.clay)
    b(3.714,h+3.761,-1.721,1.066,.214,1.239,C.stone)
  }
  if(!low){
    b(-3.323,.098,-6.923,5.219,.19,2.963,C.stone)
    a.bench(-3.356,-7.922)
    boxHedge(a.k,3.335,.024,-7.222,4.427,1.159,false)
    a.lamp(-6.518,4.938,2.541)
  }
}
export function urbanBlock(k,type,n,skin,style,low,vacant=false){
  const a=atelier(k,skin,low),accent=paint[skin%paint.length]
  if(type==='residence')return style===1?terrace(a,n,accent):court(a,n,accent)
  if(type==='office')return style===1?exchange(a,n,accent):campus(a,n,accent)
  if(type==='shop')return style===1?arcades(a,n,accent,vacant):market(a,n,accent,vacant)
  if(type==='villa')return cottage(a,n,accent,style===2)
}
// The original v03 storefront remains available along with its signwork.
export function shopService(k,skin,low,vacant){
  const a=atelier(k,skin,low)
  backLane(a,-5.434,18,vacant)
  if(vacant)row(3,5.9,x=>shutters(a,a.at(0,0,4.752),x,5.532))
}
export function courtyard(k,type,low){
  const a=atelier(k,0,low),{b}=a
  const rear=type==='residence'?-10.608:-12.763
  pair(t=>{
    a.bed(t*8.298,rear,10.532,2.875)
    a.shrub(t*10.281,rear,5.084,1.501,!low)
    a.lamp(t*2.443,rear,2.621)
    if(!low&&t<0)a.bench(t*5.461,rear-.661)
  })
  if(low)return
  row(6,.756,u=>{
    const x=u+4.812
    pair(t=>b(x,.41,rear+.601+t*.372,.059,.791,.069,C.frame))
    b(x,.814,rear+.6,.057,.064,.791,C.frame)
  })
}
