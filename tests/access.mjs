import assert from 'node:assert/strict'
import {Box3,Matrix4,Ray,Triangle,Vector3} from '../vendor/three.mjs'

// Check the actual surface triangles. No walking animation or pathfinder is assumed.
// Each straight section must be free of obstacles and have a paved floor at 10 cm intervals.
export function checkAccess(scene){
  const sections=[]
  function route(name,points,margin=.39,height=2.2){
    for(let j=1;j<points.length;j++){
      const [x,z]=points[j-1],[u,v]=points[j]
      assert(x===u||z===v)
      const mx=x===u?margin:0,mz=z===v?margin:0
      const space=new Box3(new Vector3(Math.min(x,u)-mx,.235,Math.min(z,v)-mz),
                           new Vector3(Math.max(x,u)+mx,height,Math.max(z,v)+mz))
      sections.push({name,space,x,z,u,v,faces:[]})
    }
  }
  for(const x of [-82,-62,-42,-22,22,42,62,82])route('front path '+x,[[x,195.6],[x,187.6]],1.08)
  route('south crossing',[[-42,187.6],[-42,167.63]],1.08)
  route('south boarding',[[-42,186.47],[-47.2,186.47],[-47.2,185.2]])
  route('south return',[[-42,167.63],[-36.8,167.63],[-36.8,168.8]])
  route('mill crossing and entrance',[[40,-136.1],[40,-165.3]],1.08)
  route('mill arrival',[[40,-136.1],[34.8,-136.1],[34.8,-137.3]])
  route('mill departure',[[40,-147.92],[45.2,-147.92],[45.2,-146.7]])
  route('delivery gate',[[72,-145.8],[72,-172.1]],1.6,4.18)
  const tri=new Triangle(),bounds=new Box3(),transform=new Matrix4()
  const overlaps=(a,b)=>a.max.x>=b.min.x&&a.min.x<=b.max.x&&a.max.z>=b.min.z&&a.min.z<=b.max.z
  for(const {layer,g,poses} of scene){
    if(layer==='water')continue
    if(layer==='wild'){
      assert(!poses.some(({x,z})=>x>=11&&x<=86&&z>=-207&&z<=-149),'wild growth on works site')
      continue
    }
    const local=new Box3().setFromArray(g.p)
    for(const {x,y,z,ry,s} of poses){
      transform.makeRotationY(ry).scale(new Vector3(s,s,s)).setPosition(x,y,z)
      bounds.copy(local).applyMatrix4(transform)
      const candidates=sections.filter(part=>overlaps(bounds,part.space))
      if(!candidates.length)continue
      for(let i=0;i<g.i.length;i+=3){
        tri.a.fromArray(g.p,g.i[i]*3).applyMatrix4(transform)
        tri.b.fromArray(g.p,g.i[i+1]*3).applyMatrix4(transform)
        tri.c.fromArray(g.p,g.i[i+2]*3).applyMatrix4(transform)
        bounds.setFromPoints([tri.a,tri.b,tri.c])
        if(bounds.max.y<.05||bounds.min.y>4.18)continue
        for(const part of candidates){
          if(!overlaps(bounds,part.space))continue
          if(g.name==='Freight truck'&&part.name==='delivery gate')continue
          assert(!part.space.intersectsTriangle(tri),part.name+' obstructed by '+g.name+' near '+tri.a.toArray())
          if(bounds.min.y<.235)part.faces.push(tri.clone())
        }
      }
    }
  }
  const ray=new Ray(new Vector3(),new Vector3(0,-1,0)),hit=new Vector3()
  let count=0
  for(const {name,x,z,u,v,faces} of sections){
    const steps=Math.ceil(Math.hypot(x-u,z-v)*10)
    let last
    for(let i=0;i<=steps;i++){
      ray.origin.set(x+(u-x)*i/steps,.235,z+(v-z)*i/steps)
      let floor=-Infinity
      for(const f of faces)if(ray.intersectTriangle(f.a,f.b,f.c,false,hit))floor=Math.max(floor,hit.y)
      assert(floor>.055&&(last===undefined||Math.abs(floor-last)<.035),name+' surface gap at '+ray.origin.toArray()+' '+floor)
      last=floor; count++
    }
  }
  console.log('Passed clearance and surface continuity on',sections.length,'sections at',count,'sample points.')
}
