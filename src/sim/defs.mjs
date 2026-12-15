// Game units: metres, elapsed civil minutes, yuan (rounded to fen), tonnes.
// The numbers are scenario tuning parameters, not municipal engineering estimates.
export const version = 1
export const step = 20
export const border = 1500
export const limit = 300000
export const waterLevel = -5
export const backgrounds = {
  public:{name:'政府新城',authority:'新城建设署',capital:72500000,cash:4600000,reserve:2400000,
    welcome:'安置家庭优先登记',goal:'一年内安置 60 人',description:'专项拨款充足，首年需要兑现安置承诺。'},
  company:{name:'企业城市',authority:'河湾开发公司',capital:56800000,cash:3700000,reserve:1500000,
    welcome:'企业优先安排签约家庭',goal:'半年内投产并外销 100 吨',description:'企业先投产业与运输，厂商招商更容易。'},
  settlers:{name:'移民聚落',authority:'居民筹备会',capital:39700000,cash:3100000,reserve:1100000,
    welcome:'亲友投靠和共同出资人优先',goal:'一年内供水稳定并交付 30 套房',description:'共同出资较少，居民重视住房与公共服务。'}
}
export const systems = {
  direct:{name:'市长直选制',head:'市长',text:'全市单独选举市长。市长可要求复议一次，议会以三分之二多数维持原案。'},
  council:{name:'议会制',head:'行政长官',text:'议会选出行政长官。预算须获议席过半支持，不信任案可重组执政联盟。'},
  manager:{name:'市经理制',head:'市经理',text:'议会聘任市经理。专业评估先行，新增举债或担保须获五分之三议席支持。'}
}
export const funding = {
  city:{name:'政府自建',share:1,text:'市府承担建设和维护，保留全部收益。'},
  private:{name:'公开招商',share:0,text:'投资人评估回报，自筹建设款。公共设施经营须另议。'},
  joint:{name:'公私合作',share:.4,text:'市府出资四成，按合同分担维护与收益。'}
}
export const sectors = {
  farm:{name:'农业',product:'农产',price:2480,inputs:{},output:18,wage:5800,skill:0},
  food:{name:'食品',product:'食品',price:7200,inputs:{farm:1.2},output:10,wage:6500,skill:1},
  steel:{name:'钢铁',product:'钢材',price:5600,inputs:{ore:1.45},output:22,wage:7800,skill:1},
  electronics:{name:'电子',product:'电子件',price:28900,inputs:{metal:.5,steel:.28},output:3,wage:9600,skill:2},
  machinery:{name:'机械',product:'机械',price:19100,inputs:{steel:1.15,electronics:.16},output:6,wage:8500,skill:1},
  auto:{name:'汽车',product:'整车',price:67300,inputs:{steel:.65,electronics:.39,machinery:.5},output:2,wage:11200,skill:2},
  retail:{name:'零售',product:'零售品',price:12200,inputs:{food:1},output:2,wage:5250,skill:0},
  services:{name:'商务',product:'服务',price:5800,inputs:{},output:9,wage:9400,skill:2}
}
export const goods = Object.fromEntries([...Object.entries(sectors).map(([key,value])=>[key,value.product]),['ore','矿石'],['metal','有色金属'],['material','建材']])
// [price, construction days, tonnes, daily upkeep, peak electricity, water per day]
// Site extents reflect the physical mesh with its apron. Front points toward local +Z.
function site(name,group,w,d,cost,days,tonnes,upkeep,kw,water,extra={}){
  return {name,group,w,d,cost,days,tonnes,upkeep,kw,water,...extra}
}
export const catalog = {
  road:site('街道','交通',12,12,18500,8,14,1.1,0,0,{linear:true,public:true,lanes:2,desc:'双向两车道，附人行道与地下管线。'}),
  avenue:site('主干道','交通',18,18,32900,14,25,1.8,0,0,{linear:true,public:true,lanes:4,desc:'双向四车道，增加运输容量，沿街退界较宽。'}),
  ferry:site('车客渡线','交通',12,12,3850000,32,780,660,0,0,{linear:true,public:true,lanes:1,desc:'两岸双泊位，水面至少 48 米。每艘 48 客座、8 个小车位，货车占两位。管线另行供应。'}),
  bridge:site('跨河桥','交通',14,14,124000,110,32,7,0,0,{linear:true,public:true,lanes:2,desc:'两端接街道，架拱桥和管线。规划、建设拨款、经营与收费分别审批。'}),
  rail:site('高架铁路','交通',16,16,44900,96,23,3.2,196,0,{linear:true,public:true,lanes:2,desc:'两端各设一站，沿直线连接现有街道，最短 120 米。客车 84 座，货列每次最多运 3 批、60 吨。须两端接电。'}),
  station:site('公交换乘站','交通',38,26,2700000,36,1030,580,44,9,{public:true,jobs:6,desc:'开通本片区公交，自动连接住宅、企业和码头。'}),
  depot:site('城际货站','交通',52,36,3600000,46,1720,420,62,11,{public:true,jobs:7,desc:'接入区域市场，每小时可装卸 30 吨货物，外地雇员在此进城。'}),
  water:site('净水站','市政',30,24,1950000,28,910,315,32,0,{public:true,jobs:3,supply:640,desc:'抽取地下水，净化后沿干管日供 640 吨，运行需要电力。'}),
  power:site('配电所','市政',28,24,2180000,26,725,390,0,0,{public:true,jobs:3,supply:2400,desc:'接入区域电网，沿道路管沟输送 2,400 千瓦电力。'}),
  hall:site('市政厅','市政',60,48,7860000,106,2940,920,78,18,{public:true,jobs:12,desc:'议事与市政服务。设立常任政府后可缩短行政办理时间。'}),
  care:site('托育园','民生',38,32,2870000,58,1240,390,36,13,{public:true,jobs:5,seats:40,desc:'承担幼儿日托，晚接产生延时费用，开放时间可调整。'}),
  school:site('社区学校','民生',56,44,5490000,92,2310,690,85,26,{public:true,jobs:10,seats:180,desc:'提供义务教育，师资、供水电和通学路径决定实际学位。'}),
  clinic:site('社区诊所','民生',34,28,3680000,68,1240,640,88,21,{public:true,jobs:8,seats:100,desc:'按医护人数与交通可达性分配门诊服务。'}),
  safety:site('社区警务站','民生',28,24,2100000,40,846,350,27,8,{public:true,jobs:5,seats:800,desc:'巡逻受预算、值班人员和道路通达性限制。'}),
  recycle:site('资源回收中心','市政',50,38,4190000,68,1860,560,129,19,{public:true,jobs:9,desc:'派出环卫车辆，满员时日处理 9.5 吨，回收部分物资。没有回收中心时由货站有限外运。'}),
  basin:site('调蓄泵站','市政',42,32,2980000,64,1460,447,58,0,{public:true,jobs:4,desc:'缓解同岸 245 米内低洼道路积水。单次设计调蓄 540 立方米，停电停泵，到岗和完好率影响实际能力。'}),
  park:site('街心花园','民生',32,28,640000,18,198,99,3,6,{public:true,jobs:1,desc:'吸收 88 米内的地表径流，绿化缓解周边空气污染与噪声。可增建下凹式雨水花园。'}),
  residence:site('出租公寓','居住',32,26,4830000,84,1932,231,26,8,{levels:[3,14,7],units:5,rent:1850,desc:'每层 5 套，按户签约。没有正式交付、水电和通路时不能入住。'}),
  villa:site('庭院住宅','居住',20,20,820000,39,310,31,6,1,{levels:[1,3,2],units:0,rent:3650,desc:'一户一院，自有家庭优先，可转租。'}),
  shop:site('沿街商铺','产业',24,20,1480000,44,530,96,36,3,{levels:[2,5,3],jobs:9,sector:'retail',desc:'面向居民零售食品，承担空置和库存风险。'}),
  office:site('写字楼','产业',32,30,9380000,126,4320,412,160,21,{levels:[8,24,12],jobs:64,sector:'services',desc:'招聘技术与管理人员，出售专业服务。'}),
  factory:site('制造工厂','产业',76,60,10600000,96,3760,646,660,115,{jobs:42,sector:'machinery',desc:'按原料、实际到岗、库存和订单自主排产。'}),
  monument:site('观赏型地标','建筑库',38,36,0,0,0,0,0,0,{desc:'免费摆放，保留实体占地，可随时移除。没有运营费用和岗位。'}),
  venue:site('功能型地标','建筑库',52,44,8260000,112,3220,790,92,22,{public:true,jobs:9,seats:150,desc:'沿街建设。需要水电、工作人员和运营预算。开放后，市民可按活动时间前往。'}),
  zone:site('招商地块','居住',34,32,0,1,0,0,0,0,{desc:'授予开发商用途和限高。开发商评估需求后决定是否进场。'})
}
export const designs = {
  residence:['临江阳台','花园退台','砖拱公寓'],
  office:['玻璃塔楼','钟楼商厦','空中庭园'],
  shop:['坡顶商铺','沿街骑楼','天窗市集'],
  villa:['庭院洋房','山墙小筑','屋顶花园']
}
export const groups = ['交通','市政','居住','产业','民生']
export const offices = {
  transport:{name:'交通局',responsibility:'道路养护、公交间隔和应急接驳'},
  treasury:{name:'财政局',responsibility:'编制预算、储备金与偿债方案'},
  housing:{name:'建设局',responsibility:'公租房、招商和项目协调'},
  welfare:{name:'社会服务局',responsibility:'托育、教育、医疗与巡逻'}
}
export const allOffices={
  ...offices,
  housing:{name:'住房管理局',responsibility:'住房供给、租赁与搬迁'},
  transport:{name:'交通运输局',responsibility:'道路养护、公共交通和跨岸连接'},
  welfare:{name:'民政与社会保障局',responsibility:'家庭照护、社会救助和跨部门兜底'},
  planning:{name:'城市规划局',responsibility:'用地、街区更新与公共空间'},
  education:{name:'教育局',responsibility:'学区、学位与人才培养'},
  health:{name:'卫生健康局',responsibility:'门诊、急救与医疗资源'},
  police:{name:'公安局',responsibility:'社区巡逻和治安处置'},
  fire:{name:'消防救援局',responsibility:'火灾响应与预防性维护'},
  environment:{name:'生态环境局',responsibility:'工业减排、绿化和防涝'},
  economy:{name:'商务与工业局',responsibility:'用工、投资与行业经营风险'},
  utilities:{name:'市政公用局',responsibility:'供水供电、清运与管网维护'}
}
export const ranks = ['逐项报批','日常授权','自主治理']
export const parties = [
  {name:'社区联盟',color:'#257260',idea:'住房与公共服务',axis:'family'},
  {name:'实业同盟',color:'#9c5823',idea:'投资、就业和物流',axis:'industry'},
  {name:'公民财政会',color:'#426990',idea:'低负债与预算平衡',axis:'fiscal'},
  {name:'河谷绿党',color:'#557831',idea:'清洁水岸与公共交通',axis:'green'}
]
export const statusNames = {
  plan:'待定出资',bid:'招商中',review:'待表决',terms:'待议合同',building:'施工中',open:'已交付',
  shelved:'已搁置',zone:'招商待开发',clearing:'征收中',removed:'已拆除',cancelled:'已撤销'
}
