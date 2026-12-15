// Individually laid out courtyard lots, terraces and high streets.
import {shade} from '../mesh.mjs'
import {row,pair,transform} from './craft.mjs'
import {garden,steps,pave,lanternPost,lantern,face,rail,fence} from './eastDetail.mjs'
import {roof} from './eastRoof.mjs'
import {house} from './eastHouse.mjs'

const pi=Math.PI
function wall(a,x,z,w,angle=0,h=1.782){
  const {jp,k,low,kura,stone,wood,dark}=a
  const f=transform(k,x,0,z,angle),b=f.box
  const c=!jp&&a.g===0?0x948b7f:a.wash
  b(0,.169,0,w,.338,.326,a.granite)
  b(0,h*.5+.113,0,w,h-.182,.237,c)
  b(0,h,0,w+.173,.136,.422,dark)
  if(low)return
  pair(s=>b(0,h+.128,s*.142,w+.201,.128,.317,a.roof,0,s*.466))
  b(0,h+.244,0,w+.266,.115,.132,a.tile)
  const n=Math.ceil(w/.254)
  row(n,w/n,u=>{
    pair(s=>b(u,h+.178,s*.142,.053,.058,.344,a.tile,0,s*.466))
  })
  if(kura){
    b(0,.64,0,w,.734,.294,0x373938)
    row(Math.floor(w/.476),.475,u=>{
      for(const y of [.44,.785])b(u,y,.143,.279,.279,.028,stone,0,0,pi/4)
    })
  }else if(!jp&&a.g===0){
    const n=Math.floor(h/.154)
    row(n,.154,v=>face(f,0,h/2+v,.124,w,.018,shade(stone,.811)))
  }
  if(jp&&!kura)row(Math.ceil(w/2),w/Math.ceil(w/2),u=>b(u,h*.5,0,.134,h,.328,wood))
}
export function gate(a,x,z,W,h=2.569){
  const {k,low,stone,wood,post,accent,hui,tang}=a,b=k.box
  const wide=tang||a.vermilion
  const paint=hui?stone:wood
  b(x,h-.121,z,W+.555,.289,.583,paint)
  pair(t=>{
    const u=x+t*W/2
    b(u,h*.5,z,.264,h,.374,paint)
    b(u,.308,z,.396,.616,.529,a.granite)
    if(low)return
    b(u,h-.244,z,.513,.314,.486,hui?0xc5beb0:post)
    b(u,h-.431,z,.629,.115,.437,paint)
    b(u,.699,z,.464,.17,.492,paint)
    if(wide||hui)pair(s=>b(u+.244*s,h-.199,z,.197,.327,.477,hui?a.plinth:accent))
    if(!a.jp)lantern(a,k,u+.432*t,h-.46,z+.456,!hui)
    else b(u,h-.318,z+.234,.131,.151,.077,accent)
  })
  if(hui){
    b(x,h+.314,z,W+.472,.938,.314,a.plinth)
    b(x,h+.362,z+.164,W+.298,.57,.113,a.granite)
    row(9,.261,u=>b(x+u,h+.346,z+.229,.161,.156,.042,stone,0,0,.785))
    b(x,h+.739,z,W+.726,.152,.584,stone)
  }
  roof(a,k,x,h+(hui?1.047:.283),z,W+1.62,wide?2.552:1.596,.632,wide?'hip':'gable')
}
function court(a,gateW=2.661,side=true){
  const z=8.49
  pair(t=>{
    const end=t*gateW*.5
    const w=9.061-t*end
    wall(a,end+t*w*.5,z,w,0,a.kura?1.995:1.819)
    if(side)wall(a,9.046*t,0,17.317,-t*pi/2)
  })
  gate(a,0,z,gateW)
}
function path(a,front,end=9.961,w=2.626){
  if(front<end)pave(a,0,(front+end)/2,w,end-front,a.tea?1:0)
  steps(a,0,front,w+.489)
}
function bridge(a,x,z,l,h,r=0){
  const f=transform(a.k,x,h,z,r),b=f.box
  b(0,.05,0,l,.192,1.693,a.wood)
  pair(s=>{
    rail(a,f,0,0,.77*s,l-.096)
    row(4,l*.32,u=>b(u,1.641,.73*s,.158,3.162,.152,a.wood))
    b(0,3.082,.73*s,l,.203,.243,a.post)
  })
  roof(a,f,0,3.416,0,l+.25,2.82,.646,'gable')
}
function lawn(a,x,z,w,d,n=1,s=.86){
  garden(a,x,z,w,d,n,s,0,a.tea||a.kura)
}
function nook(a,x,z){
  const {k,low}=a
  if(low)return
  const f=transform(k,x,0,z)
  f.cyl(0,.282,0,.441,.335,.45,a.granite,12)
  f.cyl(0,.495,0,.324,.324,.071,0x518384,12)
  f.cyl(.155,.624,-.455,.049,.052,1.19,0x919542,8)
  f.beam([.155,1.016,-.46],[.033,.942,-.108],.057,0xb7aa61,8)
}
export function residenceLot(a){
  const {e:{serial:s,floors:n},jp,k}=a
  const r=pi*.5
  if(s===1){
    house(a,0,-5.357,14.51,5.317,n,{porch:1.195,bays:5})
    pair(t=>{
      house(a,t*6.689,2.448,7.839,3.645,1,{r:-t*r,bays:3,entry:t<0})
      lawn(a,t*3.157,2.641,1.992,3.587,t<0?jp?3:1:false,.89)
    })
    path(a,-1.634)
    if(jp){fence(a,-5.238,8.17,6.941);lanternPost(a,3.582,6.713)}
    else court(a,2.779)
  }else if(s===2){
    house(a,0,-4.256,13.943,7.24,n,{bays:5,porch:1.224})
    house(a,-6.67,3.519,6.14,3.383,1,{r:r,entry:false})
    lawn(a,5.36,3.484,4.938,5.68,jp?2:0,1.071)
    path(a,.682,4.09)
    pave(a,-1.311,3.116,3.97,1.809,1)
    pave(a,-2.743,5.064,1.685,2.087,1)
    pave(a,-1.114,6.901,4.936,1.767,1)
    pave(a,0,8.872,2.456,2.164,1)
    curveWall(a)
    court(a,2.714)
  }else if(s===3){
    house(a,0,-4.376,12.84,6.779,n,{porch:1.016,bays:5})
    pair(t=>{
      bridge(a,t*5.768,3.116,6.949,.029,r)
      lawn(a,t*3.242,2.365,1.919,3.661,t<0?jp?2:0:false,.837)
      lawn(a,t*7.931,3.711,1.172,4.539,false)
    })
    path(a,.107)
    if(!jp)court(a)
    else{nook(a,2.299,6.789);lanternPost(a,-2.295,6.79)}
  }else if(s===4){
    house(a,0,-4.049,15.474,8.258,n,{bays:5,porch:1.154,balconies:true})
    path(a,1.287)
    pair(t=>{
      house(a,t*5.637,5.157,5.476,3.761,1,{bays:1,entry:false,roof:'gable'})
      lawn(a,t*4.739,8.592,5.311,1.589,false)
      lawn(a,t*7.254,1.725,1.889,1.99,t<0?jp?3:1:false,.782)
    })
    gate(a,0,5.086,3.416,3.084)
    if(!jp)pair(t=>wall(a,t*9.107,-.721,14.768,-t*r))
  }else if(s===9){
    house(a,-1.948,-4.229,10.676,7.507,n,{bays:3,porch:1.473})
    house(a,5.821,-1.234,11.872,4.467,n,{r:-r,entry:true,bays:5})
    lawn(a,-5.846,3.772,4.105,5.841,jp?3:0,1.161)
    pave(a,-.868,1.951,4.218,2.037,1)
    steps(a,-1.948,1.006,2.211)
    pave(a,0,6.496,2.258,6.923)
    court(a,2.653)
    lanternPost(a,2.764,4.078)
    nook(a,-2.357,5.394)
  }else if(s===10){
    house(a,0,-2.68,13.457,9.637,n,{porch:1.277,bays:5,balconies:true})
    path(a,3.448)
    pair(t=>{
      lawn(a,4.996*t,6.589,5.547,4.013,jp?t>0?2:0:t>0?1:4,.963)
      lanternPost(a,t*2.164,8.698)
    })
    if(jp)court(a,3.287,false)
    else{
      fence(a,0,-9.043,16.251)
      for(const t of [-1,1])fence(a,8.146*t,-3.857,10.459,r)
    }
  }else if(s===17){
    house(a,0,-1.534,12.822,11.94,n,{bays:5,porch:jp?1.118:.505})
    lawn(a,-5.346,6.619,4.986,2.348,jp?3:0,.827)
    lawn(a,5.346,6.619,5.377,2.348,false)
    path(a,jp?5.562:4.966)
    court(a,2.943)
    if(jp)nook(a,3.148,6.651)
  }else if(s===18){
    house(a,-4.614,-2.867,6.642,10.058,n,{porch:1.335})
    house(a,4.565,-2.586,6.578,9.566,n,{porch:1.308})
    bridge(a,0,.347,3.91,3.184)
    pave(a,0,4.449,11.92,1.978,3)
    for(const t of [-1,1])steps(a,t*4.601,3.497,2.422)
    pave(a,0,7.631,2.613,4.61)
    pair(t=>lawn(a,t*4.764,6.808,4.665,1.988,t<0?0:jp?3:1,.879))
    if(!jp)court(a,2.992)
    else{pair(t=>fence(a,t*5.581,8.621,6.75));lanternPost(a,2.571,6.826)}
  }else if(s===25){
    house(a,0,-4.479,14.685,7.733,n,{porch:1.288,bays:5})
    pair(t=>house(a,6.308*t,3.451,6.689,3.205,1,{r:-t*r,entry:false,bays:3}))
    lawn(a,2.937,3.827,1.798,2.377,0,.834)
    lawn(a,-2.937,3.827,1.798,2.377,jp?false:1,.732)
    path(a,.778)
    if(!jp)gate(a,0,7.491,3.704)
    else pair(t=>lanternPost(a,t*2.149,7.74))
  }else{
    house(a,0,-3.815,14.322,8.731,n,{porch:1.433,bays:5,roof:jp?'hip':'irimoya'})
    house(a,5.586,4.247,6.33,5.184,1,{r:-r,entry:false,bays:3})
    lawn(a,-4.78,4.861,5.187,4.621,0,1.112)
    path(a,2.001)
    if(jp){
      fence(a,-8.227,0,16.586,r,1.92);nook(a,-2.266,7.316)
      lanternPost(a,2.22,7.395)
    }else court(a,2.773)
  }
}
function curveWall(a){
  wall(a,.056,5.093,3.519,0,1.979)
  const {k}=a
  k.box(.056,1.147,5.223,1.577,.99,.113,a.stone)
  k.box(.056,1.147,5.291,1.422,.827,.043,a.plinth)
  k.box(.056,1.147,5.337,.516,.516,.074,a.post,0,0,.785)
}
function kiosk(a,x,z,w,food){
  const {k,low}=a,b=k.box
  b(x,.439,z,w,.853,.846,food?a.wood:0x966038)
  b(x,.887,z,w+.126,.113,1.007,0xdfb475)
  if(low)return
  row(8,w*.118,u=>b(x+u,.491,z+.434,.053,.674,.047,0x683f24))
  row(3,w*.327,(u,i)=>{
    b(x+u,1.004,z,w*.309,.143,.737,0x64361c)
    if(food){
      for(let j=-1;j<=1;j++)row(4,w*.073,v=>{
        k.cyl(x+u+v,1.128,z+j*.222,.086,.121,.166,[0xf4c258,0xe0652e,0x8ca64e][i],6)
      })
    }else{
      for(let j=0;j<3;j++)b(x+u,1.116+j*.095,z,w*.265,.075,.502,[0xc74226,0x42615e,0xe6c58d][(i+j)%3])
    }
  })
}
function parasol(a,x,z){
  const {k,low}=a
  k.cyl(x,1.222,z,.039,.039,2.454,a.wood,6)
  k.cyl(x,2.33,z,.093,1.444,.494,0xb43a25,12)
  k.cyl(x,2.071,z,1.445,1.448,.084,0xc58251,12)
  k.cyl(x,.772,z,.656,.668,.098,a.wood,12)
  if(low)return
  for(let i=0;i<3;i++){
    const r=i*pi*2/3
    k.cyl(x+Math.sin(r)*.935,.273,z+Math.cos(r)*.935,.229,.238,.512,a.post,8)
  }
}
export function shopLot(a){
  const {e:{serial:s,floors:n},jp,k,vacant,low}=a
  // Stepped footprints and recessed entries leave the centre of the pavement open.
  const layout={5:[15.116,11.914,-1.84],12:[14.712,9.372,-2.716],13:[12.653,13.962,-1.234],
    20:[13.348,12.52,-1.799],21:[12.942,10.319,-2.578],27:[16.541,9.236,-2.099],
    28:[14.57,11.649,-1.528],36:[15.952,12.489,-1.871],37:[18.786,13.611,-1.044],38:[12.285,11.2,-2.327]}
  const [w,d,z]=layout[s]
  const balcony=[5,12,27,28,37].includes(s)
  const P=a.stucco?1.928:balcony?1.526:1.083
  const side=21===s||38===s||13===s
  const opts={porch:P,shop:true,bays:w>16?7:5,balconies:balcony&&!a.stucco||jp&&a.stucco}
  if(a.tea)opts.roof=s===27?'hip':'gable'
  const wing=side?3.441:0
  house(a,0,z,w,d,n,opts)
  if(side){
    const X=-w*.5-wing*.5
    house(a,X,z+1.863,wing,d-.797,Math.max(1,n-1),{entry:false,omit:[1],bays:1,roof:a.stucco?undefined:'gable',eave:.322})
  }
  if(s===37&&jp)bell(a,0,n*3.18+.426+3.471,z)
  const front=z+d*.5+P
  path(a,front,9.94,4.252)
  if(!vacant){
    if(s===12||s===38){
      for(const t of [-1,1])parasol(a,t*4.516,front+2.479)
    }else{
      pair(t=>kiosk(a,t*w*.272,front+1.071,Math.min(w*.278,4.082),s===5||s===27||s===36))
    }
    if(!low&&s===13)row(5,.94,(u,i)=>{
      k.box(3.55+u,2.242,front-.133,.831,1.083,.065,[0xce6442,0x438771,0xf3e1bd][i%3])
    })
  }
  if(a.stucco&&!jp){
    const n=s===38?3:5
    row(n,w/n,(u,i)=>{
      const length=w/n-.218
      k.box(u,3.45,front+.489,length,.115,1.178,i%2?0xeed8ad:0x247362,0,.326)
      k.box(u,3.119,front+1.026,length,.209,.063,i%2?0xeed8ad:0x247362)
    })
  }
  for(const t of [-1,1]){
    lawn(a,t*9.813,7.719,2.377,2.963,t<0&&side?false:jp?(s%2?3:2):s%3===0?4:1,.853)
    if(!low)lanternPost(a,t*7.988,8.636)
  }
}
// A short octagonal lookout on western-influenced civic roofs.
export function bell(a,x,y,z){
  const {k,wood,post,roof,low}=a
  k.cyl(x,y+.351,z,1.41,1.67,2.271,wood,8)
  k.cyl(x,y+.634,z,1.433,1.433,1.257,0x56787b,8)
  if(!low)for(let i=0;i<8;i++){
    const r=i*pi*.25
    k.cyl(x+1.418*Math.sin(r),y+.674,z+1.418*Math.cos(r),.089,.117,1.52,wood,6)
  }
  k.cyl(x,y+1.41,z,1.754,1.55,.208,wood,8)
  k.cyl(x,y+1.976,z,.425,1.973,1.133,roof,8)
  k.cyl(x,y+2.552,z,.186,.521,.215,post,8)
  k.cyl(x,y+2.931,z,.021,.086,.784,post,6)
}
export function flats(a){
  const {e:{floors:n,serial:s},k,jp}=a
  if(s===11){
    pair(t=>house(a,t*7.248,-2.829,10.71,14.241,n,{porch:1.646,balconies:true}))
    bridge(a,0,-4.491,4.351,heightOf(n-1))
    lawn(a,-6.181,9.364,8.539,3.765,jp?3:1)
    lawn(a,6.181,9.364,8.539,3.765,jp?2:0)
  }else if(s===19){
    house(a,0,-3.764,8.739,12.444,n,{eave:.447,porch:1.192,balconies:true})
    pair(t=>house(a,t*8.875,-1.076,8.23,14.44,n,{omit:[t<0?1:3],bays:3,entry:false,eave:.521}))
    pair(t=>lawn(a,t*8.875,9.614,7.326,3.178,t<0?3:0,.964))
  }else{
    const x=s===33?0:s===34?-2.946:0
    const w=s===33?23.936:s===34?17.969:24.733
    const d=s===33?13.838:s===34?16.818:15.719
    const z=s===33?-2.119:s===34?-.681:-2.539
    house(a,x,z,w,d,n,{porch:s===35?1.816:1.496,balconies:s!==34,bays:s===33?9:7})
    if(s===34){
      house(a,8.433,-1.078,5.279,16.788,n-1,{bays:1,entry:false,omit:[3]})
      if(jp)bell(a,-2.946,n*3.18+3.548,z)
    }
    if(s===35&&jp)bell(a,0,n*3.18+3.449,z)
    if(s===35&&!jp)pair(t=>{
      k.box(t*7.972,n*3.18+.924,z+3.557,5.105,1.684,4.031,a.wash)
      roof(a,k,t*7.972,n*3.18+1.959,z+3.557,5.317,4.74,1.132,'hip')
    })
    pair(t=>lawn(a,t*8.576,10.812,8.497,2.616,jp?t===1?2:0:1,.927))
  }
  if(s===11){
    pave(a,0,7.188,17.081,2.184,3)
    pair(t=>steps(a,t*7.248,5.937,2.866))
    pave(a,0,10.631,4.426,4.631)
  }else{
    const x=s===34?-2.946:0
    if(x)pave(a,x,10.657,3.298,2.159,3)
    pave(a,0,9.66,4.426,6.59)
  }
  pair(t=>lanternPost(a,t*3.031,10.582))
}
function heightOf(i){return i*3.18}

