// The six sectors face the same road easement. The staff gate is at -8.5 m
// and the freight gate is at 23.6 m. Each shed, pipe rack and yard is modelled
// in metres with a reduced far mesh that keeps the roof silhouette.
import {shade} from '../mesh.mjs'
import {factory} from '../factory.mjs'
import {palette as C,atelier,pair,row,tau,transform} from './craft.mjs'

const white=0xf6f3e8,concrete=0xb6b1a3,zinc=0x91a2a3,slate=0x576e78,iron=0x384d54
const blue=0x538a97,sky=0x89b4b9,red=0xaf543e,cream=0xf2ddac,safety=0xf7af31

function yard(A,sector){
  const {b,low,k,shrub,bed,board,lamp,canopy}=A
  const farm=sector==='farm'
  for(const [x,w,y] of [[-8.5,3.4,C.ground],[23.64,9.47,0x808a89]]){
    b(x,.008,18.96,w,.021,21.97,y)
    pair(t=>b(x+t*w*.49,.021,19.096,.105,.012,21.762,C.pale))
  }
  const gardens=[[-21.65,23.14,21.94,6.287],[4.62,23.14,18.77,6.287],[33.8,19.2,5.79,14.235]]
  for(const [x,z,w,d] of gardens){
    bed(x,z,w,d,farm?0x829f56:C.grass)
    shrub(x,z+(d-1.44)*.5,w-.71,.84,false)
  }
  bed(-34.88,15.45,4.902,18.249)
  for(const [u,v] of [[-37.1,-10.7],[-6.3,18.83],[28.37,37.1]]){
    const length=v-u,z=27.998
    b((u+v)/2,.211,z,length,.42,.32,C.stone)
    b((u+v)/2,1.193,z,length,.076,.092,iron)
    if(!low){
      b((u+v)/2,.507,z,length,.07,.09,iron)
      const n=Math.floor(length/2.7)
      row(n+1,length/n,x=>b(x,.806,z,.111,1.153,.115,iron),(u+v)/2)
      row(n*5,length/n/5,x=>b(x,.815,z,.041,.764,.049,C.slate),(u+v)/2)
    }
  }
  for(const x of [-10.7,-6.3,18.83,28.37]){
    b(x,.911,28,.49,1.78,.531,C.ivory)
    b(x,1.897,28,.672,.223,.681,C.eave)
    if(!low)b(x,1.558,28.289,.331,.151,.104,C.glow)
  }
  board(-13.581,26.534,4.1,1.31,sector==='steel'?red:C.eave)
  if(low)return
  for(const x of [-10.68,12.286,30.28])lamp(x,20.055,3.99)
  for(let j=0;j<10;j++)b(-8.5,.027,28.4-j*1.96,3.332,.014,.022,C.grey)
  row(5,2.078,z=>b(23.57,.034,z,.16,.02,1.188,C.yellow),22.61)
  // Staffed gate, separate barrier mechanism and visitor window.
  const a=atelier(transform(k,16.06,.024,24.23),4,low)
  a.shell(0,0,3.262,4.142,2.93,C.cream)
  for(let j=0;j<4;j++){
    const wall=a.wall(0,0,3.262,4.142,j)
    if(j===2)a.entry(wall,0,.07,1.1,2.277)
    else a.window(wall,0,1.702,j%2?3.12:2.228,1.286,3,C.pine,false)
  }
  canopy(16.06,3.028,24.23,4.089,4.981)
  b(19.136,.653,24.724,.55,1.261,.539,iron)
  b(19.136,.79,24.724,.568,.614,.563,C.yellow)
  b(19.136,2.957,24.724,.106,3.698,.154,white,0,0,-.227)
  row(6,.528,(y,i)=>b(19.136+.113*i,3.07+y,24.724,.123,.239,.17,red,0,0,-.227))
  b(22.046,.046,26.52,4.067,.022,.19,C.pale)
  row(6,.64,x=>b(x,.047,19.172,.304,.019,1.924,C.pale),8.06)
}

