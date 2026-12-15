import {shade,mix} from '../mesh.mjs'
import {catalog} from '../sim/defs.mjs'
import {pair,row,transform,tau} from './craft.mjs'
import {garden} from './westGarden.mjs'
import {frontage} from './westFeatures.mjs'
import {face,lite} from './westFacade.mjs'
import {spire,towerCap,roofline} from './westRoof.mjs'
import {arch,pane,pediment,disc,rim,rail,pier} from './westShape.mjs'

// The centre is always on the path axis. Wings can be set forward, set
// back or omit an upper floor. Party walls have no windows.
export function block(a,x,front,w,d,n,opts={}){
  const z=front-d*.5
  const h=opts.h||4.174,H=opts.H||3.312,y=h+(n-1)*H
  const k=a.at(x,0,z)
  k.box(0,y*.5,0,w,y,d,a.wallColour)
  for(let j=0;j<4;j++){
    if(j===1&&opts.right||j===3&&opts.left)continue
    const f=a.wall(x,z,w,d,j)
    face(a,f,f.span,n,h,H,j?{}:{front:true,...opts})
  }
  roofline(a,k,w,d,y,opts.main!==false)
  return {x,w,d,n,h,H,y,z,front,k}
}

// Faceted oriels are closed meshes with independently lit windows on
// every exposed face. The same bay supports zinc domes, ribbon glazing
// and the round stair turrets of the alpine group.
export function oriel(a,x,z,bay,r){
  const {mode,trim,wood,roof,accent,stone,low,cy,round,goth}=a
  const {n,h,H,y}=bay,stream=mode===8
  const cap=y+(stream?1.374:mode===16?2.863:1.143)
  const sides=stream?18:goth?10:12,step=tau/sides
  const plane=r*Math.cos(step*.5),span=r*Math.sin(step*.5)*2
  cy(x,cap*.5,z,r,r,cap,a.wallColour,sides,step*.5)
  round(x,.292,z,r+.092,.584,stone,sides)
  for(let j=0;j<sides;j++){
    const theta=j*step
    const f=a.at(x+plane*Math.sin(theta),0,z+plane*Math.cos(theta),theta)
    if(mode===16){
      lite(f,0,y+1.386,.041,span*.393,1.114,0x35414a,low?0:1,trim)
      if(!low)f.box(0,y+.722,.069,span*.67,.172,.211,stone)
    }
    if(!low&&!stream)f.box(-span*.49,cap*.5,.032,.093,cap,.11,stone)
    for(let i=0;i<n;i++){
      const l=i?h+(i-1)*H:0,t=i?H:h
      const col=[0x426475,0x60818b,0x3e5866][(j+i)%3]
      if(stream){
        lite(f,0,l+t*.528,.042,span+.033,t*.544,col,low?0:1,trim)
        if(!low)f.box(span*.5,l+t*.528,.069,.043,t*.561,.071,trim)
      }else if(goth){
        if(j%2===1)continue
        const rise=span*.482
        lite(f,0,l+t*.44,.072,span*.561,t*.408,col,low?0:2,trim)
        arch(f,0,l+t*.644,.123,span*.561,rise,.103,.079,'point',trim,col,low?4:8)
        if(!low)f.box(0,l+t*.231,.083,span*.727,.114,.243,trim)
      }else{
        lite(f,0,l+t*.523,.046,span*.715,t*.681,col,low?0:2,trim)
        if(!low)f.box(0,l+t*.183,.071,span*.883,.16,.219,trim)
      }
    }
  }
  for(let i=1;i<=n;i++){
    const level=h+H*(i-1)
    round(x,level-.06,z,r+(stream?.331:.163),.211,trim,sides)
    if(!low)round(x,level-.21,z,r+.11,.093,stream?wood:stone,sides)
  }
  round(x,cap-.037,z,r+.129,.256,trim,sides)
  if(stream){
    for(const u of [.623,.976])round(x,y+u,z,r+.156,.108,wood,sides)
    round(x,cap+.027,z,r-.211,.121,stone,sides)
    cy(x,cap+1.561,z,.039,.084,3.121,accent,6)
    if(!low)for(const u of [.55,.89,1.23])round(x,cap+u,z,.394,.048,wood,12)
  }else if(goth){
    const H=r*2.714
    cy(x,cap+H*.5,z,.031,r+.238,H,roof,sides)
    if(!low)for(let j=0;j<sides;j++){
      const p=j*step
      a.beam([x+Math.sin(p)*(r+.238),cap,z+Math.cos(p)*(r+.238)],[x,cap+H,z],.048,shade(roof,.656),4)
    }
    cy(x,cap+H+.539,z,.022,.125,1.116,accent,6)
  }else towerCap(a,a.k,x,cap+.154,z,r+.286,r*1.773,roof)
}

