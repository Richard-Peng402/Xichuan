// Qichuan firehouse, metres. Front apron and walk line up with the two
// independent access points in sim/land. All glazing uses the civic palette.
import {pair,row} from './craft.mjs'

const brick=0xac543b,red=0xbe3629,oxblood=0x862f25,scarlet=0xda3d26,patina=0x37736d
const drive=6.577,left=drive-2.405,right=drive+2.405

function quarters(A){
  const {C,b,low,wall,shell,roofHip,entry,window,arched,stairs,canopy,beam}=A
  const x=-5.25,z=-3.44,w=8.38,d=13.12
  shell(x,z,w,d,8.35,brick,.5)
  roofHip(x,8.48,z,w+.84,d+.82,2.42,patina,.52)
  for(const side of [0,2,3]){
    const f=wall(x,z,w,d,side)
    const count=side===3?5:3,pitch=side===3?2.47:2.67
    row(count,pitch,(u,i)=>{
      if(side||i!==1)arched(f,u,.98,1.61,2.69,C.cream)
      window(f,u,6.08,1.61,2.18,3,C.ivory)
    })
    f.box(0,4.19,.073,f.span,.25,.22,C.cream)
    if(low)continue
    f.box(0,4.38,.096,f.span,.096,.28,C.ivory)
    row(count+1,pitch,u=>{
      f.box(u,4.22,.064,.28,7.11,.137,0xc26b48)
      for(const y of [.86,4.04,4.53,7.6])f.box(u,y,.123,.4,.19,.23,C.cream)
    })
    row(count*4,pitch/4,u=>f.box(u,7.85,.155,.19,.21,.26,C.ivory))
  }
  const front=wall(x,z,w,d,0)
  entry(front,0,.5,2.23,2.88)
  stairs(x,3.18,3.58,.5)
  canopy(x,3.63,4.02,3.44,1.83,C.eave)
  if(low)return
  pair(t=>{
    const u=x+t*1.63
    beam([u,2.49,3.2],[u,3.56,4.65],.064,C.bronze,6)
    b(u,3.51,4.03,.104,.17,1.71,C.frame)
    b(u,.78,3.19,.14,1.5,.14,C.iron)
    beam([u,1.48,3.19],[u,1.1,4.29],.05,C.bronze,6)
    b(u,.615,4.29,.074,1,.074,C.iron)
  })
  // Brick chimney pair with terracotta pots, above the rear slope.
  for(const u of [-7.61,-3.12]){
    b(u,9.61,-6.95,.84,2.78,1.16,brick)
    b(u,10.95,-6.95,.99,.22,1.31,C.stone)
    pair(t=>{
      A.round(u,11.25,-6.95+t*.286,.192,.4,C.clay,10)
      A.round(u,11.47,-6.95+t*.286,.22,.1,C.rust,10)
      A.round(u,11.53,-6.95+t*.286,.141,.025,C.frame,10)
    })
  }
}

// Faceted enamel flame and gold bezel. Both are geometry, including in GLB.
function crest(A,x,y,z){
  const {beam,C,T}=A
  const sides=A.low?8:28
  beam([x,y,z],[x,y,z+.17],1.037,C.brass,sides)
  beam([x,y,z+.15],[x,y,z+.214],.927,oxblood,sides)
  const flame=[[-.01,-.7],[.36,-.61],[.59,-.28],[.56,.05],[.35,.39],[.29,.09],
    [.13,.53],[-.2,.81],[-.12,.42],[-.32,.09],[-.42,.34],[-.59,-.1],[-.49,-.47],[-.29,-.63]]
  const p=([u,v],s)=>[x+s*u,y+s*v-.25*(1-s),z+.22+.015*(1-s)]
  for(const s of [1,.55])flame.forEach((v,i)=>{
    T(p([0,-.32],s),p(v,s),p(flame[(i+1)%flame.length],s),s===1?C.ivory:C.yellow)
  })
}