function office(A,x,z,w,d,floors,kind){
  const {b,entry,shell,window,wall,roofHip,canopy,flat,low,vent}=A
  const height=3.48*floors+.58
  const modern=kind==='modern',tone=modern?C.pale:kind==='farm'?cream:C.brick
  shell(x,z,w,d,height,tone,.215)
  for(let i=0;i<4;i++){
    const f=wall(x,z,w,d,i)
    const span=(i%2?d:w)
    const n=Math.max(3,2*Math.floor(span/6.54)+1),pitch=(span-1.45)/n
    for(let j=0;j<floors;j++){
      row(n,pitch,(u,index)=>{
        if(!i&&!j&&index===(n-1)/2)entry(f,u,.028,Math.min(2.89,pitch-.32),2.862)
        else window(f,u,1.96+j*3.48,pitch-(modern?.147:.786),1.962,modern?3:2,modern?C.iron:C.pine,!modern)
      })
      if(j&&!low)f.box(0,.153+3.48*j,.146,span+.175,.145,.349,C.ivory)
    }
  }
  canopy(x,3.078,z+d*.5+1.074,5.963,2.395,modern?slate:C.roof)
  if(modern){
    flat(x,height,z,w,d)
    vent(x+w*.27,height+.185,z-1,3)
  }else roofHip(x,height,z,w+1.215,d+1.028,Math.min(3,d*.31),kind==='farm'?0xb65d3e:C.roof)
  pair(t=>b(x+t*2.44,1.515,z+d*.5+1.82,.151,3.032,.151,modern?C.frame:C.pale))
  if(!low)A.k.light?.(x,2.834,z+d*.5+1.643,.07,4.1,1)
}