function keep(a,x,z,top,s){
  const {trim,stone,wallColour,wood,low}=a
  const k=a.at(x,0,z),p=s*.5,y=top+4.917
  k.box(0,y*.5,0,s,y,s,wallColour)
  for(const h of [.473,top-.65,top+.033,y-.556,y-.113]){
    k.box(0,h,0,s+.299,.252,s+.302,h===y-.113?trim:stone)
  }
  for(let j=0;j<4;j++){
    const f=transform(k,0,0,0,j*Math.PI/2)
    const q=transform(f,0,0,p)
    const levels=Math.max(1,Math.round(top/3.776))
    row(levels,(top-.659)/levels,u=>{
      const v=top*.5+u
      row(2,s*.247,X=>{
        lite(q,X,v-.137,.061,s*.175,1.561,0x364f59,low?0:2,trim)
        if(!low)arch(q,X,v+.642,.166,s*.175,.639,.111,.141,'point',trim,0x354f58,8)
      })
      if(!low)q.box(0,v-.944,.091,s*.672,.128,.311,trim)
    })
    if(j===0&&a.e.type==='school')a.clock(x,top+2.274,z+p+.061,1.364)
    else if(low)pane(q,0,top+2.242,.068,2.11,2.611,wood)
    else row(3,s*.218,u=>{
      lite(q,u,top+1.882,.047,s*.133,2.114,0x344652,2,stone)
      arch(q,u,top+2.936,.199,s*.133,.516,.137,.144,'point',trim,0x263e47,8)
      row(9,.218,h=>q.box(u,top+1.893+h,.097,s*.126,.061,.084,wood))
    })
    q.box(-p,y*.5,0,.562,y,.613,stone)
    if(!low)for(let u=1;u<y;u+=2.743)q.box(-p,u,0,.671,.186,.748,trim)
    q.box(0,y+.258,-.081,s,.544,.294,stone)
    row(4,s/4,u=>q.box(u,y+.814,-.081,s*.136,.602,.384,trim),-s/8)
    if(!low)spire(a,q,-p,y+.071,0,.981)
  }
  k.box(0,y,0,s-.247,.126,s-.227,a.base)
  k.cyl(0,y+1.765,0,.02,.062,3.53,wood,6)
  k.box(.652,y+3.092,0,1.292,.794,.047,a.accent)
}

