// Presentation only. A lane can legitimately dispatch several travellers
// within one simulation minute. Display a non-intersecting sample of these
// shells, with road clearances independent of the camera. No route, load,
// reservation, fare, due minute or person record is edited here.
const clearances={
  car:[1,2.55],taxi:[1,2.55],coach:[1.17,3.03],
  bus:[1.51,5.79],liner:[1.51,5.79],truck:[1.43,4.62]
}
export function footprint(kind,loc){
  const [w,l]=clearances[kind]||clearances.car
  return {x:loc.x,y:loc.y,z:loc.z,w,l,c:Math.cos(loc.ry),s:Math.sin(loc.ry)}
}
export function overlaps(a,b){
  const x=a.x-b.x,z=a.z-b.z
  if(Math.abs(a.y-b.y)>3.5||x*x+z*z>144)return false
  const c=Math.abs(a.c*b.c+a.s*b.s),s=Math.abs(a.s*b.c-a.c*b.s)
  return Math.abs(x*a.c-z*a.s)<a.w+c*b.w+s*b.l&&
    Math.abs(x*a.s+z*a.c)<a.l+c*b.l+s*b.w&&
    Math.abs(x*b.c-z*b.s)<b.w+c*a.w+s*a.l&&
    Math.abs(x*b.s+z*b.c)<b.l+c*a.l+s*a.w
}
export function roadSpace(){
  const cells=new Map()
  return (kind,loc)=>{
    if(!loc||!clearances[kind])return !!loc
    const body=footprint(kind,loc)
    const cell=Math.floor(loc.z/12)*8192+Math.floor(loc.x/12)
    for(let i=-8192;i<=8192;i+=8192)for(let j=-1;j<=1;j++){
      const near=cells.get(cell+i+j)
      if(near)for(const b of near)if(overlaps(body,b))return false
    }
    if(cells.has(cell))cells.get(cell).push(body)
    else cells.set(cell,[body])
    return true
  }
}