function loadBay(A,x,z,n=3,pitch=5.7,tone=C.pine){
  const {b,low,canopy,k}=A
  row(n,pitch,(dx,j)=>{
    const u=x+dx
    b(u,2.19,z+.063,4.676,4.369,.219,C.navy)
    b(u,2.294,z+.203,3.805,4.012,.115,j%3===1?slate:zinc)
    b(u,.207,z+.503,4.479,.375,1.427,iron)
    b(u,.43,z+.435,4.288,.079,1.253,C.metal)
    if(!low){
      row(12,.319,y=>b(u,y,z+.271,3.777,.024,.036,C.base),2.392)
      row(4,.76,v=>b(u+v,2.643,z+.289,.585,.39,.043,C.navy))
      pair(t=>{
        const a=u+2.23*t
        b(a,.659,z+1.27,.168,1.271,.197,safety)
        b(a,.863,z+1.27,.187,.269,.22,C.frame)
        b(a,2.351,z+.361,.242,4.057,.238,tone)
        b(u+t*2.18,.041,(z+16.384)/2,.1,.03,16.384-z,C.ivory)
      })
      b(u,4.863,z+.286,1.359,.643,.172,tone)
      row(j+1,.257,v=>b(u+v,4.863,z+.395,.106,.351,.099,white))
      b(u,4.727,z+1.75,1.26,.114,.266,C.glow)
      k.light?.(u,4.575,z+1.759,.056,4.91,2)
    }
  })
  canopy(x,5.27,z+1.28,(n-1)*pitch+5.112,2.762,tone)
  if(!low)row(n+1,pitch,u=>A.beam([x+u,3.788,z+.25],[x+u,5.21,z+2.42],.084,C.iron,5))
  b(x,.042,(z+17.061)*.5,(n-1)*pitch+5.049,.027,17.061-z,0x909897)
}
function tank(A,x,z,r,h,tone=C.metal,band=C.teal){
  const {cy,round,ring,b,low}=A,n=low?10:20
  round(x,.238,z,r+.202,.476,C.grey,n)
  round(x,h*.5+.192,z,r,h,tone,n)
  round(x,h*.83,z,r+.024,.96,band,n)
  cy(x,h+.611,z,r*.39,r+.023,.865,tone,n)
  round(x,h+1.123,z,r*.42,.166,iron,n)
  if(low)return
  for(const y of [.548,h*.385,h*.74,h+.186])round(x,y,z,r+.062,.112,C.stone,n)
  pair(t=>b(x+t*.217,h*.5+.177,z+r+.114,.055,h+.14,.098,C.frame))
  const steps=Math.floor(h/.425)
  row(steps,h/steps,y=>b(x,y,z+r+.133,.47,.043,.082,C.grey),h*.5+.284)
  row(6,tau/6,u=>b(x+(r-.099)*Math.cos(u),h+.68,z+(r-.099)*Math.sin(u),.097,1.377,.088,C.brass))
  ring(x,h+1.286,z,r-.093,.041,safety,12)
}
function sheet(A,a,y,b,Y,z,d,tone,t=.19){
  A.b((a+b)/2,(y+Y)/2,z,Math.hypot(b-a,Y-y),t,d,tone,0,0,Math.atan2(Y-y,b-a))
}
function gables(A,x,z,w,d,h,n,rise,roof,body,glazed=false){
  const {b,low,T}=A
  const pitch=w/n
  row(n,pitch,u=>{
    const center=x+u
    const l=center-pitch*.5,r=center+pitch*.5
    pair(t=>{
      const Z=z+t*d*.5
      T([l,h-.07,Z],[r,h-.07,Z],[center,h+rise,Z],body)
      if(!low){
        sheet(A,l,h,center,h+rise,Z+t*.076,.163,white,.172)
        sheet(A,center,h+rise,r,h,Z+t*.076,.163,white,.172)
        b(center,h+.648,Z+t*.129,1.72,.545,.207,C.frame)
        row(3,.147,j=>b(center,h+.642+j,Z+t*.243,1.75,.053,.064,zinc))
      }
    })
    for(const [u,v,Y,H] of [[l,center,h,h+rise],[center,r,h+rise,h]]){
      sheet(A,u,Y,v,H,z,d+.827,roof)
      if(low)continue
      row(3,d*.277,dz=>{
        sheet(A,u+(v-u)*.175,Y+(H-Y)*.175+.11,u+(v-u)*.722,Y+(H-Y)*.722+.11,z+dz,d*.16,glazed?sky:shade(roof,1.084),.076)
      })
      const ribs=Math.floor(d/(glazed?1.62:1.794))
      row(ribs+1,d/ribs,dz=>sheet(A,u,Y+.184,v,H+.184,z+dz,.059,glazed?C.ivory:zinc,.063))
    }
    b(center,h+rise+.066,z,.258,.18,d+.911,C.pale)
    b(l,h+.069,z,.23,.25,d+.871,slate)
  })
}
function warehouse(A,x,z,w,d,h,n,tone,roof=slate,band=C.cream){
  const {b,low,shell,window,wall}=A
  shell(x,z,w,d,h,tone)
  gables(A,x,z,w,d,h,n,Math.min(2.1,w/n*.18),roof,tone,true)
  for(let i=0;i<4;i++){
    const f=wall(x,z,w,d,i)
    const span=i%2?d:w,count=Math.floor(span/4.18)
    f.box(0,h-2.78,.032,span+.19,.328,.257,band)
    row(count,(span-1.9)/count,u=>window(f,u,h-1.674,(span-2)/count-.53,1.566,4,iron,false))
    if(!low)row(count+1,(span-1.91)/count,u=>f.box(u,(h-3)*.5+.224,.164,.222,h-2.56,.256,band))
  }
}
// Separate arched glass shell. Windows remain transparent through GLB export.
// Near views show real growing rows, aluminium rails and a suspended water line.
function greenhouse(A,skin){
  const {b,low,beam}=A
  const sheet=low?A.k:transform(skin,0,.184,0)
  const x=-14.28,z=-11.58,w=40.34,d=28.37
  const pitch=w/5,front=z+d*.5,back=z-d*.5
  const P=(u,m,v)=>[u+pitch*.495*Math.sin(m),2.368+2.798*Math.cos(m),v]
  b(x,.32,z,w,.603,d,C.pale)
  b(x,.63,z,w-.224,.086,d-.243,0x674733)
  row(5,pitch,(u,j)=>{
    const panes=low?6:12,tone=[0x90c3c6,0x9fcfd0,0x8fbcb9][j%3]
    for(let i=0;i<panes;i++){
      const a=(i/panes-.5)*Math.PI,c=((i+1)/panes-.5)*Math.PI
      const l=P(u,a,front),r=P(u,c,front),L=P(u,a,back),R=P(u,c,back)
      sheet.quad(l,r,R,L,tone)
      sheet.tri([u,2.364,front],r,l,tone)
      sheet.tri([u,2.364,back],L,R,tone)
      if(!low){
        row(11,d/10,v=>beam(P(u,a,v),P(u,c,v),.063,C.pale,5),z)
        if(i===3||i===6||i===9)beam(l,L,.071,C.metal,6)
      }
    }
    for(const v of [front,back]){
      sheet.quad([u-pitch*.495,.524,v],[u+pitch*.495,.524,v],[u+pitch*.495,2.39,v],[u-pitch*.495,2.39,v],tone)
      b(u,2.356,v,pitch,.155,.171,C.pale)
      row(5,pitch*.244,m=>b(u+m,1.426,v,.093,1.851,.126,C.pale))
      b(u,1.426,v,2.45,2.223,.195,C.teal)
      pair(t=>b(u+t*.542,1.527,v,1.014,1.816,.26,sky))
    }
    if(!low){
      b(u,2.568,z,.052,.042,d-.16,C.slate)
      row(4,1.704,(dx,i)=>{
        b(u+dx,.81,z,1.144,.373,d-1.992,0x829f57)
        row(20,1.247,(t,v)=>{
          b(u+dx,1.074+(v%2)*.064,z+t,.939,.441,1.026,[(i+j+v)%5?0x6e9b47:0xb9bf52,0x477b48][j%2],.057)
        })
      })
      for(const v of [-20,-13,-6])b(u,1.932,v,.023,1.439,.02,C.iron)
    }
    b(u-pitch/2,2.349,z,.136,.202,d+.274,C.grey)
    if(!low&&j>0){
      row(6,5.139,v=>b(u-pitch/2,1.51,z+v,.081,1.92,.084,C.stone))
    }
  },x)
  pair(t=>{
    const a=x+t*w*.496
    sheet.quad([a,.411,front],[a,.411,back],[a,2.379,back],[a,2.379,front],0x8cb7b7)
    if(!low)row(11,d/10,v=>b(a,1.49,v,.099,1.817,.102,C.ivory),z)
  })
}


