// Conversion of the eastern container court into a small intercity terminal.
// Coordinates below are relative to the island centre line, +Z faces the street.
import {atelier,pair,row,transform} from './craft.mjs'
import {raisedType} from './lettering.mjs'

function butterfly(A){
  const {C,b,beam,low,round}=A
  // Outward lifting wings preserve the view of both bays from the concourse.
  // All supports stand inside the island. Clear height over the lane is >4 m.
  const high=x=>4.813+.151*(x-1.574)
  const rib=(s,z)=>{
    const x=s*1.606
    b(x,2.448,z,.182,4.41,.192,C.eave)
    b(x,.526,z,.342,.52,.367,C.grey)
    b(x,.813,z,.296,.082,.32,C.brass)
    b(x,4.201,z,.392,.198,.298,C.ivory)
    beam([x,4.56,z],[s*6.217,5.271,z],.117,C.cream,6)
    if(low)return
    beam([x,3.086,z],[s*3.532,4.879,z],.085,C.eave,6)
    beam([x,3.817,z],[s*.472,4.589,z],.066,C.bronze,6)
    beam([x,4.177,z],[s*5.844,5.161,z],.073,C.cream,6)
    for(const y of [1.1,2.415])b(x,y,z,.195,.044,.205,C.brass)
  }
  pair(s=>{
    const slope=s*Math.atan(.151)
    b(s*3.947,high(3.947),7.532,4.866,.199,14.023,C.ivory,0,0,slope)
    b(s*3.969,high(3.969)+.139,7.532,4.912,.122,14.085,C.roof,0,0,slope)
    b(s*6.363,5.534,7.532,.102,.313,14.136,C.eave)
    b(s*6.462,5.444,7.532,.109,.067,14.127,C.brass)
    // Zinc standing seams drain toward each central gutter.
    if(!low){
      row(20,.714,z=>b(s*3.961,high(3.961)+.216,7.532+z,4.877,.062,.041,C.eave,0,0,slope))
      b(s*1.697,4.948,7.528,.091,.216,14.176,C.metal)
      b(s*4.974,5.102,7.53,.117,.158,14.071,C.pine)
      for(const z of [1.23,13.68])round(s*1.466,2.457,z,.069,4.471,C.bronze,8)
      for(const z of [2.843,6.912,10.788,13.117]){
        b(s*2.301,4.554,z,.151,.079,1.434,C.glow)
        b(s*2.301,4.624,z,.224,.092,1.513,C.iron)
      }
    }
    for(const z of [.495,14.584]){
      b(s*3.963,high(3.963)-.041,z,4.887,.352,.148,C.eave,0,0,slope)
      b(s*3.981,high(3.981)-.143,z+.002,4.914,.079,.173,C.brass,0,0,slope)
    }
    for(const z of [1.197,5.368,9.543,13.705])rib(s,z)
  })
  // Raised, glazed roof monitor. Transoms and mullions follow the truss bays.
  b(0,4.717,7.524,3.621,.249,14.10,C.ivory)
  b(0,5.308,7.524,3.054,.957,13.883,0x496978)
  pair(s=>{
    b(s*1.567,5.08,7.524,.106,.121,13.96,C.brass)
    if(!low)row(17,.854,(z,i)=>{
      b(s*1.553,5.4,7.534+z,.136,.849,i%4?.074:.148,C.cream)
      if(i<16)b(s*1.549,5.409,7.965+z,.041,.469,.769,i%3===1?0x73959c:0x5c838d)
    })
    const a=-s*Math.atan(.475)
    b(s*.901,6.196,7.527,2.011,.149,14.22,C.ivory,0,0,a)
    b(s*.917,6.277,7.527,2.043,.103,14.368,C.roof,0,0,a)
    if(!low)row(18,.821,z=>b(s*.921,6.348,7.527+z,2.035,.065,.036,C.eave,0,0,a))
    b(s*1.79,5.703,7.485,.126,.272,14.397,C.pine)
  })
  b(0,6.748,7.527,.147,.143,14.438,C.eave)
  for(const s of [-1,1]){
    const f=A.at(0,0,7.531+7.049*s,s<0?Math.PI:0)
    f.box(0,5.243,0,3.43,1.137,.194,C.ivory)
    f.tri([-1.683,5.777,.082],[1.683,5.777,.082],[0,6.627,.082],C.cream)
    pair(t=>f.beam([t*1.78,5.747,.134],[0,6.703,.134],.106,C.eave,6))
  }
  // The public clock shares the same hands and civil minute as city hall.
  beam([0,5.929,14.541],[0,5.929,14.814],.863,C.ivory,low?12:28)
  beam([0,5.929,14.796],[0,5.929,14.872],.797,C.brass,low?12:28)
  A.clock(0,5.929,14.856,.603)
}
function boards(A){
  const {C,b,low,k,at}=A
  b(0,4.528,14.762,5.631,1.174,.267,C.ivory)
  b(0,4.533,14.917,5.467,1.033,.123,C.brass)
  b(0,4.533,14.994,5.364,.942,.089,C.pine)
  if(!low){
    raisedType(k,'城际客运',0,4.534,15.071,.626,1.013,C.ivory,.076)
    k.plaque(0,4.533,15.129,5.31,.906,0,'terminal','城际客运')
    k.light(0,4.293,14.67,.248,4.72,1,0,.34)
  }
  pair(s=>{
    const x=s*4.581
    b(x,4.21,14.294,1.477,.969,.17,C.ivory)
    b(x,4.215,14.409,1.361,.863,.105,C.navy)
    if(low)return
    const sign=at(x,4.198,14.514)
    pair(t=>sign.box(t*.475,.742,-.185,.054,.64,.065,C.metal))
    raisedType(sign,s<0?'1':'2',0,0,0,.616,.74,C.yellow,.135)
    sign.box(-.445,-.147,0,.234,.125,.072,C.ivory)
    sign.box(.445,-.147,0,.234,.125,.072,C.ivory)
  })
}
function platform(A){
  const {C,b,k,low,round}=A
  b(0,.104,8.339,6.251,.194,16.416,C.stone)
  b(0,.226,7.32,6.007,.107,14.279,C.cream)
  b(0,.17,15.803,5.982,.13,2.756,C.cream,0,.079)
  pair(s=>{
    b(s*3.013,.217,7.614,.166,.169,14.942,C.grey)
    b(s*2.682,.291,8.151,.198,.03,12.662,C.yellow)
    b(s*4.642,.076,1.271,3.127,.024,.118,C.paint)
    b(s*6.745,.073,9.298,.109,.021,15.107,C.paint)
    if(low)return
    row(8,1.657,u=>{
      b(s*6.385,.075,8.76+u,.074,.02,.786,C.paint)
      b(s*3.015,.318,7.786+u,.151,.055,.907,C.cream)
    })
    row(5,.611,u=>b(s*4.72+u,.082,15.412,.318,.027,1.058,C.paint))
    b(s*4.776,.073,12.751,.174,.021,1.979,C.paint)
    pair(t=>b(s*4.776+t*.25,.079,13.338,.141,.023,.879,C.paint,-t*.641))
    for(const z of [3.886,6.715,8.346,11.342,13.384]){
      round(s*2.976,.737,z,.064,.927,C.pine,8)
      round(s*2.976,1.061,z,.069,.111,C.brass,8)
    }
  })
  // A glazed ticket office backs onto the original administration building.
  b(0,1.897,3.663,4.479,3.218,4.424,C.glass)
  b(0,.706,3.663,4.601,.855,4.574,C.cream)
  b(0,3.721,3.663,4.772,.458,4.779,C.eave)
  b(0,3.996,3.663,4.875,.125,4.872,C.stone)
  b(0,1.173,5.988,3.968,.118,.484,C.bronze)
  for(let i=0;i<4;i++){
    const f=A.at(0,0,3.663,i*Math.PI*.5)
    row(5,1.105,u=>f.box(u,2.234,2.264,.109,2.658,.163,C.ivory))
    if(!low){
      f.box(0,2.952,2.281,4.454,.085,.119,C.cream)
      f.box(0,3.478,2.298,4.675,.091,.138,C.brass)
      row(4,1.105,(u,i)=>f.box(u,2.029,2.228,.987,1.749,.064,i%3===0?0x3d5c6b:0x527882))
    }
  }
  b(0,3.188,6.018,2.47,.464,.124,C.navy)
  if(!low){
    raisedType(k,'售票',0,3.19,6.114,.316,.627,C.ivory)
    k.plaque(0,3.188,6.153,2.399,.418,0,'terminal','售票')
  }
  const floor=atelier(transform(k,0,.282,0),0,low)
  pair(s=>{
    for(const z of [8.011,11.712])floor.bench(s*.38,z,s*Math.PI*.5)
    if(!low)for(const z of [6.535,10.018,13.371])k.light(s*1.25,3.622,z,.245,3.746,1)
  })
  b(0,1.653,9.852,.11,2.676,5.937,C.eave)
  b(0,1.923,9.852,.142,1.784,5.841,0x567383)
  b(0,2.956,9.852,.201,.157,6.002,C.brass)
  if(!low){
    row(7,.99,z=>b(0,1.597,z+9.855,.221,2.72,.086,C.ivory))
    // Departures board and validators between two free passenger paths.
    b(0,1.784,13.428,1.694,2.839,.258,C.eave)
    b(0,2.11,13.59,1.483,1.612,.126,C.navy)
    k.plaque(0,2.11,13.692,1.466,1.595,0,'departures','跨城班车')
    row(7,.188,(v,i)=>{
      for(const [x,w] of [[-.469,.312],[.009,.452],[.516,.269]])
        b(x,2.121+v,13.662,w,.057,.025,i===6?C.pale:i===1?C.glow:C.brass)
    })
    pair(t=>{
      b(t*1.633,.848,13.985,.443,1.146,.525,C.cream)
      b(t*1.633,1.362,14.007,.471,.222,.568,C.teal)
      b(t*1.633,1.477,14.082,.317,.02,.218,C.navy)
      b(t*1.633,1.204,14.267,.179,.052,.042,C.glow)
    })
  }
}
export function terminal(A){
  const local=atelier(A.at(17.541,0,0),0,A.low)
  platform(local)
  butterfly(local)
  boards(local)
  A.fence(24.891,-7.465,5,3.021,1.92,Math.PI*.5)
  A.lamp(10.34,16.174,4.364)
  A.lamp(24.994,16.174,4.364)
  A.shrub(12.321,-.811,3.263,.966)
}
