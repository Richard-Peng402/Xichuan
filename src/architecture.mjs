import {shopGlyphs} from './models/lettering.mjs'
import {crest,clockFace} from './models/ornaments.mjs'
// Reusable, metre-scale architecture. Local +Z is the main entrance.
// No terrain or engine dependencies. A seed controls storeys, finishes and roof plant.
export function architecture(k, type, seed = 0, floors = null) {
  let state = (Math.imul((seed | 0) ^ 0x53d7e1, 2654435761)) >>> 0;
  const rand = () => ((state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296);
  const pick = a => a[Math.floor(rand() * a.length)];
  const range = (n, f) => { for (let i = 0; i < n; i++) f(i); };
  const pair = f => { f(-1); f(1); };
  const row = (n, pitch, f) => range(n, i => f((i - (n-1)/2) * pitch, i));
  const box = (...p) => k.box(...p);
  const beam = (...p) => k.beam(...p);
  const pi = Math.PI, satin = 0xd3cdbb, ivory = 0xeae6d9, stone = 0xaca99d,
    plinth = 0x716f68, frame = 0x334750, slate = 0x404a51, bronze = 0xb38655;
  const glass = () => pick([0x416172,0x55717b,0x476270,0x66808b,0x3a525f,0x7d9297]);
  const wall = pick([0xe3dbca,0xddd8ce,0xeae7df,0xe2cfb5,0xd5d7d2]);
  const wood = pick([0x89573a,0x9b6c4e,0x76503d,0x764c37]);
  const tile = pick([0x445261,0x3e5057,0x555e67,0x48525b,0x414a53]);
  const green = 0x43817c;
  const base = (x,z,w,d,h=.38) => {
    box(x,h/2,z,w,h,d,plinth);
    box(x,h-.04,z,w+.10,.08,d+.10,stone);
  };
  // Horizontal facade coordinates follow the outside of each wall clockwise.
  function face(i,w,d,cx=0,cz=0) {
    const nx = [0,1,0,-1][i], nz = [1,0,-1,0][i], s = (i%2 ? w : d)/2;
    return (u,y,o,b,h,t,c,rx=0) =>
      box(cx+u*nz+(s+o)*nx, y, cz-u*nx+(s+o)*nz, b,h,t,c,i*pi/2,rx);
  }
  // Splayed reveals, dark glazing rebates and an oversailing stone sill.
  function pane(F,x,y,w,h,trim=true) {
    F(x,y,.025,w,h,.07,glass());
    if (!trim) return;
    const tall=h>4, lintel=tall?limestoneColor:ivory;
    pair(a=>{
      F(x+a*(w/2+.071),y,.10,.142,h+.20,.217,lintel);
      F(x+a*(w/2-.027),y,.082,.066,h,.096,frame);
      F(x,y+a*(h/2-.022),.087,w,.071,.087,frame);
    });
    F(x,y,.097,.058,h,.077,frame);
    F(x,y-h/2-.066,.154,w+.37,.132,.31,satin);
    F(x,y+h/2+.073,.129,w+.323,.144,.276,lintel);
    if(tall) row(3,h/4,t=>F(x,y+t,.087,w,.068,.089,bronze));
    else {
      F(x,y+h*.237,.086,w,.054,.086,frame);
      if(rand()<.42) F(x,y+h*.36,.066,w-.07,h*.21,.02,pick([0x8d9a99,0x9d9f98,0x8a9796]));
    }
  }
  const limestoneColor=0xe1d9c7;
  function doors(F,x,y,w,h) {
    F(x,y+h/2,.075,w,h,.18,frame);
    pair(a => {
      F(x+a*w*.24,y+h*.50,.185,w*.434,h-.15,.10,glass());
      F(x+a*.116,y+1.1,.313,.038,.54,.054,bronze);
      F(x+a*w*.49,y+h/2,.197,.089,h,.18,wood);
      F(x+a*.032,y+h/2,.224,.057,h,.085,wood);
    });
    F(x,y+h*.788,.239,w,.079,.087,wood);
    F(x,y+.154,.218,w,.24,.124,wood);
    F(x,y+h+.10,.39,w+.5,.19,.92,wood);
  }
  // Mixed planting in a window box. Faceted leaves are only a few triangles per shoot.
  function flowers(x,y,z,w) {
    const leaf=pick([0x476c43,0x52723d,0x376850]),bloom=pick([0xc85b47,0xcf8a87,0xe5bd6a,0xf0dfca]);
    box(x,y+.088,z,w,.177,.293,pick([wood,0x995239,satin]));
    box(x,y+.177,z,w+.045,.044,.328,0xb28265);
    box(x,y+.213,z,w*.972,.118,.261,leaf);
    row(Math.ceil(w*8),.12,dx=>{
      const X=x+dx,Z=z+.13*(rand()-.5),Y=y+.24+rand()*.19;
      const c=pick([0x658949,leaf,0x85944c]);
      k.tri([X-.128,Y-.061,Z+.08],[X+.099,Y-.083,Z+.088],[X+.018,Y+.04,Z-.059],c);
      k.tri([X-.048,y+.22,Z+.12],[X+.15,Y,Z+.074],[X-.06,Y+.092,Z],c);
      if(rand()<.5) box(X,Y+.038,Z+.13,.076,.071,.079,bloom,rand());
    });
  }
  function rainpipes(w,d,z,h) {
    pair(a=>pair(t=>{
      const x=a*(w/2-.154),Z=z+t*(d/2+.21);
      k.cyl(x,h/2,Z,.064,.064,h-.18,0x697371,8);
      for(let y=.47;y<h-.26;y+=2.8) box(x,y,Z-.073*t,.17,.085,.262,stone);
      beam([x,h-.14,Z],[x,h-.055,Z+t*.352],.079,slate);
    }));
  }
  function plant(x,y,z,n) {
    row(n,1.36,dx => {
      box(x+dx,y+.095,z,1.25,.19,1.32,plinth);
      box(x+dx,y+.56,z,1.13,.84,1.18,0xc8c5b9);
      k.cyl(x+dx,y+.99,z,.43,.43,.07,slate,10);
      k.cyl(x+dx,y+1.04,z,.095,.095,.06,stone,8);
      box(x+dx,y+.59,z+.59,.91,.51,.04,0x788182);
    });
  }
  function parapet(x,y,z,w,d) {
    box(x,y,z,w,.22,d,stone);
    pair(a => {
      box(x,y+.31,z+a*(d/2-.09),w,.62,.18,satin);
      box(x+a*(w/2-.09),y+.31,z,.18,.62,d-.36,satin);
    });
  }
  // Four sloping roof planes with individual standing seams and ridge caps.
  const patinaColor=0x30605f;
  function hip(x,y,z,w,d,rise,c,edge=slate,spacing=.8) {
    const a=w/2,b=d/2, r=Math.max(.18, a-b*.78);
    box(x,y-.17,z,w-.06,.32,d-.06,edge);
    box(x,y-.37,z,w-.36,.085,d-.36,wood);
    const cap = s => [x+s*r,y+rise,z], corner = (s,t) => [x+s*a,y,z+t*b];
    pair(s => {
      k.quad(corner(-s,s),corner(s,s),cap(s),cap(-s),c);
      k.tri(corner(s,s),corner(s,-s),cap(s),c);
      pair(t => beam(corner(s,t),cap(s),.098,edge,6));
      const n=Math.floor(a/spacing);
      // Narrow folds and alternating courses follow the pitch of the roof planes.
      const metal=c===green;
      const count=Math.ceil(b/(metal?1.72:.307));
      const point=(t,sign)=>[x+sign*(a-(a-r)*t),y+rise*t+.012,z+s*b*(1-t)];
      for(let j=1;j<count;j++) {
        const t=j/count, e=(j+.092)/count;
        k.quad(point(t,-s),point(t,s),point(e,s),point(e,-s),metal?patinaColor:0x303d43);
      }
      for(let i=1;i<2*b/spacing;i++) {
        const u=i*spacing-b, f=1-Math.abs(u)/b;
        beam([x+s*a,y,z+u],[x+s*(a-(a-r)*f),y+rise*f,z+u],.025,edge,4);
      }
      box(x,y-.212,z+s*(b-.028),w+.086,.111,.12,metal?patinaColor:0x393f41);
      box(x+s*(a-.028),y-.212,z,.12,.111,d,edge);
      if(!metal) {
        const bays=Math.floor(w/.39);
        row(bays,w/bays,u=>box(x+u,y-.34,z+s*(b-.257),.091,.122,.443,wood));
      }
      for(let i=-n;i<=n;i++){
        const u=i*spacing;
        if (Math.abs(u)>=a-.15) continue;
        const f=Math.min(1,(a-Math.abs(u))/(a-r));
        beam([x+u,y,z+s*b],[x+u,y+rise*f,z+s*b*(1-f)],.033,edge,4);
      }
    });
    beam([x-r-.17,y+rise,z],[x+r+.17,y+rise,z],.15,edge,8);
  }

  if (type === 'hall') {
    // A long assembly chamber, twin wings, and a lantern with four clock faces.
    const limestone=0xddd3bd, patina=0x30605f;
    base(0,-2.2,43,20.8,1.06);
    box(0,5.37,-2.2,42,8.62,20,limestone);
    pair(s => {
      box(s*13.9,5.25,-2.2,13.9,8.5,20.6,ivory);
      hip(s*14.28,10.09,-2.2,15.3,22.42,2.42,green,patina,.62);
      pair(t=>{
        box(13.9*s,9.37,-2.2+t*10.41,13.95,.37,.58,limestone);
        box(13.9*s,9.61,-2.2+t*10.48,14.24,.174,.75,satin);
        box(13.9*s,1.414,-2.2+t*10.35,13.86,.25,.49,stone);
        row(25,.543,u=>box(13.9*s+u,9.11,-2.2+t*10.49,.244,.242,.39,ivory));
      });
      row(4,3.03,u => pair(t => {
        const x=s*13.9+u, z=-2.2+t*10.31;
        box(x,5.31,z,2.11,6.5,.14,frame);
        box(x,5.32,z+t*.07,1.92,6.22,.12,glass());
        box(x,5.32,z+t*.16,.105,6.32,.14,bronze);
        range(3,i=>box(x,3.67+i*1.61,z+t*.15,2,.09,.10,bronze));
        pair(q=>{
          box(x+q*1.123,5.32,z+t*.137,.152,6.53,.306,satin);
          box(x+q*.519,5.32,z+t*.145,.049,6.32,.131,bronze);
          box(x+q*.50,1.694,z+t*.098,.912,.405,.173,stone);
        });
        box(x,8.661,z+t*.177,2.46,.19,.442,satin);
        box(x,8.793,z+t*.23,2.64,.11,.59,limestone);
        box(x,1.98,z+t*.20,2.43,.19,.43,satin);
        box(x-1.49,5.41,z+t*.20,.38,8.72,.46,limestone);
      }));
      const F=face(s>0?1:3,42,20,0,-2.2);
      row(6,3.13,u=>{
        pane(F,u,5.19,1.87,6.23);
        F(u-1.5,5.31,.14,.46,8.5,.32,satin);
      });
      F(0,9.47,.28,20.88,.42,.62,limestone);
      F(0,1.26,.14,20.78,.38,.5,stone);
    });
    box(0,6.39,-1.6,14.7,12.78,21.36,limestone);
    const back=face(2,14.7,21.36,0,-1.6);
    row(5,2.76,x=>pane(back,x,6.41,1.95,8.75));
    box(0,11.72,-.5,15.8,1.82,24.5,ivory);
    box(0,10.71,-.5,16.13,.36,24.83,stone);
    box(0,12.71,-.5,16.31,.35,25.03,bronze);
    hip(0,13.15,-.5,17.2,25.9,3.4,green,patina,.54);
    // A carved frieze, bronze sunburst seal and recessed portico.
    box(0,11.68,11.802,15.35,1.22,.147,limestone);
    pair(a=>{
      box(0,11.70+a*.643,11.87,15.74,.128,.273,satin);
      row(11,.523,u=>box(4.31*a+u,11.71,11.906,.31,.733,.128,stone));
      box(a*7.83,11.69,-.53,.359,1.02,24.15,limestone);
    });
    row(35,.448,x=>box(x,10.48,11.656,.226,.238,.436,ivory));
    crest(k,0,11.71,11.948,.792);
    // Recesses, front colonnade and a six-riser stair.
    box(0,.54,10.26,16,1.08,3.26,satin);
    range(6,i=>box(0,.09*(i+1),15.58-i*.672,17-i*.18,.18*(i+1),.68,limestone));
    for(const x of [-7.42,-2.69,2.69,7.42]){
      for(let i=0;i<=6;i+=2) k.cyl(x,1.041-.18*i+.503,12.16+i*.586,.044,.054,.91,patina,8);
      beam([x,1.931,12.16],[x,.851,15.676],.055,bronze);
    }
    box(0,5.72,9.12,13.37,9.3,.13,frame);
    row(5,2.64,x=>{
      const F=face(0,14.7,21.36,0,-1.6);
      doors(F,x,1.08,2.36,3.25);
      const window=face(0,14.7,21.36,0,-1.462);
      pane(window,x,7.39,2.39,5.18);
      row(3,1.266,t=>window(x,7.39+t,.12,2.39,.071,.136,bronze));
    });
    row(6,2.72,x=>{
      box(x,1.34,11.02,1.25,.56,1.25,stone);
      k.cyl(x,5.87,11.02,.421,.541,8.56,ivory,24);
      for(const [y,r,d] of [[1.628,.652,.141],[1.747,.594,.101],[1.86,.556,.131],[9.734,.467,.117],[9.856,.53,.146],[9.959,.611,.098]])
        k.cyl(x,y,11.02,r,r,d,limestone,20);
      range(12,i=>{
        const a=2*pi*i/12, p=(r,y)=>[x+r*Math.cos(a),y,11.02+r*Math.sin(a)];
        beam(p(.522,1.92),p(.414,9.68),.026,satin,5);
      });
      range(3,i=>box(x,10.05+i*.188,11.02,.96+.2*i,.19,.96+.2*i,limestone));
    });
    // Clock tower. The game rotates both hands to local civil time.
    box(0,18,1.75,7.2,12,7.2,ivory);
    box(0,17.19,1.75,7.8,.45,7.8,stone);
    range(4,i=>{
      const F=face(i,7.2,7.2,0,1.75), x=[0,1,0,-1][i], z=[1,0,-1,0][i];
      F(0,21.936,.118,6.79,.129,.249,stone);
      F(0,23.73,.165,7.871,.238,.441,limestone);
      F(0,17.57,.243,7.918,.134,.594,limestone);
      row(5,1.12,u=>{
        F(u,22.78,.042,.81,1.42,.12,patina);
        row(6,.194,h=>F(u,22.78+h,.148,.775,.071,.151,bronze,.36));
      });
      pair(a=>{
        F(a*3.25,20.39,.197,.307,5.89,.261,limestone);
        F(a*3.25,23.378,.197,.582,.211,.471,ivory);
        F(a*3.25,17.834,.197,.548,.37,.448,stone);
      });
      const p=(u,v,d)=>[x*d+u*z,19.82+v,1.75+z*d-u*x];
      beam(p(0,0,3.54),p(0,0,3.78),1.9,patina,28);
      beam(p(0,0,3.77),p(0,0,3.815),1.747,bronze,48);
      beam(p(0,0,3.81),p(0,0,3.86),1.65,0xf5ead2,48);
      clockFace(k,p,1.65,3.862);
      beam(p(0,0,3.93),p(0,0,4.056),.106,bronze,12);
      range(60,j=>{if(j%5){
        const a=j*pi/30;
        beam(p(Math.sin(a)*1.469,Math.cos(a)*1.469,3.873),p(Math.sin(a)*1.546,Math.cos(a)*1.546,3.873),.019,slate,4);
      }});
      range(12,j=>{ const a=j*pi/6;
        beam(p(Math.sin(a)*1.3,Math.cos(a)*1.3,3.87),p(Math.sin(a)*1.51,Math.cos(a)*1.51,3.87),.047,frame,5);
      });
      const hand=k.hand||beam;
      hand(p(0,0,3.91),p(-.83,.48,3.91),.078,frame,8,i*pi/2,720);
      hand(p(0,0,3.93),p(.94,.84,3.93),.052,frame,8,i*pi/2,60);
      pair(a=>F(a*3.25,20.63,.069,.38,6.45,.24,satin));
    });
    hip(0,24.31,1.75,8.96,8.96,4.18,green,patina,.53);
    k.cyl(0,29.43,1.75,.06,.33,1.88,bronze,8);
    return;
  }

  if (type === 'residence') {
    const n=floors??(6+(Math.abs(seed)%5)), h=3.08*n+.52, band=pick([wood,0x977467,0x657878,0x857467]);
    base(0,-.56,22.85,13.87,.52);
    box(0,(h+.52)/2,-.56,22.48,h-.52,13.48,wall);
    const F=face(0,22.48,13.48,0,-.56), B=face(2,22.48,13.48,0,-.56);
    B(0,h*.5,.545,4.1,h,1.12,band);
    F(0,h*.5,.075,2.88,h,.23,band);
    const fin=seed%3!==0, fore=seed%2?0x50666b:wood;
    F(0,h*.5,.323,3.04,h,.399,band);
    pair(a=>{
      F(a*1.477,h*.5,.448,.163,h,.612,ivory);
      F(a*7.37,h*.5,.10,6.42,h,.35,band);
      F(a*10.55,h*.5,.77,.43,h,1.65,satin);
      F(a*4.18,h*.5,.77,.33,h,1.65,ivory);
      const S=face(a>0?1:3,22.48,13.48,0,-.56);
      S(-1.36,h*.5,.09,2.3,h,.21,band);
      range(n,i=>{
        const y=2.04+i*3.08;
        S(-1.36,y,.245,1.45,1.57,.103,glass());
        S(3.67,y,.035,1.68,1.73,.086,glass());
        S(3.67,y,.109,.084,1.73,.087,frame);
        S(-1.36,y,.313,.086,1.57,.081,frame);
        S(0,y-1.436,.077,13.644,.141,.193,satin);
        S(-3.741,y,.21,1.07,1.876,.471,satin);
        S(-3.741,y,.463,.89,1.661,.128,frame);
        row(7,.209,v=>S(-3.741,y+v,.566,.909,.061,.133,stone,.267));
        S(3.67,y-.85,.152,1.98,.14,.32,ivory);
        F(a*7.37,y,.29,5.28,2.52,.13,glass());
        F(a*7.37,y,.39,.127,2.49,.112,frame);
        F(a*7.37,y-1.49,1.03,6.37,.218,1.7,ivory);
        F(a*7.37,y-.88,1.79,6.11,.88,.111,0x79989d);
        F(a*7.37,y-.39,1.8,6.26,.09,.15,frame);
        F(a*7.37,y-.89,1.84,.08,.94,.09,frame);
        pair(t=>{
          F(a*7.37+t*1.31,y,.38,.077,2.52,.127,frame);
          F(a*7.37+t*1.925,y-.89,1.844,.069,.946,.093,frame);
          F(a*7.37+t*2.66,y,.352,.125,2.57,.265,satin);
        });
        F(a*7.37,y+.814,.384,5.221,.074,.097,frame);
        F(a*7.37,y-1.392,1.835,6.376,.065,.124,stone);
        if((i+seed)%3!==1) flowers(a*7.64,y-.786,8.132,1.564);
        if(fin || !i) row(6,.17,dx=>F(a*9.826+dx,y+.072,1.935,.081,2.967,.157,fore));
        F(a*2.75,y,.132,.079,1.76,.104,frame);
        F(a*2.75,y+.492,.132,1.9,.062,.117,frame);
        F(a*2.75,y+.964,.139,2.071,.154,.299,satin);
        pair(t=>F(a*2.75+t*1.01,y,.114,.103,1.827,.264,ivory));
        F(a*2.75,y,.052,1.9,1.76,.14,glass());
        F(a*2.75,y-.9,.18,2.08,.115,.39,satin);
        B(a*4.24,y,.03,2.69,1.89,.14,glass());
        B(a*8.55,y,.03,2.69,1.89,.14,glass());
        B(a*8.55,y-.98,.28,3.01,.13,.59,ivory);
        B(a*4.24,y,.13,.108,1.89,.1,satin);
        B(a*8.55,y,.109,.09,1.89,.124,frame);
        B(a*8.55,y+.526,.109,2.69,.069,.119,frame);
        B(a*4.24,y+.526,.113,2.69,.069,.121,frame);
        B(a*4.24,y-.983,.18,2.915,.112,.38,satin);
        if(i%2===1) {
          B(a*6.53,y-.4,.27,.88,.62,.56,satin);
          B(a*6.53,y-.38,.58,.66,.42,.09,stone);
        }
      });
    });
    range(n,i=>{
      const y=2.04+i*3.08;
      if(i) {
        F(0,y,.55,2.43,2.77,.095,glass());
        row(3,.614,u=>F(u,y,.663,.066,2.91,.243,fore));
        F(0,y-1.443,.591,2.952,.166,.373,satin);
        F(0,y+.699,.628,2.425,.077,.098,frame);
      }
      B(0,y,1.158,2.54,1.65,.12,glass());
      B(0,y,1.237,.124,1.65,.1,frame);
    });
    doors(face(0,22.48,13.48,0,-.032),0,0,2.56,2.56);
    pair(t=>F(t*1.787,1.442,1.803,.215,2.884,.255,fore));
    F(0,h+.391,.466,3.81,.78,1.786,fore);
    F(0,h+.816,.466,4.157,.174,2.03,ivory);
    F(0,2.88,1.026,4.12,.27,2.16,slate);
    parapet(0,h,.009,23.23,16.60);
    box(0,h+1.18,-4.48,4.91,2.36,5.47,wall);
    box(0,h+2.45,-4.48,5.29,.19,5.84,slate);
    box(0,h+1.08,-1.73,1.29,1.96,.13,plinth);
    plant(-7,h+.11,-4,3);
    plant(7,h+.11,-4,3);
    row(6,2.86,x=>box(x,h+.67,4,2.73,.15,3.48,0x344f65,0,.19));
    row(6,2.86,x=>box(x,h+.42,3.1,.81,.81,.31,plinth));
    return;
  }
  if (type === 'office') {
    const n=floors??(11+Math.abs(seed)%7), tint=pick([0x426775,0x4c7179,0x426175,0x496877]);
    const mullion=pick([0xa8afa9,0xada699,0x78949a]), sign=pick([0x9a5841,0x8b7862,0x517b79]);
    const crown=seed%2===0?2.48:-2.48, top=2+(Math.abs(seed)%4);
    const tiers=[[0,2,23.9,20.15,0,0],[2,n-2-top,21.1,18,0,-.5],[n-top,top,16,15.6,crown,-1.7]];
    base(0,0,24.3,20.58);
    for (const [start,count,w,d,x,z] of tiers) {
      const y=start*3.7,h=count*3.7, mid=y+h*.5;
      box(x,mid,z,w,h,d,tint);
      range(4,i=>{
        const F=face(i,w,d,x,z), span=i%2?d:w, pitch=span/10;
        range(count,j=>{
          const b=y+3.7*j;
          F(0,b+.35,.082,span+.116,.69,.168,frame);
          F(0,b+.70,.145,span+.12,.141,.169,mullion);
          F(0,b+2.88,.082,span,.084,.081,0x869a9e);
          row(10,pitch,(u,l)=>{
            if(rand()<.66) F(u,b+1.779,.018,pitch-.092,2.121,.061,glass());
            if(rand()<.35) F(u,b+3.282,.034,pitch-.091,.705,.08,0x789299);
            if((l+i+seed)%5===0) F(u,b+2.94,.177,pitch-.056,.099,.362,mullion);
          });
          F(0,b+.183,.184,span+.072,.116,.125,0x293746);
          F(0,b+.585,.184,span+.072,.056,.141,0x788683);
          if(start && (j===0||(j+start)%4===0)) {
            F(0,b+.224,.392,span+1.19,.414,.653,seed%3?mullion:satin);
            F(0,b+.414,.73,span+1.483,.104,.112,sign);
          }
        });
        row(11,pitch,u=>F(u,mid,.168,.12,h,.232,mullion));
        if(start===0) {
          row(5,pitch*2,u=>F(u,mid,.28,.365,h,.487,satin));
          F(0,y+h-.23,.172,span+.61,.456,.48,ivory);
        } else {
          const side=(i+seed)%2?1:-1;
          F(side*(span/2-pitch),mid,.242,.46,h,.44,sign);
          if(seed%3!==1) row(6,.272,u=>F(side*(span/2-pitch*1.62)+u,mid,.447,.087,h,.523,sign));
          pair(a=>F(a*(span/2-.138),mid,.273,.324,h,.439,mullion));
        }
      });
      parapet(x,y+h,z,w+.59,d+.59);
    }
    const F=face(0,23.9,20.15);
    doors(F,0,0,3.86,3.2);
    F(0,3.55,.24,8.6,.36,.58,bronze);
    const y=n*3.7;
    box(crown,y+1.41,-4.43,8.61,2.82,6.18,mullion);
    box(crown,y+2.93,-4.43,8.99,.28,6.56,satin);
    range(5,i=>box(crown,y+.47+i*.41,-1.32,7.61,.18,.19,frame));
    plant(crown,y+.11,2.38,6);
    const terrace=y-top*3.7+.11;
    const X=-Math.sign(crown)*7.86;
    plant(X,terrace,-4,2);
    pair(t=>{
      box(X+t*1.44,terrace+1.422,2.391,.165,2.891,6.213,frame);
      box(X+t*1.44,terrace+1.521,2.842,.193,2.769,5.735,glass());
    });
    row(12,.499,v=>box(X,terrace+2.993,2.491+v,3.776,.186,.202,sign));
    flowers(X,terrace,6.42,3.18);
    k.cyl(crown+1.82,y+5.38,-5,.053,.15,5.15,stone,8);
    return;
  }

  if(type==='shop' || type==='villa') {
    const shop=type==='shop', n=floors??(shop?2+Math.abs(seed)%3:2+Math.abs(seed)%2);
    const w=shop?18:12.32,d=shop?10:9.12,z=shop?-.42:-.77,h=n*3.14+.58;
    const trim=pick([wood,0x4a4e4d,0x646c6e]);
    const roof=(shop||rand()>.43)?tile:0x975447;
    const F=face(0,w,d,0,z),B=face(2,w,d,0,z);
    base(0,z,w+.31,d+.28,.5);
    box(0,(h+.46)/2,z,w,h-.46,d,wall);
    rainpipes(w,d,z,h);
    box(0,h-.19,z,w+.37,.18,d+.37,trim);
    pair(a=>{
      F(a*(w/2-.44),h*.5,.055,.244,h,.16,satin);
      B(a*(w/2-.46),h*.5,.055,.24,h,.16,satin);
    });
    for (let i=0;i<n;i++) {
      const y=i*3.14+2;
      pair(a=>{
        const S=face(a>0?1:3,w,d,0,z);
        row(2,4.67,x=>pane(S,x,y,1.52,1.58));
        S(.083,y-.56,.23,.93,.61,.44,ivory);
        S(.083,y-.56,.46,.73,.44,.08,stone);
        row(6,.06,v=>S(.083,y-.57+v,.513,.701,.019,.049,plinth));
        S(0,y+1.31,.09,d+.21,.14,.26,satin);
        S(0,y+1.188,.065,d+.148,.074,.165,stone);
        S(0,y-1.31,.076,d+.125,.044,.173,stone);
      });
      row(shop?5:3,shop?3.41:3.65,x=>pane(B,x,y,1.99,1.76));
      if(i) {
        row(shop?6:3,shop?2.8:3.76,(x,j)=>{
          pane(F,x,y,shop?1.94:2.29,1.88);
          if((j+seed)%2===0 || !shop){
            F(x,y-1.044,.431,2.51,.15,.932,satin);
            F(x,y+.016,.882,2.49,.074,.091,trim);
            F(x,y-.858,.882,2.46,.057,.072,trim);
            row(11,.234,dx=>F(x+dx,y-.466,.882,.032,.974,.045,trim));
            pair(a=>{
              F(x+a*1.193,y+.016,.478,.077,.077,.874,trim);
              F(x+a*1.193,y-.466,.398,.052,.962,.061,trim);
              F(x+a*.872,y-1.196,.238,.165,.176,.474,stone);
            });
            if(rand()<.78) flowers(x,y-.659,z+d/2+1.005,1.43);
          } else {
            pair(a=>F(x+a*.771,y,.181,.181,1.817,.099,wood));
          }
        });
        F(0,y+1.25,.08,w+.27,.161,.273,trim);
      }
    }
    hip(0,h+.14,z,w+1.42,d+1.46,shop?2.14:2.57,roof,slate,.56);
    if(seed%3===1 || !shop) {
      // A projecting gable with a shuttered attic window and bargeboards.
      const x0=shop?0:-2.16, y0=h+.07, c=z+d/2, w0=shop?2.12:1.79;
      box(x0,y0+.299,c-.69,w0*2,.645,2.81,wall);
      k.tri([x0-w0,y0+.592,c+.721],[x0+w0,y0+.592,c+.721],[x0,y0+2.047,c+.721],wall);
      pair(t=>{
        const x=x0+t*w0;
        beam([x0,y0+2.12,c+1.019],[x+t*.21,y0+.49,c+1.019],.09,trim);
        k.quad([x0,y0+2.12,c+1.019],[x+t*.21,y0+.49,c+1.019],[x+t*.21,y0+.49,c-4.25],[x0,y0+2.12,c-4.25],roof);
        F(x0+t*.727,y0+.739,.792,.129,.948,.143,trim);
      });
      F(x0,y0+.796,.744,1.341,.861,.088,frame);
      row(6,.124,v=>F(x0,y0+.803+v,.821,1.372,.055,.113,wood,.34));
      F(x0,y0+.321,.836,1.701,.141,.21,trim);
    }
    if(shop){
      // Individual raised metal shop signs. Strokes are real geometry for GLB reuse.
      const titles=['云山茶','水木','川面','山风','白茶','米面','山水','小川','三木'];
      row(3,5.9,(x,index)=>{
        const awning=pick([0x914939,0x377774,0xb78242,0x497083,0x8b4231]);
        F(x,1.75,.13,5.72,3.50,.31,wood);
        doors(face(0,w,d,0,z+.30),x-.94,0,1.63,2.51);
        F(x+1.44,1.44,.32,2.32,2.21,.13,glass());
        F(x+1.44,1.44,.41,.076,2.21,.085,bronze);
        F(x,3.28,.35,5.43,.49,.148,trim);
        const title=titles[(Math.abs(seed)*2+index)%titles.length];
        const panel=pick([0x303e40,0x63392d,0x224e49,0x6a4238,0x324351]);
        F(x,3.486,.51,5.56,.816,.258,panel);
        pair(t=>{
          F(x,3.486+t*.357,.652,5.443,.038,.062,bronze);
          F(x+t*2.689,3.486,.652,.038,.702,.062,bronze);
          F(x+t*1.956,3.486,.649,.867,.029,.055,bronze);
          F(x+t*1.376,3.486,.674,.149,.149,.081,0xb56343);
        });
        Array.from(title).forEach((letter,id)=>{
          const xx=x+(id-(title.length-1)/2)*.717;
          for(const stroke of shopGlyphs[letter].split(' ')){
            const [a,b,c,e]=[...stroke].map(Number);
            box(xx+((a+c)/2-4.5)*.052,3.486+(4.5-(b+e)/2)*.056,z+d/2+.692,
                Math.hypot((c-a)*.052,(b-e)*.056)+.031,.043,.074,0xffe9b7,0,0,Math.atan2((b-e)*.056,(c-a)*.052));
          }
        });
        F(x+1.44,.306,.408,2.47,.235,.159,wood);
        F(x+1.44,2.089,.446,2.39,.068,.129,wood);
        pair(a=>{
          F(x+1.44+a*1.18,1.438,.413,.114,2.29,.128,wood);
          F(x+1.44+a*.611,1.475,.416,.044,2.17,.072,wood);
          F(x+a*2.38,2.423,1.023,.044,.065,1.692,slate,-.19);
        });
        row(5,.167,v=>F(x-2.32+v,1.39,.353,.046,2.747,.108,trim));
        if((seed+index)%3!==1) flowers(x+1.45,.236,z+d/2+.598,2.06);
        row(13,.417,(dx,j)=>{
          const c=j%2?ivory:awning;
          F(x+dx,2.79,1.014,.419,.106,1.65,c,.26);
          F(x+dx,2.47,1.794,.417,.22,.085,c);
          F(x+dx,2.355,1.795,.329,.055,.085,c);
        });
      });
      row(4,5.9,x=>{
        F(x,1.937,.309,.223,3.874,.39,trim);
        F(x,.279,.36,.322,.558,.452,stone);
        F(x,3.76,.334,.297,.279,.421,wood);
        F(x,2.118,.616,.128,.113,.309,frame);
        F(x,1.955,.812,.18,.33,.17,0xffd28b);
        pair(t=>F(x,1.955+t*.17,.812,.215,.051,.216,frame));
      });
    } else {
      F(0,1.66,.39,3.59,3.32,.89,trim);
      doors(F,0,0,2.08,2.57);
      F(0,1.49,.932,1.54,2.98,.23,wood);
      F(.53,1.15,1.077,.08,.632,.10,bronze);
      F(0,2.57,1.081,1.33,.492,.092,glass());
      pair(a=>{
        pane(F,a*3.81,1.78,2.52,2.04);
        F(a*1.69,1.51,1.714,.242,3.02,.253,wood);
      });
      hip(0,3.19,z+d/2+1.08,4.54,2.41,.83,roof,slate,.55);
      range(3,i=>F(0,.07*(i+1),2.312-i*.39,3.72,.14*(i+1),.39,stone));
      box(-4.2,h+.57,-3.09,.98,3.83,1.03,stone);
      box(-4.2,h+2.5,-3.09,1.17,.21,1.21,slate);
    }
    return;
  }
  throw new RangeError('Unknown architecture type: '+type);
}