function farm(A,skin){
  const {b,low,beam,round}=A
  greenhouse(A,skin)
  // Raised beds, drippers, nursery paths and a separate seedling patch.
  for(const [X,Z,W,D,rows] of [[-26.655,10.871,11.81,13.552,7],[3.04,11.48,6.67,12.249,4],[22.08,-22.436,24.62,8.877,14]]){
    b(X,.061,Z,W,.126,D,0x8f6946)
    row(rows,W/rows,(a,j)=>{
      const u=X+a
      const tone=[0x6c9444,0x899f45,0x59824a,0x497640][j%4]
      b(u,.254,Z,1.17,.264,D-.349,tone)
      if(!low){
        const n=Math.floor(D/.83)
        row(n,(D-.978)/(n-1),(v,i)=>{
          b(u,.417+.035*(i%3),Z+v,.961,.243,.566,shade(tone,1.121+.032*(i%3)),.068*(j%3),.064)
          if(i%4===1)b(u+.12,.621,Z+v,.436,.188,.346,j%3?0xb8be5d:0xd79533)
        })
        b(u+.671,.199,Z,.056,.109,D,C.navy)
      }
    })
    if(!low)beam([X-W*.5,.358,Z-D*.5],[X+W*.5,.358,Z-D*.5],.082,zinc,6)
  }
  office(A,-8.5,10.318,15.39,10.048,1,'farm')
  warehouse(A,21.793,-6.427,25.97,17.606,8.696,2,0xe3c890,0xb76f4e)
  loadBay(A,23.496,2.376,3,5.455,C.eave)
  tank(A,11.299,7.224,2.13,6.262,0xa4c7be,C.eave)
  beam([11.299,5.011,6.79],[11.299,5.011,2.395],.217,C.metal,8)

  if(!low){
    row(6,4.167,u=>A.b(u+21.799,1.231,-15.644,.194,2.371,.451,slate))
    for(const X of [1.294,5.022,-31.419,-21.562]){
      round(X,.756,4.19,.055,1.498,iron,6)
      round(X,1.548,4.19,.171,.099,C.brass,6)
    }
  }
}
function food(A){
  const {b,low,beam,shell,vent,flat,wall,window,entry,ring}=A
  warehouse(A,8.385,-11.061,51.55,28.703,9.068,4,C.ivory,0x639899,C.teal)
  loadBay(A,22.477,3.29,4,5.914,C.eave)
  // Wash-down hall, limewashed brick mill and glazed connecting belt.
  const towerX=-23.086,towerZ=-9.16,w=11.7,d=13.341,h=19.02
  shell(towerX,towerZ,w,d,h,0xf0d6a3)
  flat(towerX,h,towerZ,w,d,C.pale)
  for(let i=0;i<4;i++){
    const f=wall(towerX,towerZ,w,d,i)
    for(let j=0;j<5;j++)row(3,(f.span-1.73)/3,u=>window(f,u,2.144+3.374*j,1.981,2.428,2,C.pine,j>3))
    for(const y of [13.808,17.761])f.box(0,y,.115,f.span+.343,.23,.28,C.clay)
  }
  vent(towerX+2.14,h+.174,towerZ-1.384,3)
  b(towerX-2.24,20.582,towerZ-1.093,4.061,2.8,5.175,C.stone)
  b(towerX-2.24,22.019,towerZ-1.093,4.516,.223,5.539,C.eave)
  row(3,4.966,(z,i)=>{
    tank(A,-32.336,-13.991+z,2.12,13.842,white,C.teal)
    beam([-32.336,12.342,-13.991+z],[-27.79,12.342,-13.991+z],.187,C.metal,10)
  })
  // Round process tanks connect to the mill via insulated lines on trestles.
  row(3,4.831,(x,i)=>{
    tank(A,-23.808+x,-22.823,2.236,11.161,0xdce2d9,C.brick)
    beam([-23.808+x,9.573,-22.823],[-23.808+x,9.573,-15.706],.277,white,8)
  })
  row(3,4.443,u=>{
    tank(A,-26.481+u,3.932,1.951,6.496,zinc,C.pine)
    beam([-26.481+u,5.54,3.918],[-26.481+u,5.54,-4.949],.159,zinc,8)
  })
  office(A,-8.5,10.581,18.464,10.32,2,'farm')
  b(-8.5,2.043,4.15,6.52,4.047,2.54,C.cream)
  b(-8.5,4.167,4.15,6.933,.206,2.622,C.roof)

  if(!low){
    for(const x of [-14.82,-3.09,9.68,21.48,32.576])b(x,1.163,-25.544,.336,2.209,.216,C.iron)
    for(const j of [-1,1]){
      beam([-26.481,12.415+j*.33,-10.74],[-4.516,12.415+j*.33,-10.74],.231,C.stone,10)
      beam([-4.516,12.415+j*.33,-10.74],[-4.516,8.276,-10.74],.231,C.stone,10)
      b(-13.584,10.776,-10.742+j*1.423,.221,3.885,.221,C.slate)
    }
    b(-13.584,12.015,-10.742,.331,.211,3.414,C.slate)
  }
}

