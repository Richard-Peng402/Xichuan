import {createStage} from '../stage.mjs'
import {tickClocks} from '../game/clocks.mjs'
import {specimen} from './models.mjs'

// The same renderer, materials, metre scale and shadow maps as the city.
// A measured surface lets a vehicle and a 24-storey tower share the camera.
function table(T){
  const base=new T.MeshStandardMaterial({color:0xb5c8bd,roughness:.91})
  const pitch={value:1}
  base.onBeforeCompile=s=>{
    s.uniforms.pitch=pitch
    s.vertexShader='varying vec2 page;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n page=position.xy;')
    s.fragmentShader=`varying vec2 page;uniform float pitch;
      float rule(vec2 p,float pen){
        vec2 deriv=max(fwidth(p),vec2(.0001));
        vec2 v=abs(fract(p+.5)-.5)/deriv;
        return (1.-smoothstep(.0,pen,min(v.x,v.y)))*(1.-smoothstep(.14,.46,max(deriv.x,deriv.y)));
      }
    `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 paper=page/pitch;
      float line=.042*rule(paper,.75)+.093*rule(paper*.2,1.);
      diffuseColor.rgb*=1.-line;
    `)
  }
  const obj=new T.Mesh(new T.PlaneGeometry(4600,4600),base)
  obj.receiveShadow=true;obj.rotation.x=-Math.PI*.5
  return {obj,pitch}
}
export function modelStage(T,OrbitControls,container,lost,print=false){
  const size=()=>[Math.max(2,container.clientWidth),Math.max(2,container.clientHeight)]
  const view=createStage(T,OrbitControls,{studio:true,shadows:3072,mirror:false,ratio:1.67,size})
  const {camera,scene,controls,V,canvas,meshes}=view
  canvas.setAttribute('aria-label','旋转和缩放三维模型')
  container.appendChild(canvas)
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost()})
  const surface=table(T)
  if(print){surface.obj.material.color.setHex(0xeee8db);surface.obj.material.onBeforeCompile=()=>{}}
  scene.add(surface.obj)
  camera.fov=34;camera.near=.064;camera.far=5000
  controls.minDistance=.83;controls.maxDistance=1800
  controls.minPolarAngle=.0001;controls.maxPolarAngle=Math.PI*.488
  controls.screenSpacePanning=true
  const box=new T.Box3(),shell=new T.Box3(),point=V(),extent=V(),center=V(),eye=V()
  const focus=new T.Raycaster()
  let frame=0,minutes=608,ready=false,disposed=false,mode='iso',alt=0,preset=null,light='day',zoom=1
  let pixelsX=0,pixelsY=0,gutter=0
  function render(){
    if(!ready||disposed)return
    tickClocks(view,minutes)
    view.draw()
  }
  function request(){
    if(!disposed&&!frame)frame=requestAnimationFrame(()=>{frame=0;render()})
  }
  controls.addEventListener('change',request)
  function measure(){
    shell.makeEmpty();box.makeEmpty()
    scene.updateMatrixWorld(true)
    for(const m of meshes){
      const b=m.isInstancedMesh?m:m.geometry
      b.computeBoundingBox()
      const bounds=b.boundingBox.clone().applyMatrix4(m.matrixWorld)
      box.union(bounds)
      if(m.userData.layer!=='plants')shell.union(bounds)
    }
    box.getCenter(center);shell.getSize(extent)
    const m=Math.max(extent.x,extent.z)
    surface.pitch.value=m<9?.25:m>95?2:1
    const floor=shell.min.y
    surface.obj.position.set(center.x,Math.min(-.023,floor+.013),center.z)
    if(preset.type==='road'||preset.type==='avenue')surface.obj.position.y=-.02
    if(preset.type==='bridge'||preset.type==='rail'||preset.type==='ferry')surface.obj.position.y=floor-.12
  }
  function fit(which=mode){
    if(!ready)return
    mode=which
    const w=container.clientWidth,h=container.clientHeight,pan=mode==='top',facade=mode==='front'
    const wide=extent.x>extent.z*3.25
    const yaw=facade||pan?0:(wide?.302:.534)+alt
    const elevation=pan?Math.PI/2-.00025:facade?.094:wide?.311:.424
    eye.set(Math.sin(yaw)*Math.cos(elevation),Math.sin(elevation),Math.cos(yaw)*Math.cos(elevation))
    const right=V(Math.cos(yaw),0,-Math.sin(yaw))
    const vertical=V().crossVectors(eye,right)
    const ySlope=Math.tan(camera.fov*Math.PI/360),xSlope=ySlope*camera.aspect
    let distance=1
    gutter=print?0:Math.min(h*.22,w<=570?66:58)
    const padH=.91*(h-gutter)/h,padW=w>670?.91:.933
    // Measure along the camera axes. Include actual roofs and front steps,
    // but not the unoccupied top corners of a tower's bounding box.
    let r=0
    const count=meshes.reduce((n,m)=>n+m.geometry.attributes.position.count*(m.isInstancedMesh?m.count:1),0)
    const coords=new Float32Array(count*3)
    const matrix=new T.Matrix4(),local=new T.Matrix4()
    for(const m of meshes){
      const attribute=m.geometry.attributes.position
      for(let j=0;j<(m.isInstancedMesh?m.count:1);j++){
        if(m.isInstancedMesh){m.getMatrixAt(j,local);matrix.multiplyMatrices(m.matrixWorld,local)}
        else matrix.copy(m.matrixWorld)
        for(let i=0;i<attribute.count;i++){
          point.fromBufferAttribute(attribute,i).applyMatrix4(matrix).sub(center)
          const x=point.dot(right)/xSlope,y=-point.dot(vertical)/ySlope,z=point.dot(eye)
          coords[r++]=x;coords[r++]=y;coords[r++]=z
          distance=Math.max(distance,z+Math.max(Math.abs(x)/padW,Math.abs(y)/padH))
        }
      }
    }
    const project=d=>{
      let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
      for(let i=0;i<coords.length;i+=3){
        const f=1/(d-coords[i+2]),x=coords[i]*f,y=coords[i+1]*f
        l=Math.min(l,x);r=Math.max(r,x);b=Math.max(b,y);t=Math.min(t,y)
      }
      pixelsX=(l+r)*w*.25;pixelsY=(t+b)*h*.25
      return Math.max((r-l)*.5/padW,(b-t)*.5/padH)
    }
    // Bring asymmetric buildings forward without losing the roof or base.
    for(let k=0;k<4;k++){
      const scale=project(distance)
      if(Math.abs(1-scale)<.005)break
      distance*=Math.max(.936,1+.63*(scale-1))
    }
    project(distance)
    camera.setViewOffset(w,h,pixelsX,pixelsY+gutter*.5,w,h)
    zoom=distance
    controls.minDistance=Math.min(3,Math.max(.53,distance*.025))
    controls.maxDistance=distance*5
    controls.target.copy(center)
    camera.position.copy(center).addScaledVector(eye,distance)
    controls.update();view.updateShadow();request()
  }
  function install(p,keep=false,custom=false){
    const entries=specimen(p)
    const prior=ready&&keep
    const delta=camera.position.clone().sub(controls.target)
    const old=controls.target.clone().sub(center)
    preset=p
    view.install(entries,'city')
    measure()
    canvas.setAttribute('data-model',p.type)
    ready=true
    if(!prior){alt=0;fit('iso')}
    else if(custom)fit()
    else{
      controls.target.copy(center).add(old)
      camera.position.copy(controls.target).add(delta)
      controls.update();request()
    }
    let triangles=0
    for(const m of meshes)triangles+=m.geometry.index.count/3*(m.isInstancedMesh?m.count:1)
    return {triangles,length:extent.x,width:extent.z,height:extent.y,base:shell.min.y}
  }
  function resize(){view.resize();fit()}
  const observer=new ResizeObserver(resize)
  observer.observe(container)
  resize()
  function lightMode(v){
    light=v;view.illumination(light)
    surface.obj.material.color.setHex(light==='night'?0x7590a9:light==='sunset'?0xbbbea8:0xb5c8bd)
    request()
  }
  function closer(f){
    const direction=V().subVectors(camera.position,controls.target)
    direction.multiplyScalar(f)
    camera.position.copy(controls.target).add(direction)
    controls.update();request()
  }
  canvas.addEventListener('dblclick',e=>{
    const rect=canvas.getBoundingClientRect()
    const p=new T.Vector2((e.clientX-rect.x)*2/rect.width-1,1-(e.clientY-rect.y)*2/rect.height)
    focus.setFromCamera(p,camera)
    const hit=focus.intersectObjects(meshes,false)[0]
    if(!hit)return
    const offset=V().subVectors(camera.position,controls.target).normalize()
    controls.target.copy(hit.point)
    camera.position.copy(hit.point).addScaledVector(offset,Math.min(zoom*.38,hit.distance*.55))
    controls.update()
    view.updateShadow();request()
  })
  return {
    install,lightMode,fit,closer,resize,
    minute(t){minutes=t;request()},
    rotate(){alt+=Math.PI/2;fit('iso')},
    poster(width,height){
      render()
      const photo=document.createElement('canvas')
      photo.width=width;photo.height=height
      const ctx=photo.getContext('2d')
      ctx.drawImage(canvas,0,0,width,height)
      return photo.toDataURL('image/webp',.89)
    },
    save(name){
      const [w,h]=size()
      camera.setViewOffset(w,h,pixelsX,pixelsY,w,h)
      render()
      canvas.toBlob(blob=>{
        if(!blob)return
        const a=document.createElement('a')
        a.href=URL.createObjectURL(blob);a.download='栖川-'+name+'.png';a.click()
        setTimeout(()=>URL.revokeObjectURL(a.href),30000)
      },'image/png')
      camera.setViewOffset(w,h,pixelsX,pixelsY+gutter*.5,w,h)
      request()
    },
    close(){
      disposed=true
      observer.disconnect();cancelAnimationFrame(frame)
      surface.obj.geometry.dispose();surface.obj.material.dispose()
      view.dispose()
      // This is a transient canvas. Leave the main game context alive.
      view.ren.forceContextLoss()
    }
  }
}