function dryingTower(A){
  const {C,b,at,wall,low,roofHip,cy,round}=A
  const x=0,z=2.64,w=3.07,d=3.83
  b(x,6.99,z,w,13.98,d,C.cream)
  b(x,.345,z,w+.2,.69,d+.23,C.base)
  for(const y of [4.19,8.29,12.79,13.07,14.92])b(x,y,z,w+.47,.21,d+.46,C.ivory)
  b(x,14,z,w+.08,1.69,d+.08,C.navy)
  roofHip(x,15.21,z,4.03,4.8,2.4,patina,.51)
  cy(x,18,z,.043,.105,1.15,C.brass,8)
  round(x,17.79,z,.16,.16,C.brass,8)
  for(const side of [0,1,2,3]){
    const f=wall(x,z,w,d,side)
    f.box(0,14,.1,f.span-.32,1.48,.2,C.eave)
    row(4,(f.span-.46)/3,u=>f.box(u,14,.18,.16,1.71,.2,C.ivory))
    if(!low){
      row(6,.2,y=>f.box(0,y+14,.164,f.span-.36,.066,.16,patina,0,-.24))
      pair(t=>f.box(t*(f.span*.5-.22),6.7,.044,.28,11.98,.137,C.ivory))
    }
    if(side===0){
      f.box(0,6.2,.072,2.18,11.91,.165,brick)
      f.box(0,6.03,.182,1.52,3.31,.089,C.eave)
      f.box(0,1.722,.19,1.67,3.433,.096,C.navy)
      crest(A,x,10.5,z+d/2+.14)
      if(!low){
        row(2,1.22,y=>row(3,.41,u=>f.box(u,6.03+y,.239,.32,1.055,.068,C.glass)))
        row(7,.203,y=>f.box(0,2.42+y,.25,1.45,.11,.12,C.eave))
        f.box(-.53,1.22,.32,.25,.055,.107,C.brass)
        f.box(0,.107,.262,1.64,.194,.061,C.bronze)
      }
    }else{
      const y=10.55
      row(3,.67,u=>{
        f.box(u,y,.05,.492,3.23,.144,brick)
        f.box(u,y,.144,.314,2.95,.09,C.navy)
        if(!low)row(3,.69,v=>f.box(u,y+v,.207,.339,.061,.067,C.brass))
      })
    }
  }
  // The service stair links the rear quarters to the hose tower.
  b(0,3.85,-4.44,2.74,7.7,10.2,brick)
  b(0,7.78,-4.44,2.86,.16,10.32,C.slate)
  if(!low){
    const f=at(0,0,-9.54,Math.PI)
    A.entry(f,0,0,1.49,2.55)
    A.window(f,0,5.94,1.55,1.77,2)
    const clerestory=at(1.37,0,-4.49,Math.PI/2)
    row(3,2.4,u=>A.window(clerestory,u,6.928,1.56,.92,3,C.ivory,false))
  }
}

function engine(A,x){
  const {C,at,low}=A
  const {box:b,beam}=at(x,.085,6.83)
  const tire=0x252f34
  b(0,.682,-3.63,2.17,.44,7.33,tire)
  b(0,1.846,-5.04,2.43,1.991,4.81,red)
  b(0,1.39,-1.24,2.465,1.44,2.548,scarlet)
  b(0,2.39,-1.25,2.425,1.073,2.45,C.navy)
  b(0,2.94,-1.247,2.49,.198,2.54,C.ivory)
  b(0,3.145,-.57,1.74,.221,.34,red)
  b(0,.693,.124,2.476,.322,.29,C.ivory)
  pair(t=>b(1.22*t,2,-4.99,.051,1.43,4.39,C.metal))
  if(low){
    for(const z of [-1.48,-5.21,-6.44])beam([-1.23,.512,z],[1.23,.512,z],.51,tire,8)
    b(0,1.149,.077,1.36,.566,.146,tire)
    b(0,1.656,.059,2.464,.178,.102,C.ivory)
    b(0,2.905,-4.96,2.38,.145,4.89,C.slate)
    return
  }
  // Tandem rear axle, hubs, wheel arches and cab access steps.
  for(const z of [-1.48,-5.21,-6.44])pair(t=>{
    const wheel=(a,r,c)=>beam([t*(a-.115),.512,z],[t*a,.512,z],r,c,12)
    beam([t*.86,.512,z],[t*1.24,.512,z],.51,tire,16)
    wheel(1.267,.284,C.metal)
    wheel(1.289,.156,C.slate)
    b(t*1.142,1.085,z,.312,.123,1.26,C.ivory)
  })
  pair(t=>{
    const px=t*1.238
    row(3,1.515,u=>b(px,2,u-5,.102,1.61,.096,red))
    row(8,.155,y=>b(px,2+y,-4.99,.053,.034,4.354,C.grey))
    b(px,1.202,-5,.064,.129,4.64,C.yellow)
    b(px,.587,-.401,.192,.098,.864,C.slate)
    b(px,1.46,-1.238,.045,.17,2.447,C.ivory)
    b(px,2.37,-1.264,.058,.969,.141,scarlet)
    for(const z of [-2.407,-.1])b(t*1.185,2.385,z,.12,.966,.146,scarlet)
    b(px,1.727,-.991,.075,.066,.28,C.frame)
    b(t*1.328,2.458,-.316,.398,.076,.077,C.iron)
    b(t*1.49,2.344,-.327,.163,.406,.147,C.frame)
    b(t*.96,1.063,.078,.362,.228,.112,C.glow)
    b(t*.97,1.307,.074,.36,.104,.106,C.yellow)
    b(t*.69,3.161,-.56,.39,.21,.363,t>0?0x39799f:scarlet)
    beam([t*.11,1.973,.032],[t*.995,2.17,.032],.025,C.frame,4)
    b(t*.74,3.034,-4.984,.08,.144,4.64,C.metal)
  })
  b(0,2.431,.007,.078,.996,.075,C.frame)
  b(0,1.657,.059,2.464,.178,.102,C.ivory)
  b(0,1.14,.073,1.285,.579,.139,tire)
  row(4,.12,y=>b(0,y+1.139,.16,1.224,.049,.044,C.metal))
  b(0,.69,.274,.51,.176,.037,0x27527c)
  b(0,3.152,-.562,.856,.163,.364,C.ivory)
  row(13,.34,z=>b(0,3.035,z-4.986,1.443,.061,.056,C.metal))
  b(0,2.905,-4.96,2.38,.145,4.89,C.slate)
}