function solar(A,x,y,z,n=4){
  const {b,low}=A
  row(n,2.35,u=>{
    b(x+u,y+.587,z,2.249,.111,3.152,0x335369,0,.172)
    if(low)return
    pair(t=>{
      b(x+u+.877*t,y+.281,z,.101,.532,1.02,iron)
      b(x+u+1.082*t,y+.665,z,.054,.058,3.148,C.metal,0,.172)
    })
    row(5,.627,v=>b(x+u,y+.668-v*.17,z+v,2.18,.024,.038,0x94afb0,0,.172))
  })
}
function electronics(A){
  const {b,low,shell,flat,wall,window,vent,canopy,entry,beam}=A
  const x=1.322,z=-11.697,w=62.481,d=28.533,h=12.328
  shell(x,z,w,d,h,0xe5e7df)
  flat(x,h,z,w,d,white)
  for(let i=0;i<4;i++){
    const f=wall(x,z,w,d,i)
    const count=Math.floor((f.span-1.62)/4.03),step=(f.span-1.62)/count
    f.box(0,7.156,.115,f.span+.162,.67,.344,C.teal)
    row(count,step,(u,j)=>{
      window(f,u,9.543,step-.12,2.741,4,C.iron,false)
      if(i!==0)window(f,u,4.658,step-.12,1.86,4,C.iron,false)
      if(!low)f.box(u+step*.5,9.484,.467,.155,4.39,.89,C.pale)
    })
    if(!low)f.box(0,11.294,.369,f.span+.62,.201,1.372,white)
  }
  // Filter blocks, chilled water lines and rooftop plant behind acoustic fins.
  for(const X of [-24,-13.46,-2.92,7.62,18.16,27.512]){
    b(X,h+1.375,-14.57,7.06,2.44,8.092,concrete)
    for(let i=0;i<3;i++)vent(X,h+2.598,-17.08+i*2.552,5)
    if(!low){
      row(6,.253,v=>b(X,h+1.341+v,-10.428,6.668,.122,.302,C.slate))
      for(const t of [-1,1])beam([X+t*.825,h+1.037,-10.581],[X+t*.825,h+1.037,-6.581],.233,C.metal,9)
    }
  }
  row(5,11.75,u=>solar(A,x+u,h+.228,-22.67))
  b(x,h+1.123,-6.59,58.766,1.19,1.273,zinc)
  row(3,19.92,u=>solar(A,x+u,h+.227,-3.241,7))
  loadBay(A,22.585,2.571,3,5.779,C.teal)
  // Lobby: unequal metal-clad wings with continuous ribbon glass.
  const X=-9.603,Z=9.128,W=37.64,D=12.091
  shell(X,Z,W,D,10.816,C.pale)
  flat(X,10.813,Z,W,D,C.ivory)
  for(const side of [0,1,3]){
    const f=wall(X,Z,W,D,side),count=side?4:12
    for(let j=0;j<3;j++){
      const y=1.938+j*3.448
      f.box(0,y,.007,f.span-.469,2.611,.045,C.navy)
      row(count,(f.span-.741)/count,u=>{
        if(side===0&&j===0&&Math.abs(u)<2)return
        window(f,u,y,(f.span-.741)/count-.194,2.509,3,C.metal,false)
      })
      f.box(0,y+1.539,.242,f.span+.574,.385,.981,C.cream)
    }
    row(count+1,(f.span-.67)/count,u=>f.box(u,5.471,.374,.135,10.49,.456,C.pale))
    if(!side)entry(f,1.1,.038,3.491,2.872)
  }
  canopy(-8.5,3.135,16.539,8.584,3.515,C.eave)
  if(!low){
    row(3,9.531,u=>solar(A,X+u,11.128,Z-.55,4))
    for(const side of [-1,1]){
      b(-8.5+side*3.876,1.528,17.796,.183,3.041,.181,iron)
      b(-8.5+side*4.116,5.238,15.477,.294,10.332,.878,C.teal)
    }
    A.shrub(-19.29,17.38,12.25,1.127)
    A.shrub(1.82,17.38,10.815,1.127)
  }
}


