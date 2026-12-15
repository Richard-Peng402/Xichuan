// Small electric train sets. Dimensions are shared with the platform
// clearances in railway.mjs. Longitudinal axis is +Z, origin on the railhead.
import {palette as C,pair,row,transform} from './craft.mjs'

const oxide=0xb44931,green=0x166960
function underframe(g,z,len){
  const B=g.box
  B(0,.856,z,2.762,.284,len,C.slate)
  B(0,.565,z,1.871,.37,.44*len,C.iron)
  pair(t=>{
    const d=z+t*len*.321
    B(0,.569,d,2.027,.358,2.418,C.navy)
    pair(v=>{
      B(v*1.036,.576,d,.143,.264,2.192,C.base)
      pair(sign=>{
        const u=d+.707*sign
        g.beam([v*.569,.37,u],[v*.886,.37,u],.37,0x263239,10)
        g.beam([v*.889,.37,u],[v*.988,.37,u],.162,C.metal,8)
      })
    })
  })
}
function pickup(g,z,h){
  const b=g.box,k=g.beam
  b(0,h+.11,z,1.503,.22,1.87,C.metal)
  pair(t=>{
    const x=t*.394
    k([x,h+.22,z+.47],[x,h+.914,z-.741],.054,C.iron,6)
    k([x,h+.914,z-.741],[x,5.424,z+.434],.047,C.iron,6)
    b(x,h+.29,z+.47,.287,.163,.266,C.copper)
  })
  b(0,5.465,z+.439,1.646,.078,.196,C.navy)
}
function cab(g,z,paint,freight){
  const b=g.box
  b(0,1.45,z,2.663,.88,.366,paint)
  b(0,2.71,z-.073,2.64,1.599,.319,C.navy,0,-.116)
  b(0,2.819,z+.025,2.451,.88,.227,C.blue,0,-.116)
  b(0,2.786,z+.139,.085,1.171,.085,C.navy,0,-.116)
  b(0,1.829,z+.194,2.658,.111,.075,freight?C.yellow:C.ivory)
  b(0,3.352,z+.112,1.202,.173,.078,0x1a292b)
  g.shine(0xfdb445,()=>b(0,3.353,z+.155,.781,.053,.03,C.glow))
  b(0,.759,z+.223,.47,.206,.45,C.iron)
  pair(t=>{
    b(t*.944,1.427,z+.221,.506,.225,.063,C.ivory)
    g.shine(0xffefc9,()=>b(t*.944,1.429,z+.264,.388,.136,.035,t>0?C.glow:0xffefd1))
    b(t*1.263,2.778,z+.024,.095,1.341,.128,paint,0,-.116)
  })
}
function coach(g){
  const b=g.box,len=15.68
  underframe(g,0,len)
  b(0,1.459,0,2.814,1.082,len,green)
  b(0,2.052,0,2.818,.19,len,C.brass)
  b(0,2.81,0,2.789,1.387,len,C.pale)
  b(0,3.61,-.074,2.733,.242,len-.148,green)
  b(0,3.79,-.102,2.331,.184,len-.226,C.cream)
  row(2,7.91,z=>{
    b(0,4.026,z,1.933,.289,2.576,C.metal)
    row(5,.332,a=>b(0,4.179,z+a,1.587,.04,.096,C.frame))
  })
  pair(t=>{
    const x=t*1.403
    b(x,2.823,.016,.059,1.051,len-.286,C.navy)
    row(6,1.431,(z,i)=>g.shine(i%3===0?0x65512e:0x513214,()=>b(t*1.449,2.824,z,.051,.944,1.259,C.blue)))
    pair(v=>{
      const z=5.445*v
      b(t*1.439,2.236,z,.063,2.507,1.56,0xe4d3a9)
      pair(w=>{
        g.shine(0x301f0c,()=>b(t*1.482,2.818,z+w*.363,.067,.981,.527,C.navy))
        b(t*1.486,1.653,z+w*.473,.069,.091,.253,C.bronze)
      })
      b(t*1.481,2.232,z,.073,2.488,.048,C.iron)
      b(t*1.451,2.842,6.996*v,.055,.828,1.16,C.blue)
    })
    b(t*1.422,1.227,0,.057,.083,9.141,C.pale)
  })
  cab(g,len/2+.064,green,false)
}
function freight(g,count){
  const b=g.box,z=11.027,len=10.017
  underframe(g,z,len)
  b(0,2.211,z,2.812,2.544,len,oxide)
  b(0,1.459,z,2.835,.351,len,C.yellow)
  b(0,3.567,z-.037,2.772,.267,len-.078,C.cream)
  b(0,3.767,z-.419,2.255,.222,5.587,C.grey)
  row(4,.382,u=>b(0,3.913,z-.791+u,1.727,.127,.189,C.frame))
  pair(t=>{
    b(t*1.418,2.843,z,.051,1.109,len-.09,C.navy)
    row(10,.463,u=>b(t*1.47,2.837,z+u,.061,1.009,.064,C.base))
    b(t*1.456,2.801,z+4.193,.056,.944,1.318,C.blue)
    b(t*1.478,2.194,z+2.984,.086,2.316,.815,C.copper)
    b(t*1.534,2.842,z+2.987,.027,.796,.551,C.navy)
  })
  pickup(g,z-3.464,3.75)
  cab(g,z+len/2+.081,oxide,true)
  b(0,.814,-4.73,.502,.163,22.714,C.iron)
  for(let i=0;i<3;i++){
    const w=2.273-i*7.287,tone=[C.blue,0xcc753e,0x367569][i]
    underframe(g,w,6.907)
    b(0,1.014,w,2.853,.204,6.989,C.rust)
    if(i>=count)continue
    b(0,2.376,w,2.49,2.516,6.073,tone)
    pair(t=>{
      const x=1.25*t
      row(13,.427,d=>b(x,2.378,w+d,.072,2.41,.11,tone))
      b(x,2.93,w-1.577,.155,.482,1.115,C.ivory)
      b(x,2.917,w-1.577,.182,.23,.88,C.brass)
      b(t*.802,2.322,w-3.069,.074,2.16,.058,C.metal)
      for(const end of [1,-1])b(x,2.382,w+3.001*end,.136,2.577,.155,C.metal)
    })
  }
}
export function rollingStock(k,kind,count=0){
  if(kind==='railCargo')return freight(k,count||3)
  pair(d=>coach(transform(k,0,0,8.102*d,d>0?0:Math.PI)))
  k.box(0,2.076,0,2.45,2.495,.628,C.iron)
  pickup(k,1.825,3.901)
}
