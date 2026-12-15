// A thin surface pass clipped by the water depth. Two instanced quads per
// crossing fit both wakes in a single draw. Amplitude goes to zero at berth.
export function makeWakes(T,view){
  const count=96,plane=new T.PlaneGeometry(14.9,39)
  const data=new T.InstancedBufferAttribute(new Float32Array(count*2),2)
  plane.setAttribute('motion',data)
  const material=new T.ShaderMaterial({
    depthWrite:false,transparent:true,side:T.DoubleSide,
    uniforms:{seconds:view.waveTime,swash:{value:view.waterNoise}},
    vertexShader:`
      attribute vec2 motion;
      varying vec2 localP;
      varying vec2 power;
      void main(){
        power=motion;
        localP=position.xy+vec2(0.,-5.);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position.x,0.,localP.y,1.);
      }`,
    fragmentShader:`
      varying vec2 localP;
      varying vec2 power;
      uniform float seconds;
      uniform sampler2D swash;
      void main(){
        float h=localP.y, x=abs(localP.x);
        vec2 t=localP+vec2(13.2,seconds*1.05);
        vec4 l=texture2D(swash,t*.062)-.5;
        vec4 fine=texture2D(swash,t*.286+l.xy*.009-vec2(.03,seconds*.097))-.5;
        float detail=fine.x+fine.w;
        float n=l.y+l.z+.45*detail;
        float bow=max(0.,h-9.78);
        float d=x-4.36+.373*bow*bow-max(0.,8.68-h)*.102+n*.396;
        float ribbon=1.-smoothstep(.045,.548+.34*n,abs(d+.163*detail));
        float flank=smoothstep(-19.,-1.,h)*(1.-smoothstep(10.64,13.66,h));
        float stern=smoothstep(10.91,12.84,-h)*(1.-smoothstep(12.44,23.7,-h));
        float prop=1.-smoothstep(.31,2.26,abs(x-2.11+.81*n));
        float amount=ribbon*flank*.676+stern*prop*(.445+.174*detail);
        float opacity=amount*power.x*clamp(.628+.66*detail+.492*n,0.,1.3)*smoothstep(0.,1.9,power.y+h+12.);
        gl_FragColor=vec4(.753,.918,.926,opacity);
      }`
  })
  const group=new T.InstancedMesh(plane,material,count),mat=new T.Matrix4()
  group.layers.set(2);group.count=0;group.frustumCulled=false
  group.renderOrder=1;group.name='Ripples below hulls'
  view.scene.add(group)
  function begin(){group.visible=false;group.count=0}
  function add(loc,t,distance,forward){
    if(group.count>=count||!loc||t<=0||t>=1)return
    const speed=4*t*(1-t)
    mat.makeRotationY(loc.ry+(forward?0:Math.PI)).setPosition(loc.x,-4.948,loc.z)
    group.setMatrixAt(group.count,mat)
    data.setXY(group.count,speed,t*t*(3-2*t)*distance)
    group.count++
  }
  function flush(){
    group.visible=group.count>0
    if(group.visible){
      data.needsUpdate=true
      group.instanceMatrix.needsUpdate=true
    }
  }
  return {begin,add,flush}
}
