// Carpentry uses a bay grid. Roof corners turn up along both axes. Hip seams
// and the shadowed underside follow the same samples as the tiled surface.
import {pair,row,transform,atelier} from './craft.mjs'
import {shade} from '../mesh.mjs'
import {stone,cream,coping,plinth,iron,bronze,gold,glass,ink,green,slate,red,brick,wood,light,circle,crown,orb,plate,rail,arch} from './landmarkSite.mjs'

const tile=0x354754,verm=0xbb3c20,cedar=0x66341e,plaster=0xf4efdf,jade=0x147567,blue=0x205c78,ochre=0xd9912f
function eaves(k,y,w,d,h,c,low,jp=false,hip=.76){
  const lip=jp?.088:.142,flare=Math.min(w,d)*lip*.64
  const a=Math.max(0,w/2-Math.min(w,d)*hip/2),b=d/2
  const cap=jp?0x5d7378:shade(c,1.28),trim=jp?cedar:shade(c,.61)
  k.box(0,y-.121,0,w*.76,.274,d*.76,trim)
  for(let i=0;i<4;i++){
    const end=i%2,face=transform(k,0,0,0,i*Math.PI/2)
    const u0=(end?d:w)/2,u1=end?0:a,v=end?w/2:b,peak=end?a:0
    const P=(u,t,dy=0)=>[u*(u0+(u1-u0)*t),y+dy+h*t*(.46+.54*t)+flare*(1-t)*Math.abs(u)**3.1,v+(peak-v)*t]
    const n=low?4:Math.max(8,Math.min(27,Math.round(u0/.39))*2),m=low?2:4
    for(let j=0;j<n;j++){
      const l=2*j/n-1,r=2*(j+1)/n-1
      for(let f=0;f<m;f++){
        const p=f/m,q=(f+1)/m
        const tone=shade(c,low?1:.895+f*.026+(j%2)*.084)
        if(f===m-1&&u1===0)face.tri(P(l,p),P(r,p),P(0,1),tone)
        else face.quad(P(l,p),P(r,p),P(r,q),P(l,q),tone)
        if(!low&&j%2===0&&f%2===0)face.beam(P(l,p,.009),P(l,(f+2)/m,.009),.035,cap,4)
      }
      face.quad(P(l,0,-.243),P(r,0,-.243),P(r,0),P(l,0),trim)
      face.quad(P(l,0,-.243),P(l,.45,-.348),P(r,.45,-.348),P(r,0,-.243),jp?wood:cedar)
      if(!low){
        face.beam(P(l,0,-.043),P(r,0,-.043),.061,cap,5)
        if(j%2===0)face.beam(P(l,0,-.222),P(l,.31,-.28),.068,jp?plaster:gold,5)
      }
    }
    if(!low){
      for(let f=0;f<m;f++)face.beam(P(1,f/m,.097),P(1,(f+1)/m,.097),.118,cap,7)
      const [x,H,z]=P(1,0)
      face.cyl(x,H+.16,z,.082,.147,.41,jp?tile:gold,7)
      if(!jp)face.beam([x,H-.081,z],[x,H-.57,z],.027,bronze,4)
      if(!jp)face.cyl(x,H-.564,z,.091,.178,.185,gold,7)
    }
  }
  if(a>.12){
    k.box(0,y+h+.097,0,2*a+.51,.257,.391,cap)
    if(!low){
      k.box(0,y+h+.257,0,2*a+.68,.097,.443,trim)
      pair(s=>{
        k.box(s*(a+.065),y+h+.422,0,.467,.422,.319,cap,0,0,-s*.29)
        k.cyl(s*(a+.19),y+h+.701,0,.045,.131,.41,jp?gold:cap,6)
      })
    }
  }
}
function lantern(k,x,y,z,h,c=verm){
  k.cyl(x,y+h*.45,z,.025,.025,.53*h,cedar,5)
  orb(k,x,y,z,h*.334,h*.434,c,8)
  for(const t of [-1,1])k.cyl(x,y+t*h*.394,z,.194*h,.194*h,.087*h,gold,8)
  k.cyl(x,y-h*.55,z,h*.047,h*.068,h*.26,ochre,5)
}
function frame(k,x,y,z,w,d,h,n,low,jp,color,r,open,door){
  const post=jp?cedar:red
  const block=transform(k,x,y,z,r)
  if(!open)block.box(0,h*.5,0,w,h,d,color)
  block.box(0,h-.218,0,w+.649,.452,d+.649,post)
  block.box(0,.152,0,w+.459,.294,d+.459,coping)
  const a=atelier(block,0,low)
  for(let i=0;i<4;i++){
    const f=a.wall(0,0,w,d,i),cnt=i%2?Math.max(2,Math.round(n*d/w)):n,gap=f.span/cnt
    if(!open)row(cnt,gap,(u,j)=>{
      if(door&&i===0&&j===(cnt-1)/2){
        a.entry(f,u,.077,Math.min(3.12,gap-.75),Math.min(h-.87,3.72))
        return
      }
      const wide=gap*(jp?.68:.742),H=h*.595,bottom=h*.21,mid=bottom+H*.5
      f.box(u,mid,.046,wide,H,.147,jp?ink:cedar)
      if(low)return
      f.box(u,mid,.123,wide-.182,H-.193,.07,[glass,0x65777a,0x6e807b][(j+i)%3])
      const strips=Math.max(2,Math.floor(wide/.408))
      for(let v=1;v<strips;v++)f.box(u+wide*(v/strips-.5),mid,.167,.048,H-.071,.072,post)
      row(3,H*.235,v=>f.box(u,mid+v,.189,wide,.06,.063,post))
      f.box(u,bottom-.095,.141,wide+.172,.177,.322,post)
      if(!jp){
        f.box(u,mid+H*.5+.109,.127,wide+.223,.189,.246,jade)
        row(3,wide*.27,v=>f.box(u+v,mid+H*.5+.109,.252,.101,.105,.04,gold,0,0,Math.PI/4))
      }
    })
    if(low&&!open)continue
    row(cnt,gap,u=>{
      const p=u-gap*.5
      f.cyl(p,h*.5,.172,.14,.191,h,post,low?4:8)
      if(low)return
      f.cyl(p,.264,.17,.25,.34,.437,coping,8)
      f.box(p,h-.594,.188,.655,.199,.708,jp?wood:green)
      f.box(p,h-.399,.322,.386,.226,1.262,post)
      f.box(p,h-.213,.47,1.188,.174,.355,jp?plaster:gold)
    })
    if(!low)f.box(0,h-.265,.419,f.span,.126,.16,jp?wood:jade)
  }
}
function carpentry(a){
  const {k,b,cy,low,at,e,walk}=a
  const jp=e.theme===4
  function hall(x,z,w,d,y,floors,ht,n,c,options={}){
    const {r=0,open=false,door=true,wall=jp?plaster:cream,over=1.46,hip=.76,rise=3.38}=options
    for(let i=0;i<floors;i++){
      const Y=y+i*ht
      frame(k,x,Y,z,w,d,ht,n,low,jp,wall,r,open,door&&!i)
      if(i&&options.terrace){
        const f=at(x,Y,z,r)
        f.box(0,0,0,w+2.88,.331,d+2.88,wood)
        pair(t=>{
          rail(f,0,.17,t*(d/2+1.277),w+2.43,.978,jp?cedar:red,low)
          rail(transform(f,t*(w/2+1.225),0,0,Math.PI/2),0,.17,0,d+2.56,.978,jp?cedar:red,low)
        })
      }
    }
    const f=at(x,y+ht*floors,z,r)
    eaves(f,0,w+over*2,d+over*2,rise,c,low,jp,hip)
    if(!low&&door){
      pair(s=>lantern(f,s*(w/2-.63),-.936,d/2+.855,1.06,jp?light:verm))
    }
  }
  function deck(x,z,w,d,h,steps=true){
    b(x,h*.5,z,w,h,d,plinth)
    b(x,h-.105,z,w+.232,.228,d+.232,stone)
    if(!low){
      b(x,h*.38,z,w+.127,.119,d+.127,coping)
      row(Math.ceil(w/2),w/Math.ceil(w/2),u=>b(x+u,h*.46,z+d*.5+.04,.19,h*.81,.181,coping))
    }
    if(steps){
      const span=Math.min(w*.63,9.76)
      a.stairs(x,z+d*.5,span,h,Math.ceil(h/.215))
      pair(s=>rail(k,x+s*(w+span)*.25,h,z+d*.5-.34,(w-span)*.5-.36,.862,stone,low))
    }
  }
  function banner(x,y,z,w=5.24){
    if(!low)plate(k,x,y,z,w,1.036,e.name,true)
  }
  function shrine(x,z,base,r){
    const v=at(x,base,z,r)
    v.cyl(0,.61,0,.13,.248,1.22,coping,6)
    v.box(0,1.22,0,.787,.185,.787,plinth)
    v.box(0,1.517,0,.478,.5,.478,light)
    v.cyl(0,1.919,0,.111,.796,.478,plinth,4,Math.PI/4)
    v.cyl(0,2.23,0,.062,.143,.23,coping,7)
  }
  function ridge(x,z,y,w,rise,depth,c,angle=0){
    const v=at(x,y,z,angle)
    v.tri([-w/2,0,0],[w/2,0,0],[0,rise,0],plaster)
    pair(s=>{
      const peak=[0,rise,.162],edge=[s*w*.5,0,.162],back=[s*w*.5,0,-depth],top=[0,rise,-depth]
      const K=s>0?[peak,edge,back,top]:[peak,top,back,edge]
      v.quad(...K,c)
      v.beam(peak,edge,.165,c,8)
      if(!low){
        v.beam([0,rise-.262,.183],[s*(w*.5-.48),-.061,.183],.108,cedar,6)
        row(3,.127,u=>v.box(s*.21+u,.39,.058,.048,.619,.111,ink))
        for(let j=0;j<6;j++){
          const t=(j+.5)/6,dy=rise*(1-t*.72)*.774
          v.box(w*t*s*.327,dy*.5,.088,.093,dy,.131,cedar)
          v.beam([w*t*s*.5,rise*(1-t)+.039,.041],[w*t*s*.5,rise*(1-t)+.039,-depth],.036,slate,5)
        }
      }
    })
    v.box(0,.016,.093,w,.176,.233,cedar)
  }
  return {...a,jp,hall,deck,banner,shrine,ridge}
}
function pagoda(a,jp){
  const {k,at,low,cy,deck,banner,walk,shrine}=a
  const n=jp?5:9,sides=jp?4:8,pitch=jp?5.41:4.08,z=-1.82,base=1.396
  const c=jp?tile:jade
  deck(0,z,18.61,18.61,base)
  walk(0,14.051,6.72,7.52)
  pair(s=>{shrine(s*7.46,10.04,0,0);a.shrub(s*11.548,5.136,2.184,10.83,false)})
  for(let i=0;i<n;i++){
    const r=(jp?5.32:5.72)-i*(jp?.417:.301),y=base+i*pitch,h=pitch-.3
    const u=r*Math.tan(Math.PI/sides)
    const edge=2.094,v=at(0,y,z)
    v.cyl(0,h*.5,0,r/Math.cos(Math.PI/sides),r/Math.cos(Math.PI/sides),h,jp?plaster:0xe7bf75,sides,Math.PI/sides)
    circle(sides,r,(x,z1,r1,j)=>{
      const f=transform(v,x,0,z1,r1)
      f.box(0,.048,.363,2*u+.81,.275,1.124,jp?cedar:red)
      if(i>0&&!low)rail(f,0,.157,.722,2*u+.63,.729,jp?red:jade,low)
      const bays=jp?3:1,step=2*u/bays
      row(bays,step,(p,g)=>{
        const main=!i&&!j&&g===(bays-1)/2
        const h0=main?.059:.94,H=h-h0-.629
        f.box(p,h0+H*.5,.063,step*.622,H,.141,ink)
        if(low)return
        f.box(p,h0+H*.5,.141,step*.548,H-.177,.061,main?red:glass)
        row(3,step*.135,q=>f.box(p+q,h0+H*.5,.19,.057,H,.086,cedar))
        pair(s=>f.box(p,h0+H*(.5+s*.226),.201,step*.61,.069,.075,cedar))
        f.cyl(p-step*.5,h*.5,.097,.139,.162,h,jp?wood:red,8)
        f.box(p-step*.5,h-.434,.427,.64,.249,.865,wood)
      })
      if(!low)f.box(0,h-.286,.46,u*2+.38,.311,.384,jp?red:green)
      // The eaves are a fan of swept sections. Only the uppermost tier closes.
      const apex=i===n-1,outer=r+edge,inner=apex?0:r-.42
      const lift=apex?3.39:1.48,m=low?4:14
      const p=(t,d)=>[t*(outer+(inner-outer)*d)*Math.tan(Math.PI/sides),
        h-.078+lift*d+.606*Math.abs(t)**3*(1-d),edge+(inner-outer)*d]
      for(let b=0;b<m;b++){
        const t=2*b/m-1,T=2*(b+1)/m-1
        if(apex)f.tri(p(t,0),p(T,0),p(0,1),shade(c,b%2?.92:1))
        else f.quad(p(t,0),p(T,0),p(T,1),p(t,1),shade(c,b%2?.92:1))
        const left=p(t,0),right=p(T,0)
        f.quad([left[0],left[1]-.256,edge],[right[0],right[1]-.256,edge],right,left,cedar)
        if(!low){
          if(b%2===0)f.beam(left,p(t,1),.046,jp?slate:0x45946e,4)
          f.beam(left,right,.061,jp?slate:gold,4)
          f.beam([left[0],left[1]-.223,edge],[left[0]*.634,h-.344,0],.065,jp?wood:red,4)
        }
      }
      if(!low){
        f.beam(p(1,0),p(1,1),.119,jp?slate:gold,6)
        const [X,Y,Z]=p(1,0)
        f.beam([X,Y,Z],[X,Y-.664,Z],.024,bronze,4)
        f.cyl(X,Y-.665,Z,.071,.155,.202,gold,7)
      }
    })
  }
  const y=base+n*pitch+2.87
  cy(0,y+2.838,z,.049,.191,6.122,bronze,8)
  for(let j=0;j<9;j++)cy(0,y+.51+.399*j,z,.541-.036*j,.87-.056*j,.198,jp?iron:gold,low?6:12)
  orb(k,0,y+4.696,z,.314,.452,gold,8)
}
export function easternLandmark(site){
  const a=carpentry(site)
  if(a.jp)japan(a)
  else china(a)
}
function gatePier(k,x,z,height,c,low){
  k.box(x,.451,z,1.59,.902,2.45,plinth)
  k.box(x,1.018,z,1.25,.231,1.95,coping)
  k.box(x,height*.5,z,.675,height,.668,c)
  for(const h of [1.5,height*.65,height-.35])k.box(x,h,z,.861,.288,.837,stone)
  if(low)return
  pair(s=>{
    k.box(x,1.981,z+s*.471,.829,1.96,.363,stone)
    k.box(x,1.851,z+s*.673,.525,1.387,.106,coping)
    k.beam([x,1.31,z+s*1.05],[x,3.39,z+s*.27],.146,coping,6)
    k.box(x,height*.533,z+s*.348,.398,height*.43,.041,shade(c,.811))
  })
}
function paifang(k,low){
  for(let s of [-1,1]){
    gatePier(k,s*3.45,0,10.47,stone,low)
    gatePier(k,s*7.65,0,7.61,stone,low)
  }
  for(const i of [-1,0,1]){
    const u=transform(k,5.55*i,0,0),w=i?4.26:6.95,y=i?7.69:10.61
    for(let j=0;j<3;j++){
      const top=y-.74-j*.877
      u.box(0,top,0,w+.671,.404,.626,stone)
      if(!low){
        u.box(0,top,0,w-.72,.266,.657,jade)
        row(5,w*.151,x=>u.box(x,top,0,.168,.178,.713,gold,0,0,Math.PI/4))
      }
    }
    pair(t=>{
      u.beam([t*(w/2-.099),y-4.224,0],[t*w*.19,y-2.39,0],.195,coping,6)
      u.box(t*w*.427,y-.321,0,.96,.262,1.52,cream)
    })
    u.box(0,y-1.586,0,w*.479,1.139,.728,iron)
    if(!low)u.box(0,y-1.586,0,w*.405,.914,.785,gold)
    eaves(u,y,w+1.288,3.23,1.464,jade,low,false)
  }
}
function china(a){
  const {k,e,b,at,cy,low,hall,deck,banner,tree,walk,waterbed,rock,shrine}=a
  switch(e.serial){
    case 51:return pagoda(a,false)
    case 52:{
      // Brick gatehouse, open passage, parapet walk and a timber watch house.
      walk(0,0,6.3,35.2)
      pair(s=>{
        b(s*8.875,3.502,-.99,11.25,7,10.81,0x7f8685)
        b(s*8.875,1.016,-.99,11.91,1.973,11.292,plinth)
        if(!low){
          for(let t of [-1,1]){
            const face=at(s*8.876,0,-.99+t*5.42,t<0?Math.PI:0)
            for(let j=0;j<12;j++){
              face.box(0,2.29+.377*j,0,11.207,.019,.019,0x525f61)
              row(8,1.399,u=>face.box(u+(j%2?.36:-.25),2.1+.377*j,0,.021,.354,.022,0x656965))
            }
            for(let x of [-3.76,0,3.76])face.box(x,5.22,.039,.457,1.14,.135,ink)
          }
        }
      })
      arch(k,0,3.261,-.99,3.251,2.733,.591,11.432,stone,low)
      for(let j=0;j<12;j++){
        const x=(j-5.5)*6.5/12,lo=3.25+Math.sqrt(Math.max(0,1-(x/3.25)**2))*2.76
        b(x,(lo+7)/2,-.99,.544,7-lo,10.82,0x7e8684)
      }
      b(0,7.188,-.99,29.88,.477,11.418,coping)
      pair(t=>{
        b(0,7.735,-.99+t*5.52,29.86,.631,.459,plinth)
        row(19,1.581,x=>b(x,8.242,-.99+t*5.52,.938,.533,.514,plinth))
        row(7,1.539,z=>b(t*14.606,8.01,-.99+z,.511,1.152,.912,coping))
      })
      hall(0,-1,20.3,7.48,7.446,1,4.25,7,jade,{door:false,rise:2.92})
      hall(0,-1,14.09,5.43,12.899,1,3.713,5,jade,{door:false,rise:3.613})
      banner(0,7.068,4.864,4.24)
      pair(t=>{
        a.bed(t*9.664,9.579,9.726,6.617)
        tree(t*11.545,8.169,4.918);shrine(t*6.951,11.72,0,0)
        a.shrub(t*9.445,-10.771,11,1.742,false)
      })
      break
    }
    case 53:{
      walk(0,0,8.461,35.5)
      paifang(k,low)
      pair(s=>{
        paifang(at(0,0,s*10.678),low)
        row(4,7.009,z=>{
          a.bed(s*11.12,z,3.24,6.488)
          tree(s*11.12,z,4.83,0x436444)
        })
        row(6,4.742,z=>shrine(s*5.58,z,0,0))
      })
      break
    }
    case 54:{
      waterbed(0,-.6,28.19,31.44)
      const spans=[[0,4.832,11.01,Math.PI/2],[-4.18,-.596,8.425,0],[4.117,-.596,8.411,0],[-8.37,-5.625,10.11,Math.PI/2],[8.37,-5.625,10.11,Math.PI/2]]
      for(const [x,z,w,r] of spans){
        const f=at(x,0,z,r)
        f.box(0,.707,0,w+.441,.353,3.482,wood)
        row(4,w/3,u=>pair(t=>f.cyl(u,.373,t*1.379,.163,.197,.742,plinth,7)))
        hall(x,z,w,2.836,.878,1,3.131,3,jade,{door:false,open:true,r,over:.62,rise:1.149})
        pair(t=>rail(f,0,.897,t*1.415,w-2.881,.829,red,low))
      }
      pair(s=>{
        deck(s*8.37,-10.281,7.193,7.24,.991,false)
        hall(s*8.37,-10.281,5.391,5.264,.997,1,4.361,2,jade,{open:true,door:false,rise:3.489,hip:1})

        for(let i=0;i<4;i++)rock(s*(6.229+1.35*i),7.584+Math.cos(i*3.41)*2.339,.258,1.717,1.189+i*.37)
      })
      deck(0,10.364,7.41,6.606,.883)
      hall(0,10.364,5.751,5.318,.899,1,4.353,2,jade,{door:false,open:true,rise:3.946,hip:1})
      walk(0,16.39,4.657,2.839)
      break
    }
    case 55:{
      for(let i=0;i<4;i++){
        const r=14.653-i*1.66
        rock(0,-1.664,i*1.89,r,3.37,0x7a816e)
        circle(11,r*.837,(x,z,t,j)=>{
          if(z>0&&Math.abs(x)<3.62)return
          rock(x,z-1.334,i*1.895,2.177+(j%3)*.43,2.97+(j%4)*.34,j%2?0x77816a:0x8a857c)
          if(i<=1&&j%2===0)tree(x,z-1.334,4.44,0x43623a,i*1.893+2.051)
        })
      }
      deck(0,-2.277,13.84,12.171,8.739,false)
      for(let i=0;i<36;i++){
        const y=8.742-i*.242,z=3.983+i*.36
        b(0,y*.5,z,4.241,y,.386,stone)
        pair(s=>b(s*2.115,y+.197,z,.267,.429,.382,coping))
      }
      hall(0,-2.277,9.24,8.224,8.74,1,4.577,3,blue,{open:true,rise:2.58})
      hall(0,-2.277,7.646,6.311,14.05,1,4.255,3,blue,{open:true,rise:4.157})
      rail(k,0,8.739,-7.839,13.251,.969,red,low)
      break
    }
    case 56:{
      deck(0,-8.15,42.674,20.329,1.452)
      hall(0,-8.596,36.86,16.747,1.465,1,7.711,9,ochre,{over:2.55,rise:4.758,wall:0x993522})
      hall(0,-8.596,31.425,12.052,11.244,1,3.757,9,ochre,{over:2.42,rise:5.53,door:false,wall:0x8d3020})
      row(10,4.148,x=>{
        cy(x,5.198,1.295,.334,.417,7.587,red,low?6:12)
        cy(x,1.89,1.295,.618,.722,.83,stone,10)
        if(!low){
          b(x,8.441,1.32,1.03,.348,2.027,jade)
          b(x,8.766,1.32,1.823,.359,.891,green)
          b(x,2.411,1.295,.835,.193,.835,bronze)
        }
      })
      b(0,8.644,1.841,38.691,.424,.373,blue)
      banner(0,8.027,2.173)
      break
    }
    case 57:{
      waterbed(0,3.84,38.662,24.75)
      deck(0,-5.354,29.332,19.473,1.71,false)
      hall(0,-9.654,25.48,9.931,1.724,1,8.151,7,tile,{door:false,wall:0xb04b30})
      hall(0,-.431,17.15,9.625,1.722,1,9.013,5,jade,{open:true,rise:5.056,over:2.15})
      pair(s=>{
        hall(s*15.237,-1.915,7.23,16.671,1.145,1,5.18,3,tile,{r:Math.PI/2,door:false,rise:2.683})
        deck(s*15.237,-1.915,17.53,8.694,1.147,false)
        b(s*7.349,5.325,-2.44,2.252,7.191,1.761,red)
        for(let j=0;j<7;j++)b(s*(6.16+j*.391),5.338,-1.437,.267,7.191,.336,shade(red,j%2?1:.76))
        row(4,2.446,z=>lantern(k,s*9.612,8.94,z,1.53))
      })
      b(0,1.519,10.513,5.257,.376,13.92,wood)
      if(!low)row(7,.907,x=>b(x,5.112,-4.417,.925,6.673,.125,[red,gold,green][Math.abs(Math.round(x))%3]))
      pair(s=>{
        rail(k,s*10.54,1.724,4.319,8.827,1.067,red,low)
        rail(at(s*2.487,0,10.581,Math.PI/2),0,1.718,0,13.55,.85,red,low)
        row(6,2.527,z=>cy(s*2.032,.729,10.517+z,.192,.285,1.453,plinth,6))
      })
      a.stairs(0,17.47,5.339,1.707,8)
      banner(0,9.469,4.887)
      break
    }
    case 58:{
      deck(0,-4.13,30.85,23.74,1.899)
      hall(0,-4.13,26.65,19.72,1.899,1,5.481,7,tile,{rise:3.88,over:2.29})
      hall(0,-4.13,20.41,13.13,8.73,1,4.828,5,tile,{rise:3.27,over:2.27,door:false})
      hall(0,-4.13,14.19,8.13,14.776,1,4.749,5,tile,{rise:4.18,door:false})
      banner(0,6.325,6.141)
      walk(0,16.446,7.168,10.34)
      pair(s=>{
        waterbed(s*12.416,13.61,12.784,7.81)
        a.shrub(s*18.253,-3.092,2.35,25.371,false)
        for(const z of [-11.44,-2.772,6.233])tree(s*20.796,z,5.843,0x537237,0)
        shrine(s*5.07,16.21,0,0)
      })
      break
    }
    case 59:{
      deck(0,-12.441,37.935,12.771,.836)
      hall(0,-12.658,34.779,10.482,.836,1,5.811,9,slate,{rise:3.587,over:1.767})
      walk(0,8.39,6.246,26.856)
      pair(s=>{
        deck(s*15.923,5.363,8.295,21.31,.71,false)
        hall(s*15.923,5.363,19.49,7.013,.723,1,4.413,5,tile,{r:-s*Math.PI/2,rise:2.722})
        a.bed(s*7.181,4.242,5.592,14.851)
        row(3,5.232,z=>tree(s*7.238,z+4.19,4.132,0x748535))
        shrine(s*4.178,14.217,0,0)
      })
      banner(0,5.185,-7.094)
      break
    }
    case 60:{
      deck(0,-8.237,42.234,18.54,.855)
      hall(0,-8.222,38.739,14.316,.858,1,6.935,9,brick,{rise:4.117,over:2.241})
      pair(s=>{
        hall(s*14.431,7.585,12.317,9.588,.347,2,4.317,3,brick,{rise:3.787,terrace:true})
        a.bed(s*18.625,15.121,4.498,2.273)
        a.bench(s*12.889,15.651,0)
        for(let j=0;j<6;j++)lantern(k,s*(9.9+1.8*j),7.564,13.317,1.299)
        row(3,3.722,z=>cy(s*6.836,2.083,6.634+z,.154,.196,4.17,red,7))
        b(s*6.835,4.302,6.634,2.125,.253,11.124,green)
      })
      walk(0,12.273,6.269,18.665)
      banner(0,6.413,-.599)
      break
    }
  }
}
// Splayed dry-stone bases use the same battered outline on all four sides.
// A raised course and offset blocks make the incline visible under grazing light.
function rampart(k,x,z,w,d,h,low,top=.81){
  const n=low?1:Math.ceil(h/.71)
  const t=j=>1-(1-top)*(j/n)**.69
  for(let s=0;s<4;s++){
    const v=transform(k,x,0,z,s*Math.PI/2),span=s%2?d:w,depth=s%2?w:d
    const p=(u,j)=>[span*t(j)*u,h*j/n,depth*t(j)*.5]
    for(let j=0;j<n;j++){
      const m=low?1:Math.round(span/1.219)
      for(let i=0;i<m;i++){
        const c=shade(0x757a79,.744+.36*((i*3+j*7)%13)/13)
        const a=i/m-.5,b=(i+1)/m-.5
        v.quad(p(a,j),p(b,j),p(b,j+1),p(a,j+1),c)
      }
      if(!low&&j)v.beam(p(-.5,j),p(.5,j),.035,0x676862,4)
    }
  }
  k.box(x,h-.051,z,w*top,.16,d*top,stone)
}
function rockGarden(a){
  const {k,b,e,at,low,rock,tree,hall,shrine,walk}=a
  b(0,.138,0,27.39,.263,25.46,0xe6daba)
  pair(t=>{
    b(0,.266,t*12.657,27.57,.339,.281,plinth)
    b(t*13.796,.266,0,.281,.339,25.58,plinth)
  })
  // Clip straight rake marks at a cluster's outermost circular ripple.
  const islands=[[-6.22,3.16,4.33],[5.27,-4.14,4.79],[6.94,6.77,2.83],[-5.84,-6.92,2.52]]
  if(!low)for(let j=0;j<77;j++){
    const z=j*.318-12.133
    let p=-13.396
    for(const [cx,cz,r] of [...islands].sort((a,b)=>a[0]-b[0])){
      const delta=r*r-(z-cz)**2
      if(delta<=0)continue
      const dx=Math.sqrt(delta)
      if(cx-dx>p+.1)b((cx-dx+p)/2,.273,z,cx-dx-p,.027,.057,0xbaa787)
      p=cx+dx
    }
    if(p<13.4)b((13.4+p)/2,.273,z,13.4-p,.027,.057,0xbaa787)
  }
  for(const [cx,cz,r] of islands){
    a.cy(cx,.311,cz,r*.596,r*.626,.136,0x7f9048,low?8:24)
    if(!low)for(let i=0;i<5;i++)a.ring(cx,.279,cz,r*(.664+i*.081),.037,0xbfae93,32)
    rock(cx-.6,cz,.319,r*.324,r*1.066,0x5d6264)
    rock(cx+.827,cz-.116,.327,r*.299,r*.541,0x848880)
    rock(cx-.34,cz+1.035,.32,r*.214,r*.281,0x666764)
  }
  row(7,4.002,x=>{tree(x,-15.387,3.41+Math.cos(x),0x477043,.05);b(x,1.008,-13.716,4.07,1.961,.329,wood)})
  b(0,2.031,-13.726,28.427,.262,.738,tile)
  pair(s=>{
    row(5,5.17,z=>tree(s*15.764,z+1.21,4.136,0x486440,.077))
    shrine(s*10.828,14.267,.1,0)
  })
  walk(0,16.381,4.186,3.12)
  b(0,.349,13.89,15.748,.658,2.91,cedar)
  if(!low)row(47,.33,u=>b(u,.704,13.89,.307,.083,2.905,wood))
  hall(0,13.943,12.57,2.846,.721,1,3.194,4,tile,{open:true,door:false,rise:1.427,over:.787})
}
function japan(a){
  const {k,e,b,low,at,cy,hall,deck,banner,walk,waterbed,shrine,ridge,tree}=a
  switch(e.serial){
    case 51:{
      rampart(k,0,-2.439,25.13,22.439,6.362,low)
      for(let i=0;i<4;i++){
        const w=18.465-i*2.854,d=15.491-i*2.438,y=6.39+i*5.049
        hall(0,-2.439,w,d,y,1,4.368,5,tile,{rise:i===3?4.059:3.232,door:!i,over:1.61})
        pair(s=>{
          if(i===1||i===3)ridge(0,-2.439+s*(d*.5+1.54),y+4.37,w*.72,i===3?4.23:3.24,d*.462,tile,s<0?Math.PI:0)
          if(!(i%2))ridge(s*(w*.5+1.604),-2.439,y+4.33,d*.67,3.11,d*.466,tile,s*Math.PI/2)
        })
        if(!i||i===2){
          b(0,y+.69,-2.439,w+.108,.803,d+.113,ink)
          if(!low)row(26,w/26,x=>b(x,y+.865,-2.439+d/2+.109,.056,1.05,.074,cedar))
        }
      }
      for(let j=0;j<22;j++)b(0,(6.421-.288*j)/2,6.67+j*.442,4.279,6.421-.288*j,.473,stone)
      pair(s=>{
        cy(s*2.92,30.182,-2.439,.135,.465,1.117,gold,7)
        tree(10.747*s,10.238,4.374,0x416945,.03)
      })
      break
    }
    case 52:return pagoda(a,true)
    case 53:{
      waterbed(0,-1.166,28.018,30.965,0x398692)
      for(const s of [-1,1]){
        const X=s*7.333
        cy(X,.561,-2,1.524,1.618,.578,plinth,12)
        k.beam([X,.733,-2],[s*6.45,18.919,-2],1.031,verm,16)
        k.beam([X,.734,-2],[s*7.222,3,-2],1.066,ink,16)
        cy(s*6.47,18.242,-2,1.472,1.244,.733,iron,12)
        for(const t of [-1,1]){
          cy(X,5.472,-2+t*3.544,.59,.676,10.524,red,12)
          cy(X,1.172,-2+t*3.544,.68,.722,1.767,ink,10)
          cy(X,10.743,-2+t*3.544,.71,.74,.454,iron,10)
        }
        b(s*7.034,9.09,-2,.729,.797,9.455,verm)
        b(s*7.034,4.159,-2,.583,.571,8.912,verm)
      }
      b(0,14.012,-2,22.163,1.168,1.028,verm)
      b(0,16.51,-2,1.355,4.303,.946,verm)
      for(let i=-9;i<9;i++){
        const y=t=>18.759+1.269*(t/9)**4,step=1.485,dy=y(i+1)-y(i)
        const x=(i+.5)*step,angle=Math.atan2(dy,step),w=Math.hypot(dy,step)
        b(x,y(i)+dy/2,-2,w+.093,1.401,1.659,verm,0,0,angle)
        b(x,y(i)+dy/2+.883,-2,w+.102,.623,2.291,ink,0,0,angle)
        if(!low)b(x,y(i)+dy/2+.488,-2,w+.128,.131,1.924,gold,0,0,angle)
      }
      if(!low){
        row(30,.39,u=>{
          const y=11.828+.033*u*u
          k.beam([u-.205,y-.013*u,-1.708],[u+.205,y+.013*u,-1.708],.092,0xdda855,8)
        })
        row(11,1.036,u=>{
          const y=11.828+.033*u*u
          for(let i=0;i<5;i++)b(u+.086*(i%2),y-.127-i*.171,-1.708,.198,.19,.063,cream,0,0,i%2?.54:-.54)
        })
        row(24,.349,z=>b(0,.896,12.957+z,7.162,.081,.32,wood))
      }
      if(!low)plate(k,0,16.415,-1.369,1.157,2.424,'海',true)
      row(7,1.049,x=>b(x,.788,12.964,1.024,.216,9.693,wood))
      row(5,2.111,z=>pair(s=>cy(s*3.467,.739,12.961+z,.165,.165,1.366,cedar,6)))
      pair(s=>{rail(at(3.457*s,0,12.949,Math.PI/2),0,.822,0,9.476,.91,verm,low);shrine(s*9.687,15.072,0,0)})
      break
    }
    case 54:return rockGarden(a)
    case 55:{
      pair(s=>{
        rampart(k,s*9.024,-1.952,10.446,14.477,5.048,low)
        rampart(k,s*10.575,-8.652,10.422,9.792,3.987,low,.858)
        hall(s*10.575,-8.652,8.709,7.746,3.976,1,4.428,3,tile,{door:false,over:1.21,rise:2.984})
        for(const x of [3.152,4.393]){
          b(s*x,3.532,-1.431,.674,7.064,8.357,cedar)
          b(s*x,.497,-1.431,.782,.994,8.491,iron)
        }
        b(s*2.92,2.995,-1.428,.373,5.793,5.916,wood)
        for(const y of [.82,2.665,4.894])b(s*2.708,y,-1.539,.155,.346,6.017,ink)
        tree(s*9.314,8.269,4.823,0x475f44)
        shrine(s*5.363,7.382,0,0)
      })
      walk(0,0,6.266,34.94)
      b(0,5.72,-1.951,25.213,1.376,9.768,cedar)
      hall(0,-1.951,23.648,9.152,6.416,1,5.123,7,tile,{door:false,rise:4.151,over:1.903})
      b(0,6.992,-1.951,23.833,1.18,9.329,ink)
      if(!low)row(65,.353,x=>b(x,6.992,2.736,.071,1.188,.075,wood))
      break
    }
    case 56:{
      deck(0,-8.657,41.473,18.699,.86)
      hall(0,-8.673,37.69,15.665,.881,2,4.369,11,tile,{rise:3.692,over:1.886})
      hall(0,-8.118,11.95,21.586,.878,2,5.311,3,0x315b54,{rise:4.338,over:1.508})
      b(0,13.932,-8.322,6.213,9.182,6.213,plaster)
      for(let i=0;i<4;i++){
        const v=at(0,0,-8.322,i*Math.PI/2)
        atelier(v,0,low).clock(0,15.848,3.135,1.671)
        v.box(0,18.196,3.123,6.51,.268,.491,cedar)
        pair(s=>v.box(s*2.838,15.781,3.121,.343,5.089,.279,wood))
      }
      eaves(at(0,0,-8.322),18.707,9.146,9.146,4.334,green,low,true,1)
      cy(0,24.321,-8.322,.028,.198,2.672,gold,8)
      banner(0,5.19,2.962)
      break
    }
    case 57:{
      deck(0,-3.197,41.284,28.319,.963)
      hall(0,-6.744,37.392,19.739,.975,2,4.836,11,tile,{door:false,rise:5.674})
      hall(0,6.073,25.452,8.404,.982,1,7.18,7,green,{wall:0x9d3325,rise:5.523,over:1.882})
      ridge(0,12.18,8.102,15.358,5.888,6.116,tile)
      if(!low)row(17,1.391,x=>lantern(k,x,6.52,10.957,1.343,0xe44525))
      pair(s=>{
        for(let j=0;j<5;j++){
          const x=s*(9.153+j*2.59),z=14.189
          cy(x,3.14,z,.058,.071,6.25,cedar,6)
          b(x-.638,4.162,z,1.211,3.448,.062,[red,blue,ochre,green,verm][j])
          if(!low)row(3,.716,h=>b(x-.638,4.162+h,z+.034,.317,.346,.05,cream,0,0,Math.PI/4))
        }
      })
      walk(0,17.31,7.322,8.973)
      banner(0,8.401,12.434)
      break
    }
    case 58:{
      deck(0,-2.111,39.486,27.763,1.317)
      hall(0,-2.476,35.771,24.668,1.34,1,9.316,9,tile,{over:3.236,rise:8.164,hip:.482,wall:wood})
      // The outer colonnade carries a second ring of purlins.
      pair(s=>{
        row(10,3.954,x=>{
          cy(x,5.744,-2.476+s*13.183,.319,.409,9.059,cedar,low?6:12)
          cy(x,1.7,-2.476+s*13.183,.542,.576,.769,stone,8)
          b(x,9.883,-2.476+s*13.183,1.436,.684,2.135,wood)
        })
        b(0,9.432,-2.476+s*13.183,37.569,.535,.815,cedar)
        shrine(s*6.341,14.86,0,0)
        tree(s*16.326,15.796,4.923,0x556b44)
      })
      ridge(0,13.722,10.486,15.137,6.132,10.196,tile)
      walk(0,18.15,8.21,6.932)
      banner(0,8.788,11.714)
      break
    }
    case 59:{
      deck(-4.07,-10.343,32.31,15.635,.726,false)
      hall(-4.07,-10.777,30.207,12.396,.732,2,4.296,9,tile,{door:false,terrace:true,rise:3.558})
      b(16.236,.109,-5.846,10.037,.218,22.046,coping)
      hall(16.236,-5.846,21.364,9.48,.211,1,5.738,5,green,{door:false,r:Math.PI/2,rise:3.457})
      hall(0,1.849,13.474,12.663,.539,1,4.689,3,slate,{rise:3.177})
      b(0,.295,5.145,14.335,.59,8.015,wood)
      a.stairs(0,9.162,7.144,.538,3)
      walk(0,15.969,5.786,11.29)
      pair(s=>{
        const z=s>0?11.411:6.285
        waterbed(14.409*s,z,11.58,9.78,0x65aca1)
        circle(13,4.622,(dx,dz,v,i)=>a.rock(14.409*s+dx*1.169,z+dz,.199,1.114,1.014+(i%3)*.277))
        tree(s*20.722,z+3.342,4.627,0x778036)
        shrine(s*6.547,14.17,0,0)
      })
      cy(-17.41,8.113,-14.632,.833,1.199,16.18,brick,12)
      cy(-17.41,16.353,-14.632,1.041,1.041,.669,coping,12)
      banner(0,4.208,8.482,4.44)
      break
    }
    case 60:{
      deck(0,-5.123,43.094,22.663,.977)
      const west=(x,z,w,d,n,h)=>{
        a.shell(x,z,w,d,h,brick,1.16)
        for(let i=0;i<4;i++){
          const f=a.wall(x,z,w,d,i),count=i%2?Math.round(d/3.336):n
          row(count,f.span/count,(u,j)=>{
            if(!x&&!i&&j===(count-1)/2)a.entry(f,u,1.064,2.986,4.487)
            else a.arched(f,u,1.495,2.117,4.08,stone)
            a.window(f,u,8.332,1.857,3.031,3,cream)
            if(!low)f.box(u-f.span/count*.5,5.839,.11,.319,9.422,.341,stone)
          })
          f.box(0,6.102,.171,f.span+.59,.329,.375,stone)
        }
      }
      west(0,-6.395,31.612,16.423,9,11.343)
      a.roofHip(0,11.606,-6.39,32.946,17.607,3.662,tile)
      pair(s=>{
        const x=s*15.24
        west(x,-5.436,10.796,20.821,3,13.514)
        a.roofHip(x,13.563,-5.436,11.671,21.802,3.084,tile)
        cy(x,15.343,-1.921,4.444,4.655,3.966,stone,8)
        crown(k,x,17.331,-1.921,5.626,5.378,green,8)
        cy(x,23.414,-1.921,.076,.278,2.215,gold,8)
        a.bed(14.176*s,12.714,10.345,8.825)
        tree(17.14*s,12.816,5.641)
        a.lamp(s*8.019,12.661)
      })
      ridge(0,2.727,11.225,11.756,4.712,7.113,tile)
      b(0,5.166,4.311,17.618,.509,5.197,green)
      row(6,3.263,x=>cy(x,2.998,6.177,.185,.229,4.039,iron,8))
      a.clock(0,11.714,2.99,1.632)
      banner(0,4.76,6.982)
      walk(0,15.691,8.416,12.049)
    }
  }
}