function upper(a,B){
  const {mode,v,low,trim,wood,accent,wallColour,e}=a
  const {w,y,k,h,n,H,d,front}=B
  const f=transform(k,0,0,d*.5)
  if(mode===1&&v!==0&&v!==3){
    // Tuscan belvedere with open arched lights.
    const x=w*(v%2?.216:-.216),z=-d*.082,Y=y+Math.min(d*.134,2.035)
    k.box(x,Y+1.172,z,4.878,4.293,4.368,wallColour)
    pair(t=>k.box(x,Y+(t===1?3.187:.484),z,5.129,.211,4.592,trim))
    for(let j=0;j<4;j++){
      const g=transform(transform(k,x,Y,z,j*Math.PI/2),0,0,j%2?2.439:2.184)
      row(3,1.148,u=>{
        lite(g,u,1.644,.067,.861,1.38,0x324647,0,wood)
        arch(g,u,2.33,.184,.854,.476,.119,.135,'round',trim,0x263b3b,low?4:8)
      })
    }
    a.withHip(transform(k,x,0,z),5.011,4.563,Y+3.403,1.529,a.roof)
  }else if(mode===7){
    const p=Math.min(w*.216,4.293)
    f.box(0,y+.673,-.172,p+.319,1.361,.859,wood)
    row(7,p/7,(u,i)=>{
      const h=3.216-Math.abs(3-i)*.615
      f.box(u,y+h*.5,.235,p*.103,h,.677,trim)
      if(!low)f.box(u,y+h*.5,.597,p*.034,h-.177,.072,accent)
    })
    if(v===4||v===5)a.clock(0,y+.539,front+.747,1.046)
    else{
      f.box(0,3.873,1.061,p+.941,.187,2.254,wood)
      f.box(0,3.981,1.062,p+1.068,.092,2.316,accent)
    }
  }else if(mode===8){
    // Cantilevered eyebrows and round portholes.
    f.box(0,3.961,.838,w+.616,.226,1.847,trim)
    f.box(0,3.872,1.741,w+.66,.092,.084,wood)
    for(let j=0;j<3;j++){
      const x=(j-1)*1.254
      f.box(x,y+.523,-.061,1.261,1.426,.331,wallColour)
      disc(f,x,y+.565,.141,.386,.067,wood,low?8:16)
      if(!low)rim(f,x,y+.565,.167,.276,.078,accent,16)
    }
  }else if(mode===15&&n>=2){
    for(let j=1;j<n;j++){
      const W=Math.min(w*.782,10.199),Y=h+H*(j-1)
      const depth=j===1?2.062:.943
      rail(a,f,0,Y+.055,.007,W,depth,trim)
      if(!low){
        row(6,W/6,u=>{
          rim(f,u,Y+.709,depth+.068,.267,.091,trim,10)
          disc(f,u,Y+.709,depth+.069,.113,0,accent,8)
        })
      }
    }
  }else if(mode===3&&n>1&&e.type!=='shop'){
    pair(t=>pier(a,f,t*1.716,3.429,1.132,.216,trim,true))
    pediment(f,0,3.584,1.593,4.217,.618,1.511,trim)
  }else if(mode===9&&n>1){
    const w=2.344
    f.box(0,y+.314,.466,.235,.257,2.036,wood)
    f.box(0,y+.274,1.261,.119,.783,.14,wood)
    if(!low){
      rim(f,0,y-.155,1.337,.218,.086,wood,14)
      f.box(0,y-.823,1.309,.047,.847,.04,wood)
      rim(f,0,y-1.338,1.338,.149,.056,wood,12)
    }
    rail(a,f,0,h,.016,w,.786,wood)
  }
}

function medical(a,z,h){
  const f=a.at(0,h+.349,z+.619)
  f.box(0,0,0,2.133,1.861,.338,a.trim)
  f.box(0,0,.199,1.297,.432,.153,0xa9372e)
  f.box(0,0,.204,.431,1.313,.166,0xa9372e)
  pair(t=>f.box(.693*t,-.381,-.284,.103,1.264,.443,a.stone))
}


