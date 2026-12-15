// Store both floor triangles in one texel, in the order used by kit.grid.
// Water vertices carry the corresponding survey indices. Their coordinates
// come from the actual vertices, even when Blender removed buried triangles.
// In the remote non-uniform rim we interpolate across pairs of survey cells.
export function floorSurvey(land){
  const p=land.p,rows=p.length/3
  let w=1
  while(w<rows&&p[w*3+2]===p[2])w++
  const h=rows/w
  if(!Number.isInteger(h)||h<2||w<2)throw Error('河床高程网格无效')
  const heights=new Float32Array((w-1)*(h-1)*4)
  for(let row=0,j=0;row<h-1;row++){
    for(let col=0;col<w-1;col++){
      const i=(row*w+col)*3+1
      heights[j++]=p[i];heights[j++]=p[i+3]
      heights[j++]=p[i+w*3];heights[j++]=p[i+w*3+3]
    }
  }
  function grid(v,step,axis,n){
    let l=0,r=n-1
    while(r-l>1){
      const k=(l+r)>>>1
      if(p[k*step+axis]<=v)l=k
      else r=k
    }
    const a=p[l*step+axis],b=p[r*step+axis]
    return Math.min(n-1.0001,Math.max(0,l+(v-a)/(b-a)))
  }
  function uv(water){
    const p=water.p,coords=new Float32Array(p.length/3*2)
    for(let i=0,j=0;i<p.length;i+=3){
      coords[j++]=grid(p[i],3,0,w)
      coords[j++]=grid(p[i+2],3*w,2,h)
    }
    return coords
  }
  return {width:w-1,height:h-1,heights,uv}
}

export function waterline(T){
  const bed={value:null},surf={value:0}
  let survey=null
  function update(land){
    survey=floorSurvey(land)
    const {width,height,heights}=survey
    if(bed.value?.image.width!==width||bed.value.image.height!==height){
      bed.value?.dispose()
      bed.value=new T.DataTexture(heights,width,height,T.RGBAFormat,T.FloatType)
    }else bed.value.image.data=heights
    bed.value.needsUpdate=true
    surf.value=land.name==='Terrain bay'?1:land.name==='Terrain fjord'?.43:.2
  }
  function bind(geometry,g){
    geometry.setAttribute('bedUV',new T.BufferAttribute(survey.uv(g),2))
  }
  return {bed,surf,update,bind}
}
