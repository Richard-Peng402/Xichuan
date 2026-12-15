import {rng} from '../mesh.mjs'

// Rain falls in world space. Wrapping in a cube centred on the eye makes
// camera motion coherent and lets the normal depth pass hide indoor drops.
export function rainField(T,view,quality){
  const count=quality==='low'?1900:quality==='high'?9100:5400
  const pos=new Float32Array(count*6),diameter=92
  const rand=rng(8307),g=new T.BufferGeometry()
  for(let i=0;i<count;i++){
    const x=(rand()-.5)*diameter,y=(rand()-.5)*diameter,z=(rand()-.5)*diameter
    pos.set([x,y,z,x,y,z],i*6)
  }
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  const material=new T.ShaderMaterial({
    uniforms:{seconds:view.waveTime,gain:{value:0}},
    transparent:true,depthWrite:false,depthTest:true,
    vertexShader:`
      uniform float seconds;
      varying float density;
      void main(){
        const float span=92.;
        vec3 speed=vec3(-1.12,-9.31,1.94)*(1.+.21*sin(position.x));
        vec3 center=mod(position-cameraPosition+speed*seconds+span*.5,span)-span*.5;
        float d=length(center);
        float tail=mod(float(gl_VertexID),2.);
        vec3 a=center+cameraPosition+speed*(tail-.5)*.047;
        float visible=smoothstep(3.,11.,d)*(1.-smoothstep(29.,45.,d));
        density=visible*(.4+.6*tail);
        gl_Position=projectionMatrix*viewMatrix*vec4(a,1.);
      }
    `,
    fragmentShader:`
      varying float density;
      uniform float gain;
      void main(){
        gl_FragColor=vec4(.687,.831,.942,gain*density);
      }
    `
  })
  const rain=new T.LineSegments(g,material)
  rain.name='Wind and rain'
  rain.layers.set(2);rain.frustumCulled=false;rain.visible=false
  rain.renderOrder=5
  view.scene.add(rain)
  return function display(wet,night=false){
    rain.visible=wet
    material.uniforms.gain.value=night?.16:.225
  }
}
