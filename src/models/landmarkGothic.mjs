import {pair,row,transform,atelier} from './craft.mjs'
import {shade} from '../mesh.mjs'
import {stone,cream,coping,iron,gold,slate,circle,orb,arch} from './landmarkSite.mjs'
import {masonry,lancet,column,rose,pediment,gothicStone,nightBlue} from './landmarkMasonry.mjs'

// Stone ribs, moulded tracery and flying arches are built in local X/Y.
function pinnacle(k,x,y,z,r,h,low,cap=nightBlue){
  k.cyl(x,y+h*.149,z,r*.81,r,h*.298,stone,4,Math.PI/4)
  k.cyl(x,y+h*.304,z,r*.967,r*1.063,h*.058,cream,4,Math.PI/4)
  k.cyl(x,y+h*.653,z,.032,r*.941,h*.697,cap,4,Math.PI/4)
  if(!low)for(let j=1;j<4;j++){
    const w=r*(1-j*.211)
    k.cyl(x,y+h*(.28+j*.162),z,w*.88,w*1.058,.117,stone,4,Math.PI/4)
  }
}
function flying(k,x,y,z,span,rise,r,low){
  const v=transform(k,x,0,z,r)
  v.box(span,y*.5,0,1.098,y,1.193,gothicStone)
  v.box(span,y*.225,0,1.524,y*.45,1.59,coping)
  v.box(span,y-.159,0,1.473,.34,1.437,cream)
  pinnacle(v,span,y,0,.894,4.177,low)
  const n=low?3:9
  for(let i=0;i<n;i++){
    const p=t=>[t*span,y+rise*Math.sqrt(1-t*t)-.51,0]
    const a=p(i/n),b=p((i+1)/n)
    v.beam(a,b,.475,stone,low?4:7)
    if(!low){
      for(const point of [a,b])point[1]+=.437
      v.beam(a,b,.161,cream,6)
      if(i%2===0){
        const H=rise*(1-i/n)-.23
        v.box(a[0],y+H*.5-.534,0,.239,Math.max(.091,H),.259,coping)
      }
    }
  }
  v.beam([0,y+rise+.35,0],[span,y+.326,0],.151,coping,low?4:6)
}
function spireRoof(k,x,z,y,w,d,h,low,color=nightBlue){
  const v=transform(k,x,y,z)
  const apex=[0,h,0]
  for(let i=0;i<4;i++){
    const f=transform(v,0,0,0,i*Math.PI/2),l=(i%2?d:w)*.5,r=(i%2?w:d)*.5
    f.tri([-l,0,r],[l,0,r],apex,color)
    f.beam([-l,0,r],apex,.105,stone,low?4:6)
    if(!low){
      row(7,l*.25,u=>f.beam([u,0,r],apex,.052,shade(color,1.38),4))
      for(let j=1;j<5;j++){
        const t=j/5
        f.beam([-l*t,(1-t)*h,r*t],[l*t,(1-t)*h,r*t],.061,coping,4)
      }
    }
  }
  v.cyl(0,h+.581,0,.044,.171,1.447,gold,7)
}
function gabled(k,x,z,y,w,d,h,low,color=nightBlue){
  const v=transform(k,x,y,z),D=d*.5,W=w*.5
  pair(s=>{
    const a=[0,h,D],b=[W*s,0,D],c=[W*s,0,-D],t=[0,h,-D]
    if(s===1)v.quad(a,b,c,t,color)
    else v.quad(a,t,c,b,color)
    if(!low){
      const n=Math.round(d/.66)
      row(n,d/n,z1=>v.beam([0,h,z1],[W*s,0,z1],.054,shade(color,1.35),4))
      row(5,.17,t=>v.beam([W*(t+.5)*s,h*(.5-t),D],[W*(t+.5)*s,h*(.5-t),-D],.065,slate,5))
    }
    pediment(transform(v,0,0,0,s>0?0:Math.PI),0,0,D,w,h,gothicStone,low,true)
  })
  v.beam([0,h,D],[0,h,-D],.179,stone,6)
}
function passage(k,x,z,w,h,depth,low){
  const v=transform(k,x,0,z)
  const rise=w*.66,y=h-rise
  arch(v,0,y,0,w*.5,rise,.62,depth,stone,low,true)
  pair(s=>{
    v.box(s*(w*.5+.293),y*.5,0,.612,y,depth,gothicStone)
    v.box(s*(w*.5+.297),.572,0,.867,1.145,depth+.322,coping)
    v.box(s*(w*.5+.312),y-.17,0,.898,.34,depth+.26,cream)
  })
}
function clockTower(a){
  const {k,b,low,at,block,steps}=a
  block(0,-1.441,9.54,9.54,17.91,3,{levels:2})
  steps(3.33,5.744)
  b(0,21.037,-1.441,9.351,6.33,9.351,gothicStone)
  for(let i=0;i<4;i++){
    const f=at(0,0,-1.441,i*Math.PI/2)
    pair(t=>f.box(t*4.063,21.136,4.73,.593,6.521,.623,cream))
    atelier(f,0,low).clock(0,21.275,4.772,2.562)
    pediment(f,0,24.339,4.921,8.956,4.335,stone,low,true)
    flying(k,Math.sin((i+.5)*Math.PI/2)*6.425,7.516,-1.441+Math.cos((i+.5)*Math.PI/2)*6.425,8.223,8.988,i*Math.PI/2-Math.PI/4,low)
  }
  b(0,24.276,-1.441,10.219,.449,10.219,stone)
  spireRoof(k,0,-1.441,24.528,9.987,9.987,15.986,low)
  pair(u=>pair(v=>pinnacle(k,u*4.719,24.414,-1.441+v*4.719,1.009,6.422,low)))
}
function memorial(a){
  const {k,b,cy,low,at,walk}=a
  for(let j=0;j<6;j++)cy(0,.156+.224*j,-1,10.472-j*.573,10.627-j*.573,.293,stone,8,Math.PI/8)
  walk(0,13.555,6.159,8.121)
  cy(0,3.491,-1,6.366,7.116,4.137,gothicStone,8,Math.PI/8)
  cy(0,5.612,-1,6.791,6.791,.532,cream,8,Math.PI/8)
  cy(0,9.499,-1,3.226,4.145,7.449,coping,8,Math.PI/8)
  circle(8,5.485,(x,z,t,i)=>{
    const v=at(x,0,z-1,t)
    v.box(0,3.481,.672,3.816,2.59,.368,stone)
    if(!low)rose(v,0,3.533,.949,.851,false,8)
    column(v,0,0,5.721,6.969,.49,cream,low)
    pinnacle(v,0,12.041,0,1.169,7.194,low)

    const next=transform(v,0,5.967,0)
    const f=transform(next,2.087,0,-.825,Math.PI/8)
    arch(f,0,4.69,0,2.049,2.596,.421,.794,cream,low,true)
    if(!low){
      f.box(0,1.983,-.948,1.156,2.486,.451,iron)
      f.box(0,1.565,-.461,.636,1.629,.664,stone)
      orb(f,0,2.733,-.461,.324,.481,cream,8)
    }
  })
  cy(0,15.284,-1,3.271,4.88,6.742,stone,8,Math.PI/8)
  for(let j=0;j<2;j++){
    const r=5.195-j*1.724
    cy(0,13.716+4.823*j,-1,r,r+.212,.433,cream,8,Math.PI/8)
    circle(8,r*.902,(x,z)=>pinnacle(k,x,13.812+j*4.867,z-1,.734,6.573,low,gothicStone))
  }
  spireRoof(k,0,-1,18.615,5.58,5.58,12.538,low)
}
function cloister(a){
  const {k,at,low,b,walk}=a
  for(let s=0;s<4;s++){
    const v=at(0,0,0,s*Math.PI/2)
    if(s!==0)v.box(0,2.96,13.054,22.192,5.894,.316,gothicStone)
    row(6,4.239,x=>column(v,x,9.079,.026,3.393,.267,stone,low))
    row(5,4.239,x=>{
      arch(v,x,3.284,9.075,2.092,2.393,.316,.481,stone,low,true)
      if(s!==0){
        lancet(transform(v,x,0,13.239),0,.749,1.726,3.321,low)
        if(!low){
          lancet(transform(v,x,0,12.892,Math.PI),0,.749,1.726,3.321,false)
          v.box(x-2.046,2.387,13.291,.334,4.551,.471,stone)
          v.box(x-2.046,.387,13.337,.606,.766,.684,coping)
        }
      }
      if(!s)arch(v,x,3.284,12.875,2.092,2.393,.316,.481,stone,low,true)
    })
    if(!s)row(6,4.239,x=>column(v,x,12.873,.025,3.395,.239,stone,low))
    v.box(0,5.888,11.035,23.621,.316,4.735,stone)
    const u=transform(v,0,0,11.035,Math.PI/2)
    gabled(u,0,0,6.065,4.971,23.821,2.482,low)
  }
  pair(s=>pair(t=>{
    const x=s*11.104,z=t*11.104
    b(x,3.121,z,4.474,6.228,4.474,gothicStone)
    lancet(at(x,0,z+t*2.263,t<0?Math.PI:0),0,.68,1.774,4.911,low)
    lancet(at(x+s*2.263,0,z,s*Math.PI/2),0,.68,1.774,4.911,low)
    spireRoof(k,x,z,6.226,4.913,4.913,6.037,low)
    a.bed(s*5.334,t*5.334,4.962,4.962)
    a.tree(s*5.37,t*5.37,3.624,0x406137)
  }))
  walk(0,12.263,4.021,10.89)
  a.fountain(0,0,2.725)
}
function cathedral(a){
  const {k,at,b,e,low,steps,block,label,walk}=a
  const church=e.serial===60,university=e.serial===59
  const h=church?21.522:university?14.669:16.138,w=church?15.702:university?23.79:21.349
  const z=-3.273,d=30.425,front=z+d/2
  block(0,z,w,d,h,5,{levels:1,bays:6,skip:[0]})
  gabled(k,0,z,h,w+1.14,d+.665,church?10.188:7.723,low)
  const wall=at(0,0,front)
  const r=church?4.031:university?2.569:5.763
  rose(k,0,church?15.163:university?14.567:11.792,front+.455,r,low,church?16:12)
  pair(s=>{
    const x=s*(w/2+.45)
    const H=church?27.621:university?10.225:14.392
    const X=church?11.414:university?15.583:14.182
    if(church){
      block(X*s,8.326,7.217,9.921,H,2,{levels:3,bays:3,door:false,skip:[s>0?3:1]})
      spireRoof(k,X*s,8.326,H,7.732,10.557,12.966,low)
      pair(q=>pinnacle(k,X*s+q*3.652,H,13.273,1.143,6.425,low))
    }else if(!university)a.turret(X*s,8.253,0,3.592,H,9.771)
    if(university){
      row(4,4.019,u=>{
        if(u*s>0)lancet(wall,u*1.372,1.36,3.07,11.322,low,false,Math.floor(Math.abs(u))%4)
      })
    }
    row(5,5.172,(u,i)=>{
      const Z=u+z
      flying(k,x,church?8.418:5.416,Z,church?9.48:7.572,church?10.226:7.118,s>0?0:Math.PI,low)
      if(university||!low)pinnacle(k,x,h-.41,Z,.906,4.527,low,gothicStone)
    })
    if(church){
      b(s*11.272,3.317,-6.812,7.162,6.614,22.583,coping)
      a.roofHip(s*11.272,6.913,-6.812,7.618,23.093,3.163,nightBlue)
      row(4,5.089,j=>lancet(at(s*14.859,0,-6.812+j,s*Math.PI/2),0,1.154,2.73,4.828,low,false,2))
    }
    if(!university)lancet(wall,s*(w/2-1.417),1.708,1.627,church?12.622:8.035,low,false,1)
    a.shrub(s*12.818,16.738,8.115,1.777,false)
  })
  const entrance=church?8.283:university?7.183:5.076
  lancet(wall,0,.915,5.316,entrance,low,true)
  for(let i=0;i<3;i++){
    const f=transform(wall,0,.116,1.184-i*.367)
    passage(f,0,0,5.677+i*.651,entrance+.315+i*.456,.428,low)
  }
  if(church){
    b(0,20.772,-4.537,8.829,9.082,9.77,gothicStone)
    spireRoof(k,0,-4.537,25.106,9.23,10.88,13.476,low)
  }else if(university){
    row(6,5.231,t=>{
      const Z=t+z
      k.cyl(0,22.664,Z,.038,.173,1.594,gold,6)
      pair(s=>{
        k.beam([0,22.513,Z],[s*12.332,14.785,Z],.229,stone,low?4:8)
        k.beam([s*12.332,14.785,Z],[s*13.151,14.277,Z],.313,cream,low?4:8)
      })
    })
    pair(s=>{
      block(15.678*s,9.907,7.14,7.773,8.716,2,{levels:1,door:false,bays:2,skip:[s>0?3:1]})
      gabled(k,15.678*s,9.907,8.817,7.74,8.537,3.419,low)
      pinnacle(k,18.96*s,8.715,13.805,.696,4.466,low)
    })
    for(let j=0;j<3;j++)arch(k,0,6.227,13.784-.611*j,6.196-1.045*j,5.026-.574*j,.48,.673,stone,low,true)
    pair(s=>column(k,s*6.153,13.785,.037,6.215,.39,cream,low))
    b(0,8.847,front+.623,8.216,.339,1.259,stone)
    label(9.819,front+1.212)
  }else{
    row(5,3.44,x=>lancet(wall,x,15.494+1.39*(2-Math.abs(x)/3.44),1.486,2.731,low))
    label(5.862,front+1.071)
  }
  steps(front,8.882)
}
export function gothicLandmark(place){
  const a=masonry(place),{k,at,b,cy,low,e,block,steps,walk,turret}=a
  switch(e.serial){
    case 51:return clockTower(a)
    case 52:{
      walk(0,0,6.262,35.129)
      pair(s=>{
        turret(s*8.462,-1.129,0,4.721,17.427,10.088,nightBlue,8)
        turret(s*12.178,-5.662,0,1.964,11.463,5.277)
        a.shrub(9.686*s,7.167,5.861,1.538)
      })
      passage(k,0,-1.129,7.16,10.82,7.633,low)
      b(0,12.979,-1.129,13.534,4.135,7.429,gothicStone)
      b(0,15.108,-1.129,12.778,.411,7.758,stone)
      pair(s=>{
        const f=at(0,0,-1.129+s*3.75,s<0?Math.PI:0)
        row(3,2.36,x=>lancet(f,x,11.331,1.325,3.127,low))
        row(7,1.377,x=>f.box(x,15.914,0,.793,1.301,.561,stone))
      })
      break
    }
    case 53:return memorial(a)
    case 54:return cloister(a)
    case 55:{
      for(let j=0;j<3;j++)a.rock(0,-4.183,j*2.49,13.616-j*1.193,4.628,0x686d73)
      circle(15,12.511,(x,z,t,i)=>{if(Math.abs(x)>3)a.rock(x,z-2,0,3.276,6.336+i%4,0x787771)})
      b(0,8.633,-1.117,14.006,1.884,7.191,gothicStone)
      block(0,-4.912,17.807,14.351,20.837,5,{base:9.572,levels:1})
      gabled(k,0,-4.912,20.844,18.661,14.916,8.41,low)
      turret(-8.728,1.573,4.091,3.261,22.052,10.862)
      turret(8.806,1.413,3.774,3.678,14.42,6.738)
      turret(6.683,-10.721,6.112,3.634,25.779,12.953)
      for(let i=0;i<40;i++){
        const h=9.761-i*.238
        b(0,h/2,2.389+.374*i,4.964,h,.42,stone)
      }
      break
    }
    case 56:{
      block(0,-7.773,40.858,18.212,12.918,11,{levels:2,bays:5})
      a.roofHip(0,13.178,-7.773,42.757,19.934,6.331,nightBlue)
      pair(s=>{
        const x=17.769*s
        turret(x,.894,0,3.557,16.783,7.312)
        turret(x,-15.641,0,2.898,15.547,6.971)
      })
      block(0,-2.884,9.111,13.247,22.33,3,{levels:2,skip:[0,2]})
      const f=at(0,0,3.769)
      lancet(f,0,1.013,4.682,7.091,low,true)
      rose(k,0,12.233,4.014,2.743,low)
      a.clock(0,18.69,4.085,2.191)
      spireRoof(k,0,-2.884,22.333,10.464,14.328,13.444,low)
      pair(s=>pinnacle(k,s*4.637,21.824,3.827,1.197,6.721,low))
      steps(3.821,9.269,.891)
      break
    }
    case 58:{
      block(0,-11.435,40.637,13.763,13.901,11)
      a.roofHip(0,14.275,-11.435,41.571,14.67,5.058,nightBlue)
      pair(s=>{
        const x=s*16.07
        block(x,4.941,8.671,19.997,10.122,3,{levels:1,bays:5,door:false,skip:[2,s>0?3:1]})
        gabled(k,x,4.941,10.182,9.58,21.021,5.989,low)
        rose(k,x,11.51,15.829,1.494,low,8)
        row(5,4.008,z=>column(k,s*8.307,5.423+z,.037,3.154,.258,stone,low))
        row(4,4.008,z=>arch(at(s*8.307,0,5.423+z,Math.PI/2),0,3.119,0,1.992,2.432,.394,.782,stone,low,true))
        b(s*10.546,6.101,5.425,4.998,.519,17.364,slate)
        a.bed(s*5.744,6.149,3.653,14.722)
        row(3,4.746,z=>a.tree(s*5.65,z+6.577,3.721,0x406345))
      })
      steps(-4.521,5.897)
      break
    }
    default:return cathedral(a)
  }
}