function apparatusHall(A,extended){
  const {C,b,low,wall,vent,flat,round,window}=A
  const x=drive,z=-3.9,w=10.74,d=12.42
  // Keep both stalls hollow. A raised shutter above the parked appliance
  // gives the open bay a real reveal from oblique viewing angles.
  pair(t=>b(x+t*5.19,2.94,z,.36,5.88,d,brick))
  b(x,2.939,-9.91,10.18,5.878,.4,brick)
  b(x,2.204,1.969,.67,4.408,.681,brick)
  b(x,5.134,2.011,w,1.488,.614,brick)
  b(x,5.642,z,10.071,.365,11.5,C.slate)
  flat(x,5.917,z,w,d,C.cream)
  if(low)b(x,6.117,z,w-.24,.16,d-.24,C.slate)
  b(x,.04,-3.795,10.11,.08,12.39,C.slate)
  pair(t=>b(x+t*4.84,2.2,2.07,.584,4.4,.52,brick))
  for(const u of [left,right]){
    b(u,4.484,2.414,4.482,.26,.373,C.ivory)
    pair(t=>b(u+t*2.145,2.209,2.329,.184,4.416,.239,C.cream))
    const h=u===left?4.31:.556
    b(u,4.398-h/2,2.122,4.126,h,.186,red)
    b(u,4.43-h,2.139,4.121,.125,.23,C.frame)
    if(u===left)row(4,.915,v=>b(u+v,2.713,2.249,.79,.578,.102,C.navy))
    A.k.light?.(u,4.98,2.56,.09,4.7,1,0,1.48)
    if(low)continue
    row(u===left?16:2,.26,(v,i)=>{
      if(u===left&&i>=9&&i<=10)return
      b(u,4.398-h/2+v,2.226,4.112,.038,.037,oxblood)
    })
    if(u===left)row(4,.915,v=>b(u+v,2.713,2.314,.654,.415,.05,C.glass))
    b(u,4.989,2.388,1.84,.279,.229,C.frame)
    b(u,4.993,2.522,1.614,.158,.068,C.glow)
    row(3,2.604,v=>b(u,5.398,v-3.619,2.91,.145,.262,C.glow))
  }
  for(const u of [x-4.818,x,x+4.818]){
    b(u,.42,2.38,.507,.84,.333,C.grey)
    b(u,5.076,2.38,.436,.491,.296,C.ivory)
    round(u,.573,3.07,.109,1.09,C.yellow,8)
    if(!low){
      for(const y of [.56,.89])round(u,y,3.07,.114,.131,C.frame,8)
      b(u,5.088,2.551,.226,.241,.087,C.brass)
    }
  }
  for(const side of [1,2]){
    const f=wall(x,z,w,d,side)
    f.box(0,.31,.031,f.span,.62,.171,C.base)
    f.box(0,4.49,.072,f.span,.166,.233,C.cream)
    const count=side===1?5:4
    row(count,2.248,(u,i)=>{
      if(!i&&side===2)A.entry(f,u,0,1.51,2.394)
      else window(f,u,3.033,1.487,2.159,3,C.cream)
      if(!low)f.box(u,4.997,.082,1.24,.3,.175,oxblood)
    })
    if(!low)pair(t=>f.box(t*(f.span/2-.42),2.992,.089,.395,5.68,.191,C.cream))
  }
  // Raised roof lights and duct runs servicing the truck hall.
  pair(t=>{
    const u=x+t*2.324
    b(u,6.347,-2.34,1.982,.557,5.421,C.cream)
    b(u,6.624,-2.34,1.77,.119,5.208,C.blue)
    if(low)return
    row(7,.821,v=>b(u,6.714,-2.34+v,1.932,.114,.092,C.metal))
    pair(q=>b(u+.881*q,6.713,-2.34,.09,.124,5.247,C.metal))
  })
  vent(4.053,6.083,-7.585,2)
  if(extended)vent(9.092,6.083,-7.585,2)
  if(!low){
    b(6.472,6.394,-7.578,2.591,.416,.688,C.grey)
    b(7.748,6.284,-7.583,.473,.529,.694,C.metal)
    b(10.127,2.07,-9.535,2.712,3.9,.481,C.iron)
    row(5,.48,u=>b(10.129+u,2.08,-9.245,.391,3.704,.111,red))
    for(const y of [1.14,1.98,2.921])b(10.11,y,-9.118,2.639,.091,.183,C.metal)
    b(6.578,2.34,-3.94,.194,4.68,11.574,C.frame)
    row(4,2.67,v=>b(6.587,4.365,-3.813+v,9.98,.232,.149,C.metal))
  }
  engine(A,right)
}

