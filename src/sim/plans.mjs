import {catalog,step} from './defs.mjs'
import {frontage,quote,setbackFor} from './land.mjs'
import {alive} from './common.mjs'

// A suggestion is always a regular project and goes through the same survey,
// appropriations, materials, utilities and delivery checks as a hand-drawn one.
function line(type,a,b,c,d,label){
  return {type,x:a*step,z:b*step,endX:c*step,endZ:d*step,label}
}
function lot(type,a,b,turn,label,options={}){
  const [dx,dz]=frontage(turn),offset=6+setbackFor(type)+catalog[type].d*.5
  return {type,x:a*step-dx*offset,z:b*step-dz*offset,turn,label,...options}
}
export const layouts = {
  delta:{
    name:'双岸新城',focus:[-218,2,-36],eye:[88,295,366],
    text:'西岸建设工业和物流区，江心洲安置家庭。先坐渡轮上班，再议建桥。',
    lines:[line('road',-23,-1,-14,-1,'河西路'),line('road',-15,-10,-15,1,'港工路'),
      line('road',-8,-1,3,-1,'洲上街'),line('road',-8,-3,-8,-1,'渡口街'),
      line('ferry',-15,-3,-8,-3,'西汀渡')],
    lots:[
      lot('depot',-22,-1,0,'西岸城际货站'),
      lot('power',-22,-1,2,'河西配电所'),lot('water',-20,-1,2,'河西净水站'),
      lot('power',2,-1,2,'洲东配电所'),lot('water',2,-1,0,'洲东净水站'),
      lot('station',-17,-1,2,'河西换乘站'),
      lot('residence',-5,-1,2,'汀兰公寓',{skin:2,floors:8}),
      lot('care',-2,-1,2,'白鹭托育园'),
      lot('factory',-15,-7,1,'河湾轻工',{sector:'machinery'}),
      lot('shop',0,-1,2,'洲上商社',{skin:3})
    ],
    future:[lot('hall',-18,-1,0,'栖川市政厅'),lot('residence',-5,-1,0,'杏林公寓',{style:2,skin:1,floors:6}),
      lot('school',-2,-1,0,'洲上小学'),lot('clinic',-15,-9,3,'北门诊所'),lot('park',-7,-1,2,'河西花园')],
    rail:line('rail',-15,-2,-8,-2,'双岸高架线'),
    bridge:line('bridge',-14,-1,-8,-1,'栖川大桥')
  },
  fjord:{
    name:'峡湾台地',focus:[111,2,95],eye:[262,295,491],
    text:'西侧狭窄台地布置住宅，东侧河谷提供岗位。深水桥墩和山坡挖填将增加造价。',
    lines:[line('road',1,6,1,14,'松岭街'),line('road',1,6,2,6,'北岬路'),line('road',2,8,1,8,'渡口街'),
      line('road',10,-3,10,8,'东谷路'),line('road',2,-3,14,-3,'杉林路'),line('ferry',2,8,10,8,'云岭渡')],
    lots:[lot('depot',6,-3,0,'北谷城际货站'),lot('power',3,-3,0,'东谷配电所'),lot('water',9,-3,0,'东谷净水站'),
      lot('power',1,6,1,'西岬配电所'),lot('water',1,14,1,'西岬净水站'),lot('station',10,5,3,'东谷换乘站'),
      lot('residence',1,12,3,'松岚公寓',{skin:1,floors:9}),lot('care',1,10,3,'山雀托育园'),
      lot('factory',10,2,3,'东谷制造',{sector:'electronics'}),lot('shop',10,0,1,'杉林商社')],
    future:[lot('hall',13,-3,2,'云岭市政厅'),lot('residence',12,-3,0,'北谷公寓',{style:1,skin:3})],
    rail:line('rail',1,7,10,7,'山谷高架线'),
    bridge:line('bridge',2,6,10,6,'云岭大桥')
  },
  bay:{
    name:'环湾港城',focus:[-35,6,-130],eye:[190,290,331],
    text:'沿北岸绕行可以直接通勤。利用两端岬角架桥会缩短里程，是否值得投入由议会审议。',
    lines:[line('road',-11,-4,-11,-10,'西堤路'),line('road',-11,-10,9,-10,'环湾北路'),line('road',9,-10,9,-4,'东坡路')],
    lots:[lot('depot',1,-10,0,'海岬城际货站'),lot('power',-3,-10,0,'岸北配电所'),lot('water',-5,-10,0,'岸北净水站'),
      lot('station',-2,-10,2,'湾北换乘站'),lot('residence',-11,-5,1,'海桐公寓',{skin:5,floors:8}),
      lot('care',-11,-7,1,'贝壳托育园'),lot('factory',5,-10,2,'湾东实业',{sector:'food'}),
      lot('shop',-8,-10,2,'西堤商社')],
    future:[lot('hall',-8,-10,0,'青岬市政厅'),lot('residence',-5,-10,2,'岸北公寓',{style:1,skin:3})],
    rail:line('rail',-11,-5,9,-5,'环湾高架线'),
    bridge:line('bridge',-11,-4,9,-4,'海湾大桥')
  }
}
// The company charter targets tonnage, not sales value. The long ramp-up in a
// fjord favours food processing. The player may choose any industry at survey.
export function initialPlan(s,sector){
  const plan=layouts[s.map]
  const choice=sector||(s.map==='fjord'&&s.background==='company'?'food':null)
  return [...plan.lines,...plan.lots.map(q=>q.type==='factory'&&choice?{...q,sector:choice}:q)]
}
export function recommendations(s,extended=false){
  const plan=layouts[s.map]
  return [...initialPlan(s),...(extended?[...plan.future,plan.bridge,plan.rail]:[])].map((spec,i)=>{
    const p=matchingSite(s,spec)
    return {i,spec,project:p,match:p?null:quote(s,spec)}
  })
}

