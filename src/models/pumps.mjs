import {row,pair,tau} from './craft.mjs'

// Compact brick pump house, four filter cells and an overhead traveling
// gantry. A second pump train sits on the north apron after an upgrade.
function pump(A,x,z,large){
  const {b,C,low,round,beam,ring}=A
  const r=large?.79:.58,n=low?8:16
  b(x,.392,z,r*3.54,.58,r*3.09,C.grey)
  round(x,1.225,z,r*1.19,1.136,C.pine,n)
  round(x,2.311,z,r*.86,1.486,C.teal,n)
  round(x,3.137,z,r,.229,C.blue,n)
  for(const y of [.881,1.71,2.83])round(x,y,z,r*1.226,.139,C.metal,n)
  const end=[x,1.107,z+2.003]
  beam([x,1.108,z],end,.347,C.metal,n)
  beam(end,[x,.151,z+2.003],.347,C.metal,n)
  round(x,.457,z+2.003,.436,.248,C.iron,n)
  if(low)return
  for(let i=0;i<14;i++){
    const a=i*tau/14
    b(x+r*.89*Math.sin(a),2.27,z+r*.89*Math.cos(a),.076,.861,.092,C.pine,a)
  }
  ring(x,1.957,z+1.422,.285,.032,C.clay,12)
  round(x,1.575,z+1.422,.057,.754,C.bronze,7)
  b(x,1.94,z+1.422,.054,.044,.526,C.clay)
}
function flume(A,x,z,phase){
  const {b,C,low,beam}=A
  const rail=1.93
  b(x,.388,z,16.88,.682,14.57,C.slate)
  if(phase>=3)b(x,.773,z,16.112,.213,14.081,0x489c9c)
  for(const t of [-1,0,1]){
    b(x+t*8.25,.56,z,.524,1.064,14.856,C.stone)
    b(x,.548,z+t*7.134,16.973,1.108,.436,C.stone)
    if(low||phase<2)continue
    for(const y of [rail,rail-.39])b(x,y,z+t*7.134,16.927,.06,.067,C.pine)
    row(11,1.646,u=>b(x+u,1.507,z+t*7.134,.074,.937,.073,C.pine))
  }
  if(phase<2)return
  b(x,1.162,z,17.274,.136,1.067,C.grey)
  for(const i of [-1,1]){
    const u=x+i*8.249
    b(u,1.126,z,.738,.11,14.842,C.ivory)
    b(u,1.898,z,.066,.066,14.7,C.teal)
    row(8,2.014,v=>b(u,1.536,z+v,.065,.836,.065,C.teal))
    if(phase<3)continue
    b(u,2.682,z+.37,.32,3.071,.31,C.yellow)
    if(!low){
      beam([u,3.14,z+.37],[u-i*1.89,4.096,z+.37],.092,C.yellow,6)
      row(5,.257,v=>b(u-i*.211,1.651+v,z+4.55,.102,.117,.377,v>0?C.brass:C.iron))
      for(const j of [-1,1]){
        const a=x+i*4.132,c=z+j*3.537
        row(7,.777,v=>b(a,.886,c+v,7.109,.017,.05,0x86c4b7))
        b(a,1.128,c,6.812,.337,.569,C.grey)
        row(12,.499,v=>b(a+v,1.151,c,.156,.446,.649,C.frame))
      }
    }
  }
  if(phase<3)return
  b(x,4.176,z+.37,17.832,.424,.394,C.yellow)
  b(x,4.39,z+.37,17.982,.104,.571,C.brass)
  b(x-2.414,3.907,z+.37,1.724,.636,1.009,C.eave)
  b(x-2.414,3.135,z+.37,.083,1.335,.072,C.frame)
}
// The same basins and pumps appear on the active worksite.
export function basinEquipment(A,upgrade=false,phase=4){
  const {b,beam,C,low}=A
  flume(A,-9.715,-2.412,phase)
  if(phase<2)return
  const count=upgrade?4:2
  row(count,3.665,u=>{
    const x=-9.731+u
    if(phase>=3)pump(A,x,-11.568,upgrade)
    else b(x,.392,-11.568,2.054,.58,1.792,C.grey)
    if(!low)b(x,1.344,-14.168,2.75,.193,.202,C.metal)
  })
  beam([-17.232,.773,-13.513],[1.72,.773,-13.513],.41,C.pine,12)
  beam([1.598,.773,-13.513],[1.598,.773,-10.79],.403,C.pine,12)
}
export function pumpHouse(A,upgrade){
  const {C,b,shell,roofHip,wall,arched,entry,window,canopy,stairs,beam,round,fence,lamp,shrub,board,low}=A
  b(-10.77,.025,10.72,8.24,.051,10.56,C.slate)
  for(const t of [-1,1])b(-10.77+t*3.893,.06,11.58,.099,.022,8.601,C.paint)
  shell(9.483,-3.421,16.62,14.796,6.923,C.brick,.793)
  roofHip(9.483,7.199,-3.421,17.989,16.017,2.806,C.roof,.525)
  b(9.488,8.824,-3.424,8.656,2.616,3.716,C.cream)
  roofHip(9.488,10.184,-3.424,9.543,4.69,1.29,C.eave)
  for(const t of [-1,1]){
    b(9.483,9.668,-3.424+t*1.874,7.987,.695,.159,C.blue)
    row(9,.971,u=>b(9.483+u,9.623,-3.424+t*1.943,.118,.832,.188,C.ivory))
  }
  for(let side=0;side<4;side++){
    const w=wall(9.483,-3.421,16.62,14.796,side)
    if(side===0){
      entry(w,-.84,.442,2.814,3.267)
      window(w,-.84,5.138,2.673,1.12,4)
      for(const i of [-6.518,-3.961,2.491,4.672,6.833])arched(w,i,1.621,1.609,4.362)
    }else row(5,(w.span-2.93)/4,v=>arched(w,v,1.647,1.813,4.037))
  }
  canopy(8.64,3.91,4.953,4.738,2.316,C.eave)
  pair(t=>round(8.64+t*1.944,1.977,5.92,.117,3.786,C.ivory,10))
  b(8.64,.216,5.062,4.569,.433,2.11,C.stone)
  stairs(8.64,6.109,4.569,.432,3)
  b(8.64,.035,11.697,2.332,.07,8.573,C.pale)
  basinEquipment(A,upgrade)
  fence(.161,-15.067,14,2.822,1.607)
  for(const t of [-1,1]){
    fence(t*20.221,-.597,10,2.894,1.607,Math.PI/2)
    shrub(3.51+t*2.246,13.719,4.363,1.819)
    lamp(t*15.77,9.132,4.241)
    lamp(t*19.063,-9.614,4.457)
  }
  fence(-17.709,15.357,2,2.454,1.354)
  fence(-.28,15.357,5,2.41,1.354)
  fence(15.582,15.357,4,2.32,1.354)
  shrub(15.447,12.768,8.802,2.164)
  board(13.792,14.498,4.26,1.769)
  if(upgrade){
    b(-2.465,.543,9.415,5.846,.961,5.18,C.stone)
    for(const t of [-1,1]){
      round(-2.465+t*1.317,1.104,9.42,1.046,.188,C.pine,18)
      row(8,.219,u=>b(-2.465+t*1.317+u,1.221,9.42,.054,.047,1.013,C.metal))
    }
  }else shrub(-2.413,9.486,5.785,3.434)
}
