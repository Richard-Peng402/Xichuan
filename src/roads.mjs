// Streets, bridge, and a separate low-detail traffic layer. All dimensions in metres.
export function roads(k, cars) {
  const tar=0x51565b, stone=0xbeb9ad, edge=0xe1dcd0, metal=0x49565e, silver=0xabb5b4;
  const chalk=0xf7f4dc, ochre=0xeab354, hot=0xc4442b, red=0xa23226, glow=0xf06437;
  const PI=Math.PI, main={r:7.6,w:11}, local={r:4.1,w:7};
  const TOP=.07, MARK=.085, WALK=.20;
  const box=(...p)=>k.box(...p);
  const rect=(x1,z1,x2,z2,y,c)=>box((x1+x2)/2,y/2,(z1+z2)/2,Math.abs(x2-x1),y,Math.abs(z2-z1),c);
  // Top-facing patches take plan coordinates and correct winding after mirroring.
  function face(c,y,...p) {
    const [a,b,d]=p;
    if((b[0]-a[0])*(d[1]-a[1])>(b[1]-a[1])*(d[0]-a[0])) p.reverse();
    const pts=p.map(([x,z])=>[x,y,z]);
    if(pts.length===3) k.tri(...pts,c); else k.quad(...pts,c);
  }
  function skirt(a,b,lo,hi,c){
    k.quad([a[0],lo,a[1]],[b[0],lo,b[1]],[b[0],hi,b[1]],[a[0],hi,a[1]],c);
  }
  function border(a,b,i,j,o,p) {
    face(edge,WALK,a,b,j,i); face(stone,WALK,i,j,p,o);
    skirt(a,b,TOP,WALK,edge); skirt(o,p,0,WALK,stone);
  }
  function node(x,z,V,H,west,east,north,south) {
    const {r:rx,w:hx}=V,{r:rz,w:hz}=H;
    for(const sx of [-1,1]) for(const sz of [-1,1]){
      const side=sx===1?east:west,stem=sz===1?south:north;
      const P=(u,v)=>[x+sx*u,z+sz*v];
      const slab=(u,v,r,s,y,c)=>rect(...P(u,v),...P(r,s),y,c);
      if(side!==stem){
        if(side){
          slab(0,0,hx,rz,TOP,tar); slab(0,rz,hx,rz+.21,WALK,edge); slab(0,rz+.21,hx,hz,WALK,stone);
        }else{
          slab(0,0,rx,hz,TOP,tar); slab(rx,0,rx+.21,hz,WALK,edge); slab(rx+.21,0,hx,hz,WALK,stone);
        }
      }else if(side){
        slab(0,0,hx,rz,TOP,tar); slab(0,rz,rx,hz,TOP,tar);
        const corner=(t,d)=>P(hx-(hx-rx-d)*Math.cos(t),hz-(hz-rz-d)*Math.sin(t));
        for(let n=0;n<6;n++){
          const t=n*PI/12,s=t+PI/12;
          const a=corner(t,0),b=corner(s,0),i=corner(t,.21),j=corner(s,.21);
          face(tar,TOP,P(rx,rz),a,b); skirt(a,b,TOP,WALK,edge);
          face(edge,WALK,a,b,j,i); face(stone,WALK,i,j,P(hx,hz));
        }
      }else{
        const arc=(t,u,v)=>P(u*Math.cos(t),v*Math.sin(t));
        for(let n=0;n<10;n++){
          const t=n*PI/20,s=t+PI/20,a=arc(t,rx,rz),b=arc(s,rx,rz);
          face(tar,TOP,P(0,0),a,b);
          border(a,b,arc(t,rx+.21,rz+.21),arc(s,rx+.21,rz+.21),arc(t,hx,hz),arc(s,hx,hz));
        }
      }
    }
  }
  function lamp(x,z,dx,dz,h){
    k.cyl(x,.5,z,.14,.19,.68,metal,6);
    k.cyl(x,(h+.2)/2,z,.075,.113,h-.2,metal,6);
    k.beam([x,h-.48,z],[x+1.68*dx,h+.08,z+1.68*dz],.064,metal,6);
    const w=dx ? .84 : .34;
    box(x+dx*1.86,h+.08,z+dz*1.86,w,.14,1.18-w,metal);
    box(x+dx*1.86,h-.006,z+dz*1.86,w-.06,.04,1.12-w,0xffecb5);
  }
  // u follows the road. Positive v is always to the right of increasing u.
  function link(vertical,c,a,b,profile,flags={}){
    const {w,r}=profile, wide=profile===main, len=b-a;
    const pt=(u,v)=>vertical?[c-v,a+u]:[a+u,c+v];
    const slab=(u,v,l,d,y,h,col,t=k)=>{
      const [x,z]=pt(u,v); t.box(x,y,z,vertical?d:l,h,vertical?l:d,col);
    };
    const paint=(u,v,l,d,col=chalk)=>face(col,MARK,pt(u-l/2,v-d/2),pt(u+l/2,v-d/2),pt(u+l/2,v+d/2),pt(u-l/2,v+d/2));
    slab(len/2,0,len,2*r,TOP/2,TOP,tar);
    const ends=[flags.start===false?0:5.45,flags.end===false?0:5.45], span=len-ends[0]-ends[1];
    const center=ends[0]+span/2;
    // Local coordinates for the mid-block crossings and the works entrance.
    const crossing=flags.transit?flags.transit.crossing-a:null;
    const driveway=flags.transit?.drive!==undefined?flags.transit.drive-a:null;
    const gap=crossing===null?[]:[[crossing-3.11,crossing+3.11]];
    function parts(from,to,gaps,fn){
      let cursor=from;
      for(const [u,v] of gaps){
        if(v<=cursor||u>=to)continue;
        if(u>cursor)fn(cursor,u);
        cursor=v;
      }
      if(cursor<to)fn(cursor,to);
    }
    function stripe(u,v,l,d,color=chalk,excluded=gap){
      parts(u-l/2,u+l/2,excluded,(left,right)=>paint((left+right)/2,v,right-left,d,color));
    }
    if(wide) for(const s of [-1,1]) stripe(center,s*.135,span,.115,ochre);
    else for(let u=ends[0]+2;u<=len-ends[1]-2;u+=5.8) stripe(u,0,2.5,.12,ochre);
    if(crossing!==null){
      const bars=wide?18:10;
      for(let j=0;j<bars;j++)paint(crossing,(j-(bars-1)/2)*(2*r-.98)/(bars-1),3,.398);
    }
    for(const s of [1,-1]){
      const start=s===1, at=u=>start?u:len-u, stop=ends[start?0:1];
      const low=ends[0]?4.08:0, high=ends[1]?len-4.08:len;
      const hasDrive=driveway!==null&&s===-1;
      const cuts=[];
      function P(u,v,h){const [x,z]=pt(u,s*v);return [x,h,z]}
      function panel(a,b,c,d,t){if(s>0)k.quad(a,d,c,b,t);else k.quad(a,b,c,d,t)}
      function drop(u){
        const back=r+1.55;
        slab(u+2.04,s*(w+back)*.5,4.08,w-back,.1,.2,stone);
        const outline=[[0,.2],[.71,.078],[3.42,.078],[4.08,.2]];
        for(let j=0;j<3;j++){
          const [l,hl]=outline[j],[t,ht]=outline[j+1];
          const A=P(u+l,r,hl),B=P(u+t,r,ht),C=P(u+l,r+.19,hl),D=P(u+t,r+.19,ht);
          panel(A,B,D,C,edge);
          panel(A,B,P(u+t,r,TOP),P(u+l,r,TOP),edge);
          panel(C,D,P(u+t,back,.20),P(u+l,back,.20),stone);
        }
        for(let row=0;row<3;row++){
          const left=s*(back+.085+.092*row),right=left+s*.052;
          face(0xd6a954,.214,pt(u+.74,left),pt(u+3.4,left),pt(u+3.4,right),pt(u+.74,right));
        }
      }
      if(ends[0])drop(0);
      if(ends[1])drop(len-4.08);
      if(crossing!==null){
        cuts.push([crossing-2.04,crossing+2.04]);
        drop(crossing-2.04);
        paint(crossing-s*2.795,s*(r-.4)/2,.304,r-.4);
        const marker=crossing-s*3.36;
        const [x,z]=pt(marker,s*(r+.847));
        k.cyl(x,1.733,z,.044,.063,3.082,metal,7);
        slab(marker,s*(r+.847),.098,.786,2.922,.788,edge);
        slab(marker-s*.046,s*(r+.847),.033,.719,2.922,.719,0x27649f);
        const symbol=(v,h)=>P(marker-s*.073,r+.847+v,h);
        k.tri(symbol(-.31,2.689),symbol(.31,2.689),symbol(0,3.194),chalk);
        k.beam(symbol(-.061,2.761),symbol(.039,2.956),.027,metal,6);
        k.beam(symbol(.078,2.761),symbol(-.019,2.879),.026,metal,6);
        // Bus stop kerb and tactile landing, clear of the pedestrian crossing.
        const bus=crossing-s*9.5;
        for(let j=-5;j<=5;j++){
          const v=s*(r+.1),u=bus+j;
          face(j%2===0?ochre:metal,.226,pt(u-.492,v-.086),pt(u+.492,v-.086),pt(u+.492,v+.086),pt(u-.492,v+.086));
        }
        for(let j=0;j<3;j++){
          const u=bus+4.25*s,v=s*(r+.442+j*.081);
          face(0xd9aa56,.224,pt(u-.59,v-.021),pt(u+.59,v-.021),pt(u+.59,v+.021),pt(u-.59,v+.021));
        }
      }
      if(hasDrive){
        // Nine clear metres, plus tapered returns. The loading yard is at +194 mm.
        cuts.push([driveway-5.45,driveway+5.45]);
        const heights=[[-5.45,.2,.2],[-4.5,.074,.194],[4.5,.074,.194],[5.45,.2,.2]];
        for(let j=0;j<3;j++){
          const [l,h0,h1]=heights[j],[q,h2,h3]=heights[j+1];
          const A=P(l+driveway,r,h0),B=P(q+driveway,r,h2);
          panel(A,B,P(q+driveway,w,h3),P(l+driveway,w,h1),j===1?0x9e9d94:stone);
          panel(A,B,P(q+driveway,r,TOP),P(l+driveway,r,TOP),edge);
        }
        for(const side of [-1,1]){
          const u=driveway+side*5.86;
          const [x,z]=pt(u,s*(w-.42));
          k.cyl(x,.661,z,.089,.092,.962,metal,8);
          k.cyl(x,.958,z,.096,.096,.131,ochre,8);
        }
      }
      parts(low,high,cuts,(l,u)=>{
        slab((l+u)/2,s*(r+.11),u-l,.22,.1,.2,edge);
        slab((l+u)/2,s*(w+r+.22)/2,u-l,w-r-.22,.1,.2,stone);
      });
      stripe(center,s*(r-.4),span,.13,chalk,hasDrive?[...gap,[driveway-4.5,driveway+4.5]]:gap);
      if(wide) for(let u=ends[0]+2;u<len-ends[1]-2;u+=6.8) stripe(u,s*3.65,3.4,.15);
      if(stop){
        for(let v=-r+.56;v<r-.29;v+=.83) paint(at(2.05),v,2.86,.42);
        paint(at(4.9),-s*(r-.4)/2,.34,r-.4);
        if(wide) for(const lane of [1.83,5.39]){
          const v=-s*lane;
          const terminus = vertical ? at(0)+a===-135 || at(0)+a===166 :
            Math.abs(at(0)+a)===183;
          const turn = vertical ? lane<3 ? -1 : 1 : s;
          if(terminus){
            const dv=-s*turn;
            paint(at(11.79),v-.47*dv,2.53,.2);
            paint(at(10.43),v-.09*dv,.2,.96);
            face(chalk,MARK,pt(at(10.43),v+1.35*dv),
              pt(at(9.92),v+.385*dv),pt(at(10.94),v+.385*dv));
          }else{
            paint(at(11.7),v,2.7,.2);
            face(chalk,MARK,pt(at(8.7),v),pt(at(10.38),v+.54),pt(at(10.38),v-.54));
          }
        }
        if(wide || flags.signal){
          const side=-s*(r+.75),[x,z]=pt(at(4.9),side);
          k.cyl(x,1.88,z,.072,.10,3.38,metal,7);
          if(wide){
            // Blue pedestrian crossing plaques with a geometric zebra emblem.
            const sign=(u,v,y)=>{const [X,Z]=pt(at(u),side+v);return [X,y,Z]};
            slab(at(4.9),side,.124,.748,2.067,.748,chalk);
            slab(at(4.9),side,.148,.703,2.067,.703,0x2365a4);
            k.tri(sign(4.989,-.29,1.852),sign(4.989,.29,1.852),sign(4.989,0,2.342),chalk);
            for(let m=-1;m<=1;m++)slab(at(5.003),side+m*.126,.022,.068,1.883,.048,metal);
            k.beam(sign(5.003,-.061,1.93),sign(5.003,.03,2.121),.026,metal,5);
            k.beam(sign(5.003,.085,1.93),sign(5.003,-.011,2.033),.023,metal,5);
          }
          slab(at(4.9),side,.28,.47,3.2,1.25,0x303c40);
          slab(at(4.9),side,.35,.53,3.85,.085,silver);
          for(let m=0;m<3;m++) slab(at(5.05),side,.05,.215,3.57-m*.37,.23,
             m===(vertical?2:0)?(vertical?0x42deb0:0xf24c37):0x172b32);
        }
      }
      const count=flags.bridge?4:2;
      for(let i=0;i<count;i++){
        const u=flags.transit?flags.transit.poles[i]-a:(.5+i)*len/count, [x,z]=pt(u,s*(r+(flags.bridge?1.54:.9)));
        lamp(x,z,vertical?s:0,vertical?0:-s,wide?8.35:6.8);
      }
      // Walkway joints and curbside drainage stay on their own planes.
      for(let u=low+.93;u<high-.03;u+=1.86){
        if(cuts.some(([l,h])=>u>l-.02&&u<h+.02))continue;
        const l=s*r,h=s*w;
        face(0xa7a399,.21,pt(u-.013,l),pt(u+.013,l),pt(u+.013,h),pt(u-.013,h));
      }
      for(const v of [w-.25,r+.31]){
        const l=s*(v-.024),h=s*(v+.024);
        parts(low,high,cuts,(a,b)=>face(0x948f86,.216,pt(a,l),pt(b,l),pt(b,h),pt(a,h)));
      }
      for(let u=10;u<len-5;u+=28){
        if(cuts.some(([l,h])=>u>l-.38&&u<h+.38))continue;
        paint(u,s*(r-.155),.68,.23,0x303b40);
        for(let j=-2;j<=2;j++){
          const d=u+.119*j,v=s*(r-.155);
          face(0x788386,.096,pt(d-.02,v-.097),pt(d+.02,v-.097),pt(d+.02,v+.097),pt(d-.02,v+.097));
        }
      }
      if(!flags.bridge){
        const [x,z]=pt(at(20),s*(r-1.02));
        k.cyl(x,.07,z,.39,.39,.04,0x323e43,16);
        k.cyl(x,.091,z,.328,.328,.014,0x616968,16);
        for(let n=-1;n<2;n++)slab(at(20+n*.116),s*(r-1.02),.04,.426,.099,.012,0x424949);
      }
    }
    for(const [u,lane,id] of flags.traffic || []){
      const bus=id===7, truck=id===8, v=wide||bus?lane:(lane>0?1:-1)*1.94,s=Math.sign(v);
      const col=[0xf1e9d9,0x354451,0xd3aa59,0xc1deed,0xad483d,0x557d84,0xe2ded5,0x2f9e98,0xece6dc][id];
      const car=(du,dv,l,w,y,h,m)=>slab(u+s*du,v+s*dv,l,w,y,h,m,cars);
      const l=bus?10.7:truck?6.35:4.48, d=bus?2.52:truck?2.25:1.85, dark=0x263541;
      car(0,0,l-.25,d-.18,.34,.26,0x20272a);
      const vertex=(du,dv,h)=>{
        const [x,z]=pt(u+s*du,v+s*dv);
        return [x,h,z];
      };
      for(const end of [-1,1]){
        const radius=bus ? .416 : truck ? .359 : .302;
        const axle=off=>vertex(l*.31*end,off,TOP+radius);
        cars.beam(axle(-d/2-.025),axle(d/2+.025),radius,0x20272a,10);
        cars.beam(axle(-d/2-.04),axle(d/2+.04),radius*.51,0x98a3a4,8);
      }
      if(!bus&&!truck){
        const section=(halfWidth,level,tail,nose,bevel)=>[
          [tail,-halfWidth+bevel],[tail+bevel,-halfWidth],[nose-bevel,-halfWidth],[nose,-halfWidth+bevel],
          [nose,halfWidth-bevel],[nose-bevel,halfWidth],[tail+bevel,halfWidth],[tail,halfWidth-bevel]
        ].map(([u,v])=>vertex(u,v,level));
        const lower=section(.884,.358,-2.178,2.181,.155),waist=section(.925,.78,-2.24,2.24,.19),
          belt=section(.86,.953,-2.1,2.022,.18),glass=section(.825,.961,-1.72,1.36,.18),
          roof=section(.72,1.49,-1.04,.70,.14),cap=section(.706,1.546,-1.025,.68,.13);
        for(const [a,b,c] of [[lower,waist,col],[waist,belt,col],[belt,glass,col],[glass,roof,dark],[roof,cap,col]]){
          for(let j=0;j<8;j++){
            const n=(j+1)%8;
            cars.quad(a[j],b[j],b[n],a[n],c);
          }
        }
        for(let j=0;j<8;j++) cars.tri(vertex(-.14,0,1.59),cap[(j+1)%8],cap[j],col);
        for(const sign of [-1,1]){
          cars.beam(vertex(-.26,.827*sign,.952),vertex(-.22,.72*sign,1.496),.043,col,5);
          car(sign*2.196,0,.105,.52,.568,.118,0xdbe1da);
        }
      }else car(0,0,l,d,bus ? .91 : .69,bus?1.06:.64,col);
      if(truck) car(-.92,0,4.59,d,1.93,1.89,0xd0d4cf);
      const a=bus?0:truck?2.25:-.16, b=bus?10.38:truck?1.6:2.81;
      car(a,0,b,d-.14,bus?2.03:truck?1.64:1.25,bus?1.23:truck?1.26:.52,dark);
      car(a,0,b-(bus ? .06 : .3),d-.22,bus?2.74:truck?2.34:1.56,bus ? .23 : .14,bus?0xf7f5e6:col);
      if(bus){
        for(let t=-4;t<5;t+=1.5) car(t,0,.092,d-.112,2.02,1.14,metal);
        car(-1,0,3,1.7,3.01,.35,0xebebdf);
        if(flags.transit){
          // Route 01 low-floor bus. Flush double doors meet the two boarding pads.
          for(const side of [-1,1]){
            car(0,side*1.254,10.61,.025,1.316,.119,0xf6e9d1);
            car(0,side*1.255,10.59,.024,1.205,.061,0xf3a14a);
            for(let i=0;i<4;i++)car(-4.614,side*1.265,.839,.027,.66+i*.119,.055,0x2d5357);
            car(2.476,side*1.215,.595,.077,.591,.159,0xf6e9d1);
          }
          for(const at of [-.626,4.296]){
            car(at,1.222,1.232,.106,1.427,2.129,0x182b31);
            for(const h of [-1,1]){
              car(at+h*.293,1.286,.509,.043,1.613,1.564,0x486370);
              car(at+h*.293,1.308,.488,.031,1.398,.055,0xf7c16c);
            }
            car(at,1.269,1.228,.078,.391,.069,0x8e9b9d);
          }
          car(5.194,0,.084,2.176,2.378,.404,0x172f39);
          for(const h of [-.101,.101])car(5.24,.668,.023,.162,2.38+h,.049,0xf7c16c);
          for(const h of [.595,.741,.429])car(5.241,h,.019,.038,2.379,.166,0xf7c16c);
          for(let n=0;n<5;n++)car(5.237,.143-n*.184,.026,.118,2.38,.141,0xf7c16c);
          car(5.358,0,.034,.552,.709,.161,0xf2ba54);
          car(5.374,0,.038,.454,.698,.047,0x71583c);
          for(let j=0;j<2;j++){
            const spot=vertex(-1.68+j*1.35,0,3.203);
            cars.cyl(...spot,.528,.528,.069,0x647479,10);
            cars.cyl(...vertex(-1.68+j*1.35,0,3.246),.166,.166,.027,0xc3d0ca,8);
          }
        }
      }
      for(const sd of [-1,1]){
        car(l*.5-.043,sd*d*.316,.127,.35,.73,.155,0xffeab8);
        car(-l*.5+.043,sd*d*.316,.127,.336,.79,.15,0xc7482f);
      }
    }
  }
  const xs=[-190,-95,0,95,190], zs=[-142,-52,38];
  const X=x=>x===0?main:local,Z=z=>z===38?main:local;
  const horizontal=[
    [[],[[19,2,0]],[[19.5,2.65,7]],[[33,-2,3]]],
    [[[54,-2,4]],[[27,-2,5]],[[36,2,0],[57,-2,2]],[]],
    [[[18,5.38,1],[46,-1.85,6]],[[25,5.38,7],[54,-5.38,0]],[[20,1.85,2],[49,-1.85,3]],[[26,-5.38,1]]]
  ];
  const longitudinal=[
    [[],[[27,2,1]],[[46,1.84,0],[18,-5.35,8]],[],[[34,-2,0]]],
    [[[20,2,5]],[[33,-2,6]],[[20,5.35,4],[46,-1.84,0]],[[43,2,2]],[]]
  ];
  zs.forEach((z,j)=>xs.forEach((x,i)=>{
    node(x,z,X(x),Z(z),i>0,i<4,j>0,j<2||x===0);
    if(i<4)link(false,z,x+X(x).w,xs[i+1]-X(xs[i+1]).w,Z(z),{
      signal:i===1||i===2,traffic:horizontal[j][i],
      transit:j===0&&i===2?{crossing:40,drive:72,poles:[21.4,61.3]}:null});
    if(j<2)link(true,x,z+Z(z).w,zs[j+1]-Z(zs[j+1]).w,X(x),{
      signal:j===1,traffic:longitudinal[j][i]});
  }));
  link(true,0,49,166,main,{bridge:true,traffic:[[18,5.36,0],[43,-5.36,7],[60,1.84,4],[85,5.35,6],[96,-1.84,3]]});
  node(0,177,main,main,true,true,true,false);
  link(false,177,-80,-11,main,{start:false,traffic:[[14,-1.84,2],[28.5,6.15,7]],
      transit:{crossing:-42,poles:[-64.1,-23.9]}});
  link(false,177,11,80,main,{end:false,traffic:[[18,5.34,0],[43,-1.82,5]]});
  // Return loops terminate the south bank at two planted traffic islands.
  for(const s of [-1,1]){
    const P=(x,z)=>[s*(95+x),177+z], N=40;
    const arc=(i,r,h)=>{const t=(2*i/N-1)*(PI-Math.asin(h/r));return P(r*Math.cos(t),r*Math.sin(t));};
    const A=i=>arc(i,12.2,7.6), B=i=>arc(i,12.42,7.82), C=i=>arc(i,15,11);
    for(let i=0;i<N;i++){
      face(tar,TOP,P(0,0),A(i),A(i+1));
      border(A(i),A(i+1),B(i),B(i+1),C(i),C(i+1));
      face(chalk,MARK,arc(i,11.73,7.13),arc(i+1,11.73,7.13),arc(i+1,11.87,7.27),arc(i,11.87,7.27));
    }
    face(tar,TOP,P(0,0),A(0),A(N));
    face(tar,TOP,A(0),A(N),P(-15,7.6),P(-15,-7.6));
    for(const d of [-1,1]){
      const n=d<0?0:N;
      border(A(n),P(-15,d*7.6),B(n),P(-15,d*7.82),C(n),P(-15,d*11));
      face(chalk,MARK,arc(n,11.73,7.13),arc(n,11.87,7.27),P(-15,d*7.27),P(-15,d*7.13));
      lamp(95*s,177+13.6*d,0,-d,7.6);
    }
    k.cyl(95*s,.15,177,4.92,4.96,.22,edge,32);
    k.cyl(95*s,.26,177,4.62,4.62,.08,0x7b995e,32);
    k.cyl(95*s,.46,177,2.8,3.02,.44,0x507845,22);
  }
  makeBridge();
  function makeBridge(){
    const concrete=0xada99e, granite=0x868983, girder=0x536674;
    box(0,-.24,105,22,.48,94,concrete);
    box(0,-.73,105,20.4,.58,94,girder);
    // Cross-girders over the water, paired bottom flanges and edge brackets
    for(let z=59;z<152;z+=4){
      box(0,-.933,z,21.48,.677,.352,girder);
      box(0,-1.291,z,21.57,.087,.546,0x33464e);
      for(const s of [-1,1]){
        k.beam([s*8.6,-1.46,z],[s*10.69,-.55,z],.158,metal,4);
        box(s*10.63,-.877,z,.21,.832,.445,silver);
      }
    }
    for(const z of [59.62,150.38]){
      box(0,.076,z,15.19,.048,.219,metal);
      for(const offset of [-.102,.102])box(0,.088,z+offset,15.19,.037,.044,silver);
      for(let x=-7.45;x<7.55;x+=.35)box(x,.096,z,.145,.026,.128,granite);
    }
    for(const s of [-1,1]){
      const seat=s*8.16;
      box(s*10.65,-.33,105,.54,.51,94,granite);
      box(s*10.96,-.14,105,.153,.124,94,edge);
      box(s*10.96,-.398,105,.147,.134,94,0x5f717e);
      box(s*10.12,-1.035,105,.22,.976,94,girder);
      box(s*10.12,-1.52,105,.597,.105,94,silver);
      // Roadside rail, buffers and reflector tabs
      for(const h of [.726,.895])box(s*7.678,h,105,.122,.132,94,silver);
      box(s*7.68,.818,105,.074,.08,94,granite);
      for(let z=58.5;z<152;z+=2.05){
        box(s*7.79,.644,z,.129,.862,.132,metal);
        box(s*7.735,1.035,z,.122,.19,.16,0xe9e2ce);
        box(s*7.731,1.058,z,.096,.088,.18,0xf4a52a);
        box(s*10.41,-1.013,z,.52,1.12,.117,0x697e88);
      }
      for(const z of [59,151]){
        const direction=z===59?1:-1;
        // Recessed stone blocks at each wing wall
        for(let row=0;row<6;row++){
          box(s*10.96,-1.012-row*.733,z,.105,.681,1.918,row%2?0x999c90:0xb3afa0);
          for(let i=0;i<6;i++)box(s*(.91+1.811*i),-1.012-row*.733,z+direction*1.002,1.765,.691,.093,(row+i)%2?0xa2a193:0xabaa9e);
        }
        box(s*10.65,.651,z,.53,.964,.669,granite);
        box(s*10.65,1.188,z,.604,.146,.72,edge);
      }
      box(s*10.87,.32,105,.24,.24,94,edge);
      box(s*10.87,1.34,105,.145,.115,94,metal);
      for(const h of [.61,.84,1.07])box(s*10.87,h,105,.065,.061,94,silver);
      for(let z=58;z<=152;z+=2)box(s*10.87,.87,z,.11,.97,.105,metal);
      box(seat,-.83,105,.95,1.55,94,red);
      box(seat,.235,105,.94,.19,94,hot);
      box(seat,.465,105,.48,.28,94,red);
      for(const z of [64,146]){
        k.cyl(seat,-7.43,z,2.34,2.83,5.4,granite,12);
        k.cyl(seat,-3.77,z,1.83,1.44,4.72,concrete,12);
        box(seat,-1.77,z,4.31,.72,4.4,granite);
        box(seat,.62,z,1.43,.83,2.4,granite);
        box(seat,1.082,z,1.386,.114,2.24,metal);
        k.beam([seat-.63,1.29,z],[seat+.63,1.29,z],.316,red,12);
        k.beam([seat-.69,1.29,z],[seat+.69,1.29,z],.161,silver,10);
        for(const sign of [-1,1])for(const side of [-1,1])
          k.cyl(seat+sign*.556,1.157,z+side*.88,.079,.079,.117,silver,6);
        for(let j=0;j<4;j++)k.cyl(seat,-2.34-j*.777,z,1.9-j*.058,1.9-j*.058,.122,granite,12);
      }
    }
    for(const z of [64,146])box(0,-1.61,z,19.85,1.23,3.7,concrete);
    for(const z of [59,151])box(0,-4.73,z,21.91,8.51,1.96,granite);
    const arch=t=>.84+19.85*4*t*(1-t);
    const point=(s,t,dy=0,offset=0)=>[s*(8.16+offset),arch(t)+dy,64+82*t];
    const span=(a,b,width,h,c)=>{
      const rise=b[1]-a[1],run=b[2]-a[2];
      box(a[0],(b[1]+a[1])/2,(b[2]+a[2])/2,width,h,Math.hypot(rise,run)+.055,c,0,-Math.atan2(rise,run));
    };
    for(const s of [-1,1]){
      for(let i=0;i<40;i++){
        const a=i/40,b=(i+1)/40;
        span(point(s,a),point(s,b),.77,1.11,hot);
        span(point(s,a,.53),point(s,b,.53),.92,.125,glow);
        span(point(s,a,-.53),point(s,b,-.53),.92,.125,red);
      }
      for(let i=1;i<20;i++){
        const t=i/20,[x,y,z]=point(s,t);
        k.cyl(x,(y+.16)/2,z,.067,.067,y-.6,0x65585a,6);
        box(x,.85,z,.29,.65,.37,hot);
        box(x,y-.64,z,.29,.43,.41,red);
        // Bolted splice plates follow the tangent of the arch.
        const angle=-Math.atan(79.4*(1-2*t)/82);
        box(x,y,z,.862,1.201,.198,0xb33624,0,angle);
        box(x+s*.425,y,z,.069,.85,.568,0xda5432,0,angle);
        for(const dy of [-.275,.275])for(const dz of [-.164,.164]){
          const Y=y+Math.cos(angle)*dy-Math.sin(angle)*dz;
          const Z=z+Math.sin(angle)*dy+Math.cos(angle)*dz;
          box(x+s*.47,Y,Z,.051,.09,.089,red,0,angle);
        }
        k.cyl(x,1.248,z,.084,.143,.339,metal,8);
        k.cyl(x,1.419,z,.114,.114,.099,silver,8);
        k.cyl(x,y-.971,z,.137,.086,.35,metal,8);
        box(x,.662,z,.392,.133,.52,0x7b2b20);
      }
    }
    for(let i=0;i<5;i++){
      const t=.2+.15*i;
      box(0,arch(t),64+82*t,16.33,.53,.64,hot);
      for(const side of [-1,1]){
        box(0,arch(t)+side*.269,64+82*t,16.3,.084,.76,side===1?glow:red);
        box(side*7.65,arch(t),64+82*t,.196,.88,.823,red);
      }
      if(i<4)for(const side of [-1,1]){
        k.beam(point(side,t),point(-side,t+.15),.126,red,8);
      }
    }
  }
}
