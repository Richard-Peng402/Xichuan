import {rng,shade} from './mesh.mjs'

// The south row looks north. Leave a continuous path from each door to the kerb.
export function garden(k,x,variant){
  const b=k.box,R=rng(8301+x),slate=0x536265,limestone=0xd8cbb0
  const timber=[0x875a43,0x835a42,0x366057,0x895642][variant]
  const bloom=[0xc34c48,0xd2a150,0xd78676,0xf3d8a3][variant]
  const step=195.70
  for(let j=0;j<11;j++){
    b(x,.196,188+.7*(.5+j),2.82,.016,.686,shade(0xd4c9b8,.96+.07*R()))
  }
  for(const sign of [-1,1]){
    const at=dx=>x+sign*dx
    const width=8.45,mid=1.41+width*.5
    b(at(mid),.217,193.4,width,.11,7.7,limestone)
    b(at(mid),.264,193.4,width-.23,.063,7.45,shade(0x8ba556,.94+.09*R()))
    b(at(1.36),.204,(188+step)/2,.11,.026,step-188,0xb0a287)
    // Low fence and masonry piers. Vary the rail pattern along the street.
    b(at(mid),.427,190.14,width,.32,.27,0xa6a496)
    b(at(mid),.597,190.14,width,.073,.32,limestone)
    for(let j=0;j<3;j++){
      const u=1.58+j*4.03
      b(at(u),.82,190.14,.34,1.12,.35,0xb5a78f)
      b(at(u),1.397,190.14,.42,.095,.43,limestone)
      if(j<2)for(let l=0;l<4;l++)
        b(at(u+2.015),.69+.151*l,190.14,3.74,variant%2?.116:.084,.072,timber)
    }
    for(let j=0;j<12;j++){
      const size=R()*.19+.28
      k.cyl(at(2.07+.635*j),.51,190.78,size*.82,size,.41+R()*.17,shade(0x5b7937,.89+.19*R()),7,j)
    }
    for(let j=0;j<8;j++){
      const u=at(1.74+.23*R()),v=191.44+j*.49
      k.cyl(u,.46,v,.214,.234,.34+R()*.19,shade(0x547336,.96+.2*R()),6)
      k.cyl(u,.661,v,.135,.111,.109,shade(bloom,.96+.12*R()),6,j)
    }
  }
  b(x-1.58,1.035,189.88,.433,.37,.21,timber)
  b(x-1.58,1.084,189.768,.316,.061,.021,slate)
  b(x-1.58,1.24,189.862,.464,.061,.25,slate)
  b(x+1.58,1.585,190.14,.18,.29,.18,0xffe5ab)
  b(x+1.58,1.748,190.14,.222,.057,.222,slate)
}

// A static, metre-scale rigid box truck, front facing +Z. Kept on the vehicle layer.
export function deliveryTruck(k){
  const b=k.box,blue=0x357481,steel=0xb8c1bf,tyre=0x252a2c,glass=0x23404c
  b(0,.81,0,2.18,.42,10.7,0x43494a)
  b(0,2.49,-1.21,2.53,2.93,8.38,0xe6e5db)
  b(0,1.55,4.14,2.43,1.14,2.34,blue)
  b(0,2.57,4.14,2.34,1.01,2.24,glass)
  b(0,3.127,4.14,2.44,.17,2.37,blue)
  b(0,3.431,3.84,2.27,.48,1.68,0xe0e4df,0,.17)
  b(0,.84,5.28,2.4,.39,.24,steel)
  b(0,1.42,5.32,1.38,.57,.061,tyre)
  for(let j=0;j<3;j++)b(0,1.245+.17*j,5.363,1.28,.033,.026,steel)
  for(const s of [-1,1]){
    for(const z of [3.01,5.24])b(s*1.146,2.53,z,.122,1.09,.126,blue)
    b(s*1.283,2.47,5.12,.31,.37,.108,tyre)
    b(s*.949,1.196,5.332,.36,.192,.078,0xfff5d5)
    b(s*1.268,1.622,-1.21,.028,.33,8.36,blue)
    b(s*1.268,3.904,-1.21,.045,.102,8.36,steel)
    for(let j=0;j<3;j++)b(s*1.28,2.22,-.3+j*.53,.04,1.01,.31,blue,0,.36)
    for(const z of [-4,-2.66,4.11]){
      for(const [r,w,col] of [[.49,1.236,tyre],[.267,1.25,steel]]){
        k.beam([s*.83,.49,z],[s*w,.49,z],r,col,12)
      }
    }
  }
}
