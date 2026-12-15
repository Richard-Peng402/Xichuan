import {waterline} from './bathymetry.mjs'
// Periodic, prefiltered capillary and wind waves. Gradients come from two
// independent directional spectra and are sampled at metre scale. Mip levels
// remove the high-frequency horizontal aliasing at grazing camera angles.
import {rng} from './mesh.mjs'

function waveMap(T){
  const size=256,R=rng(871201),pixels=new Uint8Array(size*size*4)
  const waves=new Float32Array(size*size*4)
  const cycle=Math.PI*2/size
  const table=Float32Array.from({length:size},(_,i)=>Math.cos(cycle*i))
  for(let n=0;n<54;n++){
    const channel=n%2*2
    const q=R(),angle=(R()-.5)*(channel?2.961:1.737)+(channel?-.723:.342)
    const freq=4+q*q*53
    const kx=Math.round(Math.sin(angle)*freq),kz=Math.round(Math.cos(angle)*freq)
    const phase=Math.floor(R()*256),a=(.66+R()*.7)*(1-.32*q)
    const x=a*Math.sin(angle),z=a*Math.cos(angle)
    for(let j=0,index=channel;j<size;j++){
      for(let i=0;i<size;i++,index+=4){
        const y=table[(phase+j*kz+i*kx)&255]
        waves[index]+=x*y;waves[index+1]+=z*y
      }
    }
  }
  for(let i=0;i<waves.length;i++)pixels[i]=Math.round(127.5+126.6*Math.tanh(waves[i]*.155))
  const slopes=new T.DataTexture(pixels,size,size,T.RGBAFormat)
  slopes.generateMipmaps=true
  slopes.minFilter=T.LinearMipMapLinearFilter
  slopes.magFilter=T.LinearFilter
  slopes.wrapS=slopes.wrapT=T.RepeatWrapping
  slopes.needsUpdate=true
  return slopes
}
export function riverMaterial(T,worldVary,mirrorVP,reflection,sun,mirror=true,rain={value:0}){
  const time={value:0}
  const shore=waterline(T)
  const normals=waveMap(T)
  const wet=new T.MeshLambertMaterial({vertexColors:true})
  wet.onBeforeCompile=s=>{
    worldVary(s)
    s.uniforms.bankFloor=shore.bed;s.uniforms.surf=shore.surf;s.uniforms.shower=rain
    s.vertexShader='attribute vec2 bedUV; varying vec2 surveyCell;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n surveyCell=bedUV;')
    s.uniforms.mirrorVP={value:mirrorVP};s.uniforms.mirrorImage={value:reflection.texture}
    s.uniforms.rippleMap={value:normals};s.uniforms.breeze=time
    s.uniforms.solarAxis={value:sun};s.uniforms.reflectance={value:mirror?1:0}
    s.fragmentShader=`uniform mat4 mirrorVP; uniform sampler2D mirrorImage, rippleMap;
      varying vec2 surveyCell;
      uniform highp sampler2D bankFloor;
      uniform float breeze, reflectance, surf, shower;
      uniform vec3 solarAxis;
    `+s.fragmentShader
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      vec4 h=mirrorVP*vec4(wp,1.);
      vec2 uv=h.xy/max(.001,h.w)*.5+.5;
      vec3 v=normalize(cameraPosition-wp);
      float distWater=distance(cameraPosition,wp);
      vec2 u=wp.xz;
      vec2 drift=vec2(.744,.924)*breeze;
      vec4 lowSwell=texture2D(rippleMap,u*.0206+drift*.0026)-.5;
      vec4 smallRipples=texture2D(rippleMap,u*.0965+lowSwell.xy*.011-drift*.0074)-.5;
      vec2 slopes=(lowSwell.xy+lowSwell.zw)*.69+smallRipples.xy+.81*smallRipples.zw;
      slopes+=shower*.69*(texture2D(rippleMap,u*.633+drift*.143).xz-.5);
      vec3 N=normalize(vec3(slopes.x*.084,1.,slopes.y*.073));
      float falloff=1.-smoothstep(81.,720.,distWater);
      vec2 skew=vec2(dot(slopes,vec2(v.z,-v.x)),dot(slopes,v.xz));
      uv+=skew*vec2(.009,.019)*(.475+.525*falloff)+slopes*.0026;
      vec3 refl=texture2D(mirrorImage,uv).rgb;
      vec2 edge=smoothstep(vec2(.0),vec2(.033),min(uv,1.-uv));
      refl=mix(outgoingLight,refl,edge.x*edge.y*reflectance);
      vec3 glitter=normalize(normalize(solarAxis)+v);
      float glint=pow(max(0.,dot(N,glitter)),580.)*1.08;
      float fresnel=.158+pow(1.-clamp(dot(N,v),0.,1.),3.)*.556;
      float glintLevel=clamp(dot(outgoingLight,vec3(.36,1.2,.632)),.01,1.);
      vec3 tint=outgoingLight*vec3(.871,1.025,.988)*(1.+.065*slopes.y+.047*lowSwell.x);
      // Read the same diagonal used for earthworks and shoreline plant roots.
      vec2 sampleAt=clamp(surveyCell,vec2(0.),vec2(textureSize(bankFloor,0))-.0001);
      vec4 e=texelFetch(bankFloor,ivec2(sampleAt),0);
      vec2 q=fract(sampleAt);
      float bed=e.x+(q.x>=q.y ? dot(vec2(e.y-e.x,e.w-e.y),q)
                              : dot(vec2(e.w-e.z,e.z-e.x),q));
      float depth=max(.0,wp.y-bed);
      vec2 flow=u+slopes*.093;
      vec4 chop=texture2D(rippleMap,flow*.177+drift*.0093)-.5;
      vec4 wash=texture2D(rippleMap,u*.0473+drift*.0059)-.5;
      float ripple=wash.g+.69*chop.b+.41*smallRipples.g;
      float surge=.5+.5*sin(breeze*1.19+u.x*.132+wash.r*.77-depth*5.62);
      float reach=.092+.21*surf;
      float shoal=depth-ripple*.11-.143*surge*surf;
      float line=1.-smoothstep(.004,reach,shoal);
      float fringe=(.5+.5*sin(24.*shoal+1.288*breeze+u.y*.33+ripple*4.21))*(1.-smoothstep(.0,.91,shoal));
      float froth=smoothstep(-.011,.52,ripple+.29*chop.r);
      float foam=surf*(line*(.163+.742*froth)+fringe*froth*.46);
      float light=clamp(dot(outgoingLight,vec3(.249,.79,.43)),.0,1.);
      float shallows=1.-smoothstep(.017,1.83+surf,depth+.13*wash.g);
      vec3 sand=mix(vec3(.67,.61,.375),vec3(.91,.847,.57),surf);
      vec3 bottom=light*sand*max(.4,1.+.44*chop.g+.29*wash.b);
      tint=mix(tint,bottom,shallows*.68);
      tint*=1.+.21*wash.r+.093*chop.b;
      outgoingLight=mix(tint,refl*vec3(.798,.965,1.),fresnel);
      outgoingLight=mix(outgoingLight,vec3(1.031,1.16,1.23)*light,min(1.,foam)*(.57+.43*falloff));
      outgoingLight+=vec3(1.,.963,.781)*glint*glintLevel*falloff;
      #include <opaque_fragment>
    `)
  }
  return {wet,time,normals,shore}
}
