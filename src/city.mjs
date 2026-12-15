import {settle} from './models/contact.mjs'
import {kit,rng,shade} from './mesh.mjs'
import {pavilion} from './pavilion.mjs'
import {architecture} from './architecture.mjs'
import {factory} from './factory.mjs'
import {garden,deliveryTruck} from './frontage.mjs'
import {streetlife} from './streetlife.mjs'
import {roads} from './roads.mjs'
import {terrain,plant,wild,height} from './landscape.mjs'

export function city(){
  const entries=[],cache=new Map(),R=rng(74)
  const push=(layer,g,x=0,y=0,z=0,ry=0,s=1)=>{
    let rec=cache.get(g)
    if(!rec){rec={layer,g,poses:[]};entries.push(rec);cache.set(g,rec)}
    rec.poses.push({x,y,z,ry,s})
  }
  const land=kit('Hills'),water=kit('River')
  terrain(land,water);push('terrain',land.finish());push('water',water.finish())
  const rd=kit('Street network and arch bridge'),autos=kit('Cars and buses')
  roads(rd,autos);streetlife(rd);push('roads',rd.finish());push('cars',autos.finish())
  const clusters=Array.from({length:12},(_,id)=>{
    const k=kit('Species '+id);plant(k,id);return k.finish()
  })
  function tree(x,z,id=Math.floor(R()*5),s=.83+R()*.38,y=.14){push('plants',clusters[id],x,y,z,R()*6,s)}
  wild((id,x,y,z,s,t)=>push('wild',clusters[id],x,y,z,t,s))
  const k=kit('Promenade and public space'),b=k.box
  const bank=kit('Retaining walls'),facades=new Map()
  function building(type,seed,x,z,ry=0,y=.188){
    const key=type+'-'+seed
    if(!facades.has(key)){const g=kit(key);architecture(g,type,seed);facades.set(key,g.finish())}
    push('buildings',facades.get(key),x,y,z,ry)
  }
  // Each block has its own pedestrian access, central green and edge planting.
  const meadow=0x93ab61,pavers=0xcac2ae,concrete=0xbcb6a6
  function turf(x,z,w,d,color=meadow){
    b(x,.197,z,w,.12,d,0xe0dcca);b(x,.26,z,w-.27,.07,d-.27,color)
  }
  function bench(x,z,ry=0){
    const f=(u,y,v,l,h,d,c)=>b(x+u*Math.cos(ry)+v*Math.sin(ry),y,z+v*Math.cos(ry)-u*Math.sin(ry),l,h,d,c,ry)
    for(let j=0;j<4;j++)f(0,.68,.14*j-.21,2.13,.093,.114,0x9e6e44)
    for(let t of [-.83,.83]){f(t,.423,0,.102,.47,.52,0x35494a);f(t,.78,-.25,.082,.68,.084,0x35494a)}
    f(0,1,-.24,2.08,.24,.07,0xa2744c)
  }
  function plaza(x,z){
    for(let u=-36;u<=36;u+=4.5)b(x+u,.206,z,.038,.012,71.92,0xaca795)
    for(let v=-33;v<=33;v+=4.4)b(x,.206,z+v,76.94,.012,.038,0xaca795)
    building('hall',0,x,z-15)
    const cx=x,cz=z+17
    k.cyl(cx,.324,cz,7.62,7.8,.24,0x969282,48)
    k.cyl(cx,.51,cz,7.26,7.31,.36,0xe1dccc,48)
    k.cyl(cx,.703,cz,6.85,6.85,.04,0x5da6ad,48)
    k.cyl(cx,1.024,cz,1.56,2.02,.66,0xe5dec5,24)
    k.cyl(cx,1.7,cz,1.25,1.33,.72,0x475861,12)
    for(let i=0;i<20;i++){
      const t=i*Math.PI/10,u=Math.sin(t),v=Math.cos(t)
      b(x+u*(1.75-.91*v),4.62+v*.49,cz+.98*v,.22,5.35+1.37*v,.38,shade(0xa9773b,.9+.23*R()),t,.26,-.15)
    }
    for(const side of [-1,1]){
      turf(x+side*30,z-13,9,39)
      for(let v=-29;v<6;v+=9)tree(x+side*30,z+v,5,1.1)
      for(let j=0;j<2;j++){
        const off=x+side*(16+13*j)
        turf(off,z+18,10.7,23,0x93ad58)
        for(let v=10;v<=26;v+=8)tree(off,z+v,1+j,.84)
        bench(off+6.23*side,z+18,-side*Math.PI/2)
      }
      bench(x+side*6,z+32,Math.PI)
    }
  }
  // Front row faces the river. Leave sightlines through to the hall and two towers.
  for(const row of [0,1])for(const col of [0,1,2,3]){
    const x=[-142.5,-49.5,49.5,142.5][col],z=row?-97:-9
    const W=col===1||col===2?77:81,D=row?76:72
    b(x,.092,z,W,.204,D,row?0xbdbdb0:pavers)
    if(!row&&col===1){plaza(x,z);continue}
    const style=row?['res','high','high','res'][col]:['old','hall','mixed','old'][col]
    const houses=style==='old'
    if(houses){
      for(let j=0;j<3;j++)for(let i=0;i<3;i++){
        let ox=x+(i-1)*25,oz=z+(j-1)*24
        if(j===2||j===0&&col===0)building('shop',(i+col+j*2)%6,ox,oz,j===0?Math.PI:0)
        else {
          building('villa',(i+col+j)%5,ox,oz,j===0?Math.PI:0)
          turf(ox+9.7,oz,4.38,16.56)
          tree(ox+9.7,oz+2,1,.94)
          turf(ox,oz-8.03,17,2.87)
        }
        if(j>0) {tree(ox-11,oz-5,Math.floor(R()*4),.84);bench(ox,oz-9)}
      }
      for(let j=-3;j<4;j++){tree(x+j*11.46,z+33.63,3,.62);tree(x+j*11.46,z-33,0,.75)}
    }else{
      for(let i=0;i<2;i++)for(let j=0;j<2;j++){
        const office=style==='high'&&(j===0||i===col-1)||style==='mixed'&&i===1&&j===0
        const shop=style==='mixed'&&j===1
        let u=x+(i-.5)*35,v=z+(j-.5)*37
        const id=(col*3+j*2+i+1)%7
        building(office?'office':shop?'shop':'residence',id,u,v,0)
        turf(u,v-13.26,30,3.52)
        for(let m=-1;m<2;m++)tree(u+m*10,v-13.35,4-i-j,.7+R()*.34)
        bench(u-8,v+12.56,0);bench(u+8,v+12.56,0)
        for(const side of [-1,1]){turf(u+side*9.6,v+14.64,11,2.12);tree(u+side*11,v+14.7,3-j,.7)}
      }
      for(let j=-3;j<=3;j++){
        for(let a of [-1,1])tree(x+a*(W/2-2),z+j*9.3,5,.83)
        tree(x,z+j*9.6,2,.77)
      }
    }
  }
  // Tree wells and outdoor seating face the waterfront.
  for(const x of [-142.5,142.5]){
    for(let j=-3;j<=3;j++){
      const u=x+j*11.46
      b(u,.224,24.63,1.88,.065,1.91,0x9c988c)
      b(u,.26,24.63,1.56,.015,1.56,0x635442)
    }
    for(const off of [-25,0,25]){
      for(let s of [-1,1]){
        const u=x+off+s*8.92
        b(u,.532,21.8,1.65,.676,.77,0xa37855)
        for(let a=0;a<6;a++)b(u-.681+a*.27,.943,21.8,.285,.3+.24*R(),.61,shade(0x528044,.86+.27*R()))
      }
      for(let s of [-1,1]){
        const u=x+off+3.89*s,z=23.05
        k.cyl(u,.64,z,.066,.09,.91,0x405353,6)
        k.cyl(u,1.09,z,.51,.52,.09,0xc9a778,14)
        for(let r of [-1,1]){
          k.cyl(u+r*.82,.437,z,.071,.175,.52,0x465553,6)
          k.cyl(u+r*.82,.702,z,.29,.29,.08,0xb38854,12)
        }
      }
    }
  }
  const pavilionKit=kit('Tingxian pavilion')
  pavilion(pavilionKit)
  const rest=pavilionKit.finish()
  // South-bank neighbourhood, trail and ferry landing.
  for(const s of [-1,1]){
    tree(95*s,177,1,1.08,.7)
    b(s*53,.096,201,82,.192,26,concrete)
    for(let j=0;j<4;j++){
      const x=s*(22+j*20)
      building('villa',j,x,202,Math.PI)
      garden(k,x,j)
      tree(x-5.3,192.2,j%2?0:3,.66,.29)
      tree(x+6.6,192.6,5,.66,.29)
      tree(x-8,198,3,.81);tree(x+6,211,1,.85)
    }
    for(let x=15;x<=97;x+=8)if(Math.abs(x-55)>10)tree(s*x,162.5,Math.floor(R()*5),.88)
    b(55*s,.068,159.1,16,.136,9.65,0xc6bca8)
    push('public',rest,s*55,.145,159.4,0,1)
    b(54*s,.068,157.3,85,.142,3.2,0xc8ae87)
    for(let x=18;x<=92;x+=18)if(x!==54)bench(s*x,158,Math.PI)
  }
  const works=kit('factory-0'),truck=kit('Freight truck')
  factory(works);deliveryTruck(truck)
  push('buildings',works.finish(),48.5,0,-178)
  push('cars',truck.finish(),72,.202,-166.7)
  for(const x of [-32,-26,-20,-15,-2,5])tree(x+48.5,-154.5,x===-15?5:3,.58,.315)
  for(const z of [13,18,23])tree(82,-178+z,5,.73,.315)
  // Continuous quay wall, granite coping, planter beds, railings and benches.
  for(const side of [-1,1]){
    const x=side*100.5
    bank.box(x,-4.35,58.43,179,8.73,3.44,0x8d9086)
    bank.box(x,-3.86,60.16,179,2.35,.28,0x687979)
    bank.box(x,-.29,60.15,179,.58,.49,0xc9beaa)
    for(let j=13;j<=188;j+=5.45)bank.box(side*j,-3,60.26,.48,5.71,.41,0xa8a399)
    b(x,.062,54.58,179,.254,11.14,0xd3c4a9)
    b(x,.193,55.9,179,.012,2.56,0xb38869)
    for(let z of [54.69,57.1])b(x,.201,z,179,.01,.075,0xe2d5bd)
    for(let j=13;j<=185;j+=1.22){
      if(j%3<1.21)b(side*j,.19,51.76,.032,.01,5.33,0x999687)
      b(side*j,.192,58.6,.043,.011,2.75,0xb9b197)
    }
    for(let j=18;j<=184;j+=12){
      turf(j*side,51.59,6,3.7,0x789756);tree(j*side,51.59,Math.floor(R()*4),.81+R()*.31,.26)
      bench((j+4.66)*side,52.06)
    }
    function rail(a,end){
      for(let h of [.62,.94,1.33])b((a+end)/2*side,h,59.6,end-a,.061,.078,0x575f60)
      for(let u=a;u<end;u+=2.42)b(u*side,.774,59.6,.094,1.21,.103,0x404452)
    }
    if(side===-1){rail(11.12,69);rail(73,190)} else rail(11.12,190)
  }
  // Stairs, jetty and a small fleet of moored sailboats.
  for(let j=0;j<24;j++){
    const h=.16-.178*j
    b(-71,h-.12,60.27+.37*j,4,.24,.4,0xb19c7c)
    for(const side of [-1,1])if(j%3===0)b(-71+side*1.92,h+.5,60.27+.37*j,.085,1,.09,0x51585b)
  }
  for(const side of [-1,1])k.beam([-71+side*1.92,1.16,60.27],[-71+side*1.92,-2.934,68.78],.054,0x51585b)
  b(-78,-4.29,70,50,.45,3,0x825e43)
  for(let i=0;i<158;i++)b(-102.8+i*.316,-4.05,70,.293,.11,3.02,shade(0xb58e61,.88+.19*R()))
  for(let x=-102;x<=-54;x+=4)for(let z of [68.58,71.44])k.cyl(x,-6.13,z,.15,.18,5.34,0x655144,8)
  for(let i=0;i<5;i++){
    let x=-98+i*9.45,z=77+R()*.95
    b(x,-4.9,z,3.08,1.09,7.2,0xf1ede3)
    b(x,-4.83,z,3.21,.18,7.26,0x2c566c)
    b(x,-4.3,z,2.81,.18,6.85,0xc9ae80)
    b(x,-3.76,z-.61,2.13,1.06,3.26,0x52646b)
    b(x,-3.22,z-.61,2.32,.15,3.43,0xf1ece0)
    k.cyl(x,1,z+.74,.042,.092,10.55,0xd9d5cd,7)
    k.beam([x,6.2,z+.74],[x,-4.29,z-3.5],.021,0xe9e6d8,4)
    if(i===1||i===4)k.tri([x,6,z+.73],[x+.1,-2.8,z+.73],[x+1,-2.8,z-3.04],0xefeddb)
  }
  // Break up the natural waterline with bank stones, clumps of sedge and shrubs.
  for(const s of [-1,1]){
    for(let j=0;j<90;j++){
      const x=s*(14+R()*94),z=141+R()*11,y=height(x,z)
      if(y< -5.65)continue
      if(y< -1.05)tree(x,z,R()<.63?10:11,.44+R()*1.5,y-.33)
      else if(j%4===0)tree(x,z,8+Math.floor(R()*2),.2+R()*.22,y-.32)
      for(let a=0;a<11;a++){
        const u=x+R()*1.1,v=z+R()*.78,t=height(u,v)
        k.tri([u-.08,t-.2,v],[u+.08,t-.2,v],[u+R()*.36-.18,t+.21+R()*.6,v+.18],shade(0x9ca763,.81+R()*.27))
      }
    }
    for(let j=0;j<15;j++){
      const x=s*(193+R()*15),z=41+R()*13,y=height(x,z)
      if(y<-.45&&y>-6)tree(x,z,11,1+R(),y-.21)
    }
  }
  push('terrain',bank.finish());push('public',k.finish())
  const ground={p:entries[0].g.p,columns:441}
  for(const e of entries.filter(e=>e.layer==='wild')){
    const outcrop=e.g.name==='Species 10'||e.g.name==='Species 11'
    settle(ground,e,outcrop?.42:1.4,outcrop)
  }
  return entries
}