// Optional, independently surveyed groups. Dependencies are connecting
// streets only. The other sites are never assumed to have been built.
const blocks={
  delta:[
    {name:'北门新街',text:'沿港工路向北延伸。先引入商务岗位与出租房，把两块沿街用地交给市场，留一座花园。',access:[1],sites:[
      line('road',-15,-10,-15,-12,'港工北路'),line('road',-15,-12,-5,-12,'北门新街'),
      lot('residence',-13,-12,0,'梧桐里',{style:2,skin:3,floors:9}),lot('office',-11,-12,0,'桐荫中心',{style:1,skin:2,floors:13}),
      lot('park',-9,-12,0,'北门口袋公园'),lot('zone',-7,-12,0,'北门东地块',{landUse:'residence',cap:11}),
      lot('shop',-11,-12,2,'石桥百货',{style:1,skin:4,floors:3}),lot('zone',-9,-12,2,'南街地块',{landUse:'shop',cap:4}),
      lot('safety',-7,-12,2,'北门警务站')
    ]},
    {name:'西港循环园',text:'接北门新街西口。分流货站的垃圾外运，给北岸新企业补充水电。剩余街角可招商办公。',access:[1],link:[0],sites:[
      line('road',-15,-12,-21,-12,'西港路'),lot('recycle',-18,-12,2,'西港资源回收中心'),
      lot('water',-21,-12,2,'西港净水站'),lot('power',-19,-12,0,'西港配电所'),
      lot('zone',-17,-12,0,'长湾地块',{landUse:'office',cap:10})
    ]},
    {name:'东埠产业带',text:'从北门新街东端接入。钢铁和电子厂可向河湾轻工供货，货站就近集散。先核对北岸供电余量。',access:[1],link:[0,1],sites:[
      line('road',-5,-12,2,-12,'东埠路'),lot('factory',-2,-12,0,'东埠钢铁',{sector:'steel'}),
      lot('factory',-2,-12,2,'银湾电子',{sector:'electronics'}),lot('depot',2,-12,0,'东埠货站')
    ]},
    {name:'青麓街坊',text:'两条支路接回北门新街，形成环路。托育园和商铺靠近住宅，家庭可以步行接送。',access:[1],link:[0,1],sites:[
      line('road',-15,-12,-15,-17,'青麓西路'),line('road',-15,-17,-5,-17,'青麓街'),line('road',-5,-17,-5,-12,'青麓东路'),
      lot('residence',-13,-17,0,'柏庭公馆',{style:1,skin:4,floors:12}),lot('zone',-11,-17,0,'柏庭东地块',{landUse:'shop',cap:3}),
      lot('care',-9,-17,0,'小树托育园'),lot('residence',-7,-17,0,'青麓花园',{style:2,skin:1,floors:6}),
      lot('zone',-13,-17,2,'青麓西地块',{landUse:'residence',cap:12}),lot('office',-11,-17,2,'青麓商务楼',{style:2,skin:5,floors:10}),
      lot('shop',-9,-17,2,'柏庭商社',{style:2,skin:2,floors:2}),lot('park',-7,-17,2,'杉影园')
    ]}
  ],
  fjord:[
    {name:'北谷学区',text:'峡湾的平地有限。杉林路南侧优先留给学位和就业，利用东谷路两侧的窄地补充商铺和庭院。',access:[3,4],sites:[
      lot('school',7,-3,2,'北谷学校'),lot('office',4,-3,2,'松岬大厦',{style:1,skin:4,floors:15}),
      lot('shop',10,-2,3,'山麓便利店',{style:2,skin:1,floors:2}),lot('villa',10,2,1,'水杉里',{style:1,skin:3})
    ]},
    {name:'松岭南岸',text:'向南延伸松岭街，增设西岸门诊和商店，让西岸家庭不必每次就医都过河。',access:[0],sites:[
      line('road',1,14,1,17,'松岭南街'),lot('clinic',1,16,1,'松岭诊所'),lot('shop',1,14,3,'渡南街市',{style:1,skin:5,floors:3})
    ]}
  ],
  bay:[
    {name:'湾北学区',text:'在环湾北路利用已有设施间的空地。新增学校和诊所，向市场开放办公室与限高住宅。',access:[1],sites:[
      lot('school',1,-10,2,'湾北学校'),lot('office',4,-10,0,'海晶大厦',{style:2,skin:3,floors:16}),
      lot('clinic',6,-10,0,'北岸诊所'),lot('zone',8,-10,0,'北岸地块',{landUse:'residence',cap:10})
    ]},
    {name:'西堤小院',text:'沿内湾支路布置三处低密度住宅和一间社区商店。海岸紧凑，预留桥头通行空间。',access:[0],sites:[
      line('road',-11,-7,-5,-7,'听潮巷'),lot('shop',-9,-7,0,'听潮市集',{style:1,skin:1,floors:2}),
      lot('villa',-7,-7,0,'白沙院',{skin:2}),lot('villa',-9,-7,2,'西堤一号院',{style:2,skin:4,floors:3}),
      lot('villa',-7,-7,2,'西堤二号院',{style:1,skin:3})
    ]},
    {name:'海岬台地',text:'沿等高线开辟北面的台地，提供新住房和山麓公园。坡地工程的土方量已计入造价。',access:[0],sites:[
      line('road',-11,-10,-11,-14,'上岬路'),line('road',-11,-14,-2,-14,'海岬路'),
      lot('residence',-9,-14,0,'海岬公寓',{style:2,skin:0,floors:10}),lot('zone',-5,-14,2,'山麓地块',{landUse:'office',cap:11}),
      lot('park',-3,-14,2,'远望园')
    ]}
  ]
}
export function areas(map){return blocks[map]}
export function matchingSite(s,spec){
  return s.projects.find(p=>{
    if(!alive(p))return false
    if(spec.type==='zone'&&p.developer?.zone?.[0]===spec.x&&p.developer.zone[1]===spec.z)return true
    if(p.type!==spec.type||!!p.underground!==!!spec.underground||(p.shape||'grid')!==(spec.shape||'grid'))return false
    if(p.points&&p.endX===spec.x&&p.endZ===spec.z&&p.x===spec.endX&&p.z===spec.endZ&&!p.bend)return true
    return p.x===spec.x&&p.z===spec.z&&(!p.points||p.endX===spec.endX&&p.endZ===spec.endZ)
  })
}
export function areaSites(s,id){
  const a=blocks[s.map][id],list=layouts[s.map].lines
  if(!a)throw Error('没有这个街区')
  const links=[...a.access.map(i=>list[i]),...(a.link||[]).map(i=>blocks[s.map][0].sites[i])]
  return [...links.filter(p=>!matchingSite(s,p)),...a.sites]
}
export function areaPlan(s,id){
  return areaSites(s,id).map(spec=>({
    spec:{...spec},mode:catalog[spec.type].public?'city':'private',existing:matchingSite(s,spec)?.id
  }))
}
