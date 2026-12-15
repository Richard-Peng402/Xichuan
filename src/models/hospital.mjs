import {row,pair} from './craft.mjs'

// Qichuan General. The outpatient court and the emergency apron each have
// their own entrance. The middle walk is level all the way to the lobby.
export function hospital(A,extended,role){
  const {k,C,b,cy,low,wall,at,roofHip,flat,vent,entry,window,arched,bed,bench,shrub,lamp}=A
  const enamel=0x087b7b,signal=0xd75e35,porcelain=0xfff9e8
  function cross(f,x,y,z,size){
    f.box(x,y,z,size,.327*size,.086,porcelain)
    pair(t=>f.box(x,y+t*.331*size,z,.327*size,.336*size,.086,porcelain))
  }
  // Inset enamel roundels, also visible above the canopy at district scale.
  function roundel(f,x,y,size){
    function disk(z,r,c){f.beam([x,y,z-.126],[x,y,z],r*size,c,low?12:28)}
    if(!low){
      disk(.108,1.18,C.eave)
      disk(.178,1.105,C.brass)
      disk(.232,1.043,C.ivory)
    }
    disk(low?.118:.286,1,enamel)
    cross(f,x,y,low?.154:.322,size*1.52)
  }
  function panes(f,x,y,width=2.27,height=1.95){
    if(low){
      const l=x-width/2,r=x+width/2,t=y+height/2,d=y-height/2
      f.quad([l,d,.058],[r,d,.058],[r,t,.058],[l,t,.058],C.blue)
    }else window(f,x,y,width,height,3,C.metal,false)
  }

  // Four floors of wards, with a sheltered transfer door and glazed stair
  // tower on the service side. The two front bays start above the clinics.
  A.shell(0,-6.5,28,9.8,13.76,A.ivory)
  for(let side=0;side<4;side++){
    const f=wall(0,-6.5,28,9.8,side)
    for(let i=side===0?2:0;i<4;i++){
      const y=2.16+i*3.29
      row(side%2?3:9,2.99,x=>{
        if((!side&&Math.abs(x)<5)||(side===2&&!x))return
        panes(f,x,y)
      })
      if(!low&&i<3)f.box(0,y+1.58,.112,f.span+.24,.201,.263,i?C.pale:enamel)
    }
    if(!low)row(side%2?2:8,2.99,x=>{
      if(!side&&Math.abs(x)<4.3)return
      f.box(x,side?6.93:10.48,.065,.268,side?12.9:5.9,.182,C.ivory)
    })
  }
  const stair=at(0,0,-11.98,Math.PI)
  b(0,6.78,-11.49,3.12,13.56,.98,C.pale)
  entry(stair,0,0,2.07,2.74)
  stair.box(0,8.22,.037,2.38,9.22,.163,C.blue)
  if(!low){
    stair.box(0,3.18,.396,3.48,.195,1.21,C.eave)
    row(3,.695,x=>stair.box(x,8.22,.147,.074,9.22,.128,C.brass))
    row(6,1.56,y=>stair.box(0,8.22+y,.162,2.44,.12,.126,C.metal))
  }
  roofHip(0,14.01,-6.5,29.26,11.18,2.36,A.roof,.864)
  pair(t=>{
    const x=t*9.86
    b(x,15.65,-7.88,1.86,2.29,1.57,C.stone)
    b(x,16.82,-7.88,2.08,.255,1.83,C.eave)
    if(!low)pair(s=>{
      b(x,16.33,-7.88+s*.802,1.422,.566,.063,C.frame)
      row(3,.135,h=>b(x,16.33+h,-7.88+s*.85,1.42,.046,.103,C.metal))
    })
  })

  // The admission hall carries a copper lantern over a triple arcade.
  A.shell(0,1.08,8.4,7.6,16.76,C.pale)
  const front=wall(0,1.08,8.4,7.6,0)
  entry(front,0,0,3.64,3.13)
  pair(t=>panes(front,2.93*t,1.92,1.24,2.29))
  row(3,2.287,x=>{
    if(low)panes(front,x,8.02,1.727,4.62)
    else{
      arched(front,x,5.6,1.727,4.83,C.stone)
      front.box(x,7.542,.173,1.81,.196,.147,C.eave)
    }
  })
  roundel(front,0,13.74,1.62)
  for(const side of [1,3]){
    const f=wall(0,1.08,8.4,7.6,side)
    row(2,2.65,x=>panes(f,x-.628,9.54,1.88,3.11))
    roundel(f,-.628,13.74,1.32)
  }
  for(const y of [5.17,11.427,16.18]){
    b(0,y,1.08,8.93,.295,8.096,C.stone)
    if(!low)b(0,y+.186,1.08,9.044,.107,8.221,C.ivory)
  }
  if(!low)pair(t=>{
    front.box(3.785*t,8.258,.126,.435,15.78,.329,C.ivory)
    front.box(3.785*t,8.224,.312,.153,5.63,.054,C.brass)
    row(4,.658,h=>front.box(2.704*t,13.74+h,.074,.61,.21,.183,C.stone))
  })
  roofHip(0,16.997,1.08,9.648,8.859,2.026,A.roof)
  b(0,18.785,1.08,4.025,.386,3.76,C.eave)
  b(0,19.41,1.08,3.386,1.127,3.176,C.blue)
  if(!low)for(let side=0;side<4;side++){
    const f=wall(0,1.08,3.386,3.176,side)
    row(5,(f.span-.083)/4,x=>f.box(x,19.41,.035,.129,1.125,.156,C.ivory))
    f.box(0,19.01,.047,f.span+.245,.149,.251,C.brass)
  }
  roofHip(0,20.061,1.08,4.35,4.085,1.184,C.roof)
  cy(0,21.621,1.08,.047,.199,.913,C.brass,8)

  // A broad, column-free centre bay for wheelchairs and stretchers.
  b(0,3.643,6.829,8.65,.323,4.327,C.ivory)
  b(0,3.91,6.829,8.957,.226,4.526,C.eave)
  b(0,4.087,6.829,8.452,.148,4.049,A.roof)
  pair(t=>{
    b(t*3.395,1.78,8.371,.424,3.56,.424,C.ivory)
    if(low)return
    for(const y of [.271,3.274])b(t*3.395,y,8.371,.68,.51,.68,C.stone)
    b(t*3.395,3.331,6.546,.349,.316,3.848,C.stone)
    row(4,.788,u=>b(t*2.795,4.176,6.973+u,2.362,.055,.067,C.eave))
    b(t*2.52,3.462,7.568,.361,.069,.461,C.glow)
    k.light(t*2.52,3.377,7.568,.08,3.48,1)
  })
  b(0,3.942,9.108,5.74,1.095,.254,C.brass)
  b(0,3.942,9.234,5.584,.956,.078,C.eave)
  if(!low)k.plaque(0,3.942,9.303,5.46,.874,0,'shop','综合医院')

  // Two low wings with screened HVAC and roof gardens. Extra clearance on
  // the west keeps the eaves away from the two trees planted by landscaping.
  pair(t=>{
    const emergency=t>0,x=t*9.245,z=emergency?3.55:2.324,d=z+1.9
    const f=wall(x,z-d/2,10,d,0),side=wall(x,z-d/2,10,d,emergency?1:3)
    A.shell(x,z-d/2,10,d,7.06,C.ivory)
    flat(x,7.12,z-d/2,10,d,C.pale)
    f.box(0,3.48,.129,10.19,.272,.295,emergency?signal:enamel)
    entry(f,0,0,emergency?3.42:2.64,2.93)
    pair(v=>panes(f,3.345*v,1.996,1.917))
    row(3,2.934,u=>panes(f,u,5.363))
    for(const y of [2.041,5.363])row(2,d*.384,u=>panes(side,u-.158*t,y,d*.295))
    if(low)return
    const M=at(x,7.28,z-1.066)
    vent(x,7.264,-.382,2)
    pair(v=>{
      M.box(3.248*v,.201,0,2.027,.376,1.172,C.stone)
      M.box(3.248*v,.456,0,1.851,.278,.959,C.hedge)
    })
    row(3,.199,h=>M.box(0,.453+h,0,3.812,.125,.12,C.metal))
    pair(v=>M.box(1.834*v,.399,0,.118,.838,.146,C.slate))
  })

  // Orange emergency canopy, independent of the green public entrance.
  b(9.32,3.671,5.528,8.485,.384,4.186,signal)
  b(9.32,3.956,5.528,8.647,.193,4.29,C.pale)
  pair(t=>b(9.32+t*3.747,1.81,7.04,.292,3.62,.292,C.stone))
  const bay=at(9.32,0,7.636)
  bay.box(0,3.774,0,1.35,1.226,.194,signal)
  cross(bay,0,3.774,.123,.914)
  b(10.576,.023,9.16,6.965,.046,9.56,C.slate)
  b(0,.025,9.412,5.498,.05,9.092,C.pale)
  bed(-12.569,7.63,4.94,8.896)
  shrub(15.612,6.83,1.474,10.316,false)
  shrub(-6.123,10.94,2.226,3.416,false)
  if(low)return
  row(11,.704,x=>b(9.32+x,4.061,5.664,.058,.058,3.847,C.stone))
  pair(t=>{
    b(9.32+2.829*t,3.476,5.942,.175,.067,2.564,C.glow)
    b(9.32+t*3.747,.353,7.04,.412,.706,.412,signal)
    k.light(9.32+2.829*t,3.392,5.942,.077,3.619,1)
    b(10.576+t*3.23,.052,9.295,.093,.02,9.165,C.paint)
    b(10.91+t*1.573,.052,8.78,.079,.02,6.164,C.yellow)
    b(t*2.462,.063,9.625,.174,.031,8.643,C.bronze)
    shrub(t*3.565,11.456,1.298,2.594)
    lamp(t*3.565,9.592)
    bench(-9.621,7.63+t*2.04,Math.PI/2)
  })
  row(10,.857,z=>b(0,.052,9.637+z,5.427,.013,.042,C.stone))
  row(6,.821,h=>b(8.284,.055,8.595+h,1.129,.021,.107,C.yellow,-.61))
  row(7,.535,u=>b(10.582+u,.054,12.95,.346,.021,1.096,C.paint))
  row(4,1.025,u=>shrub(-12.569+u,11.494,.956,.942))
  pair(t=>shrub(7.764*t,-12.672,10.971,1.06,false))
  ambulance(A,at(10.91,.053,8.844),signal)
}

