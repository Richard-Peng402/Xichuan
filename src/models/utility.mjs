import {landing} from './loadingDock.mjs'
import {terminal} from './terminal.mjs'
import {pumpHouse} from './pumps.mjs'
import {vehicle} from './vehicles.mjs'
import {atelier,row,pair,tau,transform,palette} from './craft.mjs'
import {shade} from '../mesh.mjs'

function hallShed(A,x,z,w,d,base,rise,colour,arches=6){
  const {C,k,b,beam,low}=A
  const P=(i,v)=>[x+Math.sin(i*Math.PI/16)*w*.5,base+Math.cos(i*Math.PI/16)*rise,z+v]
  for(let j=-8;j<8;j++){
    const c=Math.abs(j+.5)<1.6?0x6e969d:shade(colour,1-Math.abs(j)*.019)
    k.quad(P(j,d/2),P(j+1,d/2),P(j+1,-d/2),P(j,-d/2),c)
  }
  const n=low?2:arches
  row(n,d/(n-1),v=>{
    for(let j=-8;j<8;j++)beam(P(j,v),P(j+1,v),.094,C.ivory,low?4:6)
    b(x,base-.113,z+v,w,.21,.135,C.frame)
    if(low)return
    for(const i of [-6,-4,-2,0,2,4,6]){
      beam(P(i,v),[x+i*w/18,base,z+v],.049,C.frame,5)
    }
  })
}
function station(A,extended){
  const {C,b,wall,entry,window,shell,flat,canopy,clock,cy,beam,roof,roofHip,low,bench,lamp,board,shrub,round,at}=A
  // North-south drive-through bays frame a glazed concourse.
  b(0,.06,.28,34.384,.12,22.471,C.slate)
  b(-8.5,.206,-2.438,14.715,.184,14.17,C.ground)
  shell(-8.501,-3.01,13.431,11.907,6.449,C.cream,.32)
  roofHip(-8.501,6.579,-3.01,14.473,12.96,2.776)
  const front=wall(-8.501,-3.01,13.431,11.907,0)
  row(4,3.113,(u,i)=>{
    if(i===0||i===3)A.arched(front,u,.96,2.16,4.42)
  })
  entry(front,0,.37,4.78,3.28)
  row(3,1.47,u=>window(front,u,4.694,1.15,1.533,1,C.pine,false))
  for(const side of [1,2,3]){
    const f=wall(-8.501,-3.01,13.431,11.907,side)
    row(4,2.595,u=>A.arched(f,u,1.214,1.814,4.054))
  }
  canopy(-8.48,3.704,4.023,12.42,2.56)
  b(-8.49,.207,4.219,11.931,.414,2.575,C.stone)
  A.stairs(-8.49,5.51,6.397,.409,3)
  pair(t=>round(-8.49+t*5.256,1.977,4.913,.123,3.499,C.eave,8))
  shell(-2.66,1.975,3.754,4.136,10.84,C.ivory,.37)
  b(-2.66,8.384,1.975,3.87,.198,4.287,C.stone)
  b(-2.66,10.78,1.975,4.17,.312,4.59,C.eave)
  roofHip(-2.66,11.014,1.975,4.362,4.663,1.92,C.roof)
  cy(-2.66,13.294,1.972,.024,.119,1.19,C.brass,8)
  clock(-2.66,9.513,4.074,.893)
  row(3,.776,u=>b(-2.66+u,5.436,4.086,.415,3.894,.112,C.pine))
  b(8.511,.253,-1.032,2.17,.294,18.69,C.stone)
  hallShed(A,8.131,-1.15,16.35,18.647,5.224,2.106,0x43837b,7)
  row(5,4.389,(z,i)=>{
    b(8.47,2.776,z-1.1,.199,4.893,.206,C.eave)
    pair(t=>beam([8.47,3.43,z-1.1],[8.47+t*2.415,5.188,z-1.1],.083,C.eave,6))
    if(i%2)bench(8.47,z+.613,Math.PI*.5)
  })
  for(const x of [1.453,6.742,10.181,15.571]){
    row(7,2.79,z=>b(x,.139,z+.41,.084,.022,1.52,C.paint))
  }
  for(const x of [4.1,12.882]){
    b(x,4.406,7.97,2.69,.996,.14,C.pine)
    for(const t of [-1,1])beam([x+t*.945,4.79,7.97],[x+t*.945,5.431,7.97],.034,C.iron,5)
    if(!low){
      const B=at(x,0,8.054).box
      B(-.44,4.5,0,.827,.434,.046,C.ivory)
      B(-.44,4.544,.04,.638,.179,.055,C.teal)
      for(const t of [-1,1])B(-.44+t*.234,4.271,.041,.152,.199,.049,C.ivory)
      B(.52,4.537,.04,.7,.071,.054,C.ivory)
      B(.52,4.309,.04,.7,.068,.054,C.ivory)
      row(6,.476,u=>b(x+u,.144,9.59,.249,.019,1.353,C.paint))
    }
  }
  if(extended){
    // Charging rails and photovoltaic panels follow the canopy's curvature.
    pair(side=>{
      for(const j of [2,3,4,5]){
        const t=side*Math.PI*(j+.5)/16,x=8.131+Math.sin(t)*8.173,y=5.445+Math.cos(t)*2.106
        const a=-Math.atan(Math.tan(t)*2.106/8.173)
        const w=1.53*Math.hypot(Math.cos(t),Math.sin(t)*2.106/8.173)
        row(7,2.42,z=>{
          b(x,y,z-1.15,w,.113,2.332,C.metal,0,0,a)
          b(x,y+.074,z-1.15,w*.94,.062,2.189,0x254762,0,0,a)
          if(!low)row(4,.509,u=>b(x,y+.111,z+u-1.15,w*.936,.009,.023,0x93a9b3,0,0,a))
        })
      }
      const x=8.47+side*4.254
      b(x,4.841,-1.592,.153,.243,14.086,C.yellow)
      row(4,4.088,z=>beam([x,4.84,z-1.55],[8.47,5.11,z-1.55],.107,C.slate,6))
      row(3,4.34,z=>{
        const cx=8.47+side*1.16
        b(cx,1.447,z-.347,.61,2.303,.905,C.ivory)
        b(cx,2.611,z-.347,.696,.176,.982,C.teal)
        b(cx,1.926,z+.126,.421,.398,.082,C.navy)
        b(cx,1.465,z+.126,.387,.083,.082,C.yellow)
      })
    })
    if(!low)vehicle(at(4.149,.136,-.894),'bus')
  }
  if(!low)vehicle(at(12.884,.136,-.959),'bus')
  board(-4.219,9.81,2.739,1.921)
  shrub(-14.341,9.18,4.08,2.481)
  lamp(-11.461,9.576);lamp(-1.619,9.641)
}
function warehouse(A,x,z,w,d,n,h){
  const {C,k,b,cy,low,wall,shell,window,at,beam,flat,vent}=A
  shell(x,z,w,d,h,C.brick,.69)
  const pitch=w/n
  row(n,pitch,(u,i)=>{
    const x0=x+u-pitch*.5,x1=x0+pitch
    const front=z+d*.5+.11,rear=z-d*.5-.11
    pair(t=>{
      const side=z+t*(d*.5+.027)
      k.tri([x0,h-.011,side],[x1,h-.011,side],[x1,h+2.48,side],C.stone)
      k.tri([x0+.991,h+.083,side+t*.043],[x1-.291,h+.083,side+t*.043],[x1-.291,h+2.081,side+t*.043],0xd9d5c3)
    })
    k.quad([x0,h,front],[x1,h+2.48,front],[x1,h+2.48,rear],[x0,h,rear],i%2?0x657b7b:0x587574)
    b(x1-.052,h+1.166,z,.126,2.471,d+.123,C.blue)
    b(x1,h+2.475,z,.306,.18,d+.52,C.eave)
    b(x0,h+.061,z,.168,.136,d+.49,C.frame)
    if(!low){
      row(12,d/12,v=>b(x1+.039,h+1.254,z+v,.145,2.331,.083,C.metal))
      row(10,d/10,v=>beam([x0,h,z+v],[x1,h+2.477,z+v],.046,C.frame,4))
    }
    b(x+u,2.647,front,4.799,4.91,.145,C.frame)
    b(x+u,2.591,front+.083,4.466,4.621,.098,0xaeb2a8)
    if(n===4)landing(A,x+u,front+2.942,i+1)
    else{
      b(x+u,5.689,front+.13,2.594,.784,.185,C.eave)
      b(x+u,5.634,front+.249,.854,.128,.071,C.ivory)
      row(i+1,.217,t=>b(x+u+t,5.729,front+.249,.079,.209,.073,C.ivory))
    }
    for(const s of [-1,1]){
      b(x+u+s*2.435,1.4,front+.21,.276,1.859,.29,C.yellow)
      b(x+u+s*(pitch*.46),h*.5,front,.486,h,.311,C.cream)
    }
    if(!low){
      row(16,.238,y=>b(x+u,2.706+y,front+.141,4.391,.039,.046,C.grey))
      row(4,.991,v=>b(x+u+v,3.553,front+.177,.81,.529,.05,C.blue))
    }
    b(x+u,.638,front+1.23,pitch-.775,1.254,2.498,C.grey)
    b(x+u,1.283,front+1.23,pitch-.621,.089,2.631,C.cream)
    for(const t of [-1,1])b(x+u+1.603*t,.923,front+2.557,.48,.73,.173,C.iron)
    window(wall(x,z,w,d,2),u,h*.619,pitch*.62,2.442,4,C.metal)
  })
  A.canopy(x,6.38,z+d/2+1.58,w+.51,3.057,C.roof)
  for(const i of [1,3]){
    const f=wall(x,z,w,d,i)
    row(6,d/6.7,u=>window(f,u,h*.63,1.87,2.821,2,C.iron))
  }
}
function container(A,x,y,z,color,r=0){
  const f=A.at(x,y,z,r),C=A.C
  const b=f.box
  b(0,1.294,0,6.022,2.562,2.391,color)
  pair(t=>{
    b(0,2.487,t*1.212,6.073,.138,.119,shade(color,1.18))
    b(0,.176,t*1.216,6.069,.154,.117,shade(color,.84))
    if(!A.low){
      row(16,.359,u=>b(u,1.294,t*1.215,.084,2.399,.084,shade(color,.72)))
      row(4,.492,v=>b(t*3.046,1.3,v,.076,2.375,.071,C.metal))
    }
  })
}
function depot(A,extended){
  const {C,b,at,beam,cy,low,shell,wall,entry,window,roofHip,board,lamp,fence,round,shrub}=A
  warehouse(A,-5.626,-6.542,31.117,16.657,4,8.451)
  shell(15.678,-8.473,10.812,12.651,7.919,C.cream,.43)
  roofHip(15.678,8.089,-8.473,11.725,13.864,2.135,C.roof)
  for(const i of [0,1,2,3]){
    const f=wall(15.678,-8.473,10.812,12.651,i)
    for(const y of [2.56,5.901])row(3,2.922,u=>{
      if(i||Math.abs(u)>1||y>3)window(f,u,y,2.075,2.055,3,C.eave)
    })
    f.box(0,4.232,.113,f.span+.208,.181,.277,C.stone)
  }
  const front=wall(15.678,-8.473,10.812,12.651,0)
  entry(front,0,.43,2.441,2.788);A.stairs(15.678,-2.14,3.41,.43)
  A.canopy(15.678,3.439,-1.1,5.886,2.43)
  b(0,.019,10.582,49.92,.082,13.81,0x848986)
  row(5,7.697,u=>b(-5.63+u,.076,10.621,.09,.022,11.691,C.paint))
  row(4,7.697,u=>b(-5.63+u,.088,13.471,5.567,.024,.093,C.paint))
  container(A,-22.801,.075,10.82,0x2e7a83,Math.PI*.5)
  if(extended)terminal(A)
  else for(let i=0;i<3;i++){
    const x=14.629+i*2.724
    container(A,x,.064,4.875,[C.copper,0x418175,C.yellow][i],Math.PI*.5)
    if(i===1)container(A,x,2.663,4.875,C.brick,Math.PI*.5)
  }
  fence(-24.753,-4.78,7,3.139,1.96,Math.PI*.5)
  lamp(-20.547,15.69,5.978)
  if(!extended){
    fence(23.739,-3.479,8,3.049,1.96,Math.PI*.5)
    for(const x of [10.319,22.801])lamp(x,15.69,5.978)
    board(19.45,14.57,5.513,2.064);shrub(18.623,15.938,8.523,1.079)
  }
  if(low)return
  // Small yellow pallet truck and a shaded loading ramp.
  const f=at(6.851,0,9.292,.72)
  f.box(0,.651,0,1.544,.832,2.126,C.yellow)
  f.box(0,1.288,-.359,1.126,.565,1.206,C.navy)
  f.box(0,2.426,-.296,1.596,.123,1.806,C.yellow)
  pair(t=>{
    pair(v=>{
      f.box(t*.679,1.73,v*.669-.281,.07,1.33,.086,C.iron)
      f.beam([t*.585,.464,v*.616],[t*.812,.464,v*.616],.401,C.iron,10)
    })
    f.box(t*.438,1.54,1.132,.106,2.947,.137,C.frame)
    f.box(t*.438,.249,1.922,.155,.115,1.721,C.frame)
  })
}
function water(A,extended){
  const {C,k,b,at,beam,cy,round,ring,low,roof,roofHip,wall,arched,entry,shell,shrub,board,lamp,fence}=A
  // Twin clarifiers with a centre drive, access bridge and perimeter walk.
  const basin=(x,z,r)=>{
    round(x,.877,z,r,1.75,C.grey,low?12:28)
    round(x,1.74,z,r+.134,.265,C.cream,low?12:32)
    round(x,1.884,z,r-.275,.075,0x3e99a2,low?12:32)
    round(x,2.117,z,.74,.829,C.stone,14)
    b(x,2.385,z,r*2+.696,.19,.814,C.metal)
    b(x,2.904,z,1.075,.739,1.052,C.teal)
    if(low)return
    ring(x,2.718,z,r-.092,.052,C.iron,28)
    ring(x,2.337,z,r-.092,.036,C.post,28)
    ring(x,1.939,z,r*.713,.035,0x89caca,28)
    for(let i=0;i<18;i++){
      const a=i*tau/18
      round(x+(r-.091)*Math.sin(a),2.227,z+(r-.091)*Math.cos(a),.047,.983,C.iron,6)
    }
    for(const t of [-1,1]){
      b(x,3.228,z+t*.394,2*r,.07,.071,C.yellow)
      row(7,2*r/7,u=>b(x+u,2.836,z+t*.394,.068,.84,.069,C.post))
    }
  }
  basin(-8.786,-4.612,4.226);basin(-8.786,4.837,4.226)
  shell(4.828,-4.884,13.878,8.629,5.859,C.cream,.38)
  roofHip(4.828,6.004,-4.884,14.913,9.722,1.976,roof)
  for(const i of [0,1,2,3]){
    const f=wall(4.828,-4.884,13.878,8.629,i)
    row(i%2?3:5,2.409,u=>{
      if(i||Math.abs(u)>1)arched(f,u,1.177,1.521,3.861,C.ivory)
    })
  }
  entry(wall(4.828,-4.884,13.878,8.629,0),0,.398,2.071,3.23)
  A.stairs(4.828,-.576,2.881,.39,3)
  // Octagonal water tower anchored in a masonry core.
  const x=9.561,z=5.977
  cy(x,4.363,z,1.324,1.787,8.726,C.ivory,12)
  cy(x,9.143,z,3.016,1.327,1.641,C.stone,16)
  round(x,11.28,z,3.03,2.919,0x4b928c,20)
  for(const h of [9.863,12.651])round(x,h,z,3.159,.227,C.ivory,20)
  cy(x,13.297,z,.377,3.418,1.35,C.eave,20)
  cy(x,14.189,z,.054,.199,.91,C.brass,8)
  for(let j=0;j<10;j++){
    const a=tau*j/10
    b(x+Math.cos(a)*3.037,11.381,z+Math.sin(a)*3.037,.096,2.611,.101,C.pine,a)
  }
  for(const u of [-3.414,-2.636]){
    beam([u,.648,-7.452],[u,.648,7.294],.263,0x43817d,10)
    for(const end of [-7.452,7.294]){
      round(u,.354,end,.266,.797,C.teal,10)
      round(u,.149,end,.368,.197,C.metal,12)
    }
    for(const v of [-2.23,2.37])b(u,.233,v,.52,.459,.39,C.stone)
    for(const v of [-4.62,4.852]){
      beam([u,.648,v],[-5.273,.648,v],.234,C.blue,10)
      cy(u,1.093,v,.169,.162,.78,C.metal,10)
      round(u,1.51,v,.298,.09,C.clay,12)
    }
    if(!low)row(8,1.76,v=>beam([u,.648,v-.078],[u,.648,v+.078],.316,C.metal,10))
  }
  beam([-1.738,.65,-3.03],[-2.65,.65,-3.03],.239,C.teal,10)
  b(-3.179,.076,7.079,3.008,.155,1.867,C.grey)
  fence(-13.876,0,8,2.684,1.195,Math.PI*.5)
  fence(0,-10.581,10,2.766,1.195)
  shrub(7.566,10.15,9.372,1.232)
  if(extended){
    for(const x of [-.881,.875,2.631]){
      for(const z of [5.384,7.196]){
        round(x,2.414,z,.677,4.263,C.cream,16)
        cy(x,4.683,z,.321,.714,.302,C.teal,16)
        for(const h of [.516,1.497,3.96,4.471])round(x,h,z,.721,.117,C.metal,16)
        round(x,4.921,z,.145,.269,C.pine,10)
      }
      beam([x,5.017,5.384],[x,5.017,7.196],.119,C.teal,10)
    }
    beam([-2.734,5.017,5.384],[2.84,5.017,5.384],.121,C.blue,10)
    beam([-2.637,.649,5.384],[-2.637,5.017,5.384],.135,C.blue,10)
    b(.882,.136,6.29,5.673,.268,3.633,C.grey)
    row(3,1.718,x=>b(x+.875,2.892,7.864,.891,.341,.079,C.teal))
  }
  board(.39,9.497,2.952,1.378)
  lamp(-4.014,9.186)
}
function power(A,extended){
  const {C,b,at,wall,window,arched,shell,roofHip,canopy,beam,round,cy,low,board,shrub,fence,lamp}=A
  shell(-5.2,-3.33,13.317,11.881,7.371,C.brick,.583)
  roofHip(-5.2,7.475,-3.33,14.462,13.09,2.376,0x476c71)
  shell(-5.22,-3.33,8.413,3.947,9.99,C.cream,.46)
  roofHip(-5.22,10.168,-3.33,9.554,5.413,1.21,0x456f75)
  for(const i of [0,2]){
    const f=wall(-5.22,-3.33,8.413,3.947,i)
    row(7,1.012,u=>f.box(u,9.146,.055,.775,.819,.114,C.blue))
  }
  for(const i of [0,1,2,3]){
    const f=wall(-5.2,-3.33,13.317,11.881,i)
    row(i%2?3:4,2.997,u=>{
      if(i===0&&Math.abs(u)<2.2)return
      arched(f,u,1.519,2.067,4.376,C.cream)
    })
    f.box(0,1.018,.118,f.span,.244,.246,C.stone)
  }
  b(-5.2,2.482,2.687,4.861,4.981,.229,C.eave)
  b(-5.2,2.42,2.816,4.529,4.792,.12,0x52827d)
  b(-5.2,2.422,2.89,.066,4.792,.097,C.iron)
  canopy(-5.2,5.219,3.58,5.857,2.31,C.roof)
  if(!low){
    row(3,1.37,u=>row(9,.124,y=>b(-5.2+u,3.618+y,2.938,1.129,.066,.079,C.pine)))
    row(4,1.178,u=>b(-5.2+u,.054,7.232,.075,.091,4.43,C.paint))
  }
  // Radiator fins, ceramic bushings and bent busbars distinguish it from a warehouse.
  const transformers=extended?[-6.656,-1.205,4.261]:[-5.259,2.681]
  for(const z of transformers){
    b(7.768,.283,z,6.393,.563,extended?5.123:5.792,C.grey)
    b(7.777,2.071,z,4.447,2.976,3.183,0x748786)
    b(7.777,3.641,z,4.768,.216,3.414,C.iron)
    if(!low)pair(t=>row(16,.258,u=>b(7.777+u,2.21,z+t*1.678,.102,2.284,.445,C.metal)))
    row(3,1.337,u=>{
      cy(7.77+u,4.418,z,.128,.202,1.414,C.rust,8)
      if(!low)row(5,.201,v=>round(7.77+u,4.418+v,z,.251,.088,C.cream,8))
      beam([7.77+u,5.131,z],[7.77+u,6.73,z],.044,C.frame,6)
    })
    pair(t=>b(7.777+t*2.793,3.433,z,.223,6.723,.217,C.metal))
    b(7.777,6.798,z,6.134,.238,.279,C.iron)
  }
  row(3,1.337,u=>beam([7.77+u,6.951,transformers[0]],[7.77+u,6.951,transformers.at(-1)],.042,C.bronze,6))
  for(const x of [2.671,12.636])fence(x,-1.2,7,2.473,2.28,Math.PI/2)
  fence(7.667,7.389,4,2.492,2.28);fence(7.667,-9.923,4,2.492,2.28)
  shrub(7.971,9.066,10.432,1.792)
  shrub(-10.487,7.538,4.51,3.709)
  board(-1.11,8.735,2.499,1.415);lamp(-8.798,9.92)
}
function recycling(A,extended){
  const {C,b,low,beam,cy,round,wall,window,entry,flat,vent,shell,board,lamp,fence,shrub}=A
  warehouse(A,-7.532,-7.018,26.619,16.872,3,7.27)
  shell(14.57,-8.14,13.38,12.876,6.082,C.cream,.41)
  flat(14.57,6.113,-8.14,13.38,12.876)
  for(const i of [0,1,2,3]){
    const f=wall(14.57,-8.14,13.38,12.876,i)
    row(4,2.79,u=>window(f,u,4.342,2.18,1.973,2,C.pine,false))
  }
  entry(wall(14.57,-8.14,13.38,12.876,0),0,.41,3.12,2.91)
  A.stairs(14.57,-1.691,4.16,.41);vent(16.214,6.46,-10.661,3)
  if(extended){
    const x=4.486
    b(x,1.579,5.471,3.086,3.146,8.926,C.pine)
    b(x,3.232,5.471,3.384,.291,9.186,C.iron)
    b(x,2.003,9.988,2.445,1.686,.125,C.frame)
    b(x,2.913,10.051,2.507,.192,.129,C.yellow)
    for(const z of [2.527,5.311,8.156]){
      round(x,4.371,z,1.135,1.943,C.teal,18)
      cy(x,5.592,z,.838,1.199,.524,C.metal,18)
      round(x,5.961,z,.747,.267,C.slate,18)
      b(x+1.55,2.027,z,.194,2.499,.167,C.yellow)
    }
    row(7,1.083,z=>b(x-1.566,1.754,z+5.43,.113,2.864,.162,C.stone))
  }
  // Solar collectors and an inclined transfer line.
  row(3,2.59,u=>row(4,1.771,v=>{
    b(12.765+v,7.055,-6.291+u,1.762,.087,2.431,C.iron,0,.266)
    b(12.765+v,7.123,-6.291+u,1.662,.061,2.269,0x365b78,0,.266)
  }))
  b(8.345,3.017,4.84,2.54,.563,12.969,C.eave,0,.367)
  if(!low)pair(t=>{
    b(8.345+t*1.264,3.397,4.984,.133,.416,12.889,C.yellow,0,.367)
    row(4,2.706,v=>b(8.345+t*1.162,1.354-v*.191,4.99+v,.211,2.791-v*.377,.194,C.post))
  })
  row(3,3.956,(u,i)=>container(A,16.678+u,.034,8.784,[C.yellow,C.teal,C.copper][i],Math.PI/2))
  fence(0,-17.178,15,3.083,1.83)
  fence(-23.121,-2.011,10,3.039,1.83,Math.PI/2)
  board(16.486,14.939,5.216,1.873)
  shrub(16.716,16.695,13.739,1.427)
  for(const x of [-21.418,5.79,22.439])lamp(x,14.21,5.4)
  for(const x of [-16.25,-7.46,1.17])row(5,.794,u=>b(x+u,.029,13.27,.312,.051,4.101,C.yellow,.35))
}
export function utility(k,type,skin=0,low=false,upgrade=false){
  const build={basin:pumpHouse,station,depot,water,power,recycle:recycling}[type]
  if(!build)throw Error(type)
  build(atelier(k,skin,low),upgrade)
}