export function manufactureSite(k,sector,skin,low,glass=null){
  const make={food,farm,electronics,steel,auto}[sector]
  if(!make){
    if(!low){factory(k);return}
    const A=atelier(transform(k,0,.191,0),skin,low)
    const {b}=A
    b(3.5,4.75,-10,57,9.5,28,C.clay)
    row(6,9.5,x=>{
      sheet(A,x-4.75,9.57,x+3.47,13.19,-10,28.88,zinc)
      sheet(A,x+3.47,13.19,x+4.75,9.57,-10,28.76,blue)
      pair(t=>A.T([x-4.75,9.51,-10+t*14],[x+4.75,9.51,-10+t*14],[x+3.47,13.19,-10+t*14],C.brick))
    },3.5)
    b(-11,3.953,8,25,7.905,8,C.cream)
    b(-11,8.11,8,25.56,.472,8.39,C.pine)
    row(8,2.89,x=>pair(t=>b(-11+x,4.092+t*1.875,12.07,2.15,2.255,.19,iron)))
    for(const [j,z] of [-19.292,-12.92,-6.548].entries())tank(A,-30.652,z,2.681,19.41-j*.878,C.ivory)
    loadBay(A,17.5,4,3,6)
    yard(A,'machinery')
    return
  }
  k.box(0,.092,0,75.752,.184,59.842,sector==='farm'?0xbdaf8e:concrete)
  const A=atelier(transform(k,0,.184,0),skin,low)
  yard(A,sector)
  if(!low){
    for(let j=-6;j<=6;j++)A.b(5.713*j,.002,0,.023,.007,58.776,C.base)
    for(let j=-4;j<=4;j++)A.b(0,.002,j*5.928,75.437,.007,.024,C.base)
  }
  make(A,glass)
}


