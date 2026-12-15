import {forumCard,paintForumCard} from './forumCards.mjs'
import {dockDisplay,paintDock} from './loadingDock.mjs'
import {coachBoard,displayCoach} from './departureBoard.mjs'
// Metre-scale enamel plates. Their mounts and fallback lettering are part
// of each solid model. A shared atlas supplies per-city names at run time.
const bearings=['西东','南北','东西','北南']
export function inscribed(entries){
  const out=[]
  for(const {g,layer,poses,names,ids,zone='base',lod=0} of entries){
    if(!g.plates)continue
    for(let i=0;i<poses.length;i++){
      const p=poses[i],c=Math.cos(p.ry),s=Math.sin(p.ry)
      for(const plaque of g.plates){
        const {role}=plaque,angle=p.ry+plaque.heading
        const title=role==='shop'?names?.[i]:plaque.text
        if(!title)continue
        const compass=role==='green'||role==='blue'?bearings[(Math.round(2*angle/Math.PI)%4+4)%4]:''
        out.push({layer,zone,lod,role,title,compass,angle,project:['departures','loading','forum'].includes(role)?ids?.[i]:undefined,w:plaque.w*p.s,h:plaque.h*p.s,
          x:p.x+(plaque.x*c+plaque.z*s)*p.s,y:p.y+plaque.y*p.s,z:p.z+(plaque.z*c-plaque.x*s)*p.s})
      }
    }
  }
  return out
}

