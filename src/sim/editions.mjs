// Permanent appearance keys. Never use a facade identifier as a rent tier.
// IDs are ordinal within five numbered catalogues. Adding a style must not
// renumber a model already in a player's city.
export const themes=['中式','欧式','复古','哥特','日式']
export const collections=[["北方合院","江南水巷","徽派民居","唐风坊市","岭南骑楼","当代新中式"],
  ["法式街区","意式拱廊","荷兰山墙","英伦排屋","中欧巴洛克","当代欧式"],
  ["海派里弄","装饰艺术","流线摩登","红砖仓栈","南洋花砖","当代复古"],
  ["法式花窗","英式垂直","北德砖墙","威尼斯尖拱","山地石堡","当代哥特"],
  ["京町家","白壁土藏","朱梁回廊","数寄屋","和洋折衷","当代和风"]]
const names=[
  [
    '一进槐荫院 影壁小院 抄手游廊院 后楼深院 胡同粮铺 槐安小学 石榴托育园 灰砖配电所',
    '曲廊小筑 临溪枕水宅 双巷廊居 柳桥茶铺 沿埠布庄 白堤诊所 荷叶托育园 清渠净水站',
    '三阶天井宅 双院书宅 叠墙里 徽墨纸铺 石坊药铺 文溪小学 天井诊所 白墙分拣站',
    '松庭别院 东廊小院 长檐食肆 东市绸铺 明德小学 杏林诊所 小满托育园 东坊城际货站',
    '榕荫里 花窗角楼 南风连院 花砖饼铺 长廊百货 转角冰室 榕湾小学 南街公交换乘站',
    '月门庭 层台里 竹影双庭 横檐雅居 云窗里 砚台中心 竹节大厦 叠院商务楼 书卷中心 云廊大厦',
    '九层琉璃塔 城门楼 石牌坊群 湖心风雨廊 山顶望江阁',
    '重檐议政殿 临水戏楼 藏书阁 府学书院 百工会馆'
  ].join(" ").split(" "),
  [
    '香榭别馆 梧桐大道公寓 剧院街角楼 蓝亭花店 左岸书房 蒙田学校 石阶诊所 西园换乘站',
    '柠檬庭院 陶瓦别墅 晴廊公寓 拱廊食铺 日晷商馆 橄榄小学 小鹿托育园 水渠净水站',
    '船长小屋 双坡河宅 红砖运河居 风帆杂货 钟形山墙店 堤岸诊所 风车托育园 北码头分拣站',
    '蔷薇小筑 常春藤排屋 公园街联排 乔治台地公寓 黑松茶屋 红枫小学 榆树诊所 东园配电所',
    '金雀庄园 月桂小宫 镜厅花坊 四季商店 缎带百货 音乐学校 白鸥托育园 皇后大道货站',
    '陶土阳台公寓 滨河露台 绿庭街坊 琥珀花园 石湾公馆 露台中心 河岸总部 青石事务所 玻璃庭院 金桐商务楼',
    '凯旋门 铜顶钟塔 阶梯喷泉广场 山坡古堡 海岬灯塔',
    '圆顶市政宫 河畔歌剧院 玻璃穹顶车站 列柱美术馆 拱廊交易所'
  ].join(" ").split(" "),
  [
    '梧桐石库门 怀春里公寓 双门弄堂 宝庆号 烟雨百货 南华小学 永康里诊所 新里换乘站',
    '玉兰公馆 金线别墅 曙光公寓 锦绣商行 大华钟表行 海光学校 小星托育园 碧潭净水站',
    '汽水小屋 海风别馆 银翼公寓 飞舟冰厅 弧光百货 晨光诊所 海星托育园 圆窗分拣站',
    '旧窑巷舍 工场红屋 行栈小院 纺织公寓 码头仓店 锯齿顶学校 铁窗诊所 河厂配电所',
    '蓝瓷小楼 棕榈公馆 花砖杂货 椰林凉茶铺 珍珠商场 雨林小学 斑兰托育园 南洋货运站',
    '琉光露台 里巷花园 金边公寓 丝绒公馆 远帆府邸 新剧场大厦 红砖广场 铆钉商务楼 银环中心 流光塔楼',
    '霓虹报时塔 铆钉水塔 老码头吊机群 旋转灯箱塔 铁艺博览园大门',
    '装饰艺术大剧院 红砖中央邮局 拱顶百货大楼 老港客运楼 滨河会展馆'
  ].join(" ").split(" "),
  [
    '玫窗别馆 圣泉街坊 花石公寓 彩窗面包坊 百合门市 白石学校 花窗诊所 尖顶换乘站',
    '橡树庄园 苜蓿小院 书院巷公寓 长窗书店 庭廊商馆 方庭学校 橡果托育园 石庭净水站',
    '汉萨窄宅 红墙山房 商会街寓 赤陶工坊 山墙百货 海港诊所 红莓托育园 北城分拣站',
    '水庭小屋 石蕾丝院宅 辛香庭院 泻湖公寓 海珠商铺 水廊学校 拱窗诊所 湾岸配电所',
    '杉木山庄 圆塔宅邸 石堡小铺 林间商馆 边城市场 山丘小学 松果托育园 隘口货运站',
    '长锋公寓 黑金露台 花格庭院 石翼公馆 天穹府邸 棱镜大厦 连拱中心 银杉商务楼 尖穹广场 星窗总部',
    '飞扶壁钟楼 双塔城门 石雕纪念塔 尖顶回廊庭院 山崖城堡',
    '尖塔议政厅 玫瑰花窗音乐厅 修道院式图书馆 肋拱大学堂 尖拱大教堂'
  ].join(" ").split(" "),
  [
    '格子町屋 蓝染内院 茶庭小路 二阶长屋 布帘茶铺 梅枝小学 花见托育园 京町配电所',
    '白壁小院 土藏深宅 山墙长寓 清酒商店 菱纹杂货 石庭诊所 雪兔托育园 东川净水站',
    '朱梁庭院 丹枫回廊 朱栏公寓 参道茶坊 檐下菓铺 枫庭小学 青松诊所 回廊分拣站',
    '松风茶居 竹影庵 晨露茶铺 山居食堂 枯山小学 清泉诊所 萤火托育园 溪谷货站',
    '薄荷洋馆 青瓦公寓 港町八番馆 樱花面包店 北星百货 风琴书屋 灯塔学校 港町换乘站',
    '浅木公寓 竹屏庭院 隙光居 层庭公馆 森之丘 云杉事务所 木格大楼 柏庭中心 空庭商务楼 静川总部',
    '白壁天守阁 五重塔 海上大鸟居 枯山水庭园 城郭橹门',
    '和洋市役所 歌舞伎剧场 木构大会堂 温泉会馆 赤砖总站'
  ].join(" ").split(" ")
]
const codes={v:'villa',a:'residence',s:'shop',o:'office',k:'school',h:'clinic',c:'care',w:'water',r:'recycle',p:'power',d:'depot',t:'station'}
const east=[
 'vvvvskcp','vvasshcw','vvasskhr','vvsskhcd','aaassskt','aaaaaooooo'
].join('')
const west=[
 'vaasskht','vvasskcw','vvasshcr','vvvaskhp','vvssskcd','aaaaaooooo'
].join('')
const asian=[1,1,1,2,2,1,1,1, 1,2,3,2,2,1,1,1, 2,2,3,2,2,1,1,1, 1,1,2,2,1,1,1,1, 3,4,5,2,4,2,1,1]
const european=[3,5,6,3,4,1,1,1, 2,3,4,2,3,1,1,1, 2,3,4,3,4,1,1,1, 1,2,3,4,2,1,1,1, 2,3,2,3,4,1,1,1]
export const programs={
  theatre:['戏剧演出',13,115,150],library:['公共阅览',10,75,90],college:['公开课',10,105,110],
  guild:['手作工坊',14,85,50],station:['旅客服务',9,35,140],gallery:['常设展览',11,85,100],
  exchange:['行业交流',10,55,80],postal:['邮政服务',9,25,80],retail:['市集展销',11,60,120],
  ferry:['客运咨询',10,30,95],expo:['城市会展',13,90,150],concert:['音乐会',14,95,125],
  temple:['开放参观',11,55,125],meeting:['社区集会',13,85,120],spa:['温泉休憩',12,90,75]
}
const programsByTheme=[
  ['hall','theatre','library','college','guild'],['hall','theatre','station','gallery','exchange'],
  ['theatre','postal','retail','ferry','expo'],['hall','concert','library','college','temple'],
  ['hall','theatre','meeting','spa','station']
]
const towers=[7,8,10,12,14,8,10,12,15,18]
export const editions=names.flatMap((list,theme)=>list.map((name,i)=>{
  const serial=i+1,id=theme*60+serial,orient=theme===0||theme===4
  const group=i<40?Math.floor(i/8):i<50?5:i<55?6:7
  const variant=group<5?i%8:group===5?i-40:i%5
  const type=i<50?codes[(orient?east:west)[i]]:i<55?'monument':i===55&&theme!==2?'hall':'venue'
  const floors=i<40?(orient?asian:european)[i]:i<50?towers[i-40]:1
  const family=collections[theme][group]||(group===6?'观赏地标':'功能地标')
  return {id,theme,serial,group,variant,name,type,floors,family,use:group===7?programsByTheme[theme][variant]:type,code:['中','欧','复','哥','日'][theme]+String(serial).padStart(2,'0')}
}))
export function edition(id){
  return Number.isInteger(id)&&id>0&&id<=editions.length?editions[id-1]:null
}
export function scheme(e){
  return {type:e.type,edition:e.id,floors:e.floors,skin:0,style:0,label:e.name}
}

// Renovations retain the city's floor count. Only layouts with an explicit
// repeatable middle section can bridge a missing height. New lots always use
// the catalogue design. Refit variants share an ID and favourite with it.
const eastFits={
  4:[3],37:[3,5],41:[6],43:[9,11,13],47:[9,11],50:[13,14,16,17,19,20,21,22,23,24]
}
const westFits={
  28:[3],37:[5],42:[9],44:[11],45:[13],46:[9],48:[11,13,14],50:[16,17,19,20,21,22,23,24]
}
export const refits=editions.flatMap(e=>{
  const heights=(e.theme===0||e.theme===4?eastFits:westFits)[e.serial]||[]
  return heights.map(floors=>({...e,floors,adapted:true}))
})
const modelsByHeight=new Map(refits.map(e=>[e.id*32+e.floors,e]))
export function fitted(id,floors){
  const e=edition(id)
  if(!e)return null
  if(e.floors===floors)return e
  return Number.isInteger(floors)&&floors>0&&floors<=24?modelsByHeight.get(e.id*32+floors)||null:null
}
