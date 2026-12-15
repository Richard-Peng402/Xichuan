import {catchments} from '../sim/drainage.mjs'
import {catalog,parties,border} from '../sim/defs.mjs'
import {clamp,alive} from '../sim/common.mjs'
import {roadCount,usedSections} from '../sim/traffic.mjs'
import {nodeKey,snap,inside,frontage,approaches} from '../sim/land.mjs'
import {localAxis} from '../models/streets.mjs'
import {building} from '../models/parcels.mjs'
import {bridgeDeck,ferryEnds,rampHeight} from '../models/crossings.mjs'

const tones={ok:0x40dbb3,bad:0xf4664a,pending:0xffcb5e,outline:0xfff4ce,focus:0x6cefdb,zone:0x63c0ed,
  support:0x579ccb,inactive:0x848b8a,grid:0xf7fff6}
export function makeOverlays(T,view,terrain){
  const collection=new Map()
  function reset(key){
    const old=collection.get(key)
    if(old){
      view.scene.remove(old)
      old.traverse(obj=>{obj.geometry?.dispose();obj.material?.dispose()})
      collection.delete(key)
    }
  }
  function group(key){
    reset(key)
    const g=new T.Group()
    collection.set(key,g);view.scene.add(g)
    return g
  }
  function buffers(){
    const faces=[],lines=[]
    const path=(a,b)=>lines.push(...a,...b)
    const loop=v=>v.forEach((pt,i)=>path(pt,v[(i+1)%v.length]))
    const tri=(a,b,c)=>faces.push(...a,...b,...c)
    const quad=(a,b,c,d)=>{tri(a,b,c);tri(c,d,a)}
    function add(g,color,alpha=.29,foreground=false){
      for(const [array,kind] of [[faces,1],[lines,0]]){
        if(!array.length)continue
        const geometry=new T.BufferGeometry()
        geometry.setAttribute('position',new T.Float32BufferAttribute(array,3))
        const conf={color,transparent:true,opacity:kind?alpha:Math.min(.99,alpha+.565),depthWrite:false,depthTest:!foreground,fog:false}
        const mesh=kind?new T.Mesh(geometry,new T.MeshBasicMaterial({...conf,side:T.DoubleSide})):new T.LineSegments(geometry,new T.LineBasicMaterial(conf))
        mesh.layers.set(2);mesh.renderOrder=kind?40:44
        g.add(mesh)
      }
    }
    return {faces,lines,path,loop,tri,quad,add}
  }
  function mark(b,p,fill=true,frame=true){
    const def=catalog[p.type]
    if(!def)return
    const pts=p.points
    if(pts){
      const w=p.type==='ferry'?10.77:def.w*.498
      for(let i=1;i<pts.length;i++){
        const a=pts[i-1],v=pts[i],{pt,len,height}=localAxis(a,v)
        const n=Math.max(1,Math.ceil(len/6))
        const level=z=>p.underground?height(z)+.96:p.type==='rail'&&Number.isFinite(p.deck)?p.deck+1.64:p.type==='bridge'?bridgeDeck(p,z)+.69:
          p.type==='ferry'&&p.shore?Math.max(rampHeight(p,0,z),rampHeight(p,1,len-z))+.56:height(z)+.618
        for(let j=0;j<n;j++){
          const u=j*len/n,z=(j+1)*len/n
          const y=level(u),top=level(z)
          const A=pt(-w,u,y),B=pt(w,u,y),D=pt(-w,z,top),C=pt(w,z,top)
          if(fill)b.quad(A,B,C,D)
          b.path(A,D);b.path(B,C)
          if(i===1&&!j)b.path(A,B)
          if(i===pts.length-1&&j===n-1)b.path(C,D)
          if(j%2===0)b.path(pt(0,u,y),pt(0,z,top))
        }
      }
      return
    }
    const r=p.turn*Math.PI*.5||0,w=def.w/2,d=def.d/2
    const at=(u,v,y)=>[p.x+u*Math.cos(r)+v*Math.sin(r),y,p.z-u*Math.sin(r)+v*Math.cos(r)]
    const y=(p.y??terrain(p.x,p.z))+.46
    const ring=v=>[at(-w,d,v),at(w,d,v),at(w,-d,v),at(-w,-d,v)]
    const base=ring(y)
    if(fill)b.quad(...base)
    b.loop(base)
    const top=y+(def.levels?(p.floors||def.levels[2])*3.18:p.type==='zone'?(p.cap||5)*3:1.25)
    const upper=ring(top)
    if(fill&&frame){
      b.loop(upper)
      for(let i=0;i<4;i++)b.path(base[i],upper[i])
    }
    const u=approaches(p)[0][0]
    b.tri(at(u-1.81,d-2,y+.041),at(u+1.81,d-2,y+.041),at(u,d+1.284,y+.041))
    if(p.access&&p.type!=='monument')b.path(at(u,d,y),at(u,d+Math.hypot(p.access[0]-p.door[0],p.access[1]-p.door[1]),p.access[2]+.78))
  }
  let gridBase=''
  function grid(x,z){
    const X=snap(x,80),Z=snap(z,80)
    if(gridBase===nodeKey(X,Z))return
    gridBase=nodeKey(X,Z)
    const b=buffers(),g=group('grid')
    const pos=(i,j)=>[i,Math.max(-4.92,terrain(i,j)+.132),j]
    for(let i=Math.max(-border,X-240);i<=Math.min(border,X+240);i+=20){
      for(let j=Math.max(-border,Z-240);j<=Math.min(border,Z+240);j+=20){
        for(let n=0;n<4;n++){
          if(i<border)b.path(pos(i+n*5,j),pos(i+n*5+5,j))
          if(j<border)b.path(pos(i,j+n*5),pos(i,j+n*5+5))
        }
      }
    }
    b.add(g,tones.grid,.1)
    for(const o of g.children)o.material.opacity=.236
  }
  function planning(s){
    const g=group('plans')
    for(const color of ['pending','bad','zone']){
      const b=buffers()
      for(const p of s.projects){
        if(!alive(p)||p.status==='open'||p.status==='building'&&p.progress>0)continue
        const c=p.status==='zone'?'zone':p.issue&&p.status==='plan'?'bad':'pending'
        if(c===color)mark(b,p)
      }
      b.add(g,tones[color],.269,true)
    }
  }
  function focus(p){
    reset('selection')
    if(!p||!alive(p))return
    const g=group('selection'),b=buffers()
    mark(b,p,false)
    b.add(g,p.underground?tones.focus:tones.outline,.51,p.underground||p.status!=='open')
  }
  function network(s,mode,mm){
    const g=group('analysis')
    if(!mode)return
    const risks=mode==='flood'?new Map(catchments(s,mm).rows.map(t=>[t.id,t])):null
    const layer=(p)=>{
      if(p.status!=='open')return null
      if(!p.on)return 'bad'
      if(mode==='flood'){
        if(p.type==='basin'||p.type==='park')return 'support'
        const t=risks.get(p.id)
        return !t?null:t.flood?'bad':t.risk>31?'pending':'ok'
      }
      if(mode==='air'||mode==='noise'){
        if(!p.environment)return null
        if(p.type==='park')return 'support'
        const q=p.environment
        if(mode==='air')return q.air<72?'bad':q.air<88?'pending':'ok'
        return q.noise>=40?'bad':q.noise>25?'pending':'ok'
      }
      if(mode==='access')return p.points?p.type==='ferry'?'support':'ok':p.connected?'ok':'pending'
      if(mode==='utility')return p.type==='power'?'pending':p.type==='water'?'support':p.type==='ferry'?null:p.type==='rail'&&!p.powered?'bad':'ok'
      if(mode==='housing')return !p.units?null:p.households.length===p.units?'pending':'ok'
      if(mode==='jobs')return !p.firm?null:s.firms[p.firm-1].workers.length<s.firms[p.firm-1].target?'pending':'ok'
      if(mode==='condition')return p.condition<40?'bad':p.condition<76?'pending':'ok'
      if(mode==='flow'&&p.points){
        let load=(p.type==='rail'||p.type==='ferry')?p.dailyUsers:0
        for(let i=1;i<p.points.length;i++){
          const a=nodeKey(...p.points[i-1]),b=nodeKey(...p.points[i])
          load=Math.max(load,roadCount(s,a+'>'+b)+roadCount(s,b+'>'+a))
        }
        return load>200?'bad':load>75?'pending':load?'ok':'inactive'
      }
      return null
    }
    for(const color of ['bad','support','ok','pending','inactive']){
      const b=buffers()
      for(const p of s.projects)if(layer(p)===color)mark(b,p)
      b.add(g,tones[color],.39,true)
    }
  }
  function proposed(items){
    const g=group('blueprint'),b=buffers(),lots=buffers()
    for(const item of items){
      const p=item.site??item
      mark(p.type==='zone'?lots:b,p,true,items.length<2||p.type==='zone')
      if(p.rect&&p.type!=='zone')mass(g,p,.6)
    }
    b.add(g,tones.ok,items.length>1?.292:.395,true)
    lots.add(g,tones.zone,.38,true)
  }
  function point(x,z,id='anchor',bad=false){
    const g=group(id),b=buffers()
    const y=Math.max(-4.34,terrain(x,z)+.69)
    const center=[x,y,z]
    const pos=i=>[x+Math.cos(i*Math.PI/12)*4.32,y,z+Math.sin(i*Math.PI/12)*4.32]
    for(let i=0;i<24;i++){
      const a=pos(i),v=pos(i+1)
      b.path(a,v);b.tri(center,a,v)
    }
    b.path(center,[x,y+9,z])
    b.add(g,bad?tones.bad:tones.outline,.58,true)
  }
  let ghostId=''
  function preview(q,spec){
    const id=[spec.type,spec.x,spec.z,spec.turn,spec.skin,spec.style,spec.edition,spec.sector,spec.floors,spec.endX,spec.endZ,spec.bend,spec.shape,spec.underground,spec.response,q.ok].join('.')
    if(id===ghostId)return
    ghostId=id
    const g=group('ghost')
    const b=buffers(),p=q.ok?q.site:{...spec}
    if(!q.ok&&catalog[p.type].linear)p.points=[[p.x,p.z,Math.max(-4.6,terrain(p.x,p.z))],[p.endX,p.endZ,Math.max(-4.6,terrain(p.endX,p.endZ))]]
    if(!q.ok)p.length=Math.hypot(p.endX-p.x,p.endZ-p.z)||20
    mark(b,p)
    b.add(g,q.ok?tones.ok:tones.bad,.445,true)
    if(q.ok&&!p.points&&p.type!=='zone')mass(g,p,.51)
  }
  function mass(g,p,opacity){
    const [data]=building(p.type,p.skin,p.floors,true,!!p.upgrade,p.sector,p.style,false,p.edition,p.response)
    const geometry=new T.BufferGeometry()
    geometry.setIndex(new T.BufferAttribute(data.i,1))
    geometry.setAttribute('position',new T.BufferAttribute(data.p,3))
    geometry.setAttribute('normal',new T.BufferAttribute(data.n,3))
    geometry.setAttribute('color',new T.BufferAttribute(data.c,4,true))
    const material=new T.MeshLambertMaterial({transparent:true,opacity,depthWrite:true,vertexColors:true,color:0xb6ffef,emissive:0x247260,side:T.FrontSide})
    const ghost=new T.Mesh(geometry,material)
    ghost.position.set(p.x,p.y+.29,p.z);ghost.rotation.y=p.turn*Math.PI/2
    ghost.layers.set(2);ghost.renderOrder=31;g.add(ghost)
  }
  function itinerary(s,steps){
    const g=group('itinerary'),b=buffers(),arrows=buffers()
    for(const step of steps||[]){
      for(const p of usedSections(s,step)){
        for(let i=1;i<p.points.length;i++){
          const a=p.points[i-1],c=p.points[i]
          const {pt,len,height}=localAxis(a,c)
          const reversed=p.x!==a[0]||p.z!==a[1]
          const profile=t=>reversed?len-t:t
          const z=t=>p.underground?height(t)+1.21:p.type==='rail'?p.deck+2.09:p.type==='bridge'?bridgeDeck(p,profile(t))+1.07:
            p.type==='ferry'?Math.max(rampHeight(p,0,profile(t)),rampHeight(p,1,len-profile(t)))+.92:height(t)+.69
          const along=(x,t)=>pt(x,t,z(t))
          const cuts=Math.max(2,Math.ceil(len/6))
          const w=step.mode==='walk'?1.5:2.65
          for(let j=0;j<cuts;j++){
            const from=len*j/cuts,to=len*(j+1)/cuts
            const A=along(-w,from),B=along(w,from),C=along(w,to),D=along(-w,to)
            b.quad(A,B,C,D)
            b.path(A,D);b.path(B,C)
          }
          for(let k=11;k<len;k+=22){
            const A=along(-w*.74,k-2),B=along(w*.74,k-2),C=along(0,k+2)
            arrows.tri(A,B,C)
          }
        }
      }
    }
    b.add(g,0xf5a824,.76,true)
    arrows.add(g,0xfffbe9,.93,true)
  }
  function clearTool(){
    for(const k of ['anchor','ghost','pointer','grid','blueprint'])reset(k)
    gridBase=ghostId=''
  }
  function clear(){
    for(const k of [...collection.keys()])reset(k)
    gridBase=ghostId=''
  }
  function polls(s,boxes){
    const g=group('polls'),colors=new Map()
    for(const box of boxes){
      const p=s.projects[box.home-1]
      if(!p)continue
      let color
      if(box.color)color=parseInt(box.color.slice(1),16)
      else{
        const high=Math.max(...box.votes),i=box.votes.indexOf(high)
        color=box.ballots&&box.votes.lastIndexOf(high)===i?parseInt(parties[i].color.slice(1),16):0x73828a
      }
      if(!colors.has(color))colors.set(color,buffers())
      mark(colors.get(color),p,true,true)
    }
    for(const [color,b] of colors)b.add(g,color,.4,true)
  }
  function study(s,options,pick,ids){
    const g=group('study'),selected=buffers(),others=buffers()
    for(const [i,r] of options.entries())mark(i===pick?selected:others,r.site,i!==pick,true)
    others.add(g,0x5c8de2,.29,true)
    selected.add(g,0xffdf93,.47,true)
    const homes=buffers()
    for(const id of ids)mark(homes,s.projects[id-1],true,true)
    homes.add(g,0xffb338,.18,true)
  }
  function display(on){for(const group of collection.values())group.visible=on}
  return {display,study,polls,grid,planning,focus,network,point,preview,proposed,itinerary,clearTool,clear,reset}
}
