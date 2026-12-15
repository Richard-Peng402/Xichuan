import {graph} from '../sim/network.mjs'
import {nodeKey} from '../sim/land.mjs'
import {project,firm,clamp} from '../sim/common.mjs'

// Night-time graphics read the same supply network, tenancy and shift data as
// the inspectors. The lamp pools are batched decals, never per-lamp draw calls.
function share(s,p,hour){
  if(!p?.on||!p.powered||p.vacant)return 0
  if(p.units){
    const fullness=p.households.length/p.units
    return fullness*(hour>=0&&hour<5?.17:.77)
  }
  if(p.type==='factory'){
    const shift=firm(s,p.firm)?.day.night
    return shift?.arrived?.57:.11
  }
  return ({clinic:.41,power:.35,school:.08,care:.06,park:.22,hall:.32,office:.22,depot:.42,station:.48,shop:.71})[p.type]||.29
}
function ceiling(p){
  if(['residence','shop'].includes(p.type))return p.floors*3.13+.34
  if(p.type==='office')return p.floors*3.69+.34
  return ({school:12.43,care:9.9,factory:11.14,depot:9.82,station:9})[p.type]||120
}
export function makeNight(T,view){
  const group=new T.Group()
  group.name='Powered municipal lighting'
  view.scene.add(group)
  let token='',current=[]
  const gain={value:0}
  const material=halo=>new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{gain},
    vertexShader:`
      attribute vec3 colorScale;
      varying vec3 radiance;
      varying vec2 st;
      void main(){
        st=position.xy;
        radiance=colorScale;
        vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        ${halo?'p.xy+=st*instanceMatrix[0][0];p.z+=.37;':'p=modelViewMatrix*instanceMatrix*vec4(position,1.);'}
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform float gain;
      varying vec3 radiance;
      varying vec2 st;
      void main(){
        float d=length(st);
        float n=${halo?'(1.-smoothstep(.008,.118,d))*1.21+.32*pow(max(0.,1.-d),3.)':'.41*pow(max(0.,1.-d*d),2.)/(1.+5.*d*d)'};
        gl_FragColor=vec4(radiance*n*gain,1.);
      }`
  })
  const glow=material(true),pool=material(false),mat=new T.Matrix4()
  function clear(){
    for(const mesh of current){
      group.remove(mesh)
      mesh.geometry.dispose();mesh.dispose()
    }
    current=[]
    token=''
  }
  function setup(lights,halo){
    if(!lights.length)return
    const g=new T.PlaneGeometry(2,2),rgb=new Float32Array(lights.length*3)
    const mesh=new T.InstancedMesh(g,halo?glow:pool,lights.length)
    for(let i=0;i<lights.length;i++){
      const l=lights[i],c=l.style===2?[.36,.75,1]:l.style===1?[1,.57,.223]:[1,.745,.42]
      rgb.set(c,i*3)
      if(halo){
        const size=l.style===2?.78:l.style===1?1.07:1.69
        mat.makeScale(size,size,size).setPosition(l.x,l.y,l.z)
      }else{
        const r=l.radius
        mat.set(r,0,0,l.x,r*l.slopeX,-r*l.slopeZ,1,l.ground+.019,0,-r,0,l.z,0,0,0,1)
      }
      mesh.setMatrixAt(i,mat)
    }
    g.setAttribute('colorScale',new T.InstancedBufferAttribute(rgb,3))
    mesh.renderOrder=halo?4:3
    mesh.frustumCulled=false
    group.add(mesh);current.push(mesh)
  }
  function apply(s,phase,far,intensity=phase==='night'?1:phase==='sunset'?.25:phase==='dawn'?.14:0){
    group.visible=!!intensity
    gain.value=intensity
    if(!intensity)return
    const hour=phase==='night'&&s.now%1440<300?s.now%1440/60:20
    const key=[s.networkVersion,s.visualVersion,s.population,Math.floor(s.now/120),far,phase].join('/')
    if(token===key)return
    clear();token=key
    const network=graph(s),fed=new Set(s.service.grids.filter(g=>g.kw>0).map(g=>g.id))
    const raw=[]
    for(const obj of view.meshes){
      const {zone,fixtures,ids}=obj.userData
      if(zone!=='city')continue
      const attr=obj.geometry.getAttribute('windowData')
      if(attr){
        for(let i=0;i<ids.length;i++){
          const p=project(s,ids[i])
          if(p)attr.setXY(i,share(s,p,hour),ceiling(p))
        }
        attr.needsUpdate=true
      }
      if(!fixtures)continue
      for(let j=0;j<fixtures.poses.length;j++){
        const p=project(s,ids[j])
        if(!p?.on)continue
        if(!p.points&&!p.powered)continue
        if(p.points&&!p.points.some(q=>fed.has(network.nodes.get(nodeKey(...q))?.pipes)))continue
        const at=fixtures.poses[j],c=Math.cos(at.ry),d=Math.sin(at.ry)
        for(const l of fixtures.lamps)raw.push({x:at.x+(l.x*c+l.z*d)*at.s,y:at.y+l.y*at.s,z:at.z+(l.z*c-l.x*d)*at.s,
          ground:at.y+l.ground*at.s,radius:l.radius*at.s,style:l.style,slopeX:l.slopeX*c+l.slopeZ*d,slopeZ:l.slopeZ*c-l.slopeX*d})
      }
    }
    setup(raw,true);setup(raw,false)
  }
  return {apply,clear}
}
