import {presetHeight} from './presets.mjs'
export const regions={
  delta:{name:'江心洲原',tag:'河流平原',water:'20.2%',high:82,flat:'41.7%',eye:[355,521,623],target:[0,1,0],desc:'沿河平地相连，适合铺开街区。向江心洲扩展时需要考虑跨河通道。'},
  fjord:{name:'云岭峡湾',tag:'山地峡湾',water:'14.5%',high:255,flat:'6.3%',eye:[329,405,642],target:[-24,36,-41],desc:'山脊把谷地分隔开来。沿水岸建设可以减少挖方，跨谷交通需要选好坡度。'},
  bay:{name:'青岬海湾',tag:'海岸丘陵',water:'42.5%',high:129,flat:'9.6%',eye:[408,485,715],target:[9,5,17],desc:'海岬环抱沙滩与岛屿。港口、滨水住宅和公共岸线需要分享有限的平地。'}
}
// North is up. A shaded relief thumbnail is sampled from the exact height function.
export function relief(id,c){
  const W=c.width=160,H=c.height=126,ctx=c.getContext('2d')
  const pixels=ctx.createImageData(W,H)
  const grid=(x,z)=>presetHeight(id,(x-W*.5)*7,(z-H*.5)*7)+5
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const h=grid(i,j),pos=4*(j*W+i)
    const grad=(h-grid(i-1,j)+h-grid(i,j-1))*.038
    const v=Math.min(1,Math.max(0,h/90)),q=Math.min(1,Math.max(0,-h/19))
    const land=h>1.7?[173-64*v,195-50*v,138-44*v]:[231,219,174]
    for(let s=0;s<3;s++)pixels.data[pos+s]=h<0?[85-q*38,169-q*51,177-q*44][s]:land[s]*Math.min(1.42,Math.max(.57,1-grad))
    pixels.data[pos+3]=255
  }
  ctx.putImageData(pixels,0,0)
}
