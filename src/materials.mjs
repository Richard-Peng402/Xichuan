import {rng} from './mesh.mjs'
// World-scale material variation, with mipmapped noise for stable distant detail.
export function detail(T,mat,worldVary,twilight={value:0},wetness={value:0},cycle={value:new T.Vector4(0,0,0,0)}){
  const R=rng(483)
  const bytes=Uint8Array.from({length:256*256*4},()=>R()*256)
  const grain=new T.DataTexture(bytes,256,256,T.RGBAFormat)
  grain.wrapS=grain.wrapT=T.RepeatWrapping
  grain.generateMipmaps=true;grain.minFilter=T.LinearMipMapLinearFilter;grain.magFilter=T.LinearFilter
  grain.needsUpdate=true
  // One world-space field crosses the exposed rock and the underlying
  // escarpment. Dip, fracture frequency and weathering vary independently.
  const granite=`
    vec3 escarpment(vec3 pos,vec3 tint){
      vec2 u=vec2(.847*pos.x-.533*pos.z,.533*pos.x+.847*pos.z);
      vec2 crossSection=u+vec2(.157,.39)*pos.y;
      vec4 large=texture2D(dither,crossSection*.000128)-.5;
      vec4 worn=texture2D(dither,(crossSection+large.rb*4.)*.00057)-.5;
      vec2 run=vec2(.729*pos.x+.318*pos.z+.034*pos.y,.16*pos.z-.434*pos.x+.712*pos.y);
      vec4 fines=texture2D(dither,(run+.693*worn.ga)*.0036)-.5;
      vec2 tilt=vec2(u.x-.18*pos.y,u.y*.44-pos.y+.13*u.x);
      vec4 bands=texture2D(dither,(tilt+large.ba*7.+worn.rg*1.42+fines.ag*.383)*vec2(.00053,.00333))-.5;
      float cleft=1.-smoothstep(.006,.063,abs(worn.g+.21*fines.a+.106*bands.b));
      float mica=smoothstep(.271,.491,bands.b+fines.a*.27);
      float damp=smoothstep(.09,.5,large.r*.8+worn.r*.65+fines.g*.22+bands.a*.14);
      vec3 stone=mix(tint,vec3(.263,.243,.21),.44);
      stone*=1.+large.g*.29+worn.a*.314+fines.b*.206+bands.g*.39+mica*.29-.181*cleft;
      return mix(stone,stone*vec3(.42,.572,.441),damp*.82);
    }`
  function surface(kind){
    const obj=mat.clone();obj.shadowSide=T.FrontSide
    obj.customProgramCacheKey=()=>kind
    obj.onBeforeCompile=s=>{
      worldVary(s)
      s.uniforms.dither={value:grain};s.uniforms.twilight=twilight;s.uniforms.wetness=wetness
      if(kind==='terrain'||kind==='crag'){
        s.uniforms.cycle=cycle
        s.fragmentShader='uniform vec4 cycle;\n'+s.fragmentShader
      }
      if(kind==='buildings'){
        s.vertexShader='attribute vec2 windowData; varying vec3 windowKey;\n'+s.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          windowKey=vec3(windowData,position.y);
        `)
        s.fragmentShader='varying vec3 windowKey;\n'+s.fragmentShader
      }
      s.fragmentShader='uniform sampler2D dither;uniform float twilight,wetness;\n'+(['terrain','crag'].includes(kind)?granite+'\n':'')+s.fragmentShader
      s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 Nw=normalize(cross(dFdx(wp),dFdy(wp)));
      vec2 surfaceUv=abs(Nw.y)>.6?wp.xz:vec2(abs(Nw.x)>.57?wp.z:wp.x,wp.y);
      vec3 fleck=texture2D(dither,surfaceUv*.29).rgb-.5;
      float detailFade=1.-smoothstep(45.,250.,distance(wp,cameraPosition));
      float field=texture2D(dither,surfaceUv*.0017).g-.5;
      vec3 tint=diffuseColor.rgb;
      float gray=max(max(tint.r,tint.g),tint.b);
      ${kind==='terrain'?`
        vec2 p=wp.xz+wp.y*vec2(.032,.014);
        field=texture2D(dither,p*.0018).g-.5;
        fleck=texture2D(dither,p*.271).rgb-.5;
        float v=texture2D(dither,.00037*p).r-.5;
        float fine=texture2D(dither,.00782*p).b-.5;
        float gravel=texture2D(dither,.0252*p).a-.5;
        vec3 groundN=inverseTransformDirection(normalize(vNormal),viewMatrix);
        float cliff=smoothstep(.152,.5,1.-abs(groundN.y)+v*.31+fine*.105);
        if(wp.y>.11&&cliff>.001){
          vec3 base=mix(diffuseColor.rgb,vec3(.232,.221,.204),cliff*.8);
          diffuseColor.rgb=mix(diffuseColor.rgb,escarpment(wp,base),cliff*smoothstep(.11,3.85,wp.y));
        }
        diffuseColor.rgb*=1.+.21*field+.24*fine+.14*v+.29*gravel+.34*fleck.r;
        if(tint.g>tint.b*1.5)diffuseColor.rgb*=vec3(.91,.94,.96);
        if(tint.g>tint.b*1.44&&wp.y>-4.4){
          float meadow=(1.-cliff)*smoothstep(-4.4,-3.02,wp.y);
          vec3 hue=vec3(1.)+cycle.x*vec3(.043,.116,-.047)
            +cycle.y*vec3(.225,-.04,-.068)+cycle.z*vec3(.33,-.052,.104);
          diffuseColor.rgb*=mix(vec3(1.),hue,meadow);
        }
        float height=wp.y+5.+field*.236+.094*fine+.045*gravel;
        float damp=1.-smoothstep(.12,1.04,height);
        float waterline=1.-smoothstep(.05,.295,height);
        diffuseColor.rgb*=1.-damp*.17-waterline*.13;
        if(wp.y<-.96){
          float ridges=sin(17.1*height+field*1.7+gravel*.67);
          float silt=texture2D(dither,wp.xz*.077).r-.5;
          diffuseColor.rgb*=1.+detailFade*(.21*silt+.104*damp*ridges);
        }
      `:kind==='crag'?`
        diffuseColor.rgb=escarpment(wp,tint)*(.989+fleck.r*.28+field*.14);
        float lichen=smoothstep(.49,.92,Nw.y+fleck.b*.287+field*.47);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.57,.671,.362),lichen*.63);
      `:kind==='plants'?`
        if(tint.g>tint.b*1.4||tint.r>tint.b*2.1){
          float twigs=texture2D(dither,wp.xy*.043+wp.z*.009).r-.5;
          diffuseColor.rgb*=.88+twigs*.43+fleck.r*.53+.19*field;
        }else{
          vec2 uv=surfaceUv+vec2(.09,.12)*wp.y;
          float crystal=texture2D(dither,uv*.079).g-.5;
          float fracture=texture2D(dither,uv*.0094).b-.5;
          float seam=abs(fract(.16*wp.x+.47*wp.y+.27*wp.z+.11*fracture)-.5);
          float wetRock=1.-smoothstep(-4.91,-4.155,wp.y+.25*fracture);
          diffuseColor.rgb*=1.+detailFade*(.42*crystal+.29*fracture-.23*(1.-smoothstep(.0,.05,seam))+.33*fleck.b);
          diffuseColor.rgb*=1.-.295*wetRock;
        }
      `:kind==='buildings'?`
        float limestone=step(.24,gray)*step(tint.b,tint.r*1.1);
        vec2 q=surfaceUv/vec2(1.42,.535);
        vec2 uv=abs(fract(q)-.5);
        float seam=smoothstep(.474,.495,max(uv.x,uv.y));
        diffuseColor.rgb*=1.+detailFade*(.091*fleck.g+.038*field-.12*seam*limestone);
        diffuseColor.rgb*=mix(.76,1.,smoothstep(.17,1.32,wp.y));
        if(tint.b>tint.r*1.22&&tint.g>tint.r*1.09&&tint.b>.08&&tint.b<.42&&abs(Nw.y)<.25){
          float pane=texture2D(dither,(floor(surfaceUv*vec2(.66,.304))+.5)/256.).r;
          diffuseColor.rgb*=.69+.46*pane;
        }
      `:`
        if(abs(Nw.y)>.95){
          if(gray<.14) {
            diffuseColor.rgb*=.86+.48*fleck.r+.16*field+.05*texture2D(dither,surfaceUv*.006).g;
          }else if(gray>.30&&tint.b>.17&&gray<.78){
            vec2 q=surfaceUv/vec2(.9,.51);
            q.x+=mod(floor(q.y),2.)*.5;
            float seams=smoothstep(.474,.5,max(abs(fract(q.x)-.5),abs(fract(q.y)-.5)));
            float tileNoise=texture2D(dither,(floor(q)+.5)/256.).r-.5;
            diffuseColor.rgb*=1.+detailFade*(.12*tileNoise-.23*seams+.17*fleck.b);
          }
        }
      `}
      ${kind==='terrain'||kind==='crag'?`
      if(cycle.w>.01&&wp.y>1.){
        vec2 plan=wp.xz+vec2(.12,.273)*wp.y;
        float cover=texture2D(dither,plan*.000392).r-.5;
        float clump=texture2D(dither,plan*.00387).a-.5;
        float high=cycle.w+.004*wp.y+.291*cover+.144*clump+fleck.b*.052;
        float up=${kind==='terrain'?'abs(groundN.y)':'Nw.y'};
        float edge=up+.084*field+.105*fleck.b+.17*clump;
        float cap=smoothstep(1.068,1.32,high)*smoothstep(.433,.86,edge);
        vec3 snow=vec3(.724,.812,.874)*(.94+.067*field+.12*fleck.r+.078*clump);
        diffuseColor.rgb=mix(diffuseColor.rgb,snow,cap);
      }`:''}
      `)
      if(kind==='roads')s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        if(wetness>.0&&abs(Nw.y)>.88){
          float slick=.62+.29*smoothstep(-.34,.39,field*1.9+fleck.g);
          roughnessFactor=mix(roughnessFactor,.119,slick);
          diffuseColor.rgb*=vec3(.69,.749,.815);
        }
      `).replace('#include <opaque_fragment>',`
        if(wetness>.0&&abs(Nw.y)>.88){
          vec3 look=normalize(cameraPosition-wp);
          float reflected=pow(1.-abs(dot(look,Nw)),3.36);
          outgoingLight+=vec3(.232,.314,.371)*reflected*(1.+.467*field+.58*fleck.r)*(1.-twilight*.75);
        }
        #include <opaque_fragment>
      `)
      if(kind==='buildings')s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
        if(tint.b>tint.r*1.22 && tint.g>tint.r*1.09 && tint.b>.08 && tint.b<.42 && abs(Nw.y)<.25){
          vec3 look=normalize(cameraPosition-wp);
          vec3 r=reflect(-look,Nw);
          float sky=smoothstep(-.28,.28,r.y+wp.y*.006);
          float silhouette=texture2D(dither,vec2(r.x+r.z*.39,r.y)*.017).g;
          vec3 clouds=mix(vec3(.029,.057,.068),vec3(.31,.55,.68),sky)*(.72+silhouette*.48);
          float lit=texture2D(dither,(floor(surfaceUv*vec2(.38,.3))+.5)/256.).g;
          float activePane=step(.02,windowKey.x)*step(1.-windowKey.x,lit)*step(windowKey.z,windowKey.y);
          float variation=texture2D(dither,vec2(floor(surfaceUv.x*.428),floor(windowKey.z*.31))*.005).a;
          float blind=.83+.16*smoothstep(.08,.37,fract(windowKey.z*.53+variation));
          vec3 tungsten=mix(vec3(.83,.46,.18),vec3(.86,.70,.46),variation);
          outgoingLight+=twilight*activePane*tungsten*(.5+.5*variation)*blind;
          outgoingLight+=clouds*(.12+.48*pow(1.-abs(dot(Nw,look)),3.))*(1.-.78*twilight);
        }
        #include <opaque_fragment>
      `)
    }
    return obj
  }
  const vehicles=mat.clone()
  vehicles.customProgramCacheKey=()=>'vehicle-lighting'
  vehicles.onBeforeCompile=s=>{
    s.uniforms.twilight=twilight
    s.vertexShader='attribute vec3 radiance; varying vec3 activeLight;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      activeLight=radiance;
    `)
    s.fragmentShader='uniform float twilight; varying vec3 activeLight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=activeLight*(1.59*twilight);
      #include <opaque_fragment>
    `)
  }
  const grove=surface('plants'),paths=surface('roads')
  return {vehicles,terrain:surface('terrain'),crag:surface('crag'),wild:grove,plants:grove,buildings:surface('buildings'),roads:paths,public:paths}
}
