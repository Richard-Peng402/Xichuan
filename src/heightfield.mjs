import {clamp} from './sim/common.mjs'

export const lower=(p,n,x,stride=3,axis=0)=>{
  let a=0,b=n-1
  while(b-a>1){const i=(a+b)>>>1;if(p[i*stride+axis]>x)b=i;else a=i}
  return a
}
export function heightAt(g,x,z){
  const {p}=g,n=g.columns||Math.round(Math.sqrt(p.length/3))
  const i=lower(p,n,x),j=lower(p,p.length/(3*n),z,3*n,2),v=(j*n+i)*3
  const u=clamp((x-p[i*3])/(p[i*3+3]-p[i*3]),0,1)
  const w=clamp((z-p[j*3*n+2])/(p[(j+1)*3*n+2]-p[j*3*n+2]),0,1)
  const a=p[v+1],b=p[v+4],c=p[v+n*3+1],d=p[v+n*3+4]
  return a+(u>=w?(b-a)*u+(d-b)*w:(c-a)*w+(d-c)*u)
}
