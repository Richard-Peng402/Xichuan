// Public loggia in the east garden. Stone from the hall, a copper roof,
// an open central aisle and twenty-four individual seats, in metres.
import {atelier,pair,row,tau,transform} from './craft.mjs'
import {crest} from './ornaments.mjs'

export const east=19.29
export const front=14.25
function drum(A){
  const {C,low,cy,round,beam,at}=A
  const top=6.23,n=8
  const point=(i,r,y)=>[r*Math.sin(i*tau/n),top+y,r*Math.cos(i*tau/n)]
  round(0,top,0,1.74,.28,C.iron,n)
  round(0,top+.19,0,1.66,.15,C.bronze,n)
  round(0,top+.65,0,1.526,.812,C.blue,n)
  round(0,top+1.1,0,1.78,.14,C.ivory,n)
  round(0,top+1.23,0,1.925,.141,C.eave,n)
  cy(0,top+1.581,0,1.04,1.92,.57,C.roof,n)
  cy(0,top+2.068,0,.41,1.048,.41,0x337872,n)
  cy(0,top+2.443,0,.165,.427,.35,C.eave,n)
  round(0,top+2.66,0,.177,.14,C.brass,n)
  cy(0,top+3.08,0,.018,.078,.8,C.bronze,6)
  if(low)return
  for(let i=0;i<n;i++){
    const [x,,z]=point(i,1.512,0)
    round(x,top+.65,z,.133,.94,C.cream,10)
    const [a,,b]=point(i+.5,1.427,0)
    const f=at(a,top+.65,b,(i+.5)*tau/n)
    row(3,.253,u=>f.box(u,0,0,.041,.75,.066,C.bronze))
    f.box(0,.12,0,1.031,.051,.071,C.metal)
    const points=[point(i,1.92,1.3),point(i,1.046,1.867),point(i,.427,2.27),point(i,.17,2.62)]
    for(let j=0;j<3;j++)beam(points[j],points[j+1],.041,C.eave,5)
  }
}
function chairs(A){
  const {low,C,b,at,round}=A
  const upholstery=0x2b615a
  pair(t=>row(4,1.14,(z,j)=>{
    const centre=t*2.43
    if(low){
      b(centre,.48,z+.76,2.85,.75,.66,upholstery)
      return
    }
    // Individual brass shoes, bent timber backs and a writing shelf.
    row(3,.96,(x,i)=>{
      const f=at(centre+x,.11,z+.76)
      const B=f.box
      B(0,.425,0,.72,.103,.49,C.wood)
      B(0,.494,0,.658,.068,.443,upholstery)
      B(0,.777,.239,.716,.535,.08,C.wood,0,.095)
      B(0,.802,.192,.61,.386,.042,upholstery,0,.095)
      B(0,1.07,.267,.74,.076,.111,C.copper)
      // The same numbered card faces the chair behind and the rostrum.
      const number=String(j*6+(t===1?3:0)+i+1).padStart(2,'0')
      B(0,.818,.303,.645,.181,.042,C.bronze)
      f.plaque(0,.817,.328,.603,.14,0,'forum',number)
      B(0,.751,-.628,.622,.186,.054,C.bronze)
      f.plaque(0,.748,-.659,.584,.138,Math.PI,'forum',number)
      pair(side=>{
        B(.274*side,.205,.033,.065,.401,.299,C.frame)
        B(.274*side,.045,.031,.115,.079,.381,C.bronze)
        B(.356*side,.667,.022,.087,.081,.4,C.wood)
        B(.343*side,.541,-.115,.042,.222,.064,C.frame)
      })
    })
    b(centre,.873,z+.287,2.839,.065,.297,C.copper)
    pair(u=>b(centre+u*1.23,.47,z+.282,.072,.745,.15,C.frame))
    if(j!==2)b(centre+t*.37,.916,z+.303,.205,.012,.244,C.ivory,t*.12)
  }))
  // A low rostrum, desk, document, reading lamp and twin microphones.
  b(0,.177,-3.036,7.98,.159,2.38,C.stone)
  b(0,.274,-3.036,7.914,.043,2.322,C.cream)
  b(0,.672,-2.81,3.86,.814,.696,C.wood)
  b(0,1.133,-2.81,4.04,.141,.865,C.copper)
  if(low)return
  b(0,.709,-2.428,2.957,.7,.122,C.bronze)
  A.k.plaque(0,.709,-2.361,2.853,.635,0,'forum','desk')
  b(.131,1.217,-2.739,.475,.018,.342,C.ivory,-.084)
  pair(t=>{
    round(t*.771,1.234,-2.663,.103,.056,C.iron)
    A.beam([t*.771,1.235,-2.663],[t*.662,1.576,-2.881],.023,C.frame,6)
    A.beam([t*.662,1.576,-2.881],[t*.628,1.59,-2.95],.043,C.iron,8)
  })
  round(-1.442,1.414,-2.82,.038,.443,C.bronze,7)
  b(-1.442,1.604,-2.841,.513,.173,.193,C.teal)
}
function columns(A){
  const {b,C,cy,low,round,beam,at}=A
  function post(x,z){
    b(x,.32,z,.662,.45,.662,C.grey)
    b(x,.583,z,.748,.122,.748,C.stone)
    cy(x,2.18,z,.189,.246,3.159,C.ivory,low?7:14)
    b(x,3.767,z,.72,.374,.72,C.cream)
    if(low)return
    for(const [y,r,h,color] of [[.672,.296,.137,C.cream],[.792,.252,.065,C.bronze],
      [3.427,.225,.109,C.bronze],[3.549,.301,.125,C.stone]])round(x,y,z,r,h,color,14)
    b(x,3.937,z,.844,.121,.844,C.stone)
    b(x,3.987,z,.867,.056,.867,C.pale)
  }
  row(4,3.52,x=>post(x,4.42))
  pair(t=>{
    const x=t*5.28
    for(const z of [-4.42,-1.473,1.473])post(x,z)
    b(x,4.159,0,.54,.381,9.284,C.cream)
    b(x,4.373,0,.64,.103,9.361,C.bronze)
    b(x,1.176,-.33,.155,.1,7.069,C.wood)
    if(!low){
      row(26,.258,z=>b(x,.659,z-.32,.042,1.005,.047,C.frame))
      b(x,.233,-.33,.083,.104,7.059,C.frame)
      for(const z of [-2.941,0,2.941]){
        const f=at(x,3.968,z,t*Math.PI*.5)
        pair(v=>f.beam([v*1.181,-.661,0],[v*.526,-.039,0],.084,C.eave,6))
      }
    }
  })
  b(0,4.172,4.42,11.3,.372,.532,C.cream)
  b(0,4.374,4.42,11.53,.079,.69,C.bronze)
  b(0,4.551,0,11.78,.23,9.98,C.ivory)
  if(low)return
  row(3,3.52,x=>{
    pair(t=>beam([x+t*1.51,3.119,4.418],[x+t*.729,3.979,4.418],.101,C.pine,6))
    if(!x)return
    round(x,3.731,4.35,.035,.6,C.bronze,6)
    round(x,3.229,4.35,.194,.499,C.glow,8)
    for(const y of [2.943,3.507])round(x,y,4.35,.24,.084,C.frame,8)
    A.k.light(x,3.22,4.35,.17,4.023,1)
  })
  b(0,4.187,4.785,3.926,.799,.144,C.bronze)
  A.k.plaque(0,4.187,4.866,3.767,.687,0,'terminal','市民议事廊')
  b(0,4.187,4.853,3.777,.69,.021,C.pine)
  for(const x of [-1.852,1.852])b(x,4.18,4.871,.056,.68,.064,C.brass)
  row(18,.613,x=>{if(Math.abs(x)>2.11)b(x,4.394,4.913,.192,.16,.184,C.stone)})
}
export function loggia(g,low){
  const A=atelier(transform(g,east,.195,front),0,low)
  const {C,b,at,arched,roofHip}=A
  b(0,.037,0,12.316,.074,10.624,C.stone)
  b(0,.085,0,12.096,.047,10.393,C.ivory)
  b(0,.106,0,10.237,.026,8.476,C.ground)
  b(0,.042,5.928,2.88,.08,1.658,C.stone,0,.059)
  b(0,2.187,-4.52,10.824,4.212,.432,C.cream)
  b(0,.656,-4.52,10.986,.731,.581,C.stone)
  pair(t=>{
    const out=at(0,0,-4.75,Math.PI)
    const back=at(0,0,-4.294)
    arched(back,t*3.557,.916,1.731,2.632,C.stone)
    arched(out,t*3.557,1.173,1.731,2.392,C.stone)
    b(t*1.91,2.203,-4.249,.342,4.163,.294,C.ivory)
    if(!low){
      b(t*1.91,.574,-4.206,.579,.874,.392,C.stone)
      b(t*1.91,3.871,-4.178,.611,.238,.424,C.stone)
      for(const y of [.927,3.662])b(t*1.91,y,-4.135,.552,.095,.411,C.bronze)
      b(t*.818,.128,1.017,.067,.021,7.848,C.bronze)
    }
  })
  b(0,2.272,-4.237,3.377,3.172,.115,C.pine)
  if(!low){
    crest(A.k,0,2.561,-4.13,.894)
    pair(t=>b(0,2.312+t*1.398,-4.129,3.036,.06,.057,C.brass))
    pair(t=>b(t*1.51,2.312,-4.129,.06,2.767,.055,C.brass))
    row(15,.607,z=>b(0,4.178,z,11.192,.236,.142,C.wood))
    row(9,1.159,x=>b(x,4.342,0,.12,.149,9.159,C.copper))
  }
  chairs(A)
  columns(A)
  roofHip(0,4.862,0,12.808,10.963,2.038,0x397b73,.47)
  drum(A)
}
export function forumGarden(f,low){
  f.bed(26.776,14.082,1.867,16.16)
  f.shrub(19.24,7.351,12.953,1.216)
  f.bed(11.592,13.567,1.053,12.69)
  for(const x of [14.846,23.753])f.shrub(x,21.598,4.797,1.366)
  for(const x of [15.946,22.585])f.lamp(x,20.469,2.65)
  if(low)return
  row(6,.431,z=>f.b(19.293,.018,22.506+z,4.341,.034,.388,0xb5aca0))
}

