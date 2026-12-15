import {enamel} from './models/plaques.mjs'
import {crownFor} from './botany.mjs'
import {riverMaterial} from './water.mjs'
import {presetHeight} from './presets.mjs'
import {nursery} from './canopy.mjs'
import {detail} from './materials.mjs'

// Both the original gallery and the running city use the approved daylight,
// contact shadows, colour grade, world-scale materials and water reflection.
export function createStage(T,OrbitControls,options={}){
  const ren=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'})
  ren.setPixelRatio(Math.min(devicePixelRatio,options.ratio||1.6))
  ren.shadowMap.enabled=true
  ren.shadowMap.type=T.PCFSoftShadowMap
  ren.shadowMap.autoUpdate=false
  ren.shadowMap.needsUpdate=true
  document.body.prepend(ren.domElement)
  ren.domElement.setAttribute('aria-label','栖川滨江街区三维模型')
  const scene=new T.Scene(), V=(...a)=>new T.Vector3(...a)
  const camera=new T.PerspectiveCamera(38,1,.48,8200)
  const controls=new OrbitControls(camera,ren.domElement)
  controls.screenSpacePanning=false
  controls.maxPolarAngle=Math.PI*.487
  controls.minPolarAngle=.04;controls.minDistance=5;controls.maxDistance=700
  controls.zoomSpeed=1.15;controls.rotateSpeed=.69;controls.panSpeed=.89
  const daylight={sun:0xfff5eb,power:2.95,ambient:1.23,fog:0x98c8e9,horizon:0xb8e1f8,zenith:0x4699de,position:[-310,344,256]}
  const sunset={sun:0xffbf84,power:3.38,ambient:1.09,fog:0xe6b69c,horizon:0xffc790,zenith:0x687fbd,position:[-463,164,250]}
  const light=new T.DirectionalLight(daylight.sun,daylight.power)
  const sky=new T.HemisphereLight(0xd6ebff,0xf1d9be,daylight.ambient)
  const fill=new T.DirectionalLight(0xbddfff,.32)
  fill.position.set(20,22,-90)
  scene.add(light,light.target,fill,sky)
  light.castShadow=true
  light.shadow.mapSize.set(options.shadows||4096,options.shadows||4096)
  Object.assign(light.shadow.camera,{left:-300,right:300,top:300,bottom:-300,near:2,far:2400})
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.bias=-.000035;light.shadow.normalBias=.055
  const sunPos=V(...daylight.position)
  const background=new T.Mesh(new T.SphereGeometry(7600,40,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{zenith:{value:new T.Color(daylight.zenith)},horizon:{value:new T.Color(daylight.horizon)}},
    vertexShader:'varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:`varying vec3 vDir;uniform vec3 zenith,horizon;
    void main(){float a=clamp(normalize(vDir).y*2.7,0.0,1.0);gl_FragColor=vec4(mix(horizon,zenith,pow(a,.74)),1.);
    #include <colorspace_fragment>
    }`
  }))
  background.renderOrder=-10;background.frustumCulled=false;scene.add(background)
  scene.fog=new T.FogExp2(daylight.fog,0)
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.86})
  mat.shadowSide=T.FrontSide
  // Shader detail stays in the preview. All base materials are baked into GLB vertex colours.
  const worldVary=shader=>{
    shader.vertexShader='varying vec3 wp;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',`
      #include <worldpos_vertex>
      vec4 localP=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      localP=instanceMatrix*localP;
      #endif
      wp=(modelMatrix*localP).xyz;`)
    shader.fragmentShader='varying vec3 wp;\n'+shader.fragmentShader
  }
  mat.onBeforeCompile=s=>{
    worldVary(s)
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 u=wp.xz+vec2(.74,.11)*wp.y;
    vec3 p3=fract(floor(vec3(u,wp.y)*8.0)*.1031);
    p3+=dot(p3,p3.yzx+33.33);
    float grain=fract((p3.x+p3.y)*p3.z);
    diffuseColor.rgb*=1.+(grain-.5)*.11*(1.-smoothstep(28.,150.,distance(cameraPosition,wp)));
    `)
  }
  const reflection=new T.WebGLRenderTarget(720,400,{minFilter:T.LinearFilter})
  const aboveWater=[new T.Plane(V(0,1,0),5)]
  const inverseCam=new T.PerspectiveCamera(),mirrorVP=new T.Matrix4()
  const twilight={value:0},wetness={value:0}
  const {wet,time:waveTime,normals:waterNoise,shore}=riverMaterial(T,worldVary,mirrorVP,reflection,sunPos,options.mirror!==false,wetness)
  const layers={},meshes=[]
  let current='city',lighting='day',animating=false,shadowChanges=0
  const cycle={value:new T.Vector4(0,0,0,0)}
  function setSeason({spring=0,autumn=0,winter=0,snow=0}={}){
    cycle.value.set(spring,autumn,winter,snow)
  }
  const surfaces=detail(T,mat,worldVary,twilight,wetness,cycle)
  surfaces.pond=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.129,metalness:.08,transparent:true,depthWrite:false,opacity:.63})
  surfaces.pond.onBeforeCompile=shader=>{
    worldVary(shader)
    shader.uniforms.rainClock=waveTime
    shader.fragmentShader='uniform float rainClock;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 v=wp.xz*2.2;
      vec2 rnd=fract(sin(vec2(dot(floor(v),vec2(7.92,12.06)),dot(floor(v),vec2(15.77,5.2))))*1752.643);
      float age=fract(rainClock*1.44+rnd.x);
      float d=abs(length(fract(v)-.25-.5*rnd)-age*.27);
      float wave=sin(wp.x*4.67+wp.z*15.1+rainClock*1.64)*cos(wp.z*7.2+wp.x*3.42-rainClock*.96);
      float rim=pow(1.-clamp(normalize(cameraPosition-wp).y,0.,1.),2.);
      diffuseColor.rgb+=vec3(.128,.175,.254)*rim*(.9+.2*wave)+vec3(.011,.013,.018)*wave;
      diffuseColor.rgb+=vec3(.31,.41,.42)*(1.-smoothstep(.002,.036,d))*(1.-age);
    `)
  }
  surfaces.glass=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.205,transparent:true,depthWrite:false,opacity:.46})
  const nurseryStock=nursery(T,surfaces,cycle)
  function release(obj){
    obj.geometry.dispose()
    if(obj.userData.enamel){obj.material.map.dispose();obj.material.dispose()}
    if(obj.isInstancedMesh)obj.dispose()
  }
  function clear(){
  for(const obj of meshes)release(obj)
  for(const [id,group] of Object.entries(layers)){scene.remove(group);delete layers[id]}
  meshes.length=0
  }
  function install(entries,which=current){
    current=which;clear();append(entries);updateShadow()
  }
  const rotation=new T.Quaternion(),uniformScale=new T.Vector3()
  function placeMatrix(m,p){
    const {x,y,z,ry,s}=p
    if(p.qw!==undefined)m.makeRotationFromQuaternion(rotation.set(p.qx,p.qy,p.qz,p.qw))
    else m.makeRotationY(ry)
    return m.scale(uniformScale.setScalar(s)).setPosition(x,y,z)
  }
  function append(entries){
  const added=[]
  const ground=entries.find(item=>item.layer==='terrain'&&(item.g.name==='Hills'||item.g.name.startsWith('Terrain ')))
  if(ground)shore.update(ground.g)
  for(const {layer,g,poses,ids=[],zone='base',lod=0,material} of entries){
    if(!poses.length)continue
    const geo=new T.BufferGeometry()
    geo.setIndex(new T.BufferAttribute(g.i,1))
    geo.setAttribute('position',new T.BufferAttribute(g.dials?g.p.slice():g.p,3))
    geo.setAttribute('normal',new T.BufferAttribute(g.dials?g.n.slice():g.n,3))
    geo.setAttribute('color',new T.BufferAttribute(g.c,4,true))
    if(layer==='water')shore.bind(geo,g)
    if(g.radiance)geo.setAttribute('radiance',new T.BufferAttribute(g.radiance,3,true))
    const treeId=layer==='plants'||layer==='wild'?crownFor(g.name,true):null
    const surface=material||(treeId!=null?nurseryStock.tree(treeId):g.radiance?surfaces.vehicles:layer==='water'?wet:g.name.startsWith('Crag ')?surfaces.crag:surfaces[layer]||mat)
    const rooms=layer==='buildings'&&surface===surfaces.buildings
    const single=poses.length===1&&!rooms
    if(rooms){
      const data=new Float32Array(poses.length*2)
      for(let j=0;j<poses.length;j++){data[2*j]=.5;data[2*j+1]=180}
      geo.setAttribute('windowData',new T.InstancedBufferAttribute(data,2))
    }
    const obj=single?new T.Mesh(geo,surface):new T.InstancedMesh(geo,surface,poses.length)
    for(let j=0;j<poses.length;j++){
      const m=placeMatrix(new T.Matrix4(),poses[j])
      if(single)obj.applyMatrix4(m)
      else obj.setMatrixAt(j,m)
    }
    obj.name=g.name;obj.castShadow=layer!=='water'&&layer!=='glass'&&layer!=='pond'&&(g.name!=='Hills'||current!=='city')
    obj.receiveShadow=true
    obj.userData={ids,zone,lod,layer}
    if(g.lights)obj.userData.fixtures={lamps:g.lights,poses}
    if(g.dials)obj.userData.clock=g
    if(g.signals)obj.userData.signals=g.signals
    added.push(obj)
    meshes.push(obj)
    if(!layers[layer]){layers[layer]=new T.Group();scene.add(layers[layer])}
    layers[layer].add(obj)
    const kind=layer==='plants'?crownFor(g.name):null
    if(kind!=null){
      const leaves=nurseryStock.leafGroup(kind,poses,obj)
      if(leaves){layers[layer].add(leaves);meshes.push(leaves);leaves.userData={zone,lod,layer};added.push(leaves)}
    }
  }
  for(const obj of enamel(T,entries)){
    layers[obj.userData.layer].add(obj)
    meshes.push(obj)
    added.push(obj)
  }
  return added
  }
  function removeZone(zone){
    for(let i=meshes.length-1;i>=0;i--){
      const obj=meshes[i]
      if(obj.userData.zone!==zone)continue
      obj.parent?.remove(obj);release(obj)
      meshes.splice(i,1)
    }
  }
  function updateShadow(){
    lastLight.set(999,999,999)
    light.shadow.camera.right=0
    ren.shadowMap.needsUpdate=true
  }
  const lastLight=V(999,999,999)
  function sun(){
    const t=controls.target, distance=camera.position.distanceTo(t),close=distance<117
    const span=options.studio?Math.min(450,Math.max(24,Math.ceil(distance/17)*16)):close?107:current==='city'?306:distance<430?327:790,sc=light.shadow.camera
    if(sc.right===span&&(span>400||lastLight.distanceTo(t)<span*.32))return
    Object.assign(sc,{left:-span,right:span,top:span,bottom:-span})
    sc.updateProjectionMatrix()
    lastLight.copy(options.studio||close||current!=='city'&&span<400?t:V(0,0,3))
    light.target.position.copy(lastLight)
    light.position.copy(lastLight).addScaledVector(sunPos,current==='city'?1:2.2)
    light.shadow.normalBias=close?.053:span<400?.105:.32
    light.shadow.bias=close?-.000036:span<400?-.000064:-.000285
    ren.shadowMap.needsUpdate=true
  }
  // A depth-aware contact pass grounds eaves, trees and street furniture.
  const surface=new T.WebGLRenderTarget(1,1,{samples:options.samples??4,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
  const film=new T.Scene(), lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const grade=new T.ShaderMaterial({
    uniforms:{sceneMap:{value:surface.texture},depthMap:{value:surface.depthTexture},pixel:{value:new T.Vector2(1,1)},pInv:{value:camera.projectionMatrixInverse}},
    depthWrite:false,depthTest:false,
    vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 v; uniform sampler2D sceneMap,depthMap; uniform vec2 pixel; uniform mat4 pInv;
    vec3 pt(vec2 xy){vec4 h=pInv*vec4(xy*2.-1.,texture2D(depthMap,xy).r*2.-1.,1.);return h.xyz/h.w;}
    void main(){
      vec3 rgb=texture2D(sceneMap,v).rgb;
      vec3 P=pt(v),a=dFdx(P),b=dFdy(P);
      vec3 N=normalize(cross(a,b));
      float mask=1.;
      if(P.z> -1350. && length(a)+length(b)< -P.z*.024){
        float occ=0.;
        float px=max(.001,-P.z*pixel.y*.69);
        float radius=clamp(3.6/px,5.,30.);
        vec2 d=vec2(.6736,.7391);
        const mat2 rot=mat2(-.7374,.6755,-.6755,-.7374);
        for(int i=0;i<18;i++){
          d=rot*d;
          float t=(float(i)+.75)/18.;
          vec3 s=pt(v+floor(d*(1.35+t*t*radius)+.5)*pixel)-P;
          float dist=length(s);
          occ+=max(0.,(dot(s,N)-px*.065)/max(.0001,dist)-.105)*(1.-smoothstep(.3,4.8+px*3.,dist));
        }
        mask=1.-min(.48,occ*.12)*(1.-smoothstep(300.,650.,-P.z));
      }
      rgb*=mask;
      // Grade in linear light. Ease off the chroma boost on saturated surfaces.
      float luma=dot(rgb,vec3(.2126,.7152,.0722));
      float least=min(rgb.r,min(rgb.g,rgb.b));
      float boost=.22*smoothstep(0.,.6,least/max(luma,.001))*(1.-.55*smoothstep(.45,.85,luma));
      rgb=mix(vec3(luma),rgb,1.+boost);
      rgb*=.89+.36*smoothstep(.018,.34,luma);
      // Roll off bright stone and white paint without clipping individual channels.
      float peak=max(rgb.r,max(rgb.g,rgb.b));
      if(peak>.72)rgb*=(1.-.28*exp((.72-peak)/.28))/peak;
      rgb=max(rgb,vec3(0.));
      gl_FragColor=vec4(rgb,1.);
      #include <colorspace_fragment>
    }`
  })
  film.add(new T.Mesh(new T.PlaneGeometry(2,2),grade))
  function draw(){
    if(!meshes.length)return
    if(current!=='city'&&!camera.userData.street){
      const base=(options.terrainAt||presetHeight)(current,camera.position.x,camera.position.z)
      if(camera.position.y<base+5){camera.position.y=Math.max(base+5,2);camera.lookAt(controls.target)}
    }
    sun()
    const distance=camera.position.distanceTo(controls.target)
    const haze=current==='city'
      ? T.MathUtils.lerp(.00098,.00034,Math.min(1,distance/600))
      : T.MathUtils.lerp(.00053,.000125,Math.min(1,distance/1300))
    if(layers.water?.visible&&options.mirror!==false){
      // The reflected view is seen through the main pass's atmosphere as well.
      scene.fog.density=haze*.45
      const pos=camera.position,look=camera.getWorldDirection(V())
      inverseCam.copy(camera,false)
      inverseCam.position.y=-10-pos.y
      // Keep the horizontal projection aligned with the live off-axis lens.
      // Flipping both axes samples the edge texel under a side inspector.
      inverseCam.layers.disable(2)
      inverseCam.up.set(0,1,0)
      if(inverseCam.view?.enabled){
        inverseCam.view.offsetY=-camera.view.offsetY
        inverseCam.updateProjectionMatrix()
      }
      inverseCam.lookAt(inverseCam.position.clone().add(V(look.x,-look.y,look.z)))
      inverseCam.updateMatrixWorld()
      mirrorVP.multiplyMatrices(inverseCam.projectionMatrix,inverseCam.matrixWorldInverse)
      layers.water.visible=false
      background.position.copy(inverseCam.position)
      ren.clippingPlanes=aboveWater;ren.setRenderTarget(reflection);ren.render(scene,inverseCam);ren.clippingPlanes=[]
      ren.setRenderTarget(null);layers.water.visible=true
    }
    // Keep storm depth close up while retaining visibility across town.
    scene.fog.density=haze+wetness.value*Math.min(.00106,.255/Math.max(30,distance))
    background.position.copy(camera.position)
    ren.setRenderTarget(surface)
    ren.render(scene,camera)
    ren.setRenderTarget(null)
    ren.render(film,lens)

  }
  function resize(){
    const [w,h]=options.size?options.size():[innerWidth,innerHeight]
    camera.aspect=w/h;camera.updateProjectionMatrix()
    ren.setSize(w,h)
    surface.setSize(ren.domElement.width,ren.domElement.height)
    grade.uniforms.pixel.value.set(1/surface.width,1/surface.height)
    reflection.setSize(Math.ceil(w*.56),Math.ceil(h*.56))
  }
  const color=new T.Color()
  function illumination(which,other=which,amount=0,position=null,wetSky=false){
    const fixed=which===other&&!position&&!wetSky
    if(fixed&&lighting===which)return twilight.value
    lighting=fixed?which:''
    const night={sun:0x9fb9ef,power:.54,ambient:.42,fog:0x283d64,horizon:0x344c78,zenith:0x14213f,position:[-190,325,-247]}
    const dawn={sun:0xffe5c6,power:2.89,ambient:1.49,fog:0xb6d4de,horizon:0xffddb3,zenith:0x799ec9,position:[368,163,146]}
    const rain={sun:0xc2e1fb,power:1.63,ambient:1.19,fog:0x90b4c1,horizon:0xaccaD2,zenith:0x658eaa,position:[-337,467,243]}
    const profiles={night,dawn,rain,sunset,day:daylight}
    const a=profiles[which]||daylight,b=profiles[other]||daylight
    const mix=(x,y)=>x+(y-x)*amount
    const blend=(target,key)=>target.setHex(a[key]).lerp(color.setHex(b[key]),amount)
    sunPos.set(...(position||a.position))
    blend(light.color,'sun')
    light.intensity=mix(a.power,b.power)
    sky.intensity=mix(a.ambient,b.ambient)
    fill.intensity=mix(which==='night'?.16:.32,other==='night'?.16:.32)
    blend(scene.fog.color,'fog')
    blend(background.material.uniforms.horizon.value,'horizon')
    blend(background.material.uniforms.zenith.value,'zenith')
    const lamps={night:1,sunset:.24,dawn:.17}
    twilight.value=mix(lamps[which]||0,lamps[other]||0)
    wetness.value=wetSky||which==='rain'||other==='rain'?1:0
    updateShadow()
    return twilight.value
  }
  function dispose(){
    clear()
    controls.dispose()
    nurseryStock.dispose()
    for(const ob of [background,...film.children]){ob.geometry.dispose();ob.material.dispose()}
    for(const m of new Set([mat,wet,...Object.values(surfaces)]))m.dispose()
    shore.bed.value?.dispose();waterNoise.dispose()
    surface.dispose();reflection.dispose();light.shadow.dispose()
    ren.dispose()
    ren.domElement.remove()
  }
  return {V,scene,camera,controls,ren,dispose,canvas:ren.domElement,layers,meshes,surfaces,clear,placeMatrix,append,install,removeZone,updateShadow,draw,resize,illumination,setSeason,spray:nurseryStock.spray,waveTime,waterNoise}
}
