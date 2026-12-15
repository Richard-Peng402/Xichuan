import {hospital} from './hospital.mjs'
import {fireStation} from './fireStation.mjs'
import {atelier,row,pair,tau,transform,palette} from './craft.mjs'
import {shade} from '../mesh.mjs'

// Each campus has a different frontage and service circulation. The portico,
// ornamental work and garden furniture are dropped on the distant mesh.
function nursery(A,extended){
  const {C,k,b,beam,cy,round,at,wall,arched,shell,entry,stairs,canopy,roofHip,ivory,low,window,roof,shrub,bed,bench,fence,lamp,board}=A
  const accents=[0xde855a,0xf0bf59,0x4a9b97,0xb95a3c]
  // A pair of day rooms and a recessed timber gallery face a sheltered garden.
  shell(0,-7.1,30,9.3,7.16,ivory,.32)
  roofHip(0,7.29,-7.1,31.5,10.67,2.63)
  const front=wall(0,-7.1,30,9.3,0)
  const back=wall(0,-7.1,30,9.3,2)
  for(let j=0;j<2;j++){
    row(11,2.55,(u,i)=>{
      window(back,u,2.12+3.27*j,1.76,2,2,C.pine,false)
      if(Math.abs(u)>3&&Math.abs(u)<9||j&&Math.abs(u)<3){
        window(front,u,2.1+3.27*j,1.83,2.08,2,C.bronze,false)
        if(!low)front.box(u,3.33+3.27*j,.255,2.01,.116,.61,accents[(i+j)%3],0,.16)
      }
    })
  }
  entry(front,0,.34,3.71,2.71)
  canopy(0,3.42,-1.02,18.9,3.15,0x4a8984)
  b(0,.169,-.7,19.75,.338,4.06,C.ground)
  stairs(0,1.31,5.49,.34,2)
  row(8,2.55,(x,i)=>{round(x,1.92,.315,.101,3.2,accents[i%3],8);round(x,.58,.315,.16,.48,C.ivory,8)})
  if(!low){
    // Sunburst, with no font or bitmap dependency.
    beam([0,3.822,.51],[0,3.822,.699],.527,C.teal,24)
    beam([0,3.822,.708],[0,3.822,.761],.244,C.yellow,16)
    for(let j=0;j<10;j++){
      const a=j*tau/10
      beam([Math.sin(a)*.299,3.822+Math.cos(a)*.299,.754],[Math.sin(a)*.452,3.822+Math.cos(a)*.452,.754],.036,C.ivory,5)
    }
  }
  pair(t=>{
    const x=11.82*t
    shell(x,.7,7.4,10.6,extended?7.53:4.34,t===1?0xe8b679:0xe19f76,.32)
    roofHip(x,extended?7.68:4.49,.7,8.5,11.9,2.12,0x46837e)
    const f=wall(x,.7,7.4,10.6,0)
    row(3,2.06,u=>arched(f,u,.8,1.49,2.99,C.ivory))
    for(const r of [1,3]){
      const side=wall(x,.7,7.4,10.6,r)
      row(3,2.8,v=>window(side,v,2.15,2.1,2.24,3,C.bronze,false))
    }
    if(extended){
      b(x,4.261,.7,7.68,.25,10.86,C.ivory)
      for(const side of [0,1,3]){
        const w=wall(x,.7,7.4,10.6,side)
        row(3,side?2.74:2.16,(u,j)=>{
          window(w,u,5.895,side?1.958:1.584,2.053,2,C.eave,false)
          w.box(u,7.027,.232,side?2.19:1.812,.145,.56,accents[j],0,.149)
        })
      }
    }
    shrub(x,6.86,6.52,1.02)
    b(t*8.6,.032,10.58,11.75,.064,5.65,t>0?0x76afa1:0xe4a166)
    bed(16.94*t,-1.23,1.67,24.04,C.grass,.103)
    bench(6*t,3.5,0)
    fence(t*10.025,14.17,6,2.49,1.23,0,C.teal)
    fence(17.58*t,-.01,10,2.82,1.23,Math.PI*.5,C.teal)
    b(2.42*t,.734,14.2,.54,1.46,.54,C.brick)
    b(2.42*t,1.521,14.2,.677,.173,.677,C.ivory)
    lamp(2.42*t,12.75,2.4)
  })
  fence(0,-14.12,12,2.93,1.23,0,C.teal)
  board(-3.92,13.94,2.28,1.35)
  if(low)return
  // Climbing hut with a slide, ladder and a covered sand play table.
  const toy=at(-9.51,0,10.17,-.17)
  pair(t=>pair(v=>toy.box(t*.94,1.386,v*.93,.136,2.69,.14,C.wood)))
  toy.box(0,1.31,0,2.14,.145,2.03,C.brass)
  pair(t=>{
    toy.box(t*.603,2.904,0,1.506,.148,2.71,C.clay,0,0,-t*.453)
    row(4,.51,v=>toy.box(v,1.76,t*.922,.091,.73,.109,0x3b9188))
    toy.box(0,2.16,t*.922,2,.11,.13,C.wood)
    toy.box(2.32,.696,t*.46,3.15,.231,.113,C.yellow,0,0,-.41)
    toy.beam([-1,1.48,t*.425],[-2,.17,t*.425],.06,C.teal,6)
  })
  toy.box(2.27,.63,0,3.19,.07,.91,0xd87943,0,0,-.41)
  for(let i=0;i<6;i++)toy.beam([-1.94+.16*i,.26+.202*i,-.44],[-1.94+.16*i,.26+.202*i,.44],.05,C.wood,6)
  const swing=at(9.81,0,10.82,.19)
  pair(t=>pair(v=>swing.beam([t*2.46,.12,v*1.29],[t*2.46,2.69,0],.085,C.wood,6)))
  swing.beam([-2.68,2.65,0],[2.68,2.65,0],.115,C.teal,8)
  row(3,1.36,(u,i)=>{
    pair(v=>swing.beam([u+v*.332,.58,.06],[u+v*.332,2.65,0],.025,C.frame,5))
    swing.box(u,.59,.06,.71,.074,.324,accents[i])
  })
  row(7,.745,(u,i)=>cy(-5.28+Math.cos(i*1.77)*.5,.205,5.043+u*.62,.292,.309,.334,accents[i%3],10))
}
function school(A,extended){
  const {C,b,beam,cy,round,at,wall,window,arch,shell,entry,stairs,canopy,roofHip,arcade,clock,ivory,roof,low,shrub,bed,bench,lamp,fence,board}=A
  shell(0,-10.3,45.9,11.32,extended?15.13:11.64,ivory,.57)
  roofHip(0,extended?15.31:11.82,-10.3,47.43,12.78,2.49,roof,.714)
  const front=wall(0,-10.3,45.9,11.32,0)
  for(const side of [0,1,2,3]){
    const f=wall(0,-10.3,45.9,11.32,side)
    for(let level=0;level<(extended?4:3);level++){
      const y=2.606+level*3.496
      row(side%2?3:14,side%2?3.071:3.113,u=>{
        if(side===0&&Math.abs(u)<5) return
        window(f,u,y,2.234,2.317,3,C.frame,false)
      })
      f.box(0,y+1.418,.114,f.span+.171,.161,.255,C.stone)
    }
  }
  // Stair hall, clock and a ventilated roof lantern.
  shell(0,-3.07,9.22,6.31,13.07,C.ivory,.57)
  roofHip(0,13.27,-3.07,10.54,7.82,2.42)
  const f=wall(0,-3.07,9.22,6.31,0)
  row(3,2.25,u=>A.arched(f,u,4.72,1.47,5.27,C.stone))
  entry(f,0,.57,4.54,3.1)
  b(0,.276,1.45,9.072,.559,2.8,C.stone)
  arcade(0,2.29,7.42,4.179,3.62,4);canopy(0,4.61,1.38,9.38,3.026)
  stairs(0,2.84,8.98,.56,4)
  clock(0,11.485,.135,1.089)
  b(0,15.48,-3.07,2.414,2.89,2.3,C.cream)
  row(4,.414,u=>b(u,16.05,-1.88,.297,1.092,.114,C.pine))
  roofHip(0,17.07,-3.07,3.225,3.159,1.58)
  cy(0,19.235,-3.07,.018,.111,1.279,C.brass,8)
  pair(t=>{
    row(6,3.11,u=>b(13.88*t+u,extended?7.582:5.846,-4.59,.259,extended?14.788:11.3,.363,C.brick))
    if(extended)row(2,8.88,x=>{
      const cx=x+13.61*t
      b(cx,16.563,-9.13,5.592,3.269,4.572,C.cream)
      roofHip(cx,18.254,-9.13,6.341,5.39,1.08)
      row(3,1.55,u=>b(cx+u,17.6,-6.781,1.206,.894,.165,C.pine))
    })
    bed(t*13.65,-3.21,16.62,1.81)
    shrub(t*14.01,-3.31,14.27,1.192)
    lamp(t*5.36,2.65)
    fence(t*15.241,20.48,8,2.642,1.55)
    fence(t*25.9,.375,14,2.876,1.55,Math.PI*.5)
    b(t*4.56,1.103,20.27,.903,2.206,.89,C.brick)
    b(t*4.56,2.28,20.27,1.11,.234,1.132,C.ivory)
    lamp(t*4.55,18.57,2.46)
  })
  board(-7.412,20.229,4.53,1.52,C.eave)
  fence(0,-19.85,18,2.882,1.35)
  // A small all-weather court rather than a full stadium.
  b(15.648,.021,9.12,17.354,.096,18.84,0xb57153)
  b(15.648,.08,9.12,14.96,.042,16.31,0x5c9180)
  const court=at(15.648,0,9.12)
  pair(t=>{
    court.box(t*7.36,.115,0,.093,.014,16,C.paint)
    court.box(0,.115,t*8.021,14.81,.014,.095,C.paint)
    court.box(0,.124,t*5.382,3.75,.025,5.262,C.court)
    court.box(0,.149,t*2.86,3.78,.019,.081,C.paint)
    court.box(0,1.688,t*8.39,.195,3.32,.19,C.pine)
    court.box(0,3.42,t*7.84,.117,.095,1.22,C.pine)
    court.box(0,3.47,t*7.24,1.73,1.04,.08,C.pale)
    court.box(0,3.087,t*6.96,.5,.038,.5,C.clay)
    pair(v=>court.box(v*1.88,.143,t*5.442,.07,.034,5.14,C.paint))
  })
  A.ring(15.648,.133,9.12,1.86,.042,C.paint,22)
  court.box(0,.113,0,14.86,.014,.078,C.paint)
  bed(-15.44,9.142,17.235,18.42,C.grass,.122)
  b(-15.43,.211,9.34,14.525,.103,1.91,C.ground)
  b(-15.16,.222,9.14,1.9,.108,18.38,C.ground)
  for(const x of [-21.63,-9.53])for(const z of [4.278,14.6]){
    shrub(x,z,4.02,1.55)
    bench(x,z+(z<10?1.88:-1.88),z<10?0:Math.PI)
  }
  if(!low){
    row(5,2.87,u=>{
      b(-15.37+u,2.13,9.34,.135,4.088,.134,C.wood)
      b(-15.37+u,4.3,9.34,.213,.286,3.81,C.wood)
    })
    row(8,.467,u=>b(-15.37,4.54,9.34+u,13.42,.167,.159,C.copper))
    round(-5.13,5.826,3.2,.073,11.62,C.metal)
    b(-4.062,10.917,3.2,2.125,1.16,.037,C.teal)
    b(-4.62,10.92,3.23,.197,1.137,.037,C.ivory)
  }
}
function clinic(A,extended){
  const {C,k,R,b,at,cy,round,beam,wall,window,entry,shell,flat,vent,ivory,roof,low,stairs,canopy,shrub,bed,lamp,board,bench}=A
  const lift=extended?3.37:0
  shell(-2.6,-3.7,21.42,12.87,10.875+lift,C.pale,.36)
  flat(-2.6,10.968+lift,-3.7,21.42,12.87,C.ivory)
  for(const side of [0,1,2,3]){
    const f=wall(-2.6,-3.7,21.42,12.87,side)
    for(let i=0;i<(extended?4:3);i++){
      const y=2.086+3.37*i
      row(side%2?4:7,side%2?2.7:2.786,u=>{
        if(!side&&!i&&Math.abs(u)<5)return
        window(f,u,y,2.056,1.98,2,C.metal,false)
      })
      f.box(0,y+1.33,.167,f.span+.21,.297,.37,i===0?C.teal:C.cream)
    }
  }
  // Glass corner stairwell, two-storey examination wing, entrance canopy.
  const center=[8.63,1.29],radius=3.937
  round(center[0],6.125,center[1],radius,12.169,C.blue,24)
  for(let j=0;j<4;j++){
    round(center[0],.623+j*3.32,center[1],radius+.199,.418,j===0?C.grey:C.pale,24)
  }
  round(center[0],12.23,center[1],radius+.303,.43,C.teal,24)
  round(center[0],12.45,center[1],radius-.096,.17,C.stone,24)
  for(let i=0;i<24;i++){
    const r=tau*i/24
    b(center[0]+radius*Math.sin(r),6.235,center[1]+radius*Math.cos(r),.117,11.73,.187,C.metal,r)
    if(!low&&Math.cos(r)>-.15&&i%2===0)b(center[0]+(radius+.14)*Math.sin(r),6.235,center[1]+(radius+.14)*Math.cos(r),.142,11.41,.46,C.ivory,r)
  }
  shell(10.409,-5.216,7.276,10.035,6.976,ivory,.36)
  flat(10.409,7.05,-5.216,7.276,10.035)
  row(3,2.754,u=>{
    const f=wall(10.409,-5.216,7.276,10.035,1)
    for(const y of [2.09,5.33])window(f,u,y,2.035,1.8)
  })
  // A stylised blue-green star emblem and a white centre.
  const badge=at(8.63,0,5.405)
  badge.beam([0,9.416,0],[0,9.416,.247],1.513,C.teal,24)
  for(let i=0;i<3;i++)badge.box(0,9.416,.291,.487,2.239,.123,C.ivory,0,0,i*Math.PI/3)
  badge.beam([0,9.416,.32],[0,9.416,.416],.312,C.teal,12)
  b(-2.6,1.877,3.871,8.479,3.403,2.403,C.blue)
  row(7,1.346,u=>b(u-2.6,1.861,5.1,.083,3.29,.128,C.metal))
  entry(wall(-2.6,3.871,8.479,2.403,0),0,.36,3.146,2.687)
  canopy(-2.6,3.64,5.632,11.87,5.796,C.teal)
  pair(t=>{
    round(-2.6+t*5.199,1.789,7.774,.129,3.487,C.iron)
    if(t<0)shrub(-2.6+t*3.092,5.969,1.737,1.15)
  })
  b(-2.6,.178,5.98,7.686,.356,1.799,C.stone)
  stairs(-2.6,6.88,5.019,.36,3)
  // Level access from the entrance forecourt to a shallow ramp and handrails.
  b(.535,.152,9.932,1.401,.134,5.996,C.stone,0,.059)
  for(const x of [-.093,1.124]){
    beam([x,1.194,6.934],[x,.847,12.89],.047,C.metal,6)
    row(4,1.922,u=>b(x,.599-u*.057,9.93+u,.052,.836,.054,C.frame))
  }
  if(extended)row(5,3.32,u=>{
    b(u-2.6,13.611,3.125,3.244,.146,1.014,C.teal,0,.11)
    b(u-2.6,13.727,3.125,3.067,.068,.885,C.navy,0,.11)
  })
  vent(-7.1,11.17+lift,-6.08,3);vent(-1.17,11.17+lift,-6.08,2)
  b(3.74,12.08+lift,-6.45,4.14,2.335,4.092,C.stone)
  flat(3.74,13.2+lift,-6.45,4.18,4.092)
  bed(-11.861,7.45,5.58,7.779)
  bench(-8.971,8.541,Math.PI*.5)
  lamp(-7.23,11.78);lamp(3.426,11.78);board(12.4,11.72,3.1,1.713,C.teal)
  if(!low){
    row(6,.48,u=>b(-2.6+u,.073,10.66,.214,.025,2.071,C.ivory))
    row(5,.67,u=>b(11.77,.097,8.24+u,5.86,.024,.061,C.paint))
    b(8.39,.043,8.24,12.89,.075,4.37,0x9a9d92)
  }
}
function safety(A,extended){
  const {C,b,wall,window,entry,arched,shell,stairs,canopy,roofHip,round,flat,beam,cy,low,shrub,lamp,board,bench}=A
  shell(-4.997,-2.13,12.178,11.31,8.518,0xd7c7a8,.51)
  roofHip(-4.997,8.716,-2.13,13.363,12.631,2.361,0x4b666b)
  for(const i of [0,1,2,3]){
    const f=wall(-4.997,-2.13,12.178,11.31,i)
    row(3,3.079,u=>{
      if(i||Math.abs(u)>.2)arched(f,u,1.141,1.91,2.93,C.ivory)
      window(f,u,6.127,1.943,2.086,2,C.frame)
    })
    f.box(0,4.423,.122,f.span,.22,.319,C.ivory)
  }
  entry(wall(-4.997,-2.13,12.178,11.31,0),0,.51,3.12,2.945)
  stairs(-4.997,3.42,5.44,.51)
  canopy(-4.997,3.67,4.4,6.261,2.4,C.navy)
  shell(6.529,-2.784,10.822,10.242,5.232,C.brick,.37)
  flat(6.529,5.278,-2.784,10.822,10.242,C.stone)
  for(const x of [4.058,8.995]){
    b(x,2.08,2.392,4.231,4.16,.114,C.navy)
    b(x,1.996,2.482,3.956,3.992,.143,C.metal)
    if(!low){
      row(13,.292,y=>b(x,2+y,2.583,3.946,.037,.052,C.frame))
      row(4,.921,u=>b(x+u,2.73,2.594,.779,.367,.064,C.blue))
    }
  }
  b(6.598,.059,6.581,11.36,.112,8.453,C.slate)
  row(3,4.628,u=>b(u+6.584,.125,7.327,.094,.035,5.934,C.paint))
  for(const x of [2.031,11.143])round(x,.51,3.344,.113,1.035,C.yellow)
  // A stepped masonry watch tower and a brass municipal shield.
  b(.31,5.877,2.823,3.275,11.757,3.19,C.ivory)
  b(.31,10.242,2.823,3.371,1.452,3.28,C.navy)
  pair(t=>row(4,.953,u=>{
    b(.31+u,10.23,2.823+t*1.69,.124,1.632,.131,C.bronze)
    b(.31+t*1.716,10.23,2.823+u,.132,1.632,.129,C.bronze)
  }))
  roofHip(.31,11.83,2.823,4.414,4.417,2.171,0x496a71)
  cy(.31,14.743,2.82,.052,.114,1.7,C.brass,8)
  b(.31,6.296,4.455,1.934,2.183,.179,C.navy)
  A.T([-.65,5.303,4.581],[.31,4.517,4.581],[1.281,5.303,4.581],C.navy)
  for(let j=0;j<3;j++)b(.31,5.98+j*.292,4.56,1.397-.239*j,.113,.061,C.brass)
  shrub(-10.342,5.419,3.982,1.39)
  bench(-10.32,7.704,0);board(-8.249,9.791,2.565,1.3,C.navy)
  lamp(-2.6,9.87)
}
function park(A,upgrade){
  const {C,b,at,cy,beam,round,ring,roofHip,low,bench,lamp,shrub,bed}=A
  bed(0,0,31.2,27.2,0x91ad5f,.076)
  b(0,.153,0,3.72,.073,27.58,C.ground)
  b(0,.164,1.23,31.327,.076,2.84,C.ground)
  round(0,.243,1.233,6.914,.153,C.stone,40)
  round(0,.31,1.233,6.42,.124,C.ground,40)
  A.fountain(0,1.226,3.567)
  pair(t=>{
    for(const z of [-5.974,7.727]){
      const x=t*9.417
      shrub(x,z+(z>0?3.063:-3.235),7.766,1.31)
      lamp(x,z*.487)
      bench(x,z*.647,z>0?Math.PI:0)
    }
    if(upgrade){
      const x=t*9.414
      b(x,.172,7.494,5.34,.173,4.467,C.grey)
      b(x,.277,7.494,5.029,.101,4.14,0x63a397)
      b(x,.356,7.494,.862,.091,4.178,C.wood)
      if(!low){
        row(14,.291,u=>b(x,.427,7.494+u,.94,.081,.255,C.copper))
        pair(j=>row(7,.516,(u,i)=>{
          const h=.524+.27*Math.cos(u*6.34)
          cy(x+j*(1.835+i%2*.274),h*.48+.314,u+7.398,.081,.173,h,C.hedge,6)
        }))
      }
    }
    b(t*13.087,.162,.561,1.87,.083,22.193,C.stone)
    b(0,.181,t*11.794,27.789,.071,1.827,C.stone)
    if(!low){
      row(9,1.114,u=>b(u+t*6.65,.136,-10.537,1.02,.098,.834,C.ground))
      const pergola=at(t*9.29,.23,-5.946)
      pair(s=>pair(v=>pergola.box(s*2.538,1.651,v*1.634,.21,3.291,.208,C.wood)))
      pair(v=>pergola.box(0,3.29,v*1.634,6.51,.286,.265,C.wood))
      row(10,.686,u=>pergola.box(u,3.513,0,.157,.239,4.462,0xad6d3f))
    }
  })
}
export function civic(k,type,skin=0,low=false,upgrade=false,role=''){
  const A=atelier(k,skin,low)
  if(type==='clinic'&&role==='hospital')return hospital(A,upgrade,role)
  if(type==='safety'&&role==='fire')return fireStation(A,upgrade,role,k)
  const build={care:nursery,school,clinic,safety,park}[type]
  if(!build)throw Error(type)
  build(A,upgrade)
}