// Main frontage, side-wing frontage, distance to the garden line,
// projection of the wings and the change in storey count.
const plans={
  villa:[[14.12,0,5.16,0,0],[14.91,0,5.77,0,0],[15.53,0,4.96,0,0],[13.72,0,5.91,0,0]],
  shop:[[10.21,4.67,5.32,-1.36,0],[18.85,0,4.94,0,0],[9.43,5.24,4.87,-1.02,-1],[19.46,0,5.19,0,0]],
  residence:[[13.27,6.41,7.82,1.77,-1],[13.58,6.63,6.34,-2.57,0],[15.98,5.52,6.19,-1.44,-2],[14.85,6.26,8.68,2.29,0]],
  clinic:[[14.77,6.46,8.31,1.67,-1],[13.55,7.36,8.41,1.98,0]],
  care:[[15.61,7.72,9.21,2.18,-1],[14.61,8.24,10.17,3.19,-1]],
  school:[[21.57,11.8,18.21,7.42,-1],[19.74,13.02,19.38,8.65,-1]]
}
export function westHouse(a){
  const {e,mode,v,upgrade,low,trim,wood}=a
  const {type}=e,{w:W,d:D}=catalog[type]
  const civic=type==='school'||type==='care'||type==='clinic'
  const school=type==='school',shop=type==='shop',home=type==='villa'
  const n=civic?(school?3:2)+(upgrade?1:0):e.floors
  const pick=plans[type]
  let [w,side,margin,advance,levels]=pick[(v+mode)%pick.length]
  if(mode===2&&shop){
    w=6.717;side=6.407;advance=-.747;levels=v===4?-1:0
  }
  if((mode===8&&shop)||(mode===12&&v===4)){w=19.214;side=0;advance=0}
  if(mode===9&&shop){w=19.72;side=0;advance=0}
  const split=mode===2||mode===10||mode===14
  const front=D*.5-margin,back=-D*.5+(school?5.41:3.124)+.348*(mode%3)
  const main=block(a,0,front,w,front-back,n,{entry:true,shop,left:!!side,right:!!side})
  let edge=front
  if(side){
    pair(t=>{
      const varied=(mode===2||mode===10||mode===14||mode===6)&&t<0
      const projection=advance+(varied?.593:0)
      const y=front+projection
      const c=split?(t<0?a.other:mix(a.wallColour,0xead192,.46)):mix(a.wallColour,a.other,.137)
      const style={...a,v:split?v+(t===1?1:2):v,wallColour:c}
      const floors=Math.max(1,n+levels+(varied&&levels<0?1:0))
      const d=y-back-(school?3.729:civic?1.633:.679)
      const x=t*(w+side)*.5
      if(school){
        const inner=a.at(t*w*.5,0,front+projection*.5,-t*Math.PI/2)
        row(2,projection*.374,u=>{
          for(let j=0;j<floors;j++){
            const level=j?4.174+(j-.5)*3.312:2.144
            lite(inner,u,level,.061,1.719,2.103,0x405e6b,low?0:2,trim)
            if(!low)inner.box(u,level-1.128,.108,1.941,.167,.314,trim)
          }
        })
      }
      if(levels===-2){
        const sideWall=a.wall(0,main.z,w,main.d,t>0?1:3)
        const count=Math.floor(main.d/3.151)
        const level=main.y-main.H*.451
        row(count,main.d/count,u=>{
          lite(sideWall,u,level,.057,1.463,1.794,0x3c5865,low?0:2,trim)
          if(!low)sideWall.box(u,level-.987,.113,1.786,.143,.334,trim)
        })
      }
      block(style,x,y,side,d,floors,{entry:false,main:false,shop,left:t>0,right:t<0,
        h:4.092+(varied?.321:0),count:side<7.94?2:undefined})
      edge=Math.max(edge,y)
    })
  }
  upper(a,main)
  frontage(a,main)
  const p=w*.5+side
  const t=v%2?1:-1
  const corner=(s,r)=>oriel(a,s*(p-r+.511),edge-r*.403,main,r)
  if(mode===0&&(v===2||v===0||v===5))corner(t,home?1.831:2.593)
  if(mode===8){
    corner(t,home?2.366:3.091)
    if(v===2||v===4||v===6)corner(-t,2.334)
  }
  if(mode===16||(mode===12&&[1,2,5,6].includes(v))){
    if(school||v===1)pair(s=>corner(s,school?2.847:1.833))
    else corner(t,home?1.839:2.135)
  }
  if(mode===13){
    const r=home?3.716:school?5.411:4.351
    keep(a,t*(p-.417*r),edge-.26*r,main.y,r)
  }
  if(mode===12&&school){
    const X=.477*w
    pair(s=>spire(a,a.k,s*X,main.y-.304,front+.089,2.551))
  }
  if(school&&mode!==13&&mode!==12&&mode!==7){
    const top=main.y+.711
    const f=a.at(0,top,front+.317)
    f.box(0,0,-.372,3.986,2.739,.882,a.wallColour)
    pediment(f,0,1.421,.157,4.482,.869,.947,trim)
    a.clock(0,top,front+.432,1.237)
  }
  if(type==='clinic')medical(a,front,main.h)
  if(!low&&school){
    const f=a.at(0,0,front+.477)
    const span=Math.min(w-.377,14.82)
    if(![1,10,15].includes(mode)){
      f.box(0,4.037,1.442,span,.239,3.807,trim)
      f.box(0,4.161,1.436,span+.177,.127,3.847,wood)
      row(4,span*.298,u=>pier(a,f,u,4.037,2.854,.248,trim,!a.goth))
    }
    f.box(0,3.84,3.281,4.371,.577,.226,wood)
    if([1,10,15].includes(mode)){
      pair(s=>f.box(2.01*s,4.06,2.28,.153,.188,2.172,trim))
    }
    f.plaque(0,3.84,3.432,4.137,.487,0,'terminal',e.name)
  }
  garden(a,W,D,front,edge)
}

