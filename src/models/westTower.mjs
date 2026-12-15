import {catalog} from '../sim/defs.mjs'
import {pair,row,transform} from './craft.mjs'

import {arch,pane,rail,planter,rose,pier,colonnade} from './westShape.mjs'
import {spire} from './westRoof.mjs'
import {face,lite} from './westFacade.mjs'
import {garden} from './westGarden.mjs'

// [first floor, last floor (exclusive), centre X, centre Z, width, depth].
// The common lobby is floor 0. Split and linked towers share the podium.
// Offsets are measured from the centre of the plot, not the facade.
const stepping=[
  [[1,5,0,-2,24,14],[5,7,-1,-3.8,19,10]],
  [[1,4,0,-1.6,24,15.8],[4,6,.8,-3,21.5,13],[6,8,1.7,-4.4,18.2,10.2]],
  [[1,3,0,-1.6,25,15],[3,8,-6.78,-1.56,10.8,14.6],[3,10,6.07,-2.12,12.6,13.23]],
  [[1,4,0,-1.82,24.8,15.6],[4,9,-2.94,-1.91,18.5,15.1],[9,12,-4.64,-2.27,14.73,13.85]],
  [[1,3,0,-1.6,25,15.8],[3,11,0,-1.61,20.9,14.3],[11,13,0,-1.72,16.4,11.7],[13,14,0,-1.89,12.6,9.1]],
  [[1,4,0,-2.2,25.7,17.62],[4,6,0,-4.1,23.4,13.8],[6,8,0,-5.32,19.74,11.2]],
  [[1,2,0,-2.23,25.7,17.8],[2,10,-3.8,-2.46,17.72,17.1],[2,7,8.86,-2.63,7.027,12.742]],
  [[1,4,0,-2.2,25.9,17.9],[4,10,2.28,-2.62,21.23,15.8],[10,12,4.451,-3.17,16.5,13.8]],
  [[1,3,0,-2.33,25.6,17.56],[3,13,7.154,-2.453,11.101,16.633],[3,15,-7.161,-2.26,11.049,16.724]],
  [[1,2,0,-1.96,25.92,18.678],[2,12,0,-2.04,22.066,17.244],[12,16,0,-2.137,17.691,14.413],[16,18,0,-2.064,13.316,11.411]]
]

// The Deco group climbs in receding blocks. The Gothic group keeps
// projecting ribs and its mass closer to the vertical centre line.
const deco=[
  [[1,4,0,-1.89,24.91,14.8],[4,7,0,-1.95,19.604,12.4]],
  [[1,3,0,-1.82,25.38,15.3],[3,7,3.12,-2.14,18.97,14.49],[7,8,3.21,-2.398,14.226,11.486]],
  [[1,5,0,-1.72,25.21,15.46],[5,10,-6.93,-1.8,11.173,14.9],[5,9,6.73,-1.8,11.427,14.9]],
  [[1,6,0,-1.76,25.32,15.463],[6,9,0,-1.85,19.92,13.74],[9,12,0,-1.869,14.73,12.33]],
  [[1,4,0,-1.721,25.707,15.44],[4,8,1.821,-1.723,21.921,14.794],[8,14,4.81,-1.926,15.829,13.982]],
  [[1,3,0,-2.514,25.52,17.131],[3,7,0,-2.542,20.21,15.336],[7,8,0,-2.57,14.603,12.911]],
  [[1,5,0,-2.318,25.919,17.363],[5,10,-6.037,-2.612,13.538,14.697],[5,8,6.954,-3.532,11.672,12.841]],
  [[1,2,0,-2.184,25.59,17.719],[2,6,0,-2.198,20.981,16.049],[6,12,0,-2.29,15.889,14.396]],
  [[1,3,0,-2.496,25.757,17.576],[3,15,6.663,-1.57,12.132,14.233],[3,10,-6.544,-4.214,12.451,13.508]],
  [[1,6,0,-2.25,25.644,17.746],[6,14,0,-2.268,20.443,15.225],[14,16,0,-2.313,15.271,12.917],[16,18,0,-2.504,10.571,10.713]]
]
const lancets=[
  [[1,7,0,-1.687,22.918,15.541]],
  [[1,5,0,-1.721,25.451,15.246],[5,8,0,-1.78,17.317,12.491]],
  [[1,2,0,-1.678,25.318,15.362],[2,10,-7.663,-1.863,9.873,14.658],[2,7,5.654,-2.227,13.814,13.637]],
  [[1,3,0,-1.689,25.642,15.863],[3,12,3.749,-1.881,18.099,14.818]],
  [[1,7,0,-1.695,25.331,15.772],[7,14,0,-1.79,16.458,15.474]],
  [[1,2,0,-1.99,25.257,17.747],[2,8,0,-2.221,19.711,16.875]],
  [[1,3,0,-2.46,25.458,17.24],[3,10,-5.634,-2.76,13.909,15.741],[3,9,7.283,-2.236,10.65,16.452]],
  [[1,9,0,-2.391,23.176,17.656],[9,12,0,-2.476,16.226,14.133]],
  [[1,5,0,-2.234,25.534,17.796],[5,14,7.442,-2.639,10.413,16.225],[5,15,-7.513,-2.529,10.382,16.681]],
  [[1,4,0,-2.226,25.779,17.834],[4,15,0,-2.366,19.716,17.318],[15,18,0,-2.39,13.221,12.371]]
]

