import {shade} from '../mesh.mjs'
import {row,pair,transform} from './craft.mjs'
import {face,shutters,rail,nameboard,lantern} from './eastDetail.mjs'
import {roof} from './eastRoof.mjs'

const pi=Math.PI
export const height=3.18
function bars(f,x,y,z,w,h,n,c){
  row(n,w/n,u=>face(f,x+u,y,z,.044,h,c))
}
function pane(a,f,x,y,w,h,large=false,rich=true){
  const {wood,low,jp,post,g,R,stucco}=a,b=f.box
  const accent=jp&&g===2?0xb74a20:wood
  const z=.167
  const c=jp&&g<=3&&!large&&R()<.42?0xeacfa0:[0x44616a,0x436879,0x53818d,0x42646e][Math.floor(R()*4)]
  face(f,x,y,.054,w+.094,h+.102,post)
  if(low){face(f,x,y,.088,w-.126,h-.145,c);return}
  if(!rich){
    face(f,x,y,.092,w-.093,h-.114,c)
    face(f,x,y,.127,.052,h,accent)
    face(f,x,y+h*.189,.135,w,.047,accent)
    b(x,y-h*.5-.04,.112,w+.193,.123,.251,stucco?a.plinth:accent)
    return
  }
  const n=stucco?2:Math.max(2,Math.round(w/.824))
  const pitch=w/n
  const T=y+h/2,B=y-h/2
  row(n,pitch,(u,i)=>{
    const e=x+u
    face(f,e,y,.092,pitch-.054,h-.105,c)
    if(i)face(f,e-pitch*.5,y,z,.072,h,accent)
    if(a.town||jp&&!stucco&&!large){
      if(a.town&&large){
        bars(f,e,y,z,pitch-.095,h,6,post)
        face(f,e,y+.095,z+.004,pitch,.056,wood)
      }else{
        bars(f,e,y,z,pitch-.114,h,2,post)
        for(let j=1;j<=5;j++)face(f,e,B+j*h/6,z+.008,pitch,.038,wood)
      }
    }else if(stucco){
      face(f,e,y,z,.038,h,accent)
      for(let j=1;j<=3;j++)face(f,e,B+j*h/4,z+.011,pitch,.043,accent)
    }else if(!large){
      const u=pitch*.258
      for(const t of [-1,1]){
        face(f,e+t*u,y,z,.039,h,post)
        for(const s of [-1,1]){
          face(f,e+t*u,y+s*h*.323,z+.003,.093,h*.175,accent)
          face(f,e+t*u,y+s*h*.396,z+.007,u*1.568,.051,accent)
          face(f,e+t*u,y+s*h*.25,z+.005,u*1.561,.039,accent)
        }
      }
      face(f,e,y+.083,z+.009,pitch,.059,wood)
    }
  })
  b(x,T+.038,.139,w+.216,.122,.169,accent)
  b(x,B-.055,.14,w+.244,.134,.268,stucco?a.plinth:accent)
  pair(t=>b(x+t*(w*.5+.037),y,.125,.092,h,.151,accent))
  if(stucco){
    pair(t=>shutters(a,f,x+t*(w*.5+.264),y,.094,.298,h-.031,jp?a.post:a.wood))
    b(x,T+.144,.123,w+.571,.096,.296,0xfdeccf)
  }else if(a.kura){
    pair(t=>b(x+t*(w*.5+.233),y,.046,.291,h+.022,.151,0x473d36))
  }else if(!jp){
    b(x,T-.192,.164,w,.073,.089,post)
    if(large)bars(f,x,T-.109,.184,w,.182,Math.ceil(w/.121),accent)
  }
}
function door(a,f,x,w,shop){
  const {wood,post,jp,low,tang}=a,b=f.box
  const y=.256,h=2.304
  const c=tang||!jp&&a.g===0?0x933727:wood
  b(x,y+h*.5,.047,w,h,.193,post)
  if(!low){
    const paneW=w*.5-.114
    pair(t=>{
      const u=x+t*w*.241
      b(u,y+h*.491,.157,paneW,h-.188,.097,c)
      if(jp||shop){
        face(f,u,1.57,.214,paneW-.09,1.468,jp&&!shop?0xc9b896:0x304b55)
        bars(f,u,1.57,.226,paneW-.095,1.476,Math.ceil(w/.381),post)
        for(let i=-2;i<=2;i++)face(f,u,1.576+i*.302,.237,paneW,.038,c)
      }else{
        for(const v of [.815,1.926]){
          const l=paneW*.795
          b(u,v,.205,l,.875,.066,shade(c,1.162))
          face(f,u,v,.242,l-.113,.768,shade(c,.862))
          if(a.g===0)for(let j=0;j<3;j++)row(3,l*.34,d=>f.beam([u+d,v+(j-1)*.287,.241],[u+d,v+(j-1)*.287,.269],.028,0xd6a056,6))
        }
      }
      b(x+t*.149,1.276,.247,.051,.404,.08,0xd69f5b)
    })
    b(x,.257,.173,w+.153,.111,.224,wood)
    b(x,2.577,.182,w+.252,.144,.233,c)
    if(shop&&jp){
      const n=5
      row(n,w/n,(u,i)=>{
        const H=.553+.028*(i%2)
        b(x+u,2.483-H*.5,.401,w/n-.016,H,.047,a.town?a.accent:0x394b4e)
        face(f,x+u,2.392,.429,w/n-.017,.027,0xe2ca94)
        if(i===2)f.beam([x,2.17,.427],[x,2.17,.444],.126,0xf9ddb1,12)
      })
    }
  }
}
function post(a,f,x,z,H,rich){
  const {low,wood,stone,jp,tang}=a,b=f.box
  const cap=Math.min(.3,H*.153)
  if(tang||a.vermilion)f.cyl(x,H/2,z,.11,.166,H,wood,low?6:10)
  else b(x,H*.5,z,.166,H,.175,wood)
  b(x,.193,z,.286,.386,.285,stone)
  if(low)return
  b(x,H-.19,z,.354,.16,.267,a.post)
  if(tang||a.vermilion)b(x,.438,z,.264,.179,.244,a.post)
  if(!rich)return
  b(x,H-.078,z,.515,.155,.226,shade(wood,1.087))
  if(tang||a.vermilion){
    b(x,H-.334,z,.261,cap,.247,a.post)
    b(x,H-.412,z,.571,.129,.189,a.accent)
    pair(t=>{
      b(x+t*.239,H-.268,z,.15,.215,.241,wood)
      b(x+t*.246,H-.182,z,.373,.089,.231,a.vermilion?a.wash:0x2d685a)
      b(x+t*.315,H-.079,z,.239,.105,.249,wood)
    })
  }else if(!jp)pair(t=>f.beam([x,H-.519,z],[x+t*.475,H-.059,z],.063,a.post,4))
}
function shuttered(a,f,x,w){
  const b=f.box,h=2.41
  b(x,1.441,.365,w-.069,h,.09,0x606e6c)
  b(x,2.69,.398,w,.215,.284,0x363a39)
  if(a.low)return
  row(19,.121,y=>b(x,1.442+y,.423,w-.09,.027,.035,0x818d89))
  b(x,.314,.419,w,.104,.069,0x364047)
  b(x,1.427,.461,.998,.379,.035,0xfdf4da)
  face(f,x,1.423,.486,.776,.085,0x9e4b37)
}
// A small cantilevered canopy behind a recessed colonnade or arcade.
function skirt(a,f,w,y,dept,base,c){
  const {low,tea}=a,b=f.box
  const d=dept+.116
  b(0,y+.143,d*.5,w+.219,.122,d+.096,c,0,.229)
  b(0,y+.143-d*.11,d,w+.266,.163,.136,base)
  b(0,y+.081-d*.11,d-.031,w+.286,.081,.114,tea?0xb57940:a.wood)
  if(low)return
  const n=Math.ceil(w/.322)
  row(n,w/n,(u,i)=>{
    b(u,y+.212,d*.5,.053,.048,d,shade(c,1.22),0,.229)
    if(i%2===0)b(u,y+.013,d*.5,.104,.118,d-.054,a.post,0,.232)
  })
}
function arc(a,f,x,y,z,w){
  const b=f.box,r=w/2,c=0xfff4db
  const pt=(j,q,z0)=>[x-Math.cos(j*pi/12)*q,y+Math.sin(j*pi/12)*q*.64,z+z0]
  if(!a.low)for(let j=0;j<12;j++){
    const X=v=>x-Math.cos(v*pi/12)*r
    const A=pt(j,r,.071),B=pt(j+1,r,.071)
    f.quad(A,B,[X(j+1),y+r*.659+.025,z+.071],[X(j),y+r*.659+.025,z+.071],a.wash)
    f.quad(pt(j,r,.093),pt(j+1,r,.093),pt(j+1,r+.196,.093),pt(j,r+.196,.093),c)
    f.quad(pt(j,r,-.222),pt(j+1,r,-.222),B,A,c)
  }
  b(x,y+r*.666+.081,z,w+.066,.194,.442,a.plinth)
}
function veranda(a,f,width,n,h,rise,porch,deck=true){
  const b=f.box,z=porch-.074,step=(width-.543)/n
  const H=rise-.161
  if(deck){
    b(0,h+.108,z*.5,width+.107,.183,z+.26,a.stucco?a.plinth:a.wood)
    if(!a.low&&!a.stucco)row(8,z/8,u=>face(f,0,h+.094+u*.029,z+.137,width,.016,a.post))
  }
  const v=transform(f,0,h,0)
  row(n+1,step,x=>post(a,v,x,z,H,true))
  if(a.stucco){
    if(!a.jp&&h===0){
      row(n,step,x=>arc(a,f,x,2.232,z,step-.076))
      row(n+1,step,x=>{
        b(x,1.181,z,.434,2.362,.399,0xfff3d8)
        b(x,2.227,z,.584,.183,.53,a.plinth)
      })
    }
  }
  // Never rail off the door under a covered ground-floor gallery.
  if(h>0){
    if(a.low)rail(a,f,0,h,z,width-.294)
    else row(n,step,x=>rail(a,f,x,h,z,step-.069))
  }
  b(0,h+H-.044,z,width+.091,.204,.262,a.wood)
  if(!a.low)b(0,h+H-.231,z,width+.155,.194,.175,a.tang?0x3b6e5c:a.post)
}
// All names, operable shutters, slats and woodwork use a local facade origin.
function facade(a,f,w,rises,o,side){
  const {low,wood,post:frame,jp,stucco,g}=a,b=f.box
  const front=side===0,back=side===2
  const staffed=front&&o.shop
  const home=front&&o.entry!==false
  const bay=front?o.bays:undefined
  const scale=front?2.949:3.673
  const count=bay||Math.max(1,Math.round(w/scale/2-.5)*2+1)
  const step=(w-.464)/count
  const porch=front?o.porch:0
  const edge=(front||back)&&!stucco&&!a.kura&&!a.hui
  let top=0
  for(const [j,h] of rises.entries()){
    const y=top
    top+=h
    const deck=porch&&(j===0||o.balconies)
    const lower=staffed&&!j
    const doorIndex=home&&j===0?Math.floor(count/2):-1
    if(stucco){
      b(0,y+.149,.037,w+.18,.302,.171,a.plinth)
      b(0,top-.183,.079,w+.25,.193,.215,0xfff2d9)
      if(!low&&jp){
        row(7,h/7,u=>face(f,0,y+h*.5+u,.052,w-.512,.021,shade(a.wash,.82)))
      }
    }else{
      if(edge||j>0)b(0,top-.178,.049,w+.107,.184,.155,wood)
      if(!low&&edge)b(0,y+.538,.072,w-.132,.133,.092,frame)
      if(!low&&a.town)b(0,y+.424,.049,w-.116,.397,.102,a.post)
    }
    row(count,step,(x,i)=>{
      const doorHere=i===doorIndex
      const large=lower||(!stucco&&(a.town||a.tea||a.vermilion||a.tang)&&front)
      const paneW=Math.min(step*(large?.867:stucco?.538:.714),large?3.734:stucco?1.79:2.84)
      if(lower&&a.vacant)shuttered(a,f,x,step-.068)
      else if(doorHere)door(a,f,x,Math.min(step-.235,staffed?2.669:2.26),staffed)
      else if(!o.unlit||front){
        const H=lower?2.097:large?1.941:a.kura?1.113:stucco?1.681:1.659
        const Y=y+Math.min(h-.424-H/2,lower?1.516:large?1.632:1.716)
        pane(a,f,x,Y,a.kura&&!front?paneW*.602:paneW,H,large,front||(!low&&back&&rises.length<=2&&!staffed))
      }
      if(edge&&(i===0||!low)){
        const u=x-step*.5
        b(u,y+h*.5,.09,.154,h-.096,.166,frame)
        if(!low&&(a.vermilion||a.tang))b(u,top-.326,.091,.373,.178,.246,a.accent)
      }
      if(!lower&&jp&&stucco&&front&&!deck&&!doorHere&&!low&&j>0)rail(a,f,x,y+.204,.287,paneW+.341,a.post)
    })
    if(edge)b(count*step/2,y+h*.5,.09,.154,h-.096,.166,frame)
    if(deck)veranda(a,f,w,count,y,h,porch,!stucco||j>0)
    if(front&&(lower||j===0&&o.label)){
      const z=deck?porch+.156:.281
      if(!a.vacant)nameboard(a,f,0,y+h-.473,z,Math.min(4.248,w-.456),.55,'shop')
      if(!low&&staffed&&!a.vacant&&w>6.5){
        pair(t=>{
          const X=t*Math.min(w*.352,3.178)
          b(X,h-.719,z,.033,.686,.043,frame)
          lantern(a,f,X,h-1.161,z,!jp)
        })
      }
    }
    if(front&&j<rises.length-1&&(deck||o.canopy||edge&&!a.kura)){
      const depth=deck?porch+.321:staffed?1.129:.731
      skirt(a,f,w,top-.103,depth,a.dark,a.roof)
      if(deck&&stucco)b(0,top-.22,porch*.5,w+.192,.407,porch+.466,a.wash)
    }
    if(!front&&a.town&&j===0&&!low&&back)skirt(a,f,w,top-.129,.489,a.dark,a.roof)
  }
  return top
}
function parapet(a,k,w,d,H){
  const b=k.box,colour=0xfff0d7
  b(0,H+.146,0,w+.481,.289,d+.458,colour)
  b(0,H+.292,0,w-.015,.084,d-.016,a.stone)
  pair(t=>{
    b(t*(w/2-.056),H+.523,0,.133,.51,d,a.wash)
    b(0,H+.523,t*(d/2-.055),w,.514,.139,a.wash)
    b(t*(w/2-.056),H+.815,0,.251,.132,d+.14,colour)
    b(0,H+.815,t*(d/2-.055),w,.132,.236,colour)
  })
  if(w>10&&d>7){
    // Roof access pavilion, louvered ventilation and small water storage.
    const x=-w*.226,z=-d*.219
    b(x,H+1.311,z,3.157,1.993,3.214,a.wash)
    b(x,H+2.391,z,3.528,.201,3.592,colour)
    b(x,H+1.215,z+1.661,1.199,1.744,.132,a.post)
    b(w*.233,H+.561,z,3.127,.454,2.224,a.granite)
    pair(t=>{
      const u=w*.233+t*.789
      k.cyl(u,H+1.472,z,.657,.659,1.357,a.wood,10)
      if(a.low)return
      k.cyl(u,H+2.178,z,.516,.708,.197,a.post,10)
      row(4,.367,v=>k.cyl(u,H+1.448+v,z,.686,.685,.047,a.post,10))
    })
    if(!a.low)row(6,.213,v=>face(k,x,H+1.363+v,z+1.738,.967,.095,a.wood))
  }
  const f=transform(k,0,H+.489,d/2),c=a.wood
  const W=Math.min(w*.427,5.732)
  const lift=a.v%3
  f.box(0,.525,0,W,.923,.324,a.wash)
  if(lift===1){
    f.tri([-W/2,.982,.125],[W/2,.982,.125],[0,1.953,.125],colour)
    pair(t=>f.beam([t*W/2,.97,.14],[0,1.941,.14],.113,a.stone,4))
  }else if(lift===2){
    f.box(0,1.023,0,W*.649,.633,.294,colour)
    f.box(0,1.485,0,W*.361,.334,.287,a.wash)
  }else{
    f.beam([0,.852,-.127],[0,.852,.157],.724,colour,18)
    f.beam([0,.852,.138],[0,.852,.195],.514,c,16)
  }
  if(a.low)return
  pair(t=>{
    f.box(t*W*.5,.653,0,.263,1.22,.353,colour)
    f.cyl(t*W*.5,1.369,0,.076,.197,.218,c,8)
    const span=(w-W)*.432
    row(Math.ceil(span/.524),span/Math.ceil(span/.524),u=>f.box(u+t*(W*.5+span*.572),.088,.126,.214,.241,.076,c,0,0,.785))
  })
  row(7,W*.11,(u,i)=>f.box(u,.644,.183,.154,.167+i%2*.242,.068,c,0,0,.785))
}
// Local X is the frontage width, Z runs to the doorstep. Wings and
// additional blocks share the same height datums with the main structure.
export function house(a,x,z,w,d,n,o={}){
  const {jp,g,k,low,tang,stucco,vermilion}=a
  const f=transform(k,x,o.y||0,z,o.r||0),b=f.box
  const rises=Array.from({length:n},(_,i)=>i?(o.H||height):(o.base||(o.shop||o.label?3.619:height)))
  const top=rises.reduce((s,h)=>s+h,0)
  const shape=o.roof||(stucco&&!jp?'parapet':a.hui?'steps':vermilion?'irimoya':tang||jp&&stucco||a.tea?'hip':'gable')
  const wash=o.tint||a.wash,plinth=a.granite
  b(0,.198,0,w+.123,.387,d+.12,plinth)
  b(0,(top+.369)*.5,0,w,top-.369,d,wash)
  b(0,top-.109,0,w+.271,.211,d+.266,stucco?0xfff5df:a.wood)
  for(let side=0;side<4;side++){
    if(o.omit?.includes(side))continue
    const r=side*pi*.5,D=(side%2?w:d)*.5
    const wall=transform(f,D*Math.sin(r),0,D*Math.cos(r),r)
    facade(a,wall,side%2?d:w,rises,o,side)
  }
  const gable=shape==='gable'||shape==='steps'
  const e=o.eave??(a.kura?.346:tang||vermilion?1.018:.657)
  const side=shape==='steps'?.218:gable?.373:e
  const projected=o.porch&&(n===1||o.balconies)?o.porch*.5:0
  const D=d+projected*2,W=w
  const dz=D>d?projected:0
  const wRoof=W+2*(D>W?e:side),dRoof=D+2*(D>W?side:e)
  const rise=o.rise||Math.min(3.26,Math.min(wRoof,dRoof)*(tang?.237:a.tea?.174:.242))
  if(shape==='parapet')parapet(a,f,w,d,top)
  else roof(a,f,0,top+.258,dz,wRoof,dRoof,rise,shape)
  if(stucco||a.kura)pair(t=>pair(s=>{
    b(t*(w/2-.158),top/2,s*(d/2-.149),.427,top,.417,stucco?0xfff0d3:a.post)
    if(!low&&a.kura)b(t*(w/2-.154),.374,s*(d/2-.149),.521,.761,.528,a.stone)
  }))
  if(a.kura&&!low){
    for(let j=0;j<4;j++){
      const W=j%2?d:w,D=j%2?w:d
      const r=j*pi*.5
      const t=transform(f,Math.sin(r)*D/2,0,Math.cos(r)*D/2,r)
      row(3,.24,(u,i)=>{
        const count=Math.floor((W-.45)/.468)
        row(count,.468,x=>{
          const X=x+(i%2?.114:-.114)
          if(j===0&&Math.abs(X)<1.626&&o.entry!==false)return
          t.box(X,.58+u,.043,.257,.257,.061,0x484741,0,0,pi/4)
        })
      })
    }
  }
  return {top,front:z+d/2,x,z,w,d}
}

