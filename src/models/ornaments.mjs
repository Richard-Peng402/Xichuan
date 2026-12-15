import {decor} from '../baked/relief.mjs'
// Local XY drawing plane, +Z out. Reuse the actual bevels, pierced spaces
// and triangulation of Blender's components.blend throughout the city.
function piece(k,shape,where){
  const {v,t}=decor[shape],points=[]
  for(let i=0;i<v.length;i+=3)points.push(where(v[i],v[i+1],v[i+2]))
  for(let i=0;i<t.length;i+=4)k.tri(points[t[i]],points[t[i+1]],points[t[i+2]],t[i+3])
}
export function crest(k,x,y,z,r){
  piece(k,'seal',(u,v,d)=>[x+u*r,y+v*r,z+d*r])
}
export function clockFace(k,point,r,depth){
  piece(k,'dial',(u,v,d)=>point(u*r,v*r,depth+d*r))
}
export function stormGrate(k,x,z,h){
  piece(k,'grate',(u,v,d)=>[x+u,h(z-v)+.083+d,z-v])
}