function podium(a,w,d,z,h){
  const {b,low,retro,goth,stone,trim,wood}=a
  const faceZ=z+d*.5
  b(0,h*.5,z,w,h,d,goth?0x917d68:a.wallColour)
  b(0,h-.14,z,w+.79,.292,d+.665,stone)
  b(0,h+.032,z,w+.644,.162,d+.611,trim)
  for(let s=0;s<4;s++){
    const f=a.wall(0,z,w,d,s)
    face(a,f,f.span,1,h,3.5,s?{}:{front:true,entry:true,service:true,count:7})
    if(!low&&s!==0)row(Math.round(f.span/3.4)+1,(f.span-.465)/Math.round(f.span/3.4),u=>{
      f.box(u,h*.5,.152,.254,h,.253,stone)
    })
  }
  const f=a.at(0,0,faceZ)
  if(goth)colonnade(a,f,w-.41,h,7,1.986)
  else{
    const span=retro?12.531:8.941
    f.box(0,3.817,1.371,span,.27,3.014,wood)
    f.box(0,3.955,1.376,span+.224,.108,3.214,retro?a.accent:trim)
    pair(t=>pier(a,f,t*(span*.5-.412),3.786,2.463,.194,wood))
    if(!low)row(7,span/8,u=>f.box(u,3.662,1.358,.072,.046,2.693,trim))
  }
  if(!low){
    const depth=goth?2.338:3.132
    f.box(0,3.626,depth-.122,5.629,.666,.26,wood)
    f.plaque(0,3.619,depth+.036,5.464,.586,0,'terminal',a.e.name)
  }
}
function curtain(a,f,span,start,end,H,side,top){
  const {retro,goth,low,v,trim,accent,wood,stone,wallColour}=a
  const flat=a.e.type==='residence'
  const count=Math.max(2,Math.round((span-.392)/(goth?4.372:flat?3.664:3.213)))
  const pitch=(span-.474)/count,height=(end-start)*H
  const strong=retro||goth,fin=retro?wallColour:goth?stone:wood
  const post=retro?.559:goth?.376:flat?.396:.241
  const glazing=goth?[0x344655,0x506877,0x415262,0x395865]:retro?[0x315758,0x3f636c,0x405363,0x517272]:[0x4c7281,0x5c7f8e,0x749198,0x446674]
  const w=pitch-post-.089
  row(count,pitch,(x,i)=>{
    const paneTop=goth&&height>=H*1.81&&(top||side===0||side===2)
    if(low){
      pane(f,x,height*.5,.041,w,height-.341,glazing[(v+i+side)%4])
      for(let n=1;n<end-start;n++)pane(f,x,H*n,.054,w,flat?.644:.328,wallColour)
    }else{
      for(let n=start;n<end;n++){
        const h=H*(n-start+.5)
        const glass=glazing[(n+(i+side)*7+v)%4]
        const rise=flat?H*.723:H*.818
        pane(f,x,h,.04,w+.094,rise+.162,wood)
        lite(f,x,h,.069,w,rise,glass,flat?2:3,strong?accent:trim)
        const blind=(n+side*3+v+2*i)%7
        if(blind<2)pane(f,x,h+rise*.363,.109,w,rise*(blind?.187:.254),strong?0x987753:0xc1b39c)
        if(!retro&&!goth&&side!==2){
          const slats=(v+side)%3===0?i%3===0:!flat&&i%2===1
          if(slats)row(3,pitch*.081,u=>f.box(x+u+w*.344,h,.216,.059,H-.111,.453,accent,.519))
        }
        if(flat&&(side===0||side===1&&i===0||side===3&&i===count-1)){
          const project=(i+n+v)%3===1||(!i&&v%2===1)
          if(project){
            rail(a,f,x,h-H*.494,.017,pitch-.18,.934,retro?accent:goth?wood:stone,false)
            if((i*3+n+v)%4===0)planter(a,f,x,h-H*.177,.974,1.356,wood)
          }
        }
      }
    }
    if(paneTop){
      const rise=Math.min(pitch*(top?.714:.637),H*.822)
      const y=height-rise-.147
      arch(f,x,y,.349,w,rise,.204,.235,'point',trim,0x233746,low?4:10)
      if(!low){
        pane(f,x,y+.144,.313,.103,1.126,accent)
        pair(t=>arch(f,x+w*.254*t,y-.36,.334,w*.43,rise*.52,.079,.116,'point',stone,null,8))
        if(side===0&&(top||!i))rose(a,f,x,y+rise*.488,.438,Math.min(.501,rise*.217),6)
      }
    }
    if(!low&&retro&&top){
      const y=height-.716
      for(const r of [-1,1])f.box(x+.387*r,y,.131,.391,.391,.176,accent,0,0,.785)
    }
  })
  // Strong vertical mullions. Gothic fins terminate in genuine pinnacles,
  // while Art Deco piers carry bronze fluting and set-back caps.
  row(count+1,pitch,(x,i)=>{
    const ends=!i||i===count
    const italic=!strong&&!flat&&v%2
    const z=goth?.309:retro?.218:italic?.26:.186
    if(!low||strong||ends)f.box(x,height*.5,z*.5,post,height,z+.041,fin)
    if(goth&&ends){
      f.box(x,height*.469,.391,.583,height*.931,.774,stone)
      if(!low){
        f.box(x,height*.448,.779,.177,height*.886,.11,accent)
        const n=Math.floor(height/4.94)
        row(n,4.94,u=>f.box(x,height*.429+u,.439,.737,.228,.971,trim))
      }
    }
    if(goth&&side!==2&&(top?ends||i%2===0:ends)){
      if(low)f.cyl(x,height+1.152,z,.021,.517,2.324,stone,4,.785)
      else spire(a,f,x,height-.019,z,ends?1.432:1.048)
    }
    if(low)return
    if(goth||retro){
      f.box(x,height*.51,z,post*.533,height*.972,z*.815,goth?trim:wood)
      if(retro)pair(t=>f.box(x+post*.31*t,height*.514,z*1.342,.056,height*.955,.091,accent))
      if(top&&retro){
        f.box(x,height+.119,z*.551,post+.095,.396,.413,trim)
        f.box(x,height+.407,z*.556,post-.042,.192,.36,accent)
      }
    }else if(flat)f.box(x,height*.5,z+.126,.201,height,.229,trim)
  })
  for(let j=1;j<end-start;j++){
    const level=j*H
    if(low)continue
    if(!goth&&!retro)f.box(0,level,.147,span+.197,flat?.285:.174,.399,trim)
    else if(retro&&j%3===0)f.box(0,level,.147,span+.248,.114,.372,accent)
    else pane(f,0,level,.072,span-.116,.084,stone)
  }
}

