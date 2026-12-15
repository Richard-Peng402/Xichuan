// Small street furniture. The line diagrams and wayfinding labels are geometry.
export function streetlife(k) {
  const steel=0x35454e, steelLight=0x748388, ivory=0xf4efda, tile=0xc6d2cd
  const blue=0x2366a0, green=0x157b70, orange=0xe58739, red=0xbd493a
  const wood=0xb47a4e
  const shelter=(x,z,flip,facing=1,commuter=false)=>{
    // Right-handed local space: the (+X) end of the shelter is the front door.
    const box=(u,y,v,w,h,d,c)=>k.box(x+facing*u,y+.2,z+facing*v,w,h,d,c)
    const point=(u,y,v)=>[x+facing*u,y,z+facing*v]
    // Cantilever roof, fins, fascia and gutter
    box(0,2.73,0,8,.155,1.9,steel)
    box(0,2.829,0,7.88,.047,1.78,steelLight)
    box(0,2.735,-.953,7.92,.057,.02,commuter?orange:green)
    box(0,2.633,-.62,7.8,.052,.14,ivory)
    for(const u of [-3.62,-1.49,1.29,3.62]){
      box(u,1.32,.743,.127,2.64,.134,steel)
      box(u,.07,.743,.26,.14,.25,steelLight)
      box(u,2.585,0,.095,.153,1.76,steel)
      k.beam(point(u,2.36,.74),point(u,2.81,-.4),.048,steelLight,6)
    }
    for(const v of [-.41,.11,.63]) box(0,2.862,v,7.83,.026,.045,steelLight)
    // Vented, slatted backrest; two independent benches
    for(let i=0;i<5;i++) box(.99,.63+i*.142,.715,5.16,.086,.068,steelLight)
    for(const p of [-.18,2.43]){
      for(const s of [-1,1]){
        box(p+s*.84,.226,.395,.078,.452,.43,steel)
        box(p+s*.84,.553,.572,.075,.836,.072,steel)
      }
      for(let j=0;j<4;j++)box(p,.463,.173+.11*j,2.12,.062,.092,wood)
      for(let j=0;j<2;j++)box(p,.762+j*.148,.531,2.12,.123,.058,wood)
      box(p,.545,.38,.055,.173,.38,steel)
    }
    const map=(u,y,w,h,c)=>box(-2.55+u,y,.603,w,h,.022,c)
    box(-2.55,1.385,.71,2.09,1.934,.13,steel)
    box(-2.55,1.38,.636,1.965,1.814,.04,ivory)
    map(0,2.132,1.93,.274,green)
    for(let i=0;i<4;i++){
      const col=[orange,blue,red,green][i]
      const y=1.757-i*.298
      map(-.746,y,.241,.123,col)
      map(.131,y,1.34,.025,col)
      for(let j=0;j<6;j++){
        const u=-.487+j*.245
        box(u-2.55,y,.584,.062,.066,.019,(j===2&&flip||j===3&&!flip)?steel:col)
        map(u,y-.091,.095+(i+j)%3*.022,.036,steelLight)
      }
    }
    // Street-facing route marker, with schematic front-view bus pictogram
    const sign=(u,y,w,h,c)=>box(3.611+u,y,-.763,w,h,.022,c)
    k.cyl(...point(3.611,1.53,-.656),.047,.06,2.66,steel,8)
    box(3.611,1.89,-.673,.567,1.22,.135,steel)
    sign(0,1.89,.497,1.14,green)
    box(3.611,2.154,-.787,.335,.337,.032,ivory)
    box(3.611,2.198,-.808,.261,.148,.027,green)
    for(const s of [-1,1])box(3.611+s*.105,1.949,-.797,.053,.083,.026,ivory)
    if(!commuter)for(const i of [0,1,2])box(3.589,1.764-.128*i,-.789,.327-.045*i,.043,.022,ivory)
    if(commuter){
      // Route 01, visible on approach and from the opposite kerb.
      box(3.611,1.622,-.787,.441,.373,.025,steel)
      for(const h of [-.101,.101])box(3.552,1.622+h,-.804,.132,.029,.018,ivory)
      for(const d of [-.06,.06,.177])box(3.552+d,1.622,-.804,.027,.178,.018,ivory)
      box(3.702,1.709,-.804,.036,.029,.018,ivory)
      box(-2.55,2.122,.582,1.668,.035,.02,ivory)
      for(let j=0;j<4;j++)box(-3.341+.529*j,2.122,.562,.094,.095,.021,
        (flip?j===3:j===0)?orange:ivory)
      // Underside information board and mounting straps.
      for(const u of [-.689,.689])box(u,2.493,-.54,.031,.302,.035,steel)
      box(0,2.313,-.54,1.688,.287,.084,steel)
      for(let i=0;i<5;i++)box(-.636+i*.207,2.311,-.596,.138,.103,.047,ivory)
      box(.498,2.311,-.596,.436,.034,.047,orange)
      for(const d of [-1,1])k.beam(point(.689,2.511,-.602),point(.604,2.511+d*.068,-.602),.017,orange,5)
    }
    box(.93,2.259,.737,4.81,.351,.096,green)
    for(let i=0;i<6;i++)box(1.446+.287*i,2.25,.674,.132+(i%2)*.043,.105,.036,ivory)
    for(const s of [-1,1])box(-.126+s*.285,2.253,.674,.369,.046,.036,tile)
  }
  shelter(-49,47.65,false)
  shelter(51,47.65,true)
  // Paired, staggered stops along the south-bank / factory corridor.
  shelter(-51.5,186.86,false,1,true)
  shelter(-32.5,167.14,false,-1,true)
  shelter(30.5,-136.12,true,1,true)
  shelter(49.5,-147.88,true,-1,true)
  // Set back from crossing signals and outside the carriageway.
  for(const [x,z,dir] of [[-77,-46.7,1],[76,-46.7,-1],[-145,-57.3,-1],[143,-57.3,1]]){
    k.cyl(x,1.739,z,.059,.083,3.08,steel,8)
    k.cyl(x,.343,z,.106,.149,.286,steel,8)
    k.box(x,3.092,z,2.21,.638,.094,ivory)
    for(const s of [-1,1]){
      const panel=(u,y,w,h,c)=>k.box(x+u,y,z+s*.082,w,h,.018,c)
      k.box(x,3.092,z+s*.061,2.142,.577,.033,blue)
      panel(.729*dir,3.097,.288,.06,ivory)
      const tri=[[x+.942*dir,3.097],[x+.811*dir,3.226],[x+.811*dir,2.968]]
      if(s*dir<0)tri.reverse()
      k.tri(...tri.map(([a,b])=>[a,b,z+s*.097]),ivory)
      for(let j=0;j<4;j++){
        const u=dir*(-.804+j*.337)
        panel(u,3.168,.143+.046*(j%2),.155,ivory)
        panel(u,2.992,.222+.039*(j%2),.042,tile)
      }
    }
  }
}