export function paintPlate(ctx,{role,title,compass},w,h){
  if(role==='forum')return paintForumCard(ctx,forumCard(null,0,title),w,h)
  if(role==='loading')return paintDock(ctx,dockDisplay(null,null,title),w,h)
  if(role==='departures')return displayCoach(ctx,coachBoard(),w,h)
  function say(text,x,y,width,size,weight=600){
    ctx.font=weight+' '+size+'px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'
    const chars=Array.from(text)
    const m=ctx.measureText(text)
    const space=chars.length>1?Math.min(size*.4,(width-m.width)/(chars.length-1)):0
    if(space<=0){ctx.fillText(text,x,y,width);return}
    let a=x-(m.width+space*(chars.length-1))/2
    for(const c of chars){
      const t=ctx.measureText(c).width
      ctx.fillText(c,a+t/2,y)
      a+=t+space
    }
  }
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ctx.fillStyle=({terminal:'#164f4e',shop:'#1c4444',bus:'#14685e',line:'#f6ebc9',blue:'#294f77',green:'#11615e'})[role]
  ctx.fillRect(0,0,w,h)
  const milk='#fff4d6'
  if(role==='terminal'){
    ctx.fillStyle=milk
    say(title,w*.5,h*.538,w*.786,h*.818,650)
    ctx.fillStyle='#e9b660'
    for(const x of [.066,.934]){
      for(const y of [.44,.56])ctx.fillRect(w*(x-.032),h*y,w*.064,h*.043)
    }
  }else if(role==='line'){
    ctx.fillStyle='#193d43'
    say('公交 • '+title,w/2,h*.547,w*.96,h*.858)
  }else if(role==='bus'){
    ctx.fillStyle=milk
    say(String(title),w/2,h*.526,w*.92,h*.85,700)
  }else if(role==='shop'){
    ctx.fillStyle='#d7ab60'
    for(const y of [0,.953])ctx.fillRect(0,y*h,w,.047*h)
    for(const x of [.051,.949]){
      ctx.beginPath();ctx.arc(x*w,.5*h,h*.071,0,Math.PI*2);ctx.fill()
    }
    ctx.fillStyle=milk
    say(title,w/2,h*.555,w*.822,h*.797)
  }else{
    ctx.fillStyle=milk
    for(let i=0;i<2;i++){
      const a=w*(i?.837:.16)
      ctx.fillRect(a,h*.17,w*.005,h*.66)
      say(compass[i],w*(i?.92:.08),h*.539,w*.129,h*.48,500)
    }
    const chars=Array.from(title)
    if(chars.length<=7)say(title,w*.5,h*.547,w*.624,h*.685)
    else{
      const split=Math.ceil(chars.length*.5)
      say(chars.slice(0,split).join(''),w*.5,h*.287,w*.629,h*.407)
      say(chars.slice(split).join(''),w*.5,h*.769,w*.629,h*.407)
    }
  }
}
const groups=(items,key)=>{
  const out=new Map()
  for(const p of items){
    const k=key(p)
    if(!out.has(k))out.set(k,[])
    out.get(k).push(p)
  }
  return Array.from(out.values())
}
const shape={forum:[352,82],loading:[480,90],departures:[416,452],terminal:[472,80],green:[432,96],blue:[432,96],shop:[512,60],bus:[128,104],line:[384,44]}
export function enamel(T,entries){
  const objects=[]
  const plates=inscribed(entries)
  for(const batch of groups(plates,p=>[p.layer,p.zone,p.lod,shape[p.role].join('-')].join('/'))){
    const labels=groups(batch,p=>JSON.stringify([p.role,p.title,p.compass,p.project]))
    const {layer,zone,lod,role}=batch[0],[w,h]=shape[role],pad=4
    const across=Math.min(labels.length,Math.floor(2048/(w+2*pad)))
    const capacity=across*Math.floor(2048/(h+2*pad))
    for(let start=0;start<labels.length;start+=capacity){
      const page=labels.slice(start,start+capacity)
      const cols=Math.min(across,page.length),rows=Math.ceil(page.length/cols)
      const canvas=document.createElement('canvas')
      canvas.width=cols*(w+pad*2);canvas.height=rows*(h+pad*2)
      const ctx=canvas.getContext('2d',{alpha:false})
      const positions=[],uv=[],ids=[],normals=[],boards=[]
      for(const [j,copies] of page.entries()){
        const x=pad+(j%cols)*(w+pad*2),y=pad+Math.floor(j/cols)*(h+pad*2)
        ctx.save()
        ctx.translate(x,y)
        paintPlate(ctx,copies[0],w,h)
        if(copies[0].project)boards.push({x,y,id:copies[0].project,num:copies[0].title,last:''})
        ctx.restore()
        for(const p of copies){
          const a=positions.length/3,c=Math.cos(p.angle),s=Math.sin(p.angle)
          for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
            const dx=(u-.5)*p.w
            positions.push(p.x+c*dx,p.y+(v-.5)*p.h,p.z-s*dx)
            normals.push(s,0,c)
            uv.push((x+u*w)/canvas.width,1-(y+(1-v)*h)/canvas.height)
          }
          ids.push(a,a+1,a+2,a,a+2,a+3)
        }
      }
      const map=new T.CanvasTexture(canvas)
      map.colorSpace=T.SRGBColorSpace
      map.anisotropy=4
      const mat=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.24})
      const g=new T.BufferGeometry()
      g.setIndex(ids)
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
      g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      const obj=new T.Mesh(g,mat)
      obj.name='街区标识 · '+role
      obj.userData={layer,zone,lod,enamel:true,ids:[]}
      if(boards.length){
        mat.emissiveIntensity=.32
        obj.userData.updateBoards=s=>{
          let changed=false
          for(const b of boards){
            const next=role==='forum'?forumCard(s,b.id,b.num):role==='loading'?dockDisplay(s,b.id,b.num):coachBoard(s,b.id),key=JSON.stringify(next)
            if(b.last===key)continue
            ctx.save();ctx.translate(b.x,b.y)
            if(role==='forum')paintForumCard(ctx,next,w,h)
            else if(role==='loading')paintDock(ctx,next,w,h)
            else displayCoach(ctx,next,w,h)
            ctx.restore();b.last=key;changed=true
          }
          if(changed)map.needsUpdate=true
          return changed
        }
      }
      obj.receiveShadow=true
      objects.push(obj)
    }
  }
  return objects
}