function forecourt(A,k){
  const {C,b,T,low,bed,shrub,lamp,bench}=A
  b(drive,.043,7.141,9.391,.086,9.7,0x697377)
  pair(t=>b(drive+t*4.52,.093,7.657,.098,.018,8.411,C.paint))
  b(drive,.093,9.915,.098,.018,3.893,C.paint)
  for(const u of [left,right]){
    b(u,.093,8.774,.193,.019,1.259,C.paint)
    T([u-.542,.107,9.327],[u,.107,10.408],[u+.542,.107,9.327],C.paint)
  }
  bed(-11.507,3.363,3.262,13.656)
  bed(12.562,7.59,1.715,8.042)
  shrub(-8.156,6.107,2.427,1.181)
  shrub(-.83,9.228,3.66,1.337)
  lamp(-2.44,10.5)
  lamp(12.51,4.079)
  b(-8.264,.706,10.117,2.969,1.412,.428,brick)
  b(-8.264,1.421,10.117,3.112,.122,.551,C.ivory)
  b(-8.264,.769,10.345,2.728,.841,.099,oxblood)
  if(low)return
  k.plaque(-8.264,.769,10.426,2.471,.674,0,'shop','消防站')
  bench(-8.13,7.151)
  row(5,1.171,u=>b(-5.02,.025,8.206+u,2.368,.05,1.127,C.cream))
  row(3,1.62,v=>shrub(12.55,7.248+v,1.208,1.46,false))
  b(drive,.097,11.37,9.183,.021,.369,C.iron)
  row(54,.169,u=>b(drive+u,.11,11.37,.072,.016,.364,C.grey))
  pair(t=>b(drive+t*.344,.097,5.597,.085,.018,4.693,C.yellow))
  row(8,.504,z=>b(drive,.105,5.571+z,.858,.018,.101,C.yellow,Math.PI*.2))
  // Street hydrant in the paved strip, clear of turning engines.
  const x=.201,z=10.972
  A.round(x,.14,z,.328,.28,C.base,10)
  A.round(x,.614,z,.188,.822,red,12)
  A.round(x,.976,z,.23,.127,C.ivory,12)
  A.cy(x,1.106,z,.094,.212,.21,red,12)
  A.beam([x-.347,.742,z],[x+.347,.742,z],.106,C.brass,10)
  A.beam([x,.651,z],[x,.651,z+.273],.138,oxblood,12)
}

export function fireStation(A,extended,role,k){
  quarters(A)
  dryingTower(A)
  apparatusHall(A,extended)
  forecourt(A,k)
}
