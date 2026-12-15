# 细川 · 城市规划与治理

[下载首版 v1.0.0 的离线游戏](https://github.com/Richard-Peng402/Xichuan/releases/download/v1.0.0/Xichuan-v1.0.0.zip) · [游玩指南](docs/游玩指南.md) · [查看全部附件](https://github.com/Richard-Peng402/Xichuan/releases/tag/v1.0.0)

**第一次下载只需游戏包，约 52 MB。** 完整解压后，用桌面 Chrome 打开 `栖川/index.html`。如果已经克隆仓库，直接打开根目录的 `index.html`。可断网游玩，无需安装 Blender 或启动服务器。

「细川」是项目名。首版保留游戏内原名「栖川」、原目录名和存档格式。网页内置建模代码、光照数据与开局情景，按需生成城市。离线包展开后约 136 MB，游戏与仓库入口内容一致。

**编辑模型时**，按需下载 [27 份 Blender 工程](https://github.com/Richard-Peng402/Xichuan/releases/download/v1.0.0/Xichuan-v1.0.0-Blender.zip)或 [84 份 GLB 模型](https://github.com/Richard-Peng402/Xichuan/releases/download/v1.0.0/Xichuan-v1.0.0-GLB.zip)。附件内保留 `models/` 目录结构，解压到仓库根目录即可。下文的模型文件名均以仓库根目录为起点。运行完整模型测试前，请先解压相应附件。

**模型验收**　 从游戏入口打开的 19 个情景、300 款建筑和 30 万人压力测试城已完成 Blender 全量检查。[范围、数据和复测步骤](docs/全模型优化与验收.md)

**看医院和消防站。** 在「接手城市」选「青麓新政」，点左上方情景卡，展开「巡视应急设施」就能定位北门综合医院和北门消防站。[精修实机对照与 30 万人测试](docs/精修版开发与验收.md) · 可编辑 Blender 文件（`models/playable/应急设施.blend`）

**第一次玩，选「新建城市」。** 建议从江心洲原、政府新城、市长直选制开始。首次建城默认勾选「新手教学」，可以跳过。入城后按 **?** 打开「游玩指南」，点「重开教学」可再走一遍。每张地图的规划范围为 3 × 3 公里，点左上角城市名或按 **L** 找到「分区定位」，按 **Home** 返回已建城区。

**想直接接手一座城市，选「接手城市」。** 共有 19 个开局情景，下面 3 个适合上手。

| 新情景 | 第一个可以尝试的决定 |
| --- | --- |
| 青麓新政 | 先做应急演练，再看综合学园招生。把预算年度切到 2033 年，权衡部门运维与民生补助 |
| 双岸地铁 | 点「等到下一班发车」，查看西汀线的候车和客流。另存分支后试试停电检修，比较乘客如何改道 |
| 云桥立交 | 进入街景分辨上跨主路与桥下街道。选一条圆弧连接线检查通路，尝试安排检修 |

从左上角城市名进入「城市管理」，可在交通运行里调信号与停车，在公共服务里管学段与应急，在产业与就业里看信贷与楼市，在居民档案里追踪人生目标和休闲消费。在议会查看「舆论周报」，再打开相关议案核对部门会签与议员表态。

**继续旧城。** 先在原版「导出文件」，再在首版「载入存档」→「导入城市」。旧存档和原有情景可继续沿用原规则。建议先按 **⌘ S** 或 **Ctrl S** 另存分支，处理待终审事项后，点左上角城市名 →「启用全部新系统」。单份城市存档上限为 256 MiB，压缩文件展开后也须符合上限。

**先逛青麓五街。** 点主菜单「建筑库」→「试玩青麓五街」。这是一份有 415 名居民的独立开局，按街道展示五种建筑风格。点左上方的「青麓五街」去另一条街，或按 **J** 选建筑、预览整街美化。点单栋旧楼可以免费换外观，原住户、岗位、租金和工程账目都会保留。

- [游玩指南](docs/游玩指南.md)包含开局、交通、教育、应急、议事、预算、住房、就业、居民生活、整街美化与存档迁移。可用 3 种地形、3 种背景、3 种制度自由开局，或接手 19 个内置情景。
- [实物图鉴](previews/collections/图鉴/00-精选.webp)涵盖[中式](previews/collections/图鉴/01-中式.webp)、[欧式](previews/collections/图鉴/02-欧式.webp)、[复古](previews/collections/图鉴/03-复古.webp)、[哥特](previews/collections/图鉴/04-哥特.webp)、[日式](previews/collections/图鉴/05-日式.webp)。每种各 40 栋经典、10 栋当代、5 座观赏地标和 5 座功能地标。89 个旧楼层数变体仅用于换装。
- [治理版开发与验收](docs/治理版开发与验收.md)列出可玩的范围、实机画面、性能实测和复测方法。
- [建筑库开发与验证](docs/建筑库开发与验证.md)记录几何处理、分卷、构建和测试。[概念图](docs/建筑概念/生成说明.md)用于定风貌，建筑库图像由游戏中的实际三维模型渲染。

![青麓新政](previews/治理版/civic.png)

[新手教学](previews/治理版/teach-family.png) · [双岸地铁](previews/治理版/subway.png) · [云桥立交](previews/治理版/junction.png) · [青麓洲上街整街美化](previews/collections/实机/整街美化.png)

## 早期静态样板

以下为游戏开发前的独立场景，保留历史操作和模型说明。打开 [三维样板](gallery.html)，点左上角「开局地形」。选中地图后点「选作开局地形」，网页会在本地记住这个选择。点「返回街区」可继续看建模。

[调色前后对照](color.html) · [拖动比较两版建模](compare.html) · [Blender 议事厅渲染](previews/blender-hall.png) · [开发交接](docs/模拟与开发交接.md)

## 03 · 跨江通勤场景

打开[三维街区](gallery.html)，按 **7** 查看北岸的河湾轻工厂，按 **8** 到南岸住宅站。厂区用地 75 × 58 米，沿街分设员工通道和货车入口。进入装卸区后可看到三个编号泊位，货车停在 03 号。转到东侧可以看清锯齿屋面的采光窗。南岸八户住宅各自有通向人行道的庭院步道。新设的四座候车亭分列两岸，配有过街坡道和站台标识。

[工厂日景](previews/factory.png) · [工厂夕照](previews/factory-evening.png) · [住宅站](previews/residential.png) · [Blender 东侧视角](previews/blender-factory.png) · 工厂独立 GLB（`models/factory.glb`）

![河湾轻工厂](previews/factory.png)

这组模型用于核对通勤场景的空间关系。公交车和货车是静态参照，班次、运货、招聘与居民决策留待模拟阶段。此前的建模和调色对比页保留当时的同机位截图。

## 三张未开发地图

| 预设与预览 | 地貌 | 水域占比 | 缓地占比 | 最高点距水面 | 模型 |
| --- | --- | ---: | ---: | ---: | --- |
| [江心洲原](previews/delta.png) | 分汊河道、洲岛与河谷平地 | 20.2% | 41.7% | 82 米 | GLB（`models/delta.glb`） |
| [云岭峡湾](previews/fjord.png) | 陡峭山脊和狭窄的水岸台地 | 14.5% | 6.3% | 255 米 | GLB（`models/fjord.glb`） |
| [青岬海湾](previews/bay.png) | 半岛、沙滩和海湾岛链 | 42.5% | 9.6% | 129 米 | GLB（`models/bay.glb`） |

三个地貌均为程序生成的虚构地点，不含道路、建筑和人口。以中央 1 平方公里为统计范围，按 2 米间距采样。缓地指高出水面超过 2 米、坡度不超过 8% 的地面，其占比按整个采样区计算。实际可建设范围还取决于工程与规划条件。当前版本不提供自由编辑地形的工具。

![开局地图选择](previews/selection.png)

## 交互

- 浏览器需支持 WebGL 2。左键拖动旋转，右键拖动平移，滚轮缩放，双击聚焦。触屏支持单指旋转、双指平移和缩放。右下角定位按钮可以复位。
- 街区视角可用数字 1–8 选择[全景](previews/overview.png)、[议事厅](previews/hall.png)、[沿街商铺](previews/shops.png)、[跨江桥](previews/bridge.png)、[山河地形](previews/terrain.png)、[水岸亭](previews/pavilion.png)、[轻工厂](previews/factory.png)与[住宅站](previews/residential.png)。选图时则可看全景、俯视和反向远眺。
- 右上角可以切换日间与傍晚、控制图层、保存无界面 PNG 或查看帮助。H 隐藏与恢复界面，Esc 收起工具面板。
- 选择保存在当前浏览器中。浏览器禁止本地存储时仅在当次打开期间生效。移动 HTML 文件或换浏览器可能需要重新选择。

## 早期样板的可编辑资产

当前游戏使用[可玩版模型](models/playable/)与[五套建筑合集](https://github.com/Richard-Peng402/Xichuan/releases/download/v1.0.0/Xichuan-v1.0.0-Blender.zip)。下面的链接保留早期样板原稿，最新版的[全库重建与检查步骤](docs/全模型优化与验收.md)单独记录。

- 街区 Blender 工程（`models/riverside.blend`）含七个相机、灯光和按用途划分的集合。建筑逐栋摆放，共享相同的网格变体。编辑同一网格会同步影响它的全部实例。调整单栋时先将其网格设为单用户。
- 汀弦观景亭工程（`models/pavilion.blend`）保留木肋、屋面、格栅、结构和座椅等分件。另有独立 GLB（`models/pavilion.glb`）。同一模型也放在滨江街区南岸两处。
- 完整街区 GLB（`models/riverside.glb`）含 1 栋议事厅、7 栋办公楼、11 栋公寓、11 栋商铺、17 栋独栋住宅及 1 座轻工厂，两座亭子在公共空间图层。33 辆车作为静态比例参照，未制作人物模型。
- 可单独导入议事厅（`models/hall.glb`）、办公楼（`models/office.glb`）、公寓（`models/residence.glb`）、商铺（`models/shop.glb`）、住宅（`models/villa.glb`）和无车路桥（`models/roads.glb`）。通用单位为米，GLB 的 Y 轴向上，X 向东、Z 向南。地形水面 Y = −5 米。网页中叶簇、光照、倒影和表面细纹由浏览器实时绘制。GLB 保留基础颜色与几何，Blender 的 Cycles 场景另有独立材质与光照，两种渲染效果会有区别。

## 早期样板的复现与检查

网页由 Node.js 生成。已附带所有源文件和 Three.js r169、OrbitControls 及其 [MIT 许可](vendor/Three-LICENSE.txt)。无需安装 npm 包。当前项目使用 Blender 4.5.17 LTS。请在项目根目录执行。脚本会更新对应的生成文件，手工改动的 Blender 版本应另存。

```sh
BLENDER="$HOME/Applications/Blender.app/Contents/MacOS/Blender"
# 只有修改观景亭时才需这一步
"$BLENDER" --background --factory-startup --python-exit-code 1 --python tools/pavilion.py
node build.mjs
node src/export.mjs
node tests/scene.mjs
# 从整区 GLB 生成分层工程并渲染工厂。另加 --render-study 可同时渲染议事厅
"$BLENDER" --background --factory-startup --python-exit-code 1 --python tools/blender_scene.py -- --render-factory
```

早期样板检查覆盖 125 个建筑参数组合、地块高度、桥下河床、三图采样和导出结构。12 个 GLB 经 Khronos glTF Validator 验证，错误及警告均为零。

- [通道检查](tests/access.mjs)随 `node tests/scene.mjs` 运行，检查 19 段通道的障碍物，并沿中心线每隔约 10 厘米测一次地面。已核对入户步道、四个候车点、两处斑马线、厂区人行门和货车通道。货车检查按直进直出处理，转弯轨迹和车流冲突仍需动态测试。
- [浏览器检查](tests/preview.mjs)可用 `node tests/preview.mjs` 单独运行。仅这项检查需要 Playwright 及 Chromium。可用 `PLAYWRIGHT_MODULE` 指定已有 Playwright 模块目录，用 `CHROME_EXECUTABLE` 指定 Chrome 程序路径。脚本断网打开实际入口，复测镜头、图层、昼晚切换、截图和三张地图的选择与恢复。截图输出至独立临时目录，便于逐轮对照。