// Parapets and rooftop gardens follow the exposed terrace edges.
function terrace(a,f,y,w,edge){
  const {low,wood}=a
  const g=transform(f,0,y,-.127)
  g.box(0,.375,0,w-.309,.635,.163,a.stone)
  if(low)return
  g.box(0,.782,0,w-.239,.083,.204,wood)
  row(Math.round(w/.676),.666,u=>g.box(u,.698,0,.041,.184,.041,wood))
  if(!edge)return
  const n=Math.max(1,Math.floor(w/5))
  row(n,(w-.665)/n,(u,i)=>{
    g.box(u,.321,-.555,w/n-1.312,.493,.592,wood)
    g.box(u,.673,-.563,w/n-1.151,.419,.708,i%2?0x668140:0x789340)
    if(i%2===0){
      g.cyl(u,.917,-.551,.049,.082,.863,wood,6)
      g.cyl(u,1.513,-.551,.375,.488,1.082,0x587740,8)
      g.cyl(u,2.203,-.551,.123,.376,.396,0x749446,8)
    }
  })
}
function crown(a,top,w,d,y,highest){
  const {retro,goth,wood,trim,accent,low,v,stone}=a
  const b=top.box
  const W=w*(goth?.624:.486),D=d*(goth?.658:.506)
  if(goth){
    const h=highest?6.911+v*.533:4.244
    b(0,y+.788,0,W,1.529,D,wood)
    b(0,y+1.603,0,W+.371,.198,D+.39,accent)
    const p=(s,t)=>[s*W*.5,y+1.674,t*D*.5],tip=t=>[0,y+h,t*D*.318]
    for(const t of [-1,1]){
      top.quad(p(t,t),p(t,-t),tip(-t),tip(t),a.roof)
      top.tri(p(-t,t),p(t,t),tip(t),0x3d6073)
      top.beam(tip(t),p(-t,t),.149,accent,6)
      top.beam(tip(t),p(t,t),.149,accent,6)
    }
    if(highest)top.cyl(0,y+h+2.049,0,.036,.171,4.128,accent,8)
  }else if(retro){
    const n=highest?2+v%3:1
    for(let j=0;j<n;j++){
      const p=W*(1-j*.127),q=D*(1-j*.121)
      b(0,y+.648+j*1.268,0,p,1.331,q,j===n-1?wood:a.wallColour)
      b(0,y+1.269+j*1.268,0,p+.218,.157,q+.221,accent)
      if(!low)row(9,p/10,u=>pair(t=>b(u,y+.578+j*1.268,t*q*.495,.151,1.119,.237,trim)))
    }
    if(highest){
      row(5,W*.044,(x,i)=>{
        const h=5.121-Math.abs(2-i)*1.267
        b(x,y+h*.5+n*1.268,0,W*.038,h,D*.31,accent)
      })
      top.cyl(0,y+n*1.268+6.721,0,.044,.137,4.107,accent,8)
    }
  }else{
    b(0,y+1.166,-d*.111,W,2.212,D*.626,stone)
    b(0,y+2.293,-d*.111,W+.556,.174,D*.626+.541,trim)
    const z=d*.219
    pair(t=>{
      pair(s=>b(t*W*.446,y+1.242,z+s*d*.074,.173,2.442,.181,wood))
      b(0,y+2.433,z+t*d*.074,W+.965,.143,.167,wood)
    })
    row(low?4:14,W/(low?4:14),u=>b(u,y+2.614,z,.124,.263,d*.213,accent))
    if(!low){
      row(9,.162,u=>b(0,y+1.157+u,d*.048,W-.364,.077,.153,wood))
      pair(t=>{
        b(t*W*.386,y+2.741,-d*.119,1.616,.796,1.298,0x8b9997)
        top.cyl(t*W*.386,y+3.173,-d*.119,.503,.503,.115,wood,12)
      })
    }
  }
}
function storeys(a,start,end,x,z,w,d,h,H,next){
  const {goth,retro,k,trim,low,stone,wood}=a
  const y=h+(start-1)*H,height=(end-start)*H
  const m=transform(k,x,y,z)
  const highest=end===a.e.floors
  const top=highest||!next||next[0]<end
  m.box(0,height*.5,0,w,height,d,goth?wood:a.wallColour)
  m.box(0,height-.052,0,w+.426,.29,d+.424,retro?a.accent:trim)
  m.box(0,height+.086,0,w-.154,.11,d-.142,stone)
  for(let s=0;s<4;s++){
    const r=s*Math.PI/2,span=s%2?d:w
    const f=transform(transform(m,0,0,0,r),0,0,(s%2?w:d)*.5)
    curtain(a,f,span,start,end,H,s,top)
    if(top)terrace(a,f,height,span,false)
    else{
      const [,,X,Z,W,D]=next
      const gap=((s%2?w-W:d-D)*.5+(x-X)*Math.sin(r)+(z-Z)*Math.cos(r))
      if(gap>1.33&&!(a.v===2||a.v===6||a.v===8))terrace(a,f,height,span,!goth)
    }
  }
  if(retro&&highest&&[0,4,5,8,9].includes(a.v)){
    const f=transform(m,0,0,d*.5+.474)
    f.box(0,height-.151,0,3.621,3.145,.624,wood)
    f.box(0,height+1.412,0,3.811,.201,.764,a.accent)
    a.clock(x,y+height-.113,z+d*.5+.863,1.285)
  }
  if(top)crown(a,m,w,d,height,highest)
}
// Restyling keeps an existing parcel's floor count. Expand the longest
// repeated section of a stepped tower in whole storeys, translating the
// terraces above it. Neither the original plan nor the crown is scaled.
// Linked towers keep their authored heights and bridge clearances.
function fitStoreys(plan,e){
  const delta=e.floors-Math.max(...plan.map(t=>t[1]))
  if(delta===0)return plan
  let body=0
  for(let i=1;i<plan.length;i++){
    if(plan[i][0]!==plan[i-1][1])throw Error('连廊双塔需要保留原层数 '+e.code)
    if(plan[i][1]-plan[i][0]>plan[body][1]-plan[body][0])body=i
  }
  if(!Number.isInteger(delta)||plan[body][1]+delta<=plan[body][0])
    throw Error('建筑体量与登记层数不符 '+e.code)
  return plan.map(([first,end,...size],i)=>[
    first+(i>body?delta:0),end+(i>=body?delta:0),...size
  ])
}
export function westTower(a){
  const {e,v,retro,goth,low,b}=a
  if(!retro&&!goth){
    a.wallColour=[0xce8354,0xe5dbc8,0xcebca6,0xc8a97a,0xd8c7af,0xe3c195,0xd7d5c8,0x83999c,0xd1d1c1,0xe2bc7c][v]
    a.wood=[0x994d31,0x366263,0x476857,0x784d32,0x4c5f62,0x7d5641,0x3b5b65,0x2e4e54,0x446263,0x926337][v]
    if(v===9)a.accent=0xd4a355
  }
  const {w:W,d:D}=catalog[e.type]
  const h=4.682,H=e.type==='office'?3.876:3.384
  const front=e.type==='office'?7.873:6.582,d=e.type==='office'?19.717:16.899
  podium(a,26.682,d,front-d*.5,h)
  const plan=fitStoreys((retro?deco:goth?lancets:stepping)[v],e)
  for(let i=0;i<plan.length;i++)storeys(a,...plan[i],h,H,plan[i+1])
  if(v===2||v===8){
    const y=h+(v===2?retro?5:4:retro?7:9)*H
    b(0,y,-.53,6.653,H,7.414,0x486574)
    pair(t=>b(0,y+t*H*.5,-.53,6.931,.214,7.721,goth?a.accent:a.trim))
    if(!low)row(6,.947,u=>pair(t=>b(u,y,-.533+t*3.716,.11,H,.173,a.wood)))
  }
  garden(a,W,D,front)
}
