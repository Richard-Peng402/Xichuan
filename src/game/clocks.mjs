// The angle is absolute civil time, not an integral of frame deltas.
// Rewinding, changing speed, pausing or swapping LOD never advances the sim.
const zero=[0,0,0]
export function turnDial(src,out,dial,now,normal=false){
  const {origin,first,end,c,s,initial,period}=dial
  const [x,y,z]=normal?zero:origin
  const angle=(now%period)*2*Math.PI/period-initial
  const a=Math.cos(angle),b=Math.sin(angle)
  for(let i=first;i<end;i+=3){
    const u=src[i]-x,v=src[i+1]-y,w=src[i+2]-z
    const horizontal=u*c-w*s
    const delta=(a-1)*horizontal+b*v
    out[i]=src[i]+delta*c
    out[i+1]=y+a*v-b*horizontal
    out[i+2]=src[i+2]-delta*s
  }
}
export function tickClocks(view,now){
  let changed=false
  for(const obj of view.meshes){
    const meta=obj.userData,g=meta.clock
    if(!g||meta.zone!=='city'||meta.minute===now)continue
    const {position,normal}=obj.geometry.attributes
    position.clearUpdateRanges()
    normal.clearUpdateRanges()
    for(const d of g.dials){
      turnDial(g.p,position.array,d,now)
      turnDial(g.n,normal.array,d,now,true)
      position.addUpdateRange(d.first,d.end-d.first)
      normal.addUpdateRange(d.first,d.end-d.first)
    }
    meta.minute=now
    position.needsUpdate=normal.needsUpdate=true
    changed=true
  }
  return changed
}
