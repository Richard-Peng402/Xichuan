// South bank and island, from an empty delta. Coordinates below are in
// 20 m survey units. Construction and migration use normal game commands.
import {newCity} from '../src/sim/world.mjs'
import {apply,validate} from '../src/sim/engine.mjs'
import {catalog} from '../src/sim/defs.mjs'
import {setbackFor} from '../src/sim/land.mjs'
import {day} from '../src/sim/common.mjs'
import {go} from './rail-diversion.mjs'

const streets=[[0,12,20,12,'avenue'],[2,9,2,18],[2,17,15,17],[13,8,13,17],[6,8,6,17],[6,8,18,8],[18,0,18,8],[15,4,23,4],[-8,-1,6,-1],[2,-1,2,9,'bridge'],[6,-1,6,8,'ferry'],[0,-1,0,12,'rail'],[-8,17,2,17]]
const names='南洲大道,文津路,长宁街,枫树路,南站路,望江街,观海路,东岬街,洲岛路,华亭大桥,东港客轮,钟楼线,田园路'.split(',')
function line(i){
 const [a,b,c,d,type='road']=streets[i]
 return {x:20*a,z:20*b,endX:20*c,endZ:20*d,type,label:names[i]}
}
const layout=[]
function design(type,id,n,side,label='',options={}){
 const road=line(id),spec={type,label,...options}
 const turn=road.z===road.endZ?(side<0?0:2):(side<0?1:3)
 const w=catalog[road.type].w*.5+catalog[type].d/2+setbackFor(type)
 const x=road.z===road.endZ?n*20:road.x+w*side,z=road.z===road.endZ?road.z+w*side:n*20
 return {...spec,x,z,turn}
}
function place(spec,phase=0,mode='private',loan=0){
 layout.push({spec,phase,mode,loan})
}
for(let i=0;i<streets.length;i++)place(line(i),[0,0,0,1,0,1,3,3,2,3,2,4,0][i],i>=9&&i<12?'private':'city')
function lot(type,id,point,side,label,phase,options={},mode=catalog[type].public?'city':'private',loan=0){
 place(design(type,id,point,side,label,options),phase,mode,loan)
}
lot('factory',12,-4,1,'田园机械',0,{'sector':'machinery'})
lot('factory',12,-4,-1,'西陂钢铁',0,{'sector':'steel'})
lot('factory',7,21,1,'东岬电子厂',4,{'sector':'electronics'})
lot('factory',7,21,-1,'南洲汽车',4,{'sector':'auto'})
lot('depot',2,4,-1,'南洲货运站',0)
lot('depot',7,16,-1,'东岬货站',3,{},'private')
lot('power',12,0,-1,'西陂配电所',0)
lot('water',12,0,1,'田园水厂',0)
lot('hall',0,9,-1,'南洲市政厅',2,{},'city',2900000)
lot('park',0,9,1,'仪典花园',2)
lot('station',0,4,-1,'钟楼枢纽',0)
lot('station',8,-2,1,'洲岛换乘站',2,{},'private')
lot('school',2,11,1,'南洲学园',1,{},'city',2100000)
lot('care',0,11,1,'栀子托育园',0)
lot('clinic',0,14.5,1,'枫树门诊',2,{},'private')
lot('safety',0,17,1,'南洲警务站',3)
lot('power',8,-6,-1,'洲岛配电所',2,{},'private')
lot('water',8,-4,-1,'洲岛泵房',2,{},'private')
lot('power',6,6,-1,'东岬配电所',3,{},'private')
lot('water',6,0,-1,'东岬净水站',3,{},'private')
lot('recycle',2,8,1,'长宁回收中心',2)
lot('office',1,9,1,'华亭钟楼',1,{'style':1,'skin':0,'floors':17})
lot('office',4,9,-1,'临江金融大厦',2,{'style':0,'skin':2,'floors':13})
lot('office',0,4,1,'双塔商务中心',0,{'style':2,'skin':3,'floors':14})
lot('office',0,0,1,'云岸大厦',3,{'style':0,'skin':4,'floors':23})
lot('office',0,15,-1,'悦海中心',2,{'style':1,'skin':3,'floors':19})
lot('office',0,17,-1,'云港国际',4,{'style':2,'skin':2,'floors':16})
lot('office',0,19,-1,'盈川大厦',4,{'style':0,'skin':1,'floors':24})
lot('office',8,0,-1,'洲岛海关大楼',2,{'style':1,'skin':4,'floors':10})
lot('office',8,-2,-1,'归航大厦',3,{'style':2,'skin':3,'floors':13})
lot('office',8,2,-1,'环球商务楼',5,{'style':0,'skin':1,'floors':21})
lot('office',3,10,-1,'南洋商会',6,{'style':1,'skin':0,'floors':15})
lot('residence',2,8,-1,'长宁里',0,{'style':2,'skin':0,'floors':12})
lot('residence',2,10,-1,'鹭鸣新村',2,{'style':1,'skin':4,'floors':11})
lot('residence',2,4,1,'田园公馆',3,{'style':0,'skin':0,'floors':14})
lot('residence',2,15,1,'松柏家园',3,{'style':1,'skin':1,'floors':14})
lot('residence',2,15,-1,'秋枫公寓',4,{'style':2,'skin':0,'floors':13})
lot('residence',5,12,-1,'望江一里',2,{'style':0,'skin':4,'floors':14})
lot('residence',5,14,-1,'望江二里',2,{'style':1,'skin':2,'floors':11})
lot('residence',5,15,1,'观海一号院',3,{'style':1,'skin':5,'floors':14})
lot('residence',5,17,1,'观海二号院',4,{'style':2,'skin':1,'floors':13})
lot('residence',8,-7,1,'北沙公馆',2,{'style':1,'skin':3,'floors':14})
lot('residence',8,-5,1,'南沙公馆',3,{'style':1,'skin':2,'floors':13})
lot('residence',8,-8,-1,'白鹭台',4,{'style':0,'skin':4,'floors':14})
lot('residence',8,4,1,'东湖北苑',5,{'style':0,'skin':5,'floors':14})
lot('residence',3,15,-1,'文津新村',3,{'style':1,'skin':5,'floors':14})
lot('residence',4,14,1,'望江三里',5,{'style':1,'skin':3,'floors':12})
lot('residence',0,19,1,'春颂公馆',6,{'style':2,'skin':2,'floors':14})
lot('shop',5,10,-1,'南洲骑楼',3,{'style':1,'skin':0,'floors':3})
lot('shop',4,9,1,'望江西街市',2,{'style':2,'skin':3,'floors':3})
lot('shop',8,4,-1,'云岛商行',2,{'style':1,'skin':1,'floors':4})
lot('shop',2,6,1,'长宁市集',0,{'style':0,'skin':2,'floors':4})
lot('shop',12,-7,-1,'农贸市场',3,{'style':2,'skin':4,'floors':2})
lot('care',7,15,1,'观海托儿所',5,{},'private')
lot('power',12,-7,1,'田园变电所',5,{},'private')
lot('villa',2,13,1,'长宁小院',4,{'style':1,'skin':4,'floors':2})
lot('villa',4,11,1,'伴海洋房',5,{'style':1,'skin':5,'floors':2})
lot('villa',1,9,-1,'文津一号',3,{'style':0,'skin':2,'floors':2})
lot('villa',1,11,-1,'文津三号',5,{'style':0,'skin':2,'floors':2})
export function southCity(){
  const s=newCity({name:'南洲',background:'public',system:'council'})
  const dates=[0,205,434,750,1136,1555,2062]
  const at=d=>go(s,d*day+540)
  for(const [index,start] of dates.entries()){
    at(start)
    apply(s,{kind:'blueprint',selection:layout.filter(q=>q.phase===index)})
    // Investors who declined land due to vacancies can be approached later.
    for(const p of s.projects)if(p.status==='plan'&&p.attempts&&p.attempts<5)
      apply(s,{kind:'fund',id:p.id,mode:p.fund})
    for(const m of s.motions)if(m.status==='queued'&&m.type==='appropriation'&&!m.hearing&&!m.interim)
      apply(s,{kind:'hearing',id:m.id})
    at(start+6)
    for(const p of s.projects)if(p.status==='terms'){
      const terms=p.type==='bridge'?{price:9,years:30,discount:17}:p.type==='rail'?{price:4,years:30,discount:10}:{}
      apply(s,{kind:'terms',id:p.id,terms})
    }
    at(start+167)
  }
  at(3300)
  validate(s)
  return s
}
