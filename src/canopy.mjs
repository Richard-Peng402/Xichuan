import {streetSpecies,treeSpray} from './botany.mjs'

// Tint the near leaf cards and the far crown in the vertex shader. Positions
// and species are shared across the two LODs, even when grove instances
// are re-ordered around a moving camera. Leave the wood albedo untouched.
function seasons(shader,species,cycle){
  shader.uniforms.leafFamily={value:species}
  shader.uniforms.cycle=cycle
  shader.vertexShader='uniform vec4 cycle; uniform float leafFamily;\n'+shader.vertexShader.replace('#include <color_vertex>',`
    #include <color_vertex>
    if(vColor.g>vColor.r && dot(cycle,vec4(1.))>.0001){
      vec3 root=modelMatrix[3].xyz;
      #ifdef USE_INSTANCING
        root=(modelMatrix*instanceMatrix[3]).xyz;
      #endif
      float key=fract(dot(floor(root.xz*1.7),vec2(.618,.4142)));
      float group=leafFamily;
      bool persistent=(group==1.||group==5.||group==6.||group==7.);
      vec3 summer=vColor.rgb;
      float value=summer.g;
      vec3 newLeaf=vec3(.872,1.43,.234);
      float lift=persistent?.32:.76;
      vColor.rgb=mix(summer,value*newLeaf,cycle.x*lift*(.73+.27*key));
      if(!persistent){
        vec3 golden=vec3(2.691,1.538,.083);
        vec3 orange=vec3(2.533,.763,.079);
        vec3 scarlet=vec3(2.891,.228,.091);
        vec3 fall=mix(orange,golden,key);
        if(group==2.)fall=mix(scarlet,orange,.363*key);
        if(group==3.)fall=golden;
        if(group==8.)fall=mix(scarlet,orange,key);
        float flush=clamp(cycle.y*(.781+.32*key)+cycle.y*root.y*.0007,0.,1.);
        vColor.rgb=mix(vColor.rgb,value*fall,flush);
        vColor.rgb=mix(vColor.rgb,value*vec3(1.17,.646,.282),.879*cycle.z);
      }else{
        vColor.rgb*=mix(vec3(1.),vec3(.841,.908,1.05),cycle.z);
      }
      if(cycle.w>.0){
        float rim=clamp(.16+normal.y*.98+.19*key,.0,.98);
        float frost=smoothstep(.99,1.438,cycle.w+.004*root.y+.09*key);
        vColor.rgb=mix(vColor.rgb,vec3(.627,.714,.756)*(.75+value),rim*frost*.91);
      }
    }
  `)
}
export function nursery(T,surfaces,cycle){
  const cache=new Map()
  const materialFor=(id,base,leaf)=>{
    const species=id>=streetSpecies?id-streetSpecies:id
    const key=(leaf?'leaf':'tree')+species
    if(!cache.has(key)){
      const material=base.clone()
      material.customProgramCacheKey=()=>leaf?'branch-seasons':'canopy-seasons'
      material.onBeforeCompile=shader=>{
        base.onBeforeCompile(shader)
        seasons(shader,species,cycle)
      }
      cache.set(key,material)
    }
    return cache.get(key)
  }
  function spray(id){
    const {geometry,material}=treeSpray(T,id)
    return {geometry,material:materialFor(id,material,true)}
  }
  function leafGroup(id,poses,base){
    const {geometry,material}=spray(id)
    const m=new T.InstancedMesh(geometry,material,poses.length)
    if(base.isInstancedMesh)m.instanceMatrix.copy(base.instanceMatrix)
    else{base.updateMatrix();m.setMatrixAt(0,base.matrix)}
    m.receiveShadow=true;m.castShadow=true
    return m
  }
  function dispose(){
    for(const material of cache.values())material.dispose()
    cache.clear()
  }
  return {tree:id=>materialFor(id,surfaces.plants,false),spray,leafGroup,dispose}
}
