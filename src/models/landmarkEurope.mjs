import {pair,row,atelier} from './craft.mjs'
import {shade} from '../mesh.mjs'
import {stone,cream,coping,plinth,iron,bronze,gold,sky,ink,green,slate,red,water,light,circle,crown,orb,rail,arch,rim} from './landmarkSite.mjs'
import {masonry,barrel,portico,column,crownRoof,pediment,copper} from './landmarkMasonry.mjs'

function triumph(a){
  const {k,b,cy,at,low,walk}=a
  walk(0,0,9.34,35.421)
  pair(s=>{
    const x=s*8.256
    b(x,7.13,-.78,7.512,14.26,8.476,stone)
    b(x,1.535,-.78,7.957,3.07,8.988,coping)
    b(x,3.073,-.78,8.134,.246,9.166,cream)
    b(x,8.447,-.78,8.035,.34,8.944,cream)
    for(const t of [-1,1]){
      const v=at(x,0,-.78+4.261*t,t<0?Math.PI:0)
      pair(q=>column(v,2.929*q,.418,3.217,10.894,.445,cream,low))
      v.box(0,8.532,.121,4.673,8.592,.446,coping)
      v.box(0,8.548,.344,4.361,8.26,.186,stone)
      if(!low){
        for(let j=0;j<6;j++)v.box(0,4.977+j*.262,.472,4.19-j*.427,.177,.082,cream)
        v.box(0,8.558,.509,.512,4.767,.259,cream)
        for(let j=0;j<9;j++)pair(q=>{
          v.box(q*(.56+.51*Math.sin(j*.316)),6.57+j*.415,.544,.45,1.112,.188,shade(cream,.94+.06*(j%2)),0,0,.54*q)
          v.box(q*1.944,6.444+j*.561,.547,.313,.329,.146,cream,0,0,Math.PI/4)
        })
        orb(v,0,11.057,.456,1.066,1.066,cream,12)
      }
    }
    a.shrub(x,8.774,5.866,1.947)
    a.shrub(x,-9.817,5.866,1.947,false)
    a.tree(s*13.624,5.322,5.761)
    a.tree(s*13.624,-7.322,5.761)
  })
  arch(k,0,8.371,-.78,4.5,4.5,.974,9.277,cream,low)
  for(let j=0;j<18;j++){
    const x=(j-8.5)*.5,lo=8.37+Math.sqrt(4.51**2-x*x)
    b(x,(lo+14.259)/2,-.78,.518,14.267-lo,8.459,stone)
  }
  b(0,14.276,-.78,25.623,.766,10.622,cream)
  b(0,16.456,-.78,24.591,3.836,9.342,stone)
  b(0,18.568,-.78,25.042,.608,10.218,cream)
  b(0,19.177,-.78,23.934,.633,8.942,plinth)
  pair(s=>{
    const v=at(0,0,-.78+4.752*s,s<0?Math.PI:0)
    if(!low){
      row(39,.621,u=>v.box(u,14.91,.157,.274,.531,.369,cream))
      row(3,.419,u=>v.box(0,16.526+u,.073,9.711,.125,.082,bronze))
      pair(t=>row(4,1.467,u=>v.box(t*8.683+u,16.521,.117,.937,1.768,.353,cream)))
    }
  })
  // Bronze laurel and a fluted stone crown.
  b(0,19.812,-.78,6.499,.717,4.121,stone)
  pair(s=>{
    cy(s*9.964,20.277,-.78,.576,.798,1.617,stone,10)
    orb(k,s*9.964,21.338,-.78,.614,.677,bronze,12)
  })
  rim(k,0,22.37,-.447,1.832,.454,bronze,32)
  if(!low)circle(26,2.106,(x,y,t)=>{
    b(x,y+22.37,-.559,.436,.904,.433,green,0,0,-t+.419)
    b(x,y+22.37,-.974,.413,.921,.496,copper,0,0,-t-.493)
  })
  b(0,22.261,-.88,.396,4.321,.439,gold)
}
function fountainSquare(a){
  const {k,b,cy,low,tree,walk}=a
  for(let i=0;i<4;i++)cy(0,.213+i*.195,-1,12.993-i*.558,13.132-i*.558,.279,stone,low?12:36)
  walk(0,14.76,6.091,5.954)
  for(const [r,y,h] of [[9.541,1.112,1.793],[5.138,3.735,2.14],[2.935,6.482,2.338]]){
    cy(0,y,-1,r,r-.462,.686,cream,low?12:36)
    cy(0,y+.364,-1,r-.374,r-.318,.079,water,low?12:36)
    cy(0,y+.49+h*.5,-1,r*.191,r*.318,h+.188,coping,low?10:24)
    cy(0,y+h+.53,-1,r*.268,r*.185,.372,stone,low?10:24)
    if(!low){
      a.ring(0,y+.354,-1,r-.072,.17,stone,36)
      circle(16,r*.821,(x,z,t,j)=>{
        const H=h*(j%2?1.079:1.321)
        let prev=[x,y+.368,z-1]
        for(let q=1;q<=9;q++){
          const f=q/9,g=1-.574*f,next=[x*g,y+.368+H*4*f*(1-f),z*g-1]
          k.beam(prev,next,q*.004+.065,q%3===0?0xaad8dc:0x74beca,6)
          prev=next
        }
      })
    }
  }
  cy(0,10.591,-1,.131,1.127,3.652,green,10)
  orb(k,0,12.394,-1,.878,.878,gold,16)
  circle(6,9.063,(x,z,t)=>{
    const u=a.at(x,0,z-1,t)
    u.cyl(0,1.664,0,.826,.896,.845,stone,12)
    u.cyl(0,2.431,0,.317,.687,.917,copper,8)
    orb(u,0,3.207,0,.499,.499,bronze,8)
  })
  pair(s=>row(3,9.182,z=>{
    a.bed(s*15.372,z,3.836,5.472);tree(s*15.356,z,4.33)
  }))
}
function lighthouse(a){
  const {k,b,cy,at,low,walk}=a
  a.waterbed(0,-.875,27.915,28.782)
  a.rock(0,-3.618,.267,12.224,5.967,0x777b72)
  circle(13,10.825,(x,z,t,j)=>a.rock(x,z-2.547,.288,2.976,1.347+(j%4)*.653,0x6e7678))
  cy(0,4.556,-3.441,5.92,7.277,2.416,coping,16)
  for(let i=0;i<6;i++){
    const y=5.611+i*4.104,r=4.876-i*.329
    cy(0,y+2.052,-3.441,r-.329,r,4.109,i%2?cream:red,low?10:24)
    if(!low)circle(4,r-.149,(x,z,t)=>{
      const f=at(x,0,z-3.441,t)
      a.window(f,0,y+2.116,1.009,1.822,2,iron)
    },(i%2)*Math.PI/4)
  }
  cy(0,30.466,-3.441,4.173,2.901,.912,cream,16)
  cy(0,31.073,-3.441,4.474,4.516,.543,iron,16)
  cy(0,33.972,-3.441,2.601,2.601,5.647,light,12)
  circle(12,2.651,(x,z,t)=>b(x,34.079,z-3.441,.172,5.469,.194,iron,t))
  cy(0,32.03,-3.441,2.937,2.937,1.545,iron,16)
  if(!low){
    for(let r of [31.433,31.979,32.48])a.ring(0,r,-3.441,4.296,.051,iron,32)
    circle(32,4.296,(x,z)=>cy(x,31.911,z-3.441,.063,.063,1.142,iron,5))
    for(let j=0;j<6;j++)a.ring(0,33.265+j*.54,-3.441,2.613,.058,gold,16)
  }
  crownRoof(k,0,-3.441,36.834,3.298,3.126,red,low,16,true,iron)
  cy(0,41.321,-3.441,.036,.146,3.772,bronze,8)
  for(let j=0;j<26;j++){
    const ht=6.051-j*.216
    b(0,ht/2,1.572+j*.585,3.466,ht,.599,stone)
  }
  a.entry(at(0,0,1.148),0,5.907,1.566,3.03)
}
export function europeanLandmark(place){
  const a=masonry(place),{k,b,cy,e,at,block,steps,low,walk,label,garden,turret}=a
  switch(e.serial){
    case 51:return triumph(a)
    case 52:{
      block(0,-1.61,11.745,11.745,19.134,3,{levels:3})
      steps(4.26,6.521)
      for(let s=0;s<4;s++){
        const f=at(0,0,-1.61,s*Math.PI/2),u=atelier(f,0,low)
        f.box(0,23.31,4.646,9.257,8.131,.426,stone)
        u.clock(0,23.3,4.91,2.825)
        pair(t=>column(f,t*4.668,4.627,19.158,8.221,.441,cream,low))
        if(!low)rail(f,0,19.281,5.863,10.712,1.22,bronze,low)
      }
      b(0,27.548,-1.61,10.634,.704,10.634,cream)
      b(0,29.455,-1.61,6.09,3.296,6.09,ink)
      circle(8,4.014,(x,z)=>column(k,x,z-1.61,27.81,3.64,.32,copper,low))
      crownRoof(k,0,-1.61,31.285,5.513,6.466,copper,low,16,true,gold)
      cy(0,39.401,-1.61,.278,.772,3.912,copper,8)
      cy(0,42.842,-1.61,.045,.159,3.41,gold,8)
      pair(s=>{a.shrub(s*10.768,0,3.117,23.127,false);a.bench(s*8.42,6.612,-s*Math.PI/2)})
      break
    }
    case 53:return fountainSquare(a)
    case 54:{
      a.rock(0,-1.642,0,15.281,4.371)
      b(0,3.192,-2.022,21.126,3.152,17.558,plinth)
      circle(12,11.894,(x,z,t,j)=>{if(Math.abs(x)>1)a.rock(x,z-2.136,0,3.163,2.188+(j%3)*1.132)})
      block(0,-3.22,15.558,13.64,16.377,5,{base:4.783})
      a.roofHip(0,16.674,-3.223,16.944,14.797,5.657,0xaf5c3c)
      for(const s of [-1,1])for(const t of [-1,1]){
        const high=t<0&&s>0
        turret(s*8.879,t*7.275-2.457,2.83,high?3.708:2.651,high?20.311:11.712,high?9.225:5.983,0x984931,12)
      }
      for(let i=0;i<22;i++){
        const h=4.882-.215*i
        b(0,h*.5,6.878+i*.47,4.829,h,.484,stone)
      }
      break
    }
    case 55:return lighthouse(a)
    case 56:{
      block(0,-8.713,41.024,18.65,12.027,13,{levels:2})
      a.roofHip(0,12.251,-8.713,42.513,19.999,3.017,copper)
      cy(0,14.965,-8.713,8.216,8.401,6.112,cream,low?12:24)
      circle(20,8.271,(x,z,t)=>{
        const f=at(x,0,z-8.713,t)
        a.window(f,0,15.839,1.339,3.092,2,bronze,false)
        if(!low)column(f,1.323,.095,13.399,4.284,.163,stone,low)
      })
      crownRoof(k,0,-8.713,18.131,9.275,8.818,copper,low,24,true,gold)
      cy(0,28.121,-8.713,1.526,1.624,2.611,cream,12)
      crownRoof(k,0,-8.713,29.479,1.857,1.962,copper,low,12)
      cy(0,32.461,-8.713,.037,.162,2.575,gold,8)
      b(0,.458,1.786,19.167,.922,2.77,stone)
      portico(k,0,2.51,.937,16.247,10.556,8,cream,low)
      pediment(k,0,12.305,3.276,18.664,3.847,stone,low,false,3.117)
      steps(3.199,19.261,.912)
      break
    }
    case 57:{
      block(0,-4.817,39.277,24.214,12.866,11,{levels:2})
      a.roofHip(0,13.051,-4.717,40.307,25.638,3.398,slate)
      barrel(k,0,-7.442,15.526,22.163,21.43,6.449,copper,low,bronze)
      b(0,14.672,-7.442,22.121,3.519,21.37,stone)
      pair(s=>{
        const x=s*16.69,z=6.534
        cy(x,6.58,z,5.257,5.279,13.176,stone,12)
        circle(12,5.06,(dx,dz,t)=>{
          const f=at(x+dx,0,z+dz,t)
          a.arched(f,0,1.263,1.65,4.86)
          a.window(f,0,9.26,1.41,3.821,2,bronze,false)
        })
        crownRoof(k,x,z,13.418,5.808,4.866,copper,low,16,true,gold)
        orb(k,x,18.726,z,.402,.551,gold,10)
      })
      b(0,.567,9.417,22.728,1.138,4.87,stone)
      portico(k,0,10.411,1.145,20.832,11.687,8,cream,low)
      b(0,14.237,9.381,22.817,1.341,4.952,cream)
      label(14.174,11.95,7.71)
      b(0,15.024,9.331,23.236,.293,5.44,coping)
      if(!low)row(9,2.676,u=>{cy(u,15.591,10.871,.274,.475,.902,cream,8);orb(k,u,16.177,10.871,.327,.393,gold,8)})
      steps(11.879,19.341,1.131)
      break
    }
    case 58:{
      block(0,-3.04,27.521,31.296,9.142,7,{levels:1,bays:8})
      barrel(k,0,-3.04,9.271,27.385,31.623,10.79,sky,low,iron)
      pair(s=>{
        block(17.527*s,-3.011,7.755,31.979,8.295,3,{levels:1,bays:8,door:false,skip:[s>0?3:1]})
        a.roofHip(17.527*s,8.52,-3.011,8.518,32.487,2.623,slate)
      })
      a.clock(0,12.52,12.991,2.011)
      b(0,5.435,14.656,27.17,.342,4.029,copper)
      row(8,3.697,u=>column(k,u,16.165,.094,5.22,.199,iron,low))
      steps(12.63,10.33,.874)
      label(5.197,16.795,6.85)
      break
    }
    case 59:{
      block(0,-5.372,40.434,23.281,11.156,11,{levels:1,base:1.732})
      a.roofHip(0,11.434,-5.372,41.638,24.401,4.893,0xbb6948)
      b(0,.862,8.151,41.844,1.718,3.979,stone)
      pair(s=>portico(k,0,s<0?-18.197:8.762,s<0?.019:1.725,39.472,s<0?10.655:8.922,14,cream,low))
      pediment(k,0,11.545,9.589,41.783,5.822,stone,low,false,5.13)
      steps(10.164,24.283,1.729)
      pair(s=>a.shrub(16.534*s,14.611,7.259,1.714,false))
      break
    }
    case 60:{
      block(0,-11.005,40.046,14.735,14.147,11)
      a.roofHip(0,14.329,-11.005,41.238,15.816,3.045,copper)
      pair(s=>{
        const x=s*15.211
        block(x,4.312,9.719,21.107,11.124,3,{levels:2,bays:6,door:false,skip:[2]})
        a.roofHip(x,11.432,4.312,10.937,22.183,3.662,copper)
      })
      steps(-3.637,6.781,.887)
      row(6,4.123,u=>column(k,u,12.685,.035,5.195,.317,cream,low))
      row(5,4.123,u=>arch(k,u,5.121,12.685,2.058,1.799,.423,.814,stone,low))
      b(0,7.331,12.685,21.03,.531,1.304,cream)
      b(0,7.764,12.685,21.135,.352,1.658,copper)
      if(!low)rail(k,0,7.901,12.909,20.657,.959,iron,low)
      a.clock(0,10.294,-3.193,1.623)
    }
  }
}