function steel(A){
  const {k,low,b,cy,round,beam,ring}=A
  // Compact rolling works, handling coils rather than a scaled-down blast furnace.
  warehouse(A,8.603,-10.881,51.357,28.93,12.381,3,0xa5503b,0x53656a,C.cream)
  loadBay(A,23.544,3.586,3,6.605,0x8e3c2b)
  office(A,-8.5,10.387,13.24,10.679,2,'brick')
  for(const x of [-8.7,8.5,25.6]){
    b(x,14.6,-10.9,2.91,1.191,21.25,iron)
    b(x,15.227,-10.9,3.267,.257,21.78,C.metal)
    if(!low)pair(t=>row(17,1.206,z=>b(x+t*1.49,14.724,z-10.9,.204,.817,.156,C.cream)))
  }
  // Independent dust separators, a service walk and two lined stacks.
  row(3,5.176,z=>{
    const Z=-18.587+z
    round(-23.31,7.961,Z,2.329,9.602,0x7b8d90,low?9:20)
    cy(-23.31,2.048,Z,2.354,.584,2.937,iron,low?9:20)
    cy(-23.31,13.641,Z,.789,2.341,1.932,0xb5bdb1,low?9:20)
    round(-23.31,15.422,Z,.795,1.835,zinc,14)
    beam([-23.31,16.325,Z],[-12.26,16.325,Z],.758,zinc,low?6:12)
    beam([-12.26,16.325,Z],[-12.26,11.124,Z],.756,zinc,low?6:12)
    for(const x of [-25.15,-21.47])pair(t=>b(x,2.759,Z+t*1.616,.281,5.533,.292,iron))
    if(!low){
      for(const y of [4.148,7.516,11.178,12.517])round(-23.31,y,Z,2.396,.113,C.metal,20)
      row(3,3.206,u=>beam([-17.9+u,16.328,Z],[-17.78+u,16.328,Z],.849,iron,12))
      for(let i=0;i<3;i++)b(-23.31,.274,Z+1.886*i-1.886,5.508,.511,.873,C.stone)
    }
  })
  for(const [j,z] of [-18.837,-8.674].entries()){
    const h=j?24.25:29.3,x=-31.36
    b(x,.387,z,5.418,.751,5.411,C.stone)
    cy(x,h*.5+.485,z,1.208,2.246,h,0xab543a,low?12:24)
    for(const i of [.679,.811,.946]){
      const rad=2.286-1.038*i
      cy(x,i*h+.496,z,rad-.039,rad+.039,h*.076,0xece3c9,low?12:24)
    }
    round(x,h+.573,z,1.368,.269,iron,18)
    round(x,h+.708,z,1.118,.065,0x1f3135,18)
    beam([x,7.42,z],[-27.006,7.42,z],.792,concrete,10)
    beam([-26.995,7.42,z],[-26.995,7.42,j?-13.411:-18.58],.802,concrete,10)
    beam([-26.992,7.42,j?-13.411:-18.58],[-23.31,7.42,j?-13.411:-18.58],.792,iron,10)
    if(low)continue
    for(const t of [.308,.618,.953]){
      const y=t*h,r=3.06-t*1.038
      round(x,y,z,r,.264,iron,20)
      ring(x,y+.966,z,r-.077,.055,safety,16)
      row(8,tau/8,u=>b(x+(r-.094)*Math.sin(u),y+.501,z+(r-.094)*Math.cos(u),.078,.993,.082,safety))
    }
    pair(t=>beam([x+t*.304,.691,z+2.586],[x+t*.304,h-.227,z+1.545],.056,iron,6))
    const n=Math.floor(h/.43)
    row(n,h/n,(y,i)=>b(x,y,z+2.586-i/n*1.041,.61,.069,.071,C.stone),h*.5)
  }
  // Rail mounted material handler over a coil store.
  const X=-24.524,Z=7.77
  for(const t of [-1,1]){
    const x=X+t*6.789
    b(x,.173,Z,.58,.351,20.41,iron)
    b(x,.406,Z,.334,.127,20.53,zinc)
    b(x,.983,Z,1.061,.884,6.159,C.yellow)
    for(const end of [-1,1]){
      const a=[x,1.18,Z+end*2.444],q=[x+t*.257,9.663,Z+end*.718]
      beam(a,q,.301,safety,6)
      beam([X+t*4.37,9.81,Z+end*.693],[x,6.871,Z+end*1.286],.145,cream,6)
    }
    b(X,10.067,Z+t*.769,17.196,.887,.614,0xe09a2c)
    if(!low){
      b(X,10.625,Z+t*1.08,17.21,.152,1.087,iron)
      b(X,11.542,Z+t*1.556,17.177,.083,.076,C.yellow)
      row(12,1.55,x=>b(X+x,11.056,Z+t*1.556,.077,.966,.089,C.yellow))
    }
  }
  b(X+2,10.962,Z,2.653,.642,2.446,C.rust)
  b(X+5.586,8.857,Z+1.157,1.898,2.015,2.519,safety)
  b(X+5.586,9.259,Z+1.226,2.018,.74,2.596,C.navy)
  b(X+1.992,5.986,Z,.766,.935,.771,iron)
  pair(t=>beam([X+2+t*.438,10.335,Z],[X+2+t*.23,6,Z],.043,C.iron,5))
  row(3,2.951,u=>{
    row(4,.474,(t,i)=>{
      const y=1.063+t
      b(5.475,y,9.294+u,10.541,.387,.229,iron)
      pair(z=>b(5.475,y+z*.183,9.294+u,10.564,.086,.876,i%2?C.base:slate))
    })
  })
}
function auto(A){
  const {b,low,beam,shell,wall,window,canopy,entry,vent,flat}=A
  const x=-.314,z=-11.42,w=65.7,d=28.072,h=9.186
  shell(x,z,w,d,h,0xdfdacf)
  // Wide-span segmental trusses with a ventilating ridge at the crown.
  row(3,w/3,(u,index)=>{
    const X=x+u,segments=low?6:12
    const sample=t=>[X+w/6*t,h+3.863*(1-t*t)]
    for(let j=0;j<segments;j++){
      const t=j*2/segments-1,q=(j+1)*2/segments-1
      const [a,y]=sample(t),[B,H]=sample(q)
      sheet(A,a,y,B,H,z,d+.774,j===2||j===9?sky:0x7c949b)
      pair(s=>{
        const Z=z+s*d/2
        A.T([X,h-.03,Z],[a,y,Z],[B,H,Z],0xe7dbc4)
        if(!low){
          sheet(A,a,y,B,H,Z+s*.122,.377,C.pale,.296)
          for(const v of [2.105,5.113,8.114,11.011,14.037])sheet(A,a,y+.108,B,H+.108,z+s*v,.094,zinc,.081)
        }
      })
    }
    b(X,h+3.989,z,2.128,.853,d-.337,C.navy)
    b(X,h+4.468,z,2.494,.178,d-.086,white)
    pair(s=>{
      b(X,h-2.369,z+s*d*.501,w/3,.689,.399,0xcb642e)
      b(X,h-.049,z+s*d*.501,w/3+.04,.282,.402,C.stone)
      if(!low)row(5,3.71,k=>{
        const H=h+1.301-k*k*.0148
        b(X+k,H,z+s*d*.506,3.284,1.052,.134,C.navy)
        row(4,.653,u=>b(X+k+u,H,z+s*(d*.5+.242),.084,1.086,.115,zinc))
      })
    })
    row(2,12.728,s=>vent(X+3.76,h+3.58,z+s,2))
  })
  for(let i=0;i<4;i++){
    const f=wall(x,z,w,d,i),n=i%2?7:17
    row(n,(f.span-1.579)/n,u=>{
      window(f,u,h-1.193,(f.span-2.879)/n,1.453,4,iron,false)
      if(i)window(f,u,3.628,(f.span-1.8)/n-.398,2.417,3,C.frame,false)
      if(!low&&i)f.box(u-(f.span-1.579)/n/2,3.072,.334,.217,5.925,.349,C.pale)
    })
  }
  loadBay(A,22.724,2.631,3,6.277,C.clay)
  const face=wall(x,z,w,d,0)
  for(const X of [-24.5,6]){
    const n=X<0?4:3
    row(n,3.78,u=>window(face,X+u,4.3,3.477,1.884,3,C.iron,false))
    row(n+1,3.78,u=>face.box(X+u,.5*6,.314,.189,5.966,.418,C.ivory))
    face.box(X,2.86,.28,n*3.78,.225,.497,C.clay)
  }
  // Front inspection building with two glazed floors and a cantilevered eave.
  const X=-8.5,Z=8.132,W=16.039,D=11.296
  shell(X,Z,W,D,7.037,C.ivory)
  for(const j of [0,1,3]){
    const f=wall(X,Z,W,D,j)
    for(const y of [1.815,5.215]){
      row(j?4:5,(f.span-1.07)/(j?4:5),(u,i)=>{
        if(!j&&y<3&&i===2)entry(f,u,.026,2.778,2.842)
        else window(f,u,y,(f.span-1.07)/(j?4:5)-.168,2.673,3,C.iron,false)
      })
      f.box(0,y+1.534,.316,f.span+.594,.276,.859,white)
    }
  }
  flat(X,7.135,Z,W,D,C.clay)
  canopy(X,3.176,Z+D*.5+1.29,7.14,3.231,C.clay)
  row(2,4.882,u=>vent(X+u,7.313,Z-1.651,3))
  // Vehicles awaiting inspection, intentionally simplified at the human scale.
  for(const [X,Z,w,n] of [[-24.83,11.234,14,5],[5.633,8.549,10.618,4]]){
    b(X,.051,Z,w,.059,14.29,0x838b87)
    row(n+1,w/n,u=>b(X+u,.097,Z,.098,.029,13.779,C.ivory))

  }
}

