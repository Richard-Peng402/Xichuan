import {atelier,pair,row} from './craft.mjs'
import {basinEquipment} from './pumps.mjs'

// Stake out the actual planting beds and build the fountain in place.
export function gardenWorks(k,low,phase){
  const {b,beam,C,round,ring,shrub,bench}=atelier(k,0,low)
  if(phase>0){
    b(0,.132,0,3.72,.095,27.58,C.ground)
    b(0,.143,1.23,31.327,.098,2.84,C.ground)
    round(0,.222,1.233,6.914,.145,C.stone,low?16:40)
  }
  round(0,.284,1.226,3.567,.172,C.grey,low?14:36)
  round(0,.165,1.226,3.671,.186,C.slate,low?14:36)
  if(phase>=2){
    round(0,.369,1.226,3.211,.093,phase===3?C.blue:C.base,low?14:36)
    ring(0,.535,1.226,3.394,.176,C.ivory,low?14:36)
    round(0,.647,1.226,.755,.51,C.stone,16)
  }
  round(0,.883,1.226,.146,1.053,C.teal,10)
  pair(t=>{
    for(const z of [-5.974,7.727]){
      const x=t*9.417
      if(phase>=2&&(z<0||phase===3)){
        b(x,.104,z,11,.043,9.371,C.grass)
        if(phase===3){
          shrub(x,z+(z>0?3.063:-3.235),7.766,1.31)
          bench(x,z*.647,z>0?Math.PI:0)
        }
      }else{
        b(x,.092,z,9.533,.039,7.48,0x947453)
        for(const v of [-1,1]){
          pair(j=>{
            b(x+v*4.807,.393,z+j*3.922,.094,.691,.097,C.wood)
            b(x+v*4.807,.714,z+j*3.922,.111,.172,.107,0xda7232)
          })
          if(!low)beam([x-4.807,.637,z+v*3.922],[x+4.807,.637,z+v*3.922],.03,C.paint,4)
        }
      }
    }
    if(phase>=2){
      const x=t*9.29,z=-5.946
      pair(v=>{
        pair(j=>b(x+j*2.538,1.842,z+v*1.634,.21,3.436,.208,C.wood))
        b(x,3.52,z+v*1.634,6.51,.286,.265,C.wood)
        if(phase===2)beam([x-2.538,.3,z+v*1.634],[x+2.538,3.318,z+v*1.634],.085,C.copper,4)
      })
      if(phase===3)row(10,.686,u=>b(x+u,3.743,z,.157,.239,4.462,C.copper))
    }else if(!low){
      row(7,.326,(u,i)=>b(t*9.29+u,.238,-5.946,.238,.313,5.98,i%2?C.copper:C.wood))
    }
  })
}
export function pumpWorks(k,low,phase){
  const A=atelier(k,0,low),{b,beam,C}=A
  const x=9.483,z=-3.421
  b(x,.194,z,16.62,.296,14.796,C.grey)
  if(!phase){
    b(-9.715,.141,-2.412,16.97,.14,14.856,C.slate)
    for(const u of [-1,0,1]){
      b(-9.715+8.25*u,.41,-2.412,.262,.503,14.856,C.wood)
      b(-9.715,.4,-2.412+u*7.134,16.973,.478,.243,C.copper)
    }
    return
  }
  basinEquipment(A,false,phase)
  const h=[0,2.91,6.83,6.83][phase]
  pair(t=>{
    const Z=z+t*7.163,X=x+t*8.112
    row(5,4.056,u=>b(x+u,.305+h/2,Z,.36,h,.364,C.stone))
    row(3,3.581,u=>b(X,.305+h/2,z+u,.351,h,.368,C.stone))
    b(x,.304+h,Z,16.624,.302,.372,C.grey)
    b(X,.313+h,z,.375,.311,14.731,C.grey)
    if(phase>1){
      b(x+4.822*t,phase===2?1.425:2.642,Z,6.071,phase===2?2.223:4.619,.241,C.brick)
      b(X,phase===2?1.42:3.265,z,.252,phase===2?2.236:5.958,14.301,C.brick)
      if(!low)row(4,1.19,u=>b(X-.362*t,3.135+u,z,.17,.078,14.317,C.brass))
    }
  })
  if(phase>=2){
    row(5,4.056,u=>{
      const peak=[x+u,9.819,z]
      pair(t=>beam([x+u,7.131,z+t*7.162],peak,.145,C.pine,6))
      b(x+u,7.144,z,.183,.246,14.549,C.frame)
      if(!low)row(5,2.04,v=>beam([x+u,7.16,v+z],[x+u,9.794-Math.abs(v)*.361,v+z],.079,C.iron,5))
    })
    b(x,9.784,z,16.649,.183,.239,C.pine)
    if(phase===3)pair(t=>b(x,8.395,z+3.783*t,17.95,.153,8.266,C.roof,0,t*.36))
    if(!low)row(6,.637,u=>b(11.921+u,.492,8.09,.604,.81,3.716,C.brick))
  }
}
