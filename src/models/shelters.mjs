import {transform,palette,pair,row} from './craft.mjs'

export function shelter(g,x,y,z,side,low,slope,route='1 路'){
  const C=palette,R=transform(g,x,y,z,side<0?Math.PI*.5:-Math.PI*.5)
  const b=R.box,skirt=Math.abs(slope)*2.1
  // Side fins, back-lit map on the left, bench open to the kerb.
  pair(t=>{
    b(1.489*t,1.247-skirt*.5,-.389,.102,2.58+skirt,.153,C.eave)
    b(1.489*t,.174-skirt*.5,-.389,.18,.35+skirt,.241,C.frame)
    b(1.49*t,2.344,.104,.117,.166,1.371,C.eave)
    if(!low)R.beam([1.49*t,1.81,-.366],[1.49*t,2.326,.437],.048,C.bronze,6)
  })
  b(0,2.527,.107,3.658,.167,1.61,C.roof,0,-.066)
  b(0,2.417,.917,3.723,.241,.093,C.eave)
  b(0,2.292,.938,3.699,.043,.096,C.brass)
  b(0,1.194,-.414,2.942,1.57,.054,C.glass)
  b(-1.947,1.334-skirt*.5,.271,.074,2.67+skirt,.074,C.iron)
  b(-1.947,2.346,.272,.544,.747,.149,C.cream)
  b(-1.947,2.477,.275,.573,.491,.168,C.teal)
  if(low)return
  b(0,1.732,-.398,2.94,.061,.07,C.cream)
  b(0,.501,-.397,2.947,.11,.091,C.bronze)
  b(0,2.043,-.397,2.947,.128,.091,C.eave)
  b(-.911,1.24,-.345,.961,1.26,.139,C.navy)
  b(-.911,1.24,-.27,.839,1.131,.027,C.ivory)
  b(-.911,1.698,-.248,.814,.146,.012,C.teal)
  for(const [i,c] of [C.rust,C.teal,C.brass].entries()){
    const u=-1.176+.252*i
    b(u,1.16,-.246,.032,.773,.017,c)
    row(4,.184,t=>b(u,1.169+t,-.227,.071,.065,.028,c))
  }
  row(3,.119,t=>b(.555,.476,t,1.567,.068,.104,C.wood))
  pair(t=>b(.566+t*.623,.208-skirt*.5,0,.094,.496+skirt,.391,C.frame))
  b(.535,.767,-.22,1.568,.231,.092,C.wood,0,-.13)
  b(.29,2.402,.987,1.41,.165,.026,C.cream)
  R.plaque(.29,2.402,1.011,1.399,.159,0,'line',route)
  row(7,.476,u=>b(u,2.611,.111,.029,.043,1.577,C.eave,0,-.066))
  b(-1.947,2.49,.366,.307,.241,.028,C.cream)
  R.plaque(-1.947,2.474,.419,.514,.413,0,'bus',route.split(' ')[0])
  b(-1.947,2.508,.39,.251,.095,.027,C.teal)
  pair(t=>b(-1.947+.089*t,2.358,.399,.047,.069,.037,C.cream))
  R.light(0,2.22,.347,.01,2.9,0)
}

