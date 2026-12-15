export function makeGroves(T,view,quality){
  const fronds=new T.Group(),instances=[]
  view.scene.add(fronds)
  const mat=new T.Matrix4(),last=new T.Vector3(Infinity,Infinity,Infinity)
  const distance=quality==='high'?286:quality==='low'?106:204
  const max=quality==='high'?410:quality==='low'?52:202
  let groups=[],margin=[]
  const cursor=new T.Vector3(Infinity,Infinity,Infinity)
  for(let i=0;i<4;i++){
    const {geometry,material}=view.spray(i+6)
    const mesh=new T.InstancedMesh(geometry,material,max)
    mesh.count=0
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.castShadow=quality==='high';mesh.receiveShadow=true
    mesh.frustumCulled=false
    instances.push(mesh)
    fronds.add(mesh)
  }
  function clear(){
    groups=[];margin=[];cursor.set(Infinity,Infinity,Infinity)
    fronds.visible=false;last.set(Infinity,Infinity,Infinity)
  }
  function attach(entries){
    clear()
    for(const e of entries.filter(v=>v.layer==='wild')){
      const rock=e.g.name.startsWith('Crag ')
      if(rock||e.g.name.startsWith('Water margin')){
        const base=view.meshes.find(m=>m.name===e.g.name)
        if(base?.isInstancedMesh){
          // Only draw shadows for close shoreline plants at high quality.
          base.frustumCulled=false;base.castShadow=rock?quality!=='low':quality==='high'
          margin.push({poses:e.poses,base,rock})
        }
        continue
      }
      const i=Number(e.g.name.split(' ').at(-1))-6
      if(i>=0&&i<4){
        const base=view.meshes.find(m=>m.name===e.g.name)
        groups[i]={e,base,shrunk:new Map()}
      }
    }
  }
  function adjustCore(group,index,amount,pine){
    if(!group?.base?.isInstancedMesh)return
    const {x,y,z,s,ry}=group.e.poses[index]
    const w=s*(1-(pine?.19:.276)*amount),h=s*(1-(pine?.131:.152)*amount)
    group.base.setMatrixAt(index,mat.makeRotationY(ry).scale(view.V(w,h,w)).setPosition(x,y,z))
    group.base.instanceMatrix.needsUpdate=true
  }
  function tick(enabled){
    const {camera,controls}=view
    if(enabled&&cursor.distanceToSquared(camera.position)>20*20){
      cursor.copy(camera.position)
      const density=quality==='high'?1.7:quality==='low'?.48:1
      const radius=106*106*density,far=740*740*density
      for(const {poses,base,rock} of margin){
        // Keep the skyline and large buttresses in the far view. Draw the
        // smaller shelves and scree at the same threshold each visit.
        const full=rock?quality==='low'?143:quality==='high'?440:294:0
        let n=0
        for(let i=0;i<poses.length;i++){
          const p=poses[i],d=(p.x-cursor.x)**2+(p.z-cursor.z)**2+(p.y-cursor.y)**2
          if(rock){
            const limit=full*(.27+Math.min(1.92,p.s/11))
            if(d>limit*limit&&d*(.0001+i*.61803399%1)>limit*limit)continue
          }else if(d>far||d*(.0001+i*.61803399%1)>radius)continue
          view.placeMatrix(mat,p)
          base.setMatrixAt(n++,mat)
        }
        base.count=n
        base.instanceMatrix.needsUpdate=true
      }
    }
    if(!enabled||!groups.length||camera.position.distanceTo(controls.target)>distance*2){
      if(fronds.visible){
        for(const group of groups)if(group){
          for(const index of group.shrunk.keys())adjustCore(group,index,0,false)
          group.shrunk.clear()
        }
        last.set(Infinity,Infinity,Infinity)
      }
      fronds.visible=false;return
    }
    fronds.visible=true
    if(last.distanceToSquared(camera.position)<18*18)return
    last.copy(camera.position)
    for(let j=0;j<4;j++){
      const mesh=instances[j],group=groups[j],item=group?.e.poses||[],shrunk=new Map()
      const points=[]
      for(let index=0;index<item.length;index++){
        const loc=item[index]
        const d=Math.hypot(loc.x-last.x,loc.z-last.z,loc.y+6-last.y)
        if(d<distance)points.push({loc,d,index})
      }
      if(points.length>max)points.sort((a,b)=>a.d-b.d)
      mesh.count=Math.min(points.length,max)
      for(let i=0;i<mesh.count;i++){
        const {loc,d,index}=points[i],{x,y,z,s,ry}=loc
        const amount=Math.min(1,(distance-d)*4/distance)
        shrunk.set(index,amount)
        if(group.shrunk.get(index)!==amount)adjustCore(group,index,amount,j<2)
        mat.makeRotationY(ry).scale(view.V(s,s,s)).setPosition(x,y,z)
        mesh.setMatrixAt(i,mat)
      }
      if(group){
        for(const index of group.shrunk.keys())if(!shrunk.has(index))adjustCore(group,index,0,j<2)
        group.shrunk=shrunk
      }
      mesh.instanceMatrix.needsUpdate=true
    }
  }
  return {tick,clear,attach}
}
