// Riverside light works, metres, +Z to the street. The complete parcel is one local mesh.
// Pedestrian route -8.5 / 29 to -8.5 / 12.5. Truck approach 23.5 / 29 to dock 03.
export function factory(k) {
  const b=(...a)=>k.box(...a), pipe=(a,z,r,c,n=6)=>k.beam(a,z,r,c,n)
  const cyl=(x,y,z,r,h,c,n=12)=>k.cyl(x,y,z,r,r,h,c,n)
  const row=(n,fn)=>{for(let i=0;i<n;i++)fn(i)}
  const both=f=>{f(-1);f(1)}
  const cream=0xebe2cd, lintel=0xcec7b5, stone=0x9c988b, steel=0x45535a
  const dark=0x293d42, zinc=0x9eaba9, bone=0xeee7d4, warm=0xffdfa2
  const teal=0x267973, petrol=0x1c5353, amber=0xe29a37, red=0xa3553c, copper=0xba6746
  const glass=[0x41616d,0x486877,0x547681,0x59727c,0x65818b]
  const line=(x,y,z,X,Y,t,d,c)=>b((x+X)/2,(y+Y)/2,z,Math.hypot(X-x,Y-y)+.25*t,t,d,c,0,0,Math.atan2(Y-y,X-x))
  // Top-facing paint and expansion joints use single quads, not thin solid boxes.
  function stripe(x,z,w,d,c,y=.205,r=0) {
    const p=(u,v)=>[x+u*w*Math.cos(r)+v*d*Math.sin(r),y,z-u*w*Math.sin(r)+v*d*Math.cos(r)]
    k.quad(p(-.5,.5),p(.5,.5),p(.5,-.5),p(-.5,-.5),c)
  }
  b(0,.097,0,75,.194,58,0xa9a799)
  stripe(21.51,16.5,17.02,25,0x838987,.196)
  stripe(10,12,6,16,0x838987,.196)
  stripe(-8.5,20.5,3.6,17,0xd3cbb8,.197)
  both(s=>stripe(-8.5+s*1.797,20.5,.122,17,0x748781))
  row(15,i=>stripe(-8.5,12.54+i*1.12,3.57,.022,stone,.201))
  row(13,i=>stripe(-33.7+i*5.56,16.3,.025,23.76,0x838481,.198))
  row(5,i=>stripe(0,6.6+i*4.85,73.3,.028,0x81837f,.198))
  for(const [x,z,w,d] of [[-24,23.5,24.6,6.4],[2,23.5,13.46,6.4],[33.5,18,5.62,18.7]]) {
    b(x,.245,z,w,.117,d,cream)
    b(x,.287,z,w-.34,.056,d-.34,0x839659)
    // Low clipped edge along street, with clear view of loading traffic.
    if(d<8)row(Math.floor(w/1.21)-1,i=>b(x-w/2+1.14+i*1.211,.485,z+2.394,1.186,.459+i%3*.041,.724,
      [0x517949,0x567e4b,0x557a45][i%3]))
  }
  // Three separate zones for received goods, employees and the utility yard.
  for(const x of [11.5,17.5,23.5]){
    both(s=>stripe(x+s*2.026,11.4,.116,12.54,cream))
    stripe(x,17.62,4.13,.11,cream)
    both(s=>stripe(x+s*.6,6.387,1.5,.142,amber,.211,s*-.51))
  }
  for(const x of [14.5,20.5,26.46]){
    row(14,i=>stripe(x,5.51+i*.874,1.71,.13,amber,.206,-.42))
  }
  row(4,i=>stripe(23.5,19.29+i*2.43,.112,1.244,cream))
  stripe(21.228,26.417,3.576,.211,cream)
  row(5,i=>stripe(8.718,12.725+i*.652,2.727,.339,bone))
  // Front fence with low masonry coping. A 3.6 m pedestrian opening and 9 m freight gate.
  function fence(a,x){
    const w=x-a, m=(a+x)/2
    b(m,.365,27.895,w,.34,.271,lintel)
    for(const y of [.641,1.422]) b(m,y,27.895,w,.066,.076,steel)
    const count=Math.ceil(w/2.69)
    row(count+1,i=>b(a+i*w/count,.978,27.895,.095,1.57,.103,steel))
    row(count,i=>b(a+(i+.5)*w/count,1.02,27.895,.046,.81,.048,steel))
  }
  fence(-37.15,-10.578); fence(-6.422,18.64); fence(28.36,37.15)
  for(const x of [-10.578,-6.422,18.64,28.36]){
    b(x,1.11,27.89,.47,1.841,.66,cream)
    b(x,2.064,27.89,.544,.158,.732,petrol)
    b(x,1.571,28.24,.25,.126,.079,warm)
  }
  // Main shed. Six genuine sawtooth ridges with translucent-looking east-facing bands.
  const bottom=.194, ridge=13.19, eaves=9.57, upper=8.22, pitch=9.5
  b(3.5,(bottom+eaves)/2,-10,57,eaves-bottom,28,red)
  b(3.5,.662,-10,57.27,.936,28.24,0x7d7569)
  for(const [y,t,c] of [[6.222,.244,lintel],[9.388,.254,cream]]){
    b(3.5,y,-10,57.444,t,28.46,c)
  }
  function roofPanel(x,y,X,Y,z,d,thick,c) {
    b((x+X)/2,(y+Y)/2,z,Math.hypot(X-x,Y-y),thick,d,c,0,0,Math.atan2(Y-y,X-x))
  }
  row(6,i=>{
    const x=-25+i*pitch, top=x+upper, end=x+pitch
    roofPanel(x,eaves,top,ridge,-10,28.91,.19,[0x74898a,0x7c8b88,0x7f918d][i%3])
    roofPanel(top,ridge,end,eaves,-10,28.73,.16,0x52808b)
    b(top,ridge+.063,-10,.34,.202,28.982,petrol)
    b(x,eaves+.096,-10,.259,.193,28.981,steel)
    // Raised standing seams on the opaque side and stout mullions on the glass.
    row(18,j=>roofPanel(x,eaves+.116,top,ridge+.116,-23.616+1.602*j,.042,.06,0x9cafab))
    row(12,j=>roofPanel(top,ridge+.092,end+.093,eaves,-24.169+j*2.568,.149,.235,zinc))
    b((top+end)/2+.091,(ridge+eaves)/2,-10,.115,.144,28.583,cream)
    both(s=>{
      const z=-10+s*14.02
      const A=[x,eaves-.068,z], B=[end,eaves-.068,z], C=[top,ridge,z]
      k.tri(...(s===1?[A,B,C]:[B,A,C]),i%3===2?copper:0xa9583c)
      line(x,eaves,z+s*.367,top,ridge,.269,.253,cream)
      line(top,ridge,z+s*.367,end,eaves,.238,.262,cream)
      // Individual attic vents.
      const u=top-1.96
      b(u,10.766,z+s*.055,2.218,1.237,.18,0x364b4e)
      row(5,j=>b(u,10.31+j*.222,z+s*.182,2.221,.083,.172,zinc,0,.22*s))
      b(u,11.469,z+s*.183,2.449,.13,.416,cream)
      // High ribbon windows kept visible above the annexes.
      b(x+4.75,7.734,z+s*.071,8.562,2.216,.145,dark)
      row(6,j=>b(x+1.265+j*1.397,7.732,z+s*.145,1.286,1.998,.068,glass[(j*i+j+2)%5]))
      b(x+4.75,7.978,z+s*.223,8.421,.086,.086,zinc)
      b(x+4.75,6.575,z+s*.152,8.764,.174,.37,lintel)
      if(s<0){
        b(x+4.75,3.664,z-.071,7.78,3.972,.16,steel)
        row(5,j=>b(x+1.71+1.517*j,3.67,z-.161,1.376,3.752,.081,glass[(i+j)%5]))
        b(x+4.75,4.427,z-.218,7.821,.102,.128,zinc)
      }
    })
  })
  row(7,i=>{
    const x=-25+i*pitch
    both(s=>{
      const z=-10+14.171*s
      b(x,4.88,z,.456,9.371,.463,0xb56c51)
      b(x,9.246,z,.769,.35,.566,cream)
      if(i===0 || i===6 || s<0) {
        cyl(x,4.861,z+s*.271,.092,9.295,zinc,8)
        row(3,j=>b(x,1.26+j*3.47,z+s*.213,.242,.119,.311,steel))
      }
    })
  })
  both(s=>{
    const x=3.5+s*28.5
    const wall=(y,z,h,d,depth,off,c)=>b(x+s*off,y,z,depth,h,d,c)
    row(5,i=>{
      const z=1.18-i*5.59
      wall(4.729,z,6.415,4.545,.126,.058,dark)
      row(4,j=>wall(4.739,z-1.617+1.079*j,6.216,.992,.097,.12,glass[(j+i)%5]))
      row(3,j=>wall(3.31+j*1.494,z,.111,4.399,.142,.166,zinc))
      wall(1.447,z,.229,4.88,.493,.178,lintel)
      wall(8.061,z,.26,4.86,.521,.175,cream)
      wall(4.858,z-2.699,9.248,.355,.339,.121,copper)
    })
    wall(8.995,-10,.156,28.334,.366,.086,lintel)
  })
  // Two-storey employee entrance. Coloured rainscreen around a deeper glass bay.
  b(-11,4.121,8,25,7.852,8,0xddd6c5)
  b(-11,.492,8.067,25.237,.587,8.236,stone)
  b(-11,8.044,8.061,25.585,.339,8.598,petrol)
  b(-11,8.251,8.055,25.176,.138,8.103,zinc)
  for(const x of [-23.423,1.429])b(x,8.436,8,.18,.509,8.129,cream)
  b(-11,8.436,11.987,25,.509,.196,cream)
  b(-11,8.739,12.018,25.365,.106,.344,teal)
  const glazing=(x,y,w,n)=>{
    b(x,y,12.071,w,2.639,.198,dark)
    row(n,i=>b(x-w/2+w/n*(i+.5),y,12.201,w/n-.134,2.462,.087,glass[(i+2)%5]))
    b(x,y+.666,12.263,w,.082,.091,zinc)
    b(x,y-1.36,12.235,w+.24,.14,.588,lintel)
    b(x,y+1.394,12.254,w+.271,.148,.71,cream)
  }
  for(const y of [2.051,5.841]){
    glazing(-17.28,y,10.979,8)
    glazing(-1.745,y,5.048,4)
    both(s=>{
      const x=-11+12.5*s
      b(x,y,8.064,.096,2.586,6.621,dark)
      row(4,i=>b(x+s*.048,y,5.66+1.588*i,.094,2.386,1.478,glass[i]))
      b(x+s*.221,y-1.347,8.06,.54,.128,6.854,lintel)
    })
  }
  row(7,i=>b(-22.735+i*1.785,4.078,12.504,.139,7.547,.481,0xa66842))
  b(-8.5,4.011,12.125,5.936,7.628,.231,petrol)
  glazing(-8.5,5.713,4.99,2)
  b(-8.5,1.822,12.279,4.854,3.25,.133,steel)
  both(s=>{
    b(-8.5+1.897*s,1.841,12.363,.854,2.999,.092,glass[3])
    b(-8.5+.688*s,1.795,12.372,1.271,3.073,.066,glass[0])
    b(-8.5+.135*s,1.413,12.46,.05,.824,.067,amber)
    b(-8.5+2.576*s,1.805,14.201,.171,3.222,.171,petrol)
    b(-8.5+2.576*s,.39,14.201,.391,.383,.391,stone)
  })
  b(-8.5,2.788,12.428,4.81,.105,.108,zinc)
  b(-8.5,3.586,13.396,6.629,.311,2.971,teal)
  b(-8.5,3.657,14.883,6.639,.114,.088,amber)
  // Cut metal characters, in the same mesh as the parapet.
  const glyphs=[
    [[0,1,2,2],[0,4,2,5],[.3,9,2,6],[3,1,10,1],[9,1,9,9.5],[9,9.5,7.4,9],[3.5,3,3.5,7],[3.5,3,6.5,3],[6.5,3,6.5,6.5],[3.5,6.5,6.5,6.5]],
    [[0,1,1.45,2],[0,4,1.45,5],[.2,9,1.66,6],[5.9,0,6.5,1.4],[2.5,1.53,10,1.53],[4.8,1.55,4.8,4.3],[7.6,1.55,7.6,4.3],[3.6,2.5,2.43,4.12],[8.9,2.5,10,4.13],[3,5,9,5],[9,5,9,6.63],[9,6.63,3.5,6.63],[3.5,6.63,3,8.18],[3,8.18,9.7,8.18],[9.7,8.18,9.3,10],[9.3,10,7.7,9.98]],
    [[0,2,4.2,2],[2,0,0,5],[0,5,4,5],[2.68,3.14,2.68,10],[0,8,4.18,7.2],[5,1.06,9.24,1.06],[9.24,1.06,4.58,5.04],[7.1,3,10,5.1],[5.04,6.18,9.44,6.18],[7.24,6.18,7.24,9.33],[4.54,9.33,10,9.33]],
    [[.73,1,9.3,1],[5,1,5,9],[0,9,10,9]]
  ]
  b(-8.5,7.985,12.418,7.703,1.884,.275,petrol)
  glyphs.forEach((strokes,i)=>{
    const x=-11.676+i*1.681
    for(const [a,c,d,e] of strokes)line(x+.127*a,8.637-.127*c,12.61,x+.127*d,8.637-.127*e,.11,.147,bone)
  })
  // Ventilation units, paired ductwork and folded caps on the office roof.
  for(const x of [-19.6,-14.7,-.888]) {
    b(x,8.485,7.27,2.794,.321,3.809,stone)
    b(x,9.029,7.27,2.37,1.076,3.345,0xc7cbc3)
    for(const z of [6.566,7.988]){
      cyl(x,9.591,z,.642,.1,steel,16)
      cyl(x,9.667,z,.161,.096,zinc,8)
      row(4,i=>b(x,9.659,z,1.189,.034,.057,zinc,Math.PI*i/4))
    }
    row(4,i=>b(x,8.815+.185*i,8.948,2.091,.078,.115,steel))
    b(x,8.701,5.194,1.503,.579,1.516,zinc)
    b(x,8.708,5.405,1.561,.638,.113,stone)
  }
  // Three dock seals with roll-up shutters, numbered bays, drainage and buffers.
  const digits=['abcdef','bc','abged','abgcd']
  function number(x,y,z,n) {
    for(const s of digits[n]){
      const t='abcdefg'.indexOf(s)
      const dx=[0,1,1,0,-1,-1,0][t],dy=[2,1,-1,-2,-1,1,0][t]
      b(x+dx*.228,y+dy*.212,z,dx?.078:.494,dx?.465:.093,.058,bone)
    }
  }
  b(17.5,.651,4.352,19.841,.91,.834,stone)
  b(17.5,1.174,4.311,20.037,.186,1.139,steel)
  for(const x of [11.5,17.5,23.5]){
    b(x,3.323,4.169,4.752,4.18,.361,dark)
    b(x,3.18,4.394,3.96,3.87,.136,0x779491)
    for(const y of [1.67,1.962,2.252,2.547,2.84,3.831,4.115,4.421,4.714])
      b(x,y,4.475,3.933,.041,.042,steel)
    row(4,i=>b(x-1.432+i*.956,3.339,4.466,.774,.422,.08,0x334e5a))
    both(s=>{
      b(x+2.152*s,3.152,4.481,.328,4.056,.394,steel)
      b(x+2.145*s,2.504,4.687,.139,.609,.036,amber)
      b(x+1.63*s,1.013,4.883,.464,.585,.241,dark)
      cyl(x+s*2.436,.835,5.462,.134,1.299,amber,8)
      for(const y of [.812,1.269])cyl(x+s*2.436,y,5.462,.138,.172,dark,8)
    })
    b(x,5.251,4.536,4.574,.366,.413,steel)
    b(x,5.694,4.439,2.766,.153,.751,zinc)
    b(x,5.597,4.521,2.27,.1,.271,warm)
    b(x,6.883,4.509,1.892,1.497,.234,petrol)
    number(x-.356,6.913,4.66,0)
    number(x+.356,6.913,4.66,(x-5.5)/6)
  }
  b(17.5,5.849,5.923,20.775,.229,3.867,zinc,0,.033)
  b(17.5,5.745,7.849,20.861,.326,.163,teal)
  b(17.5,5.855,7.941,20.898,.095,.061,amber)
  row(17,i=>b(7.681+i*1.225,5.978,5.919,.057,.056,3.884,steel,0,.033))
  for(const x of [7.854,14.5,20.5,27.143]){
    b(x,5.527,5.919,.122,.239,3.772,steel)
    pipe([x,4.37,4.18],[x,5.581,7.526],.088,steel)
  }
  // Slotted strip drain, positioned clear of the door apron and truck turning zone.
  stripe(18.275,18.71,22.713,.237,steel,.21)
  row(57,i=>stripe(7.194+i*.397,18.71,.053,.239,zinc,.218))
  // Separately marked walk to the dispatch office and two small side doors.
  for(const x of [4.91,29.666]){
    b(x,1.754,4.093,2.142,3.124,.31,petrol)
    b(x,1.681,4.259,1.841,2.911,.126,teal)
    b(x,1.854,4.331,1.455,.851,.075,dark)
    b(x,1.737,4.394,.061,2.753,.09,petrol)
    b(x+.197,1.193,4.484,.263,.043,.097,cream)
    b(x,3.556,4.768,2.533,.189,1.684,petrol)
    row(4,j=>b(x,4.049+j*.242,4.07,1.463,.108,.184,steel))
  }
  stripe(4.91,10.752,2.28,12.487,0xbdb9a9,.212)
  stripe(1.99,16.339,7.697,1.31,0xbdb9a9,.219)
  // Receiving office, with a separate door, corner glazing and opening vehicle barrier.
  const gateX=14.5,gateZ=23.5
  b(gateX,1.896,gateZ,4.438,3.402,4.583,cream)
  b(gateX,.474,gateZ,4.611,.559,4.769,stone)
  b(gateX,3.66,gateZ,5.299,.322,5.494,petrol)
  b(gateX,3.838,gateZ,5.117,.11,5.292,zinc)
  b(gateX,3.769,26.253,5.28,.111,.08,amber)
  both(s=>{
    const z=gateZ+s*2.303
    b(gateX,2.171,z,3.775,1.617,.155,dark)
    row(3,i=>b(gateX-1.216+i*1.216,2.177,z+s*.095,1.109,1.483,.078,glass[i]))
    b(gateX,1.331,z+s*.221,4.034,.152,.558,stone)
    b(gateX,2.592,z+s*.164,3.732,.054,.07,steel)
  })
  b(16.727,2.179,gateZ,.159,1.63,3.872,dark)
  row(3,i=>b(16.819,2.177,gateZ-1.247+i*1.238,.079,1.483,1.132,glass[i]))
  b(16.855,1.317,gateZ,.412,.086,4.103,lintel)
  b(12.274,1.508,gateZ,.167,2.626,1.557,teal)
  b(12.152,1.915,gateZ,.111,1.35,1.255,glass[1])
  b(18.494,.971,25.728,.531,1.55,.514,amber)
  b(18.494,1.748,25.728,.557,.159,.563,steel)
  row(8,i=>b(18.547,1.944+i*.513,25.72,.132,.513,.122,i%2?bone:red))
  b(18.496,1.462,26.005,.191,.092,.067,0x39bc80)
  // Vertical process vessels, an elevated transfer line and separate maintenance walkway.
  b(-30.492,.387,-12.891,8.314,.382,20.277,stone)
  const silo=-30.652
  for(const [j,z] of [-19.292,-12.92,-6.548].entries()){
    const top=19.41-j*.878
    cyl(silo,1.11,z,2.829,1.072,steel,20)
    cyl(silo,top*.5+.768,z,2.681,top-1.536,0xe1e0d4,24)
    for(const y of [2.167,6.028,9.91,top-.223])cyl(silo,y,z,2.724,.141,zinc,24)
    cyl(silo,top-2.319,z,2.705,1.836,j===1?0x358481:teal,24)
    cyl(silo,top-1.174,z,2.716,.171,amber,24)
    k.cyl(silo,top+.577,z,.776,2.721,1.174,zinc,24)
    cyl(silo,top+1.257,z,.821,.332,steel,16)
    cyl(silo,top+1.529,z,.46,.271,stone,12)
    // Exterior fill pipe and short elbow, supported below on the concrete slab.
    const X=silo-2.844
    pipe([X,.575,z],[X,top+.71,z],.119,steel,8)
    pipe([X,top+.71,z],[X+.52,top+1.292,z],.119,zinc,8)
    pipe([X+.52,top+1.292,z],[silo-.46,top+1.292,z],.119,zinc,8)
    for(const y of [3.681,8.032,12.412,top-.557])
      b(X+.261,y,z,.758,.116,.307,stone)
    b(silo+2.797,8.48,z,.189,15.853,.233,steel)
    for(const y of [7.183,14.619])pipe([silo+2.74,y,z],[-26.076,y,z],.183,amber,8)
  }
  // Process header supported between the factory wall and the vessels.
  for(const y of [7.185,14.619]){
    b(-26.54,y-.468,-12.918,1.748,.296,15.643,steel)
    pipe([-26.076,y,-20.42],[-26.076,y,-5.533],.281,zinc,10)
    if(y>8){
      pipe([-26.076,y,-5.533],[-26.076,5.012,-5.533],.281,zinc,10)
      pipe([-26.076,5.012,-5.533],[-24.94,5.012,-5.533],.281,zinc,10)
    }
    for(const z of [-19.326,-13.214,-7.119]){
      b(-26.972,y-.283,z,3.183,.245,.37,steel)
      b(-26.928,y+.236,z,.065,1.053,.063,zinc)
    }
    for(const h of [.18,.774]) b(-26.928,y+h,-12.918,.061,.061,15.581,zinc)
  }
  // Packaged ventilation plant on the west, with an overhead pair of return ducts.
  b(-30.489,.336,5.47,9.376,.294,12.782,0x777d79)
  for(const z of [2.597,8.273]){
    b(-30.49,1.851,z,7.294,2.763,4.251,0xc5cabc)
    b(-30.49,3.32,z,7.494,.184,4.415,steel)
    for(const x of [-32.207,-28.773]){
      cyl(x,3.616,z,1.429,.463,zinc,16)
      cyl(x,3.845,z,1.212,.087,dark,16)
      cyl(x,3.914,z,.288,.173,teal,8)
      row(5,i=>b(x,3.935,z,2.418,.047,.064,stone,Math.PI*i/5))
    }
    row(8,i=>b(-30.49,.962+i*.251,z+2.17,6.87,.089,.243,0x697b79,0,.26))
    row(7,i=>b(-34.171,.962+i*.286,z,.146,.129,3.887,steel))
  }
  for(const [x,y] of [[-27.143,4.082],[-26.051,5.058]]){
    b(x,(y+.46)/2,1.203,.741,y-.46,.764,zinc)
    b(x,y,-.93,.722,.787,5.021,zinc)
    b((x-24.877)/2,y,-3.261,-24.877-x,.787,.854,zinc)
    for(const z of [-2.174,-.84,.51,1.201])
      b(x,y,z,.829,.895,.097,stone)
  }
  // Raised, ventilated warehouse bins on a short sheltered pallet apron.
  b(-28.114,3.375,14.277,13.667,.177,4.133,teal,0,.074)
  for(const x of [-34.269,-28.114,-21.959]){
    for(const z of [12.701,15.837]){
      b(x,1.763,z,.133,3.163,.145,steel)
      b(x,.34,z,.41,.291,.41,stone)
    }
    b(x,3.216,14.281,.117,.177,3.983,steel,0,.074)
  }
  for(const [i,x] of [-32.27,-30.029,-26.312,-23.796].entries()){
    const h=[1.361,1.853,1.717,1.127][i]
    b(x,.329,14.039,1.985,.264,1.791,0x8a603f)
    b(x,.475+h/2,14.039,1.853,h,1.644,i%2?0xb9905e:0xb6b2a3)
    both(t=>b(x+t*.543,.462+h*.5,14.039,.072,h+.076,1.685,steel))
  }
  // Dispatch pallets kept out of the vehicle sweep.
  for(const [x,z,n] of [[31.462,6.922,4],[33.284,6.926,6],[35.018,6.908,3]]){
    row(n,i=>{
      const y=.235+i*.195
      for(const dx of [-.614,0,.614])b(x+dx,y+.031,z,.156,.122,1.32,0xa4754f)
      row(4,j=>b(x,y+.122,z-.49+j*.323,1.55,.061,.259,0xbf946a))
    })
  }
  // Small quantities of high-value ground detail on circulation paths.
  for(const x of [-10.67,-6.33]) {
    for(const z of [17.176,22.068,25.617]){
      cyl(x,.626,z,.082,.844,steel,8)
      cyl(x,1.074,z,.088,.096,warm,8)
      cyl(x,1.147,z,.112,.056,petrol,8)
    }
  }
  for(const x of [-35.944,10.338,36.04]){
    const z=x===10.338?20.396:18.992
    cyl(x,.452,z,.217,.51,stone)
    cyl(x,3.323,z,.086,6.25,steel,8)
    pipe([x,6.386,z],[x,6.76,z-1.137],.076,steel)
    b(x,6.752,z-1.206,.357,.119,.817,steel)
    b(x,6.664,z-1.207,.303,.057,.651,warm)
  }
  // Low retaining courses define the perimeter while leaving both gates unobstructed.
  both(s=>b(s*37.204,.348,-.32,.329,.308,56.387,stone))
  b(0,.362,-28.647,74.77,.338,.313,stone)
}
