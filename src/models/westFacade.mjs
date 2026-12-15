import {shade,mix} from '../mesh.mjs'
import {pair,row,transform} from './craft.mjs'
import {raisedType} from './lettering.mjs'
import {pane,line,arch,pediment,rail,planter,disc,rim,rose,colonnade} from './westShape.mjs'

const panes=[0x40626d,0x46636c,0x394e5e,0x5f7e83,0x587582,0x4c5e67,0x3c515b]
export function lite(f,x,y,z,w,h,col,bars,trim){
  pane(f,x,y,z,w,h,col)
  if(!bars)return
  pane(f,x,y+h*.209,z+.013,w,.061,trim)
  if(bars>1)row(bars-1,w/bars,u=>pane(f,x+u,y,z+.02,.057,h,trim))
}
function lancet(a,f,x,y,w,h,pitch,level,featured){
  const {low,mode,trim,base,wood,ink,stone}=a
  const rise=Math.min(h*.435,w*(mode===15?.59:mode===13?.356:.68)),r=y+h-rise,hh=h-rise
  const kind=mode===15?'ogee':'point'
  const tint=panes[(pitch+level*2+a.v)%panes.length]
  const lime=mode===14?mix(trim,0xb55236,.51):trim
  if(low){
    lite(f,x,y+hh*.5,.043,w,hh,tint,featured?2:0,stone)
    f.tri([x-w*.5,r,.043],[x+w*.5,r,.043],[x,r+rise,.043],tint)
    return
  }
  pane(f,x,y+hh*.5,.035,w+.16,hh+.139,base)
  const divisions=mode===13?3:2
  lite(f,x,y+hh*.5,.066,w,hh,tint,divisions,stone)
  const lead=mode===13?lime:stone
  pair(t=>f.box(x+t*(w*.5+.057),y+hh*.5,.095,.131,hh+.045,.194,lime))
  arch(f,x,r,.193,w,rise,.128,.146,kind,lime,0x344c58,featured?10:6)
  f.box(x,y-.065,.141,w+.407,.126,.322,stone)
  pane(f,x,r,.093,w,.084,lead)
  if(mode===13||mode===14)row(divisions,w/divisions,u=>{
    const tip=r+rise*(Math.abs(u)<.1?.88:.53)
    line(f,x+u-w/divisions*.5,r,x+u,tip,.119,.058,lead)
    line(f,x+u+w/divisions*.5,r,x+u,tip,.119,.058,lead)
  })
  else if(featured){
    const radius=Math.min(w*.11,rise*.175)
    pair(s=>{
      const mid=x+s*w*.25
      const col=mode===15?0x6e9ba2:((pitch+level)%2?0x4d8db8:0xae4f41)
      pane(f,mid,y+hh*.694,.099,w*.294,hh*.148,col)
      arch(f,mid,r,.113,w*.444,rise*.443,.045,.016,'point',lead,col,4)
    })
    disc(f,x,r+rise*.566,.098,radius,0,0xe1af56,8)
    rim(f,x,r+rise*.566,.11,radius,radius*.32,lead,8)
    for(let j=1;j<3;j++)pane(f,x,y+j*hh/3,.117,w,.035,stone)
  }
  if(mode===15&&featured){
    const yy=y+h+.285
    const R=.141
    if(level)for(const [u,v] of [[0,R],[0,-R],[R,0],[-R,0]])disc(f,x+u,yy+v,.084,R,0,ink,8)
  }
  if(mode===16&&featured&&level)planter(a,f,x,y+.099,.283,w*.93,wood)
}
function blinds(f,x,y,w,h,pitch,clr){
  const size=Math.min((pitch-w)*.324,.583)
  pair(t=>{
    const u=x+t*(w*.5+size*.5+.158)
    f.box(u,y,.13,size,h,.114,clr)
    pane(f,u,y,.194,size-.105,h-.182,shade(clr,.73))
    row(8,h/9,v=>pane(f,u,y+v,.2,size-.074,.034,shade(clr,1.13)))
  })
}
function sash(a,f,x,y,p,j,level,height,front,hasTerrace){
  const {mode,trim,ink,wood,accent,low,v,base,stone}=a
  const french=mode===0,italian=mode===1,nanyang=mode===10,wide=mode===8||mode===9
  if(a.goth){
    lancet(a,f,x,y+height*.135,p*(mode===13?.616:mode===15?.68:.522),height*(mode===13?.755:.708),j,level,front)
    return
  }
  const w=Math.min(wide?2.875:2.233,p*(wide?.731:nanyang||italian?.462:.508))
  const h=height*(hasTerrace?.748:mode===9||mode===7?.7:.608)
  const yy=y+height*(hasTerrace?.443:.506)
  const top=yy+h/2,bottom=yy-h/2,tint=panes[(j*2+level+v)%panes.length]
  if(low){lite(f,x,yy,.047,w,h,tint,front?2:0,trim);return}
  const high=front||level<2
  const win=mode===6||mode===9||mode===8?wood:trim
  const n=wide?4:mode===7?3:2
  pane(f,x,yy,.037,w+.18,h+.152,ink)
  lite(f,x,yy,.07,w,h,tint,n,win)
  if(!high){
    if(level%2===0||mode!==7)pane(f,x,bottom-.063,.088,w+.265,.106,stone)
    return
  }
  if(mode===9||mode===3||mode===6||mode===2){
    for(let q=1;q<3;q++)pane(f,x,yy+h*(q/4-.5),.104,w,.035,win)
    if(mode===9)arch(f,x,top,.171,w,.364,.118,.093,'round',stone,tint,8)
  }
  if(mode===8){
    f.box(x,top+.094,.136,w+.34,.116,.356,trim)
    if((level+j+v)%4===0)pane(f,x,yy-h*.18,.103,w,.11,accent)
    return
  }
  if(mode!==7)f.box(x,bottom-.075,.124,w+.37,.124,.304,stone)
  if(mode===2||mode===3||mode===9||mode===6){
    pair(t=>pane(f,x+t*(w*.5+.032),yy,.12,.063,h+.02,win))
    if(mode!==9)f.box(x,top+.097,.069,w+.297,.153,.203,mode===3?trim:stone)
    if(mode===6&&front&&level===1&&j%2===0)blinds(f,x,yy,w,h,p,0x386656)
  }else if(mode!==7){
    pair(t=>f.box(x+t*(w*.5+.064),yy,.087,.124,h+.12,.17,trim))
    f.box(x,top+.084,.093,w+.274,.163,.221,trim)
    if(french||mode===4){
      f.box(x,top+.198,.125,w+.453,.105,.314,trim)
      if(mode===4&&(j+v)%2===0)
        pediment(f,x,top+.299,.193,w+.367,Math.min(.322,height*.079),.18,trim)
      else f.box(x,top+.116,.191,.235,.331,.204,stone,0,0,.044)
    }else if(nanyang||italian){
      if(!nanyang||level%2)blinds(f,x,yy,w,h,p,wood)
      if(nanyang){
        row(5,.314,u=>f.box(x+u,bottom-.234,.109,.168,.168,.066,(j+v)%2?accent:wood,0,0,Math.PI*.25))
      }
    }
  }
  if(front&&!hasTerrace&&level>0&&(j+level+v)%4===0&&mode!==7)
    planter(a,f,x,bottom+.047,.287,w*.87,wood)
  if(!front)pair(t=>pane(f,x+t*w*.492,yy,.108,.047,h,trim))
}
function fan(f,x,y,w,h,z,colour){
  const n=11
  for(let j=0;j<n;j++){
    const theta=(j+.5)*Math.PI/n
    line(f,x,y,x+Math.cos(theta)*w*.5,y+h*Math.sin(theta),z,.053,colour)
  }
}
// The foyer stays on the main axis even when upper floors step back.
export function lobby(a,f,x,width,h,shop=false,service=false){
  const {mode,trim,stone,wood,accent,ink,low,goth,v}=a
  const w=Math.min(width*.61,shop?2.28:2.05)
  const opening=Math.min(2.74,h*.72)
  const tone=mode===3?[0x124839,0x224851,0x773628][v%3]:wood
  const glazed=shop||service||mode===8||mode===7||a.e.group===5
  const b=f.box
  b(x,opening*.5,.093,w+.162,opening,.195,ink)
  if(!low){
    pair(t=>{
      b(x+t*w*.242,opening*.488,.202,w*.467,opening*.967,.061,tone)
      const col=glazed?0x4f727a:shade(tone,1.26)
      if(glazed)lite(f,x+t*w*.24,opening*.549,.247,w*.393,opening*.738,col,1,ink)
      else{
        b(x+t*w*.238,opening*.677,.253,w*.366,opening*.497,.067,col)
        b(x+t*w*.238,opening*.238,.253,w*.366,opening*.26,.067,col)
      }
      b(x+t*.119,1.123,.304,.056,.489,.078,0xe5b866)
      b(x+t*(w*.5+.123),opening*.5,.143,.189,opening,.279,trim)
      b(x+t*(w*.5+.123),.174,.18,.351,.346,.316,stone)
    })
    b(x,.069,.227,w+.262,.138,.397,stone)
    b(x,opening+.084,.135,w+.342,.168,.284,trim)
  }
  if(!shop&&(goth||[1,3,4,9,10].includes(mode))){
    const rise=Math.min(h-opening-.312,goth?1.082:.717)
    if(rise>.2){
      arch(f,x,opening+.167,.256,w+.016,rise,.193,.179,goth?'point':'round',trim,0x3b5558,low?6:12)
      if(!low)fan(f,x,opening+.183,w-.043,rise*.933,.186,accent)
    }
  }
  if(!shop&&mode===6){
    b(x,opening+.16,.179,w+.621,.253,.334,trim)
    pediment(f,x,opening+.363,.311,w+.981,.617,.273,trim)
    disc(f,x,opening+.564,.333,.136,0,wood,10)
  }
  if(!shop&&mode===7&&!low){
    b(x,opening+.487,.051,w+.517,.812,.109,wood)
    fan(f,x,opening+.136,w,.65,.129,accent)
  }
  if(low||shop)return
  pair(t=>{
    const u=x+t*(w*.5+.468)
    b(u,2.12,.159,.262,.543,.216,ink)
    b(u,2.12,.291,.189,.37,.091,0xffe3ae)
    b(u,2.42,.227,.353,.068,.391,accent)
  })
  f.light(x,2.381,.634,.013,3.28,1)
}
function display(a,f,p,x,j,center,height){
  const {low,v,vacant,mode,wood,trim,accent,ink}=a,b=f.box
  const h=Math.min(height-.819,3.069),w=p-.26
  b(x,h*.51,.05,w+.112,h+.052,.138,wood)
  if(vacant){
    b(x,h*.49,.167,w-.167,h*.945,.113,0x98988f)
    if(!low){
      row(17,h*.053,u=>pane(f,x,h*.495+u,.232,w-.23,.034,0x61655e))
      b(x,1.41,.255,1.319,.688,.072,trim)
      b(x,1.41,.296,1.201,.579,.034,0xa04b35)
      raisedType(f,'招租',x,1.41,.325,.312,.442,trim,.105)
    }
  }else if(center)lobby(a,transform(f,x,0,.123),0,w,h,true)
  else{
    pane(f,x,h*.539,.137,w-.328,h*.761,0x4c7280)
    if(!low){
      row(3,w*.259,t=>b(x+t,h*.519,.185,.067,h*.803,.086,ink))
      b(x,h*.776,.177,w-.153,.068,.095,ink)
      b(x,.407,.168,w-.162,.141,.178,accent)
      if(j%2)planter(a,f,x,.641,.377,w*.751,wood)
      else row(3,w*.19,(u,i)=>b(x+u,.714,.164,w*.175,.415,.043,i===1?trim:accent))
    }
  }
  const bar=mode===8?accent:wood
  b(x,h+.357,.179,p-.009,.709,.302,bar)
  if(!low){
    for(const y of [h+.052,h+.664])b(x,y,.336,p-.03,.039,.044,0xd8b168)
    if(center)f.plaque(x,h+.356,.361,Math.min(4.684,w-.231),.546,0,vacant?'terminal':'shop',vacant?'招 租':a.e.name)
    else{
      pair(t=>b(x+t*.461,h+.357,.347,.162,.162,.054,0xe2b865,0,0,Math.PI/4))
      b(x,h+.357,.351,.567,.046,.048,trim)
    }
  }
  if(!center&&!vacant&&[0,2,3,6,9,10].includes(mode)){
    const z=.912
    const awning=[0x944637,0x286052,0xa76735][(j+v)%3]
    if(low)b(x,h-.202,z,p-.194,.117,1.436,awning,0,.282)
    else{
      row(9,(p-.197)/9,(u,i)=>{
        const fabric=i%2?trim:awning
        b(x+u,h-.21,z,(p-.19)/9,.078,1.521,fabric,0,.279)
        b(x+u,h-.516,z+.717,(p-.19)/9,.207,.061,fabric)
      })
      pair(t=>f.beam([x+t*p*.41,h-.917,.169],[x+t*p*.41,h-.454,1.597],.03,ink,4))
    }
  }
}
function courses(a,f,width,n,h,H,front){
  const {mode,low,trim,wood,stone,accent}=a,b=f.box
  const length=width+.082
  const top=h+H*(n-1)
  b(0,.235,.036,length,.467,.167,a.base)
  if(low){
    if(front&&n>1)pane(f,0,h-.118,.063,width,.225,trim)
    return
  }
  b(0,.443,.112,length+.051,.091,.127,stone)
  for(let i=1;i<n;i++){
    const y=h+(i-1)*H
    if(i===1||i===n-1||[0,4,6,8,9,10,13,15].includes(mode)){
      b(0,y-.097,.082,length,.176,.205,mode===6?stone:trim)
      if(front||mode===8)b(0,y-.219,.053,length-.013,.063,.145,mode===8?wood:stone)
    }
    if(mode===8)b(0,y+.014,.19,length+.23,.157,.408,trim)
    if(mode===10&&i===1&&front)row(Math.ceil(width/.356),width/Math.ceil(width/.356),(u,j)=>{
      pane(f,u,y-.344,.18,.274,.16,j%2?accent:wood)
    })
  }
  b(0,top-.205,.071,length,.117,.226,stone)
}
function pierLine(a,f,p,u,h,H,first,last,right,front){
  const {mode,trim,stone,wood,accent,low,base}=a
  const b=f.box
  const ends=first||last
  if(mode===7){
    const d=ends?.451:.283
    b(u,h*.5+.06,d*.5,d,h+.119,d,wood)
    b(u,h*.527,d,d*.48,h*.951,d*.6,trim)
    if(!low){
      pair(s=>b(u+.417*d*s,h*.663,d,d*.1,h*.674,d*.38,accent))
      b(u,h+.321,d*.426,d+.144,.356,d+.226,accent)
    }
  }else if(mode===4||mode===1||mode===15){
    if(ends||front&&mode===4){
      b(u,h*.5,.094,.375,h,.211,trim)
      b(u,h-.458,.124,.641,.199,.314,stone)
      if(!low)pair(t=>pane(f,u+t*.071,h*.51,.21,.047,h*.84,stone))
    }
  }else if(mode===0||mode===3||mode===6||mode===10||mode===16){
    if(ends&&!low){
      const inward=right?-1:1
      b(u,h*.5,.114,.244,h,.242,mode===6||mode===16?wood:stone)
      const cnt=Math.floor(h/.552)
      row(cnt,h/cnt,(y,i)=>b(u+(i%2?.079:.018)*inward,h*.5+y,.141,i%2?.421:.319,h/cnt-.021,.221,mode===16?stone:trim))
    }
  }else if(mode===9||mode===14){
    b(u,h*.5,.11,.313,h,.276,base)
    b(u,h-.156,.22,.514,.285,.32,trim)
    if(!low&&mode===14){
      b(u,h+.293,.201,.331,.546,.318,base)
      f.cyl(u,h+.83,.187,.017,.257,.659,wood,4,Math.PI/4)
    }
  }else if((mode===12||mode===13)&&front){
    b(u,h*.5,.272,.424,h,.585,stone)
    for(const y of [h*.44,h*.78,h-.304])b(u,y,.332,.49,.135,.709,trim)
    if(!low&&mode===12)f.cyl(u,h+.543,.276,.034,.238,1.263,trim,4,Math.PI/4)
  }
  if(!low&&mode===8&&!ends&&front)b(u,h*.5,.149,.094,h,.296,stone)
}
export function face(a,f,width,n,h,H,opts={}){
  const {low,mode,trim,wood,accent,v}=a
  const front=!!opts.front,door=!!opts.entry,shop=!!opts.shop
  const t=shop?3.871:mode===15?2.759:3.226
  let count=opts.count||Math.max(1,Math.round((width-.726)/t))
  if(door&&!(count%2))count+=width/count>3.82?1:-1
  if(shop&&width>8.138)count=Math.max(3,count)
  const p=(width-.46)/count,top=h+H*(n-1)
  const arcade=front&&[1,10,15].includes(mode)&&width>=8.12
  courses(a,f,width,n,h,H,front)
  row(count,p,(x,j)=>{
    const center=j===Math.floor(count/2)
    const cols=front&&mode===0&&width>8&&n>1
    for(let i=0;i<n;i++){
      const base=i?h+(i-1)*H:0
      const height=i?H:h
      if(i===0&&shop){display(a,f,p,x,j,center&&door,height);continue}
      if(i===0&&center&&door){lobby(a,f,x,p,height,false,!!opts.service);continue}
      const terrace=cols&&(i===1||i===n-1&&n>4)
      sash(a,f,x,base,p,j,i,height,front,terrace)
    }
    if(!low&&mode===15&&front&&j>0){
      for(let i=1;i<n;i++){
        const y=h+(i-.63)*H
        for(const t of [-1,1]){
          const X=x-p*.5
          line(f,X,y,X+.244*t,y+.398,.041,.061,trim)
          line(f,X+.244*t,y+.398,X,y+.796,.041,.061,trim)
          line(f,X,y+.796,X+.244*t,y+1.194,.041,.061,trim)
          line(f,X+.244*t,y+1.194,X,y+1.592,.041,.061,trim)
        }
      }
    }
  })
  if(!low||front&&[7,12,13].includes(mode))
    row(count+1,p,(u,j)=>pierLine(a,f,p,u,top,H,j===0,j===count,u>0,front))
  if(arcade)colonnade(a,f,width-.507,h-.073,count,1.93)
  if(front&&mode===0&&width>8&&n>1){
    for(const i of n>4?[1,n-1]:[1]){
      const y=h+(i-1)*H
      rail(a,f,0,y,.02,width-.264,.704,wood)
      if(!low)pair(t=>planter(a,f,(width*.5-1.241)*t,y+1.003,.778,1.28,wood))
    }
  }
  if(front&&mode===4&&n>1&&door){
    rail(a,f,0,h,.013,Math.min(width-.873,p+1.762),.932,wood)
    if(!low){
      pair(t=>f.cyl(t*p*.447,h*.5,.671,.148,.194,h,trim,12))
      planter(a,f,0,h+1.034,1.034,1.249,accent)
    }
  }
  if(front&&mode===13&&n>1&&door&&width>=11&&!low){
    pair(t=>f.box(t*p*.546,h*.5+.076,.444,.319,h+.15,.747,trim))
  }
}