function ambulance(A,f,signal){
  const {C}=A,B=f.box
  B(0,.574,0,1.977,.304,5.244,C.iron)
  B(0,1.617,-.871,2.092,2.081,3.49,C.pale)
  B(0,1.052,1.524,1.964,.933,2.047,C.pale)
  B(0,1.873,1.301,1.891,.796,1.356,C.blue)
  B(0,1.853,1.996,1.865,.868,.163,C.blue,0,-.364)
  B(0,2.334,1.261,2.042,.166,1.602,C.ivory)
  B(0,2.484,1.608,1.427,.155,.266,C.frame)
  B(0,1.025,2.561,1.026,.385,.069,C.iron)
  row(3,.104,y=>B(0,1.025+y,2.606,.92,.027,.038,C.metal))
  B(0,1.126,-.05,2.133,.238,5.184,signal)
  B(0,.816,-.879,2.138,.106,3.439,C.teal)
  B(0,.561,2.631,.413,.138,.038,C.blue)
  B(0,1.535,2.354,.614,.044,.281,C.teal)
  pair(t=>{
    B(.481*t,2.581,1.608,.461,.159,.267,t>0?0x367cc0:signal)
    B(.741*t,1.196,2.566,.33,.201,.102,C.glow)
    B(.965*t,1.896,1.043,.076,.793,.139,C.ivory)
    B(.45*t,1.623,2.187,.602,.042,.043,C.frame,0,0,.083)
    B(1.045*t,1.347,1.164,.042,.054,.245,C.frame)
    B(1.109*t,1.765,1.835,.296,.252,.118,C.iron)
    B(.47*t,1.975,-2.636,.757,.575,.056,C.blue)
    B(.914*t,.819,-2.636,.154,.36,.103,signal)
    for(const z of [-1.751,1.738]){
      f.beam([.815*t,.416,z],[1.123*t,.416,z],.415,C.iron,12)
      f.beam([1.119*t,.416,z],[1.143*t,.416,z],.247,C.metal,12)
    }
    B(1.059*t,1.968,-.95,.052,1.028,1.028,C.teal)
    B(1.095*t,1.968,-.95,.041,.809,.254,C.pale)
    pair(s=>B(1.095*t,1.968,-.95+.266*s,.041,.254,.278,C.pale))
    B(0,2.764,-.689+.284*t,.292,.047,.276,C.pale)
  })
  B(0,1.59,-2.648,.045,1.951,.044,C.frame)
  B(0,2.687,-.689,1.046,.146,1.046,C.teal)
  B(0,2.764,-.689,.846,.047,.292,C.pale)
}
