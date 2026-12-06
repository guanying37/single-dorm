# 弹丸论破同人 · 3D 场景集

多个纯静态、可离线运行的 Three.js 场景，**在同一个页面里顶部切换**：

| 场景 | 预览地址 | 内容 |
| --- | --- | --- |
| **学生餐厅** | **https://guanying37.github.io/single-dorm/#dining** | 36 × 22 m 大厅，10 张餐桌 / 60 座，8 幅美食画、两座挂钟、可交互餐具柜 |
| **学生餐厅后厨** | **https://guanying37.github.io/single-dorm/#kitchen** | 12 × 22 m 商用厨房，中央岛台、烹饪线、三联水槽、冷库门、货梯、回餐厅门与两台老式 CRT |
| **后厨冷库储藏室** | **https://guanying37.github.io/single-dorm/#coldstore** | 2.7 × 5.6 m、15 ㎡ 步入式冷库：两侧 4 层重型不锈钢货架、1.26 m 单通道、蒸发器冷风机、防寒服、门边 CRT + 指针温湿度计、冷雾粒子 |
| **杂物间** | **https://guanying37.github.io/single-dorm/#storage** | 2.4 × 4.8 m、11.52 ㎡ 旧储物间：五层角钢货架、清洁/麻袋/绳索/衣物/可开盖工具箱、门上百叶单向窥视、监控红点、关灯变体 |
| **垃圾处理场** | **https://guanying37.github.io/single-dorm/#garbage** | 4.32 × 5.40 m（4 : 5）、23.33 ㎡ 垃圾房：两台 660 L 带轮工业桶（一盖半开）、监控死角里的四层锈货架、黑棕木门 + 泛黄撕边禁烟牌、墙根暗色液体、6 个黑垃圾袋 + 5 个纸箱、扫把/铁皮簸箕、故障灯管与铁丝网 |
| **阅览室** | **https://guanying37.github.io/single-dorm/#readingroom** | 6.25 × 10 m（5 : 8）、62.5 ㎡ 阅览室：六组深棕实木书架 / 1 188 本书、三张长桌 + 十把靠背椅 + 六盏绿玻璃罩阅读灯、三盏木锥罩吊灯、三扇木板封死的北窗 + 软垫长凳、落地地球仪（宽底盘/立柱/铜托碗）、人字梯、衣帽架、角落 CRT + 西北/门上方两台监控 |
| **生活区二层休息厅** | **https://guanying37.github.io/single-dorm/#lounge** | 31.7 × 10 m 长厅（19 : 6）：Ø5 m 圆桌 + 14 把高背椅、19 组灰沙发、水晶吊灯 ×5、黄光吊扇 + 监控 ×2、两扇宿管门与住宿区门户、刷卡检测机、Ø1.1 m 圆形挂钟 |
| **住宿区 2F** | **https://guanying37.github.io/single-dorm/#residence** | 56.4 × 30.4 m 宿舍层：10 男宿 + 8 女宿门、北 / 东 / 南 2.4 m 走廊、男女淋浴 / 厕所门、两扇水平推拉铁门、主门 + 2 扇 1.0 m 宿管门、电梯右手边 36 级加长楼梯井与黑屏；B10 / N 杂物间接入现有场景，其余门后预留 |
| **医务室** | **https://guanying37.github.io/single-dorm/#infirmary** | 5 × 8 m（5 : 8）白色诊疗室：五张可移动病床 + 五道淡蓝隔帘、2 m 药柜、单槽洗手池 + 无边框镜、手术台 + 无影灯 + 器械托盘、医疗废弃物桶、医生圆凳、墙角绿萝 |
| **地下游戏厅** | **https://guanying37.github.io/single-dorm/#arcade** | 19.2 × 10.6 m 地下街机厅：15 台街机、2 台赛车模拟器、跳舞机、3 台抓娃娃机、复古点唱机、旧皮沙发休息区、四路监控、悬挂 LED 矩阵、封死旧窗与可走碰撞；WASD / Shift / 鼠标 |
| **单人宿舍** | **https://guanying37.github.io/single-dorm/** | 黄色墙纸、封死的窗、可开启的衣橱与抽屉 |

> `/dining/`、`/kitchen/`、`/coldstore/`、`/storage/`、`/garbage/`、`/readingroom/`、`/lounge/`、`/residence/`、`/infirmary/`、`/arcade/` 会分别跳转到对应 hash。页面使用 ES Modules，必须通过 HTTP(S) 访问；直接双击 `index.html`（`file://`）不会加载 Three.js 模块。
>
> **渲染底层（场景池）**：十一个场景不再常驻显存——只保留当前画面并后台预热"下一站"，其余在黑屏切场期间按需构建、超出预算立即释放（默认 `?resident=2`，`?resident=1` 可强制单场景）。顶部标签切换与走门完全一致：黑屏显示目的地 → 位移 → 加载画面 → 淡入到该房间的**门口视角**。详见 [单页渲染与切换](single-dorm/README.md#场景池与切场渲染底层)。

![同一页面顶部切换多个场景](single-dorm/lounge/preview/hero-ui.jpg)

![学生餐厅](single-dorm/dining/preview/hero.jpg)

## 学生餐厅

供重要学生使用、装修良好但不奢华的餐厅。**无人物、无文字、无音频、无 CDN、无网络请求**；几何、程序化贴图与全部灯光在浏览器内生成。

- **场地**：36.0 × 22.0 m，净高 4.2 m，约 792 ㎡；暖白灰泥墙、900 mm 石材地砖与深色收边、浅跌级天花与横向梁。
- **家具**：12 张 2.4 × 1.25 m 橡木餐桌、96 把曲木椅、96 套五件餐具（盘、碗、筷、勺、叉）；奶油/鼠尾草方格桌布；每桌白瓷花瓶插 3~5 枝花（花瓣周向不重叠、花蕊可见、茎入瓶）；桌高保持 0.75 m。
- **陈设**：8 幅美食主题画像（立体浅浮雕，非位图绘制）；仅北墙一座复古挂钟（木框、白盘、罗马数字、钟摆、时间可调）；天鹅时钟已删除；东西两侧壁挂扬声器（装饰，不播放音频）。
- **门与预留空间**：正门双开但**已锁定，不能打开**，后续再改为交互切到住宿区 2F（已挂 `sceneId: 'residence'`）；正门后 2.7 m 走廊预留段仍在（地毯 + 端墙边柜 + 壁灯，不放第二道门）；**后厨门会黑屏切场到后厨**；**卫生间门已删除，西墙为完整实墙**。
- **交互**：餐具柜左右门与三层抽屉；全部带动态碰撞体，不穿模。餐桌碰撞拆成「桌面 + 8 把椅子」独立体，四个无椅角可走近。
- **设备**：10 组 4000K 线性 LED、3 台嵌入式空调、6 台半球监控。
- **性能**：约 52–63 draw calls（随柜门/抽屉开合变化）、44.4 万三角面、13 张程序化贴图/场景；单张静态烘焙阴影；无后处理；自适应分辨率；**测试机 1920×1080 硬件渲染实测约 59–60 FPS**。

### 操作

| 输入 | 行为 |
| --- | --- |
| `W A S D` | 平移（眼高固定 1.80 m） |
| `Shift` | 加速（5.2 → 11.0 m/s，与后厨移动速度一致） |
| 鼠标拖动 / 全屏鼠标 | 环顾；全屏进入指针锁定并隐藏光标 |
| 右键 | 固定 / 解锁视线 |
| 中键 | 平滑回正 |
| `E` | 与门、柜门、抽屉互动 |
| `F11` / 右上按钮 | 全屏 |

非全屏时左上角实时显示 FPS；全屏时隐藏装饰性 HUD，只保留准星、交互提示与 Toast。

### 预览

| | |
|---|---|
| ![餐厅全景](single-dorm/dining/preview/hero.jpg) | ![餐桌与餐具](single-dorm/dining/preview/tables.jpg) |
| ![打开的餐具柜](single-dorm/dining/preview/sideboard.jpg) | ![东墙上的后厨门](single-dorm/dining/preview/doors.jpg) |

更多：[学生餐厅说明](single-dorm/dining/README.md) · [建模任务书](single-dorm/dining/BRIEF.md)

## 学生餐厅后厨

学生餐厅的服务后台：**12.0 × 22.0 m，净高 3.25 m，264 ㎡**，恰为前厅 792 ㎡ 的 **1/3**；22 m 进深与餐厅一致。冷白 LED 平板灯、白色满铺墙砖、600 铝扣板、镀锌排烟风管和不锈钢设备；**无人物、无文字、无自绘二维画作、无音频、无 CDN、无网络请求**。

- **门与切场**：后厨东墙有与餐厅同款的**橡木/磨砂玻璃/黄铜把手**回餐厅门（铰链镜像，z=-7）；餐厅侧后厨门在**东墙 z=6.3、靠正门一端**（甜点画与东南角盆栽之间）。点击任一侧黑屏显示目的地，切场落点在各自门内并回正视角。
- **动线**：回餐厅门/出餐口 → 中央岛台 → 烹饪区 → 西侧挂杆/货梯 → 冷库 → 南侧清洗/售饭台；设备前操作位 ≥1.2 m。
- **设备**：3 × 1 m 双层岛台；双头猛火灶（锅具已移除，保留空锅圈）+ 鼓风机、三门蒸箱、双门烤箱、大型排烟罩/风管；三联水槽 + 高压花洒 + 垃圾处理器；保温售饭台 + 打菜勺；1.3 m 冷库门（防凝露加热丝，现在可点击进入冷库储藏室）；1.7 m 货梯门；2.4 m 出餐口双开防撞门 + 传菜台 + 暖光交接廊。
- **天花/安防**：15 盏 LED 防爆平板灯、9 个喷淋、3 个烟感、4 台带黑线缆的半球监控。
- **监控母题**：吸顶老式 CRT（凸弧屏、淡绿荧光、扫描线、吊杆 + 录像机，与清洗区半球监控同处）与备餐台旁落地分屏 CRT；无文字、无人物。
- **交互/控制**：WASD、Shift、鼠标、右键固定、中键回正；眼高 1.80 m、俯仰 ±83°、零侧滚；**走路 5.2 m/s、跑步 11.0 m/s**；19 个碰撞体，11 m/s 跑动仍不穿模；轻微步伐起伏。
- **性能**：23–44 draw calls、3.2–3.7 万三角面、13 张程序化贴图；单张 2048² 静态阴影、无后处理。

<table>
  <tr>
    <td><img src="single-dorm/kitchen/preview/island.jpg" width="400" alt="中央岛台" /></td>
    <td><img src="single-dorm/kitchen/preview/cooking.jpg" width="400" alt="烹饪区" /></td>
  </tr>
  <tr>
    <td><img src="single-dorm/kitchen/preview/return-door.jpg" width="400" alt="回学生餐厅的橡木门" /></td>
    <td><img src="single-dorm/kitchen/preview/transition.jpg" width="400" alt="黑屏切场" /></td>
  </tr>
</table>

更多：[后厨说明](single-dorm/kitchen/README.md) · [场景简报](single-dorm/kitchen/BRIEF.md) · [验收记录](single-dorm/kitchen/VALIDATION.md)

## 后厨冷库储藏室

与后厨北墙冷库门相通的步入式冷库：**2.7 × 5.6 m、15.12 ㎡、净高 2.45 m**，进深与单人宿舍一致，只收窄、压低，形成一条单通道。不锈钢银灰 + 保温板本白，工业仓储感，密封 + 保温；**无人物、无文字、无自绘二维画作、无音频、无 CDN、无网络请求**。

![冷库储藏室](single-dorm/coldstore/preview/hero.jpg)

- **空间**：两侧 0.72 m 深 4 层重型不锈钢防滑货架（含立柱、加强筋、前挡边），中间 **1.26 m 通道**；动线只有「门 → 通道 → 尽头挂衣区」。
- **门与传送**：南墙 1.3 × 2.2 m 厚重不锈钢保温门——防凝露加热丝、加粗防滑把手、**内侧红色应急拉杆 + 绿色荧光底条**、压力平衡阀、底部与门口结霜。后厨冷库门 → 冷库（落点门内），冷库重门 → 后厨（落点门外），黑屏切场与「餐厅 ↔ 后厨」同一套逻辑；**后厨原模型不改动，只新增不可见拾取体**。
- **陈设**：老式灰白 CRT（弧面荧光、扫描线、库内/门外双画面 + 两枚无刻度指针表）与黄铜指针式温湿度计；北墙角悬挂蒸发器冷风机（双风扇 + 金属网罩 + 深色盘管腔 + 冷凝水管），挂杆上两件加厚防寒服与两副防寒手套；30 个不锈钢食物盆（含冷冻覆霜）、27 个透明食品盒、39 个无标识纸箱，标签只有抽象色块。
- **天花与地面**：加厚聚氨酯保温板吊顶、2 盏防潮防爆 LED 冷库灯（透明防尘罩 + 冷凝水霜）、温度传感器、1 台带除雾加热圈的监控摄像；铝制防滑花纹地台 + 四周排水沟 + 不锈钢格栅 + 地漏。
- **冷气**：370 个点精灵两层冷雾（蒸发器出风口 + 通道悬浮），缓慢下沉漂移、循环，无音效。
- **操作**：WASD 移动（眼高恒定 1.80 m）、Shift 加速（1.9 → 3.9 m/s）、鼠标环顾（俯仰 ±83°、零侧倾）、右键固定、中键回正、E 进出冷库；移动仅有 ±1.1 cm 轻微步伐起伏。
- **碰撞**：9 个碰撞体（4 墙 + 2 货架 + 挂衣区 + CRT 搁板 + 门框/门叶），0.06 m 子步进；货架前沿停在 `x=±0.31`、门前停在 `z=2.39`，跑动不穿模。
- **性能**：静态合批 **40 批 / 48,670 三角面**，渲染 **43–70 draw calls**，16 张 ≤512² 程序化贴图，一张 1024² 静态阴影；1600×900 实测 59–60 FPS。

<table>
  <tr>
    <td><img src="single-dorm/coldstore/preview/door.jpg" width="400" alt="冷库门、CRT 与指针温湿度计" /></td>
    <td><img src="single-dorm/coldstore/preview/evaporator.jpg" width="400" alt="蒸发器冷风机与防寒服" /></td>
  </tr>
  <tr>
    <td><img src="single-dorm/coldstore/preview/shelf-west.jpg" width="400" alt="重型不锈钢货架与食物盆" /></td>
    <td><img src="single-dorm/coldstore/preview/floor.jpg" width="400" alt="铝制防滑地台与四周排水沟" /></td>
  </tr>
</table>

更多：[冷库说明](single-dorm/coldstore/README.md) · [场景简报](single-dorm/coldstore/BRIEF.md) · [场景规格](single-dorm/coldstore/scene-spec.yaml) · [资产清单](single-dorm/coldstore/asset-list.md) · [验收记录](single-dorm/coldstore/VALIDATION.md)

## 杂物间

生活区 1F 的旧杂物间：**2.4 × 4.8 m、11.52 ㎡，比例严格 1 : 2**，净高 2.7 m；毛坯混凝土墙地顶、一盏昏黄裸灯、整面墙的五层角钢货架，以及门上一块 **0.5 × 0.44 m 的百叶通风口**——站在屋里能看见外面的走廊，外面看不见里面。监控在东北角俯视整条通道。

![杂物间](single-dorm/storage/preview/hero.jpg)

- **空间与动线**：西墙五层货架 0.56 m 深 × 3.70 m 长 × 2.02 m 高（4 跨、10 根立柱）；货架前 1.84 m 主通道，东侧箱堆/麻袋处最窄约 1.2 m；门口可走到门前，转身即见百叶与门缝光。
- **门与单向百叶**：0.9 × 2.06 m 旧漆钢门、踢脚板、合页、执手锁；8 片下斜叶片是真实开洞的几何。水平探针实测：**室内 16/21 条看穿，走廊 0/21 条看入**。
- **陈设**：扫把、拖把、带压水器拖把桶、水桶、簸箕、刮水器、喷壶、清洁剂桶；麻袋 ×5、绳圈 ×3、纸箱 ×6、油漆罐 ×5、螺丝罐 ×3、旧报纸；深绿旧外套、米色工作服、红围巾与折叠衣物；可开盖修理工具箱（托盘随盖抬升，露出 8 件工具）。
- **门外**：2.8 × 1.7 m 走廊切片——奶油墙 + 墨绿墙裙、塑胶地面、顶灯、笼式壁灯、红色灭火器箱、空白告示板、黄色防滑牌；**不可进入**，只从百叶与门缝看见。
- **交互**：门锁定（预留 `residence`）；工具箱开/合盖；顶灯开关（关灯后仍保留百叶/走廊光与监控红点）。
- **性能**：静态合批 50 批 / 30,724 三角面；hero 视角 **74 draw calls / 32,212 三角面 / 27 个纹理对象**；19 张程序化贴图；**1600 × 900 · GTX 1060 · 稳定 60 FPS**；10 个碰撞体、0.30 m 玩家半径、0.06 m 子步进，冲刺测试 0 穿透。

<table>
  <tr>
    <td><img src="single-dorm/storage/preview/shelf.jpg" width="400" alt="五层货架" /></td>
    <td><img src="single-dorm/storage/preview/tools.jpg" width="400" alt="开盖的修理工具箱" /></td>
  </tr>
  <tr>
    <td><img src="single-dorm/storage/preview/cleaning.jpg" width="400" alt="拖把桶、扫把、拖把与门" /></td>
    <td><img src="single-dorm/storage/preview/vent.jpg" width="400" alt="从百叶看走廊" /></td>
  </tr>
</table>

更多：[杂物间说明](single-dorm/storage/README.md) · [场景简报](single-dorm/storage/BRIEF.md) · [场景规格](single-dorm/storage/scene-spec.yaml) · [资产清单](single-dorm/storage/asset-list.md) · [验收记录](single-dorm/storage/VALIDATION.md)

## 垃圾处理场

生活区 1F 的垃圾处理场：**4.32 × 5.40 m、净高 2.90 m、23.33 ㎡，比例严格 4 : 5**，落在设计图集 A 区“垃圾场”的 5.4 × 5.4 m 结构开间内。脏白涂料墙与水泥地、两盏偏暗白炽灯、一根接触不良的冷白灯管和一根损坏灯管；两台 660 L 级带轮工业垃圾桶沿东墙排开（深绿桶盖半开、近黑桶盖可开合），货架与监控显示屏同处西北角，而货架正好落在镜头死角。**无人物、无文字/字体贴图、无自绘二维画作、无音频、无 CDN、无网络请求**。

![垃圾处理场](single-dorm/garbage/preview/hero.jpg)

- **空间**：4.32 × 5.40 m，净高 2.90 m；0.24 m 墙厚；主通道约 2.3 m；门在正南，门外是尚未接入的住宿区 2F（`sceneId: residence`，锁定）。
- **两台桶**：深绿 + 近黑 660 L 级四轮工业桶，桶身 1.14 × 0.88 × 1.02 m，四只万向脚轮；桶体是通向下方焚烧炉的投放口，**无内桶/垃圾袋**，底部以 0.56 m 高螺栓钢封盖 + 提环 + 热缝密封；深绿桶盖半开，近黑桶盖可开合（-1.65 rad，向墙倾靠）；黄色三角警示贴、锈铭牌、U 形拉手。
- **监控死角**：西北角枪机 + CRT 四分屏 + 小监视屏 + 录像机；CRT 抬到货架上方 2.24 m，避开货架前梁遮挡；镜头轴—货架夹角 **52.6°**，半角 34°，货架在死角内。
- **陈设**：四层生锈角钢货架（油漆罐、玻璃罐、喷壶、旧瓶、开盖纸箱、手电钻、锤子、扳手、锯片、螺丝刀、折叠防水布、绳圈、倒扣铁桶、抹布、拖把头）；黑棕六凹板木门 + 黄铜五金；0.42 × 0.50 m 泛黄撕边“禁止吸烟”图形牌；墙根 1.45 × 1.02 m 暗色液体；6 个黑色大号垃圾袋 + 5 个废纸箱；木柄扫把与凹痕铁皮簸箕斜靠东墙。
- **天花/安防**：绿搪瓷罩白炽吊灯 + 门边笼式裸灯；故障灯管三频闪烁；3 片锈铁丝网、6 处蛛网、锈水管 + 红色阀门、明装线管、喷淋；门缝冷光带。
- **交互**：门锁定（预留 `residence`）；顶灯开关（关灯后仍有故障灯管、监控绿光、门缝冷光与红点）；近黑桶盖开合。
- **性能**：静态合批 49 批 / 31,872 三角面；hero 视角 **73 draw calls / 34,516 三角面**，全场景最高 88 calls / 37,664 tris；21 个纹理对象；**1600 × 900 · GTX 1060 · 空载 60 FPS**（同机并行构建其他场景时 50–56 FPS）；11 个碰撞体、0.30 m 玩家半径、0.06 m 子步进，巡场 + 四次冲撞 0 穿透。

<table>
  <tr>
    <td><img src="single-dorm/garbage/preview/bins.jpg" width="400" alt="两台带轮工业垃圾桶" /></td>
    <td><img src="single-dorm/garbage/preview/rack.jpg" width="400" alt="监控死角里的四层锈货架" /></td>
  </tr>
  <tr>
    <td><img src="single-dorm/garbage/preview/door.jpg" width="400" alt="黑棕木门、禁烟牌与扫把簸箕" /></td>
    <td><img src="single-dorm/garbage/preview/bags.jpg" width="400" alt="黑色垃圾袋与废纸箱" /></td>
  </tr>
</table>

更多：[垃圾处理场说明](single-dorm/garbage/README.md) · [场景简报](single-dorm/garbage/BRIEF.md) · [场景规格](single-dorm/garbage/scene-spec.yaml) · [资产清单](single-dorm/garbage/asset-list.md) · [验收记录](single-dorm/garbage/VALIDATION.md)

## 阅览室

生活区 1F 北侧 F 位的阅览室：**6.25 × 10.00 m，比例严格 5 : 8，62.5 ㎡，净高 3.30 m**。棕色木板天花与同色木地板、红砖墙、六组深棕实木书架（约 1 188 本书）、三张长条阅读桌与十把木靠背椅、六盏绿玻璃罩阅读灯、三盏木质锥罩工业吊灯；北墙三扇窗**已用木板完全封死**（每扇 6 块生木板 + 竖压条 + 斜撑 + 黑铁钉 + 近黑深腔，参考单人宿舍封窗），室内没有窗光；窗下软垫长凳、东北角落地地球仪（宽底盘 + 车木立柱 + 铜托碗，已修复悬空）、门后衣帽架、收在书架缺口里的木制人字梯，以及东南角 CRT 监控显示屏 + **西北吊顶角与门上方新增的两台监控摄像**。**无人物、无文字、无自绘二维画作、无音频、无 CDN、无网络请求**。

![阅览室](single-dorm/readingroom/preview/hero.jpg)

- **空间**：东西两侧各 5 跨书架（0.34 m 深 × 2.36 m 高），中央三张 2.4 / 2.4 / 1.8 m 长桌；东西走道净宽约 1.71 m，人字梯处最窄约 1.15 m。北墙三扇 1.42 × 1.62 m 窗洞全部用生木板钉死（6 板/扇 + 竖压条 + 斜撑 + 黑铁钉 + 近黑深腔，没有玻璃/没有窗外景色/没有亮缝）；南墙 1.0 × 2.2 m 实木门（锁定，预留 `residence`）。
- **陈设**：约 1 188 本书（9 色书脊布、书口纸页、烫金条、平叠与倾斜书、黄铜书立）；三张长桌上的绿罩阅读灯、摊开的书、书摞、纸与铅笔；窗下 2.45 m 软垫长凳 + 三只抱枕；Ø0.58 m 落地地球仪（顶点色大陆/极地/经纬线 + 黄铜子午圈 + 宽底盘/车木立柱/铜托碗，缓慢自转）；可开合人字梯；衣帽架；5 幅 3D 浅浮雕（3 复古地图 + 2 风景）。
- **监控**：东南角 CRT（凸弧屏、扫描带、云台、红色录像灯）+ 西北吊顶角枪机 + 门上方枪机；三处红色录像灯同步呼吸。
- **交互**：吊灯开关、六盏阅读灯总开关、人字梯开合；门锁定提示。关灯后保留桌灯、书架补光、监控与红灯，不出现死黑。
- **灯光**：唯一投影主光垂直向下（2048² 静态阴影）；北窗封死后**没有窗光/没有日光方向光**，11 盏点光（3 吊灯 + 3 桌灯 + 4 书架补光 + 1 门口补光）全部不投影；无 Bloom / SSAO；曝光 1.16。
- **性能**：静态 52 批 / 120,626 三角面；hero **80 draw calls / 140,180 三角面**；1600 × 900 · GTX 1060 · 干净环境 **60 FPS**（共享 GPU 并行截图时会掉到 30–50，同环境杂物间对照也 33–47）；28 个碰撞体、0.30 m 半径、0 穿透。

<table>
  <tr>
    <td><img src="single-dorm/readingroom/preview/tables.jpg" width="400" alt="阅读桌、绿罩灯与椅子" /></td>
    <td><img src="single-dorm/readingroom/preview/window.jpg" width="400" alt="木板完全封死的北窗与窗下长凳" /></td>
  </tr>
  <tr>
    <td><img src="single-dorm/readingroom/preview/shelf-west.jpg" width="400" alt="深棕实木书架与书" /></td>
    <td><img src="single-dorm/readingroom/preview/ladder-open.jpg" width="400" alt="打开的木制人字梯" /></td>
  </tr>
  <tr>
    <td><img src="single-dorm/readingroom/preview/monitor.jpg" width="400" alt="角落 CRT 监控与风景浮雕" /></td>
    <td><img src="single-dorm/readingroom/preview/camera.jpg" width="400" alt="门上方新增监控摄像与红色录像灯" /></td>
  </tr>
  <tr>
    <td><img src="single-dorm/readingroom/preview/globe.jpg" width="400" alt="落地地球仪、宽底盘与铜托碗" /></td>
    <td><img src="single-dorm/readingroom/preview/door.jpg" width="400" alt="门、开关、地图框与衣帽架" /></td>
  </tr>
</table>

更多：[阅览室说明](single-dorm/readingroom/README.md) · [场景简报](single-dorm/readingroom/BRIEF.md) · [场景规格](single-dorm/readingroom/scene-spec.yaml) · [资产清单](single-dorm/readingroom/asset-list.md) · [验收记录](single-dorm/readingroom/VALIDATION.md)

## 生活区二层休息厅

生活区二层的公共休息厅：**31.7 × 10.0 m，净高 3.6 m，317 ㎡，长轴 : 短轴 = 19 : 6**。白色灰泥墙 + 1 m 橡木墙裙、紫红满铺地毯与暖黄条纹、五盏水晶吊灯与两台老式黄光吊扇；中央 Ø5 m 圆桌上摆着国际象棋、跳棋、围棋、纸牌与木雕，四周 14 把高背沙发椅；19 组灰沙发与 14 个木雕条案沿墙展开。

![休息厅](single-dorm/lounge/preview/hero.jpg)

- **两扇宿管门 + 住宿区门户**：西墙原 2.8 × 2.6 m 双开大门与门外 2.6 m 楼梯厅已删除（与住宿区 2F 走廊的「休息室」门重复），西墙封实；南北长墙各一扇 1.0 × 2.2 m 宿管门（**x=-4.4，南北对称**），门边是刷卡检测机，**临时解锁**；原 x=-12.55 的两处门口此前已补墙并放条案。进入休息室统一走住宿区 2F 走廊的休息室门。
- **天花**：5 盏水晶吊灯（6.34 m 间距，白光）、2 台黄光吊扇（每台同座 1 台半球监控）、4 台嵌入式中央空调、2 台端部监控；3.74 m 通长灯槽 + 4 道横梁。
- **墙面**：东墙 Ø1.1 m 圆形挂钟，钟面 12 等分、时间可调；西墙木雕日轮；南北长墙各 5 幅木雕挂板。
- **交互**：南北宿管门 / 检测机临时解锁，E 返回住宿区对应宿管门前；挂钟 API 可调时间。
- **性能**：1600 × 900 硬件渲染 **59–60 FPS，25–79 draw calls，16.0–23.2 万三角面**；38 个静态合批，一张 2048² 静态阴影，无后处理。

<table>
  <tr>
    <td><img src="single-dorm/lounge/preview/table.jpg" width="400" alt="Ø5 m 圆桌与高背椅" /></td>
    <td><img src="single-dorm/lounge/preview/west-wall.jpg" width="400" alt="封实的西墙与横向木雕" /></td>
  </tr>
  <tr>
    <td><img src="single-dorm/lounge/preview/ceiling.jpg" width="400" alt="水晶吊灯、黄光吊扇与监控" /></td>
    <td><img src="single-dorm/lounge/preview/clock.jpg" width="400" alt="12 等分圆形挂钟" /></td>
  </tr>
</table>

更多：[休息厅说明](single-dorm/lounge/README.md) · [场景简报](single-dorm/lounge/BRIEF.md) · [场景规格](single-dorm/lounge/scene-spec.yaml) · [资产清单](single-dorm/lounge/asset-list.md) · [验收记录](single-dorm/lounge/VALIDATION.md)

## 住宿区 2F

按 A-02「住宿区 2F」修正版落成的宿舍层：**56.4 × 30.4 m，净高 3.2 m**。北侧 10 间男生宿舍、南侧 8 间女生宿舍，北 / 东 / 南三面 2.4 m 走廊；西侧男生淋浴 / 男厕所两扇门都开向北走廊，女生淋浴 / 女厕所两扇门都开向南走廊。东侧核心筒有 **两扇双扇水平推拉铁门**：北走廊 x = 49.5 分隔男生区与 N 杂物间，南走廊 x = 39.66 位于女生区最靠近楼梯间的位置；两扇门都由学生平板开启，整扇门都是命中体，门扇滑入两侧暗盒，打开后没有空气墙。电梯 **右手边（南侧）** 是重建的加长楼梯井：x 51.9–64.0，上下各 36 级，分别贴北 / 南墙，上行到 +5.4 m、下行到 −5.4 m，井道 −7.0～+7.0 m；井顶 / 井底 / 远端东墙全黑，另一侧墙壁不可见；楼梯前段小盖板（大理石 + 黄铜收边）。梯口黑屏可交互切入礼堂 / 1F，其中 1F 进入现有学生餐厅。休息室有 **1 扇走廊侧主门 + 2 扇宿管门**：东走廊西墙 x = 49.44、z = 15.5 的主门保持 2.8 × 2.6 m（休息室内部西墙不再单独建主门，避免重复）；男生区 / 女生区 x = 28 换成与休息室内部同尺寸 / 同款 / 反向的 1.0 × 2.2 m 宿管门，同刷卡板、临时解锁，分别进入休息室男生 / 女生宿管门前，**从哪个门进就从哪个门出**。**B10 宿舍与 N 杂物间直接接入现有建模库中的单人宿舍 / 杂物间场景**；其余宿舍、湿区、电梯井只留门。删除洗衣房、东南女生储物、右侧屋面平台。

![住宿区 2F](single-dorm/residence/preview/final/hero.png)

- **门**：18 扇宿舍门（B10 进入现有单人宿舍场景）+ 4 扇湿区门 + N 杂物间门（进入现有杂物间场景）+ 电梯双扇门 + 3 个休息室入口 + 2 扇全宽铁门 + 楼梯黑屏；共 **30 个可交互对象**。
- **学生平板**：全局默认已解锁，顶栏显示「平板 · 已解锁」；两扇铁门按 E 开 / 关，锁定时提示「需刷学生平板」。状态持久化在 `localStorage`，可用 `__PREVIEW__.tablet.lock()/unlock()` 或 `?tablet=0/1` 调试。
- **楼梯 / 电梯 / 储物**：楼梯间是电梯右手边的 36 级加长双跑，铁扶手、井顶 / 井底 / 远端全黑，楼梯前段小盖板；电梯只有门与呼叫面板；N 杂物间进入现有杂物间场景。
- **性能**：独立页 51 draw calls / 17,958 三角面 / 31 静态合批；**干净环境 1600×900 独立页 60–61 FPS**（早期 42–55 FPS 是显卡被遗留调试窗口占满时测的，见 `single-dorm/README.md` 的「帧率排障」）；19 盏点光 + 1 盏 2048² 垂直主光，无后处理。

<table>
  <tr>
    <td><img src="single-dorm/residence/preview/final/b10-model.png" width="400" alt="B10 接入的现有单人宿舍" /></td>
    <td><img src="single-dorm/residence/preview/final/storage-model.png" width="400" alt="N 杂物间接入的现有杂物间" /></td>
  </tr>
  <tr>
    <td><img src="single-dorm/residence/preview/final/gate-boys.png" width="400" alt="男生区全宽铁门" /></td>
    <td><img src="single-dorm/residence/preview/final/main-lounge.png" width="400" alt="休息室主门" /></td>
  </tr>
</table>

更多：[住宿区说明](single-dorm/residence/README.md) · [场景简报](single-dorm/residence/BRIEF.md) · [场景规格](single-dorm/residence/scene-spec.yaml) · [资产清单](single-dorm/residence/asset-list.md) · [验收记录](single-dorm/residence/VALIDATION.md)

## 医务室

生活区 1F 的白色诊疗室：**5.0 × 8.0 m，40.0 ㎡，比例严格 5 : 8，净高 3.0 m**。白色墙/地/顶、极简双层石膏线；五张可移动病床沿西墙排开，五道淡蓝隔帘；东墙是 2.0 × 1.5 m 药柜、单槽洗手池 + 钢柜 + 无边框镜 + 感应皂液器；中央手术台上方吊着无影灯，旁边是不锈钢器械托盘架；黄红医疗废弃物桶、医生圆凳与墙角绿萝补齐日常感。**无人物、无文字、无自绘二维画作、无音频、无 CDN、无网络请求**。

![医务室](single-dorm/infirmary/preview/hero.jpg)

- **空间与病床**：五张 1.95 × 0.92 m 病床，床头靠西墙，床心 z=-3.15 / -1.60 / -0.05 / +1.50 / +3.05；白色被铺、浅蓝折叠毯、两侧护栏、四只带刹脚轮；五道双片隔帘可开合，打开时收拢到床尾过道。
- **药柜**：2.0 m 高 × 1.5 m 宽：上层三层玻璃搁板 + 横拉双片玻璃门（西片可滑 0.735 m），放 21 个白瓶 + 3 个玻璃罐；下层三层可拉浅橡木抽屉（行程 0.30 m），放 12 件长方体包装。
- **洗手池**：0.56 × 0.88 m 不锈钢台面、单个 0.42 × 0.34 × 0.18 m 凹槽、鹅颈龙头、洗手液、钢制底柜；无边框 0.78 × 0.70 m 方镜（一次性 cube map 反射）；镜上方感应皂液器。
- **手术区**：1.85 × 0.64 m 手术台，三段软垫 + 护栏 + 五爪底座 + 脚轮；天花无影灯（双关节臂、Ø0.8 m 灯盘、6 透镜、淡金光晕）；不锈钢器械托盘架 + 12 件器械。
- **其他**：1 m 高浅蓝防撞扶手、五块医用气体面板、黄身红盖医疗废弃物桶、深青绿医生圆凳、西南角绿萝、北墙高处空调 + 监控 + 显示屏组合、6 盏 5000–6000K LED 平板灯、四周边框极简石膏线；白色木门 0.95 × 2.18 m（锁定，预留 residence）。
- **交互**：隔帘开合 ×5、玻璃柜门横拉、三层药柜抽屉、医疗废弃物桶开盖；门锁定提示。
- **性能**：静态 36 批 / 106,342 三角面；hero 70 draw calls / 11.6 万三角面；单场景 1600 × 900 headless 60 FPS；22 个碰撞体、0.30 m 半径、0 穿透。

<table>
  <tr>
    <td><img src="single-dorm/infirmary/preview/beds.jpg" width="400" alt="五张病床与淡蓝隔帘" /></td>
    <td><img src="single-dorm/infirmary/preview/cabinet-open.jpg" width="400" alt="药柜横拉玻璃门与抽屉" /></td>
  </tr>
  <tr>
    <td><img src="single-dorm/infirmary/preview/op.jpg" width="400" alt="手术台、无影灯与器械托盘" /></td>
    <td><img src="single-dorm/infirmary/preview/sink.jpg" width="400" alt="洗手池、无边框镜与感应皂液器" /></td>
  </tr>
</table>

更多：[医务室说明](single-dorm/infirmary/README.md) · [场景简报](single-dorm/infirmary/BRIEF.md) · [场景规格](single-dorm/infirmary/scene-spec.yaml) · [资产清单](single-dorm/infirmary/asset-list.md) · [验收记录](single-dorm/infirmary/VALIDATION.md)

## 地下游戏厅

19.2 × 10.6 × 3.9 m（约 203.5 ㎡）的地下街机厅，第 11 个同页场景。无人物、无文字、无音频、无 CDN；所有几何、贴图、街机/CRT 画面均由浏览器生成。

![地下游戏厅](single-dorm/arcade/preview/hall.jpg)

- **空间**：粗糙水泥墙 + 局部红砖、破损金属网、两扇木板/钢条封死的旧窗；黑色反光瓷砖，砖缝暗紫荧光；北墙完整，仅保留南墙正门。
- **游戏设备**：15 台带街机凳和加大摇杆的街机柜（北 / 西 / 岛式三排）、2 台无横穿杆件的赛车模拟器、1 台前侧单出入口跳舞机、3 台磨砂玻璃抓娃娃机、1 台带可辨唱片/唱臂的复古点唱机。
- **休息与收银**：2 张干净的新皮沙发、金属茶几（空易拉罐 / 杯垫 / 空瓶）、屏幕对齐的收银 CRT、兑币机、奖品格，以及墙角三台 CRT 的监控墙；无烟灰缸、无烟头。
- **裸顶与光**：工字钢、锈蚀风管、管线、桥架、缠绕的粉/青/紫霓虹、4 台天花空调、悬挂 LED 矩阵；唯一投影主光垂直向下，共 1 张 2048² 阴影。
- **交互 / 移动**：WASD 平移、Shift 加速、鼠标环顾，F1 实时坐标；眼高固定 1.80 m，毫米级步伐起伏；所有带座椅的街机柜、赛车、跳舞机两侧扶手/背屏、娃娃机、沙发、茶几、收银台和墙门均有碰撞；跳舞机正面唯一出入口可走进去。
- **性能**：1600×900 实测 **86 draw calls / 180,042 三角面 / 60 FPS**；反光地砖使用受控镜像亮几何 + 半透明瓷砖 + PMREM 环境反射，不使用 SSR/Bloom。
- **文件**：[场景说明](single-dorm/arcade/README.md) · [场景简报](single-dorm/arcade/BRIEF.md) · [资产清单](single-dorm/arcade/asset-list.md) · [验收记录](single-dorm/arcade/VALIDATION.md) · [独立预览](single-dorm/arcade/standalone.html)

## 单人宿舍

温暖明亮的单人宿舍：黄色花纹墙纸、白色床品、红色门厅地毯，以及一扇被六块旧木板和铁钉彻底封死的窗。全部几何与程序化贴图在浏览器内实时生成，仅两张参考画使用本地 WebP。

![单人宿舍](single-dorm/preview/hero.jpg)

<table>
  <tr>
    <td><img src="single-dorm/preview/cameras.jpg" width="380" alt="四壁监控与吊灯" /></td>
    <td><img src="single-dorm/preview/lighting.jpg" width="380" alt="吊灯下的投影" /></td>
  </tr>
  <tr>
    <td><img src="single-dorm/preview/art-cameras.jpg" width="380" alt="参考画与书桌区" /></td>
    <td><img src="single-dorm/preview/wardrobe-open.jpg" width="380" alt="打开的衣橱与抽屉" /></td>
  </tr>
</table>

详细说明见 [单人宿舍 README](single-dorm/README.md)。

## 目录结构

```
single-dorm/
├─ index.html                # 同一页面：单人宿舍 / 学生餐厅 / 餐厅后厨 / 冷库储藏室 / 杂物间 / 二层休息厅 / 地下游戏厅
├─ dorm.html                 # 单人宿舍独立页（备用）
├─ styles.css                # 十一个场景共用的预览 UI
├─ serve.py                  # 本地预览服务器（自动开浏览器）
├─ start-preview.cmd         # Windows 一键启动
├─ src/
│  ├─ hub.js                 # 十一个场景外壳、切换、输入、全屏、FPS、双向传送
│  ├─ main.js                # 独立宿舍页的入口（dorm.html 使用）
│  └─ ...                    # 宿舍场景模块
├─ arcade/                   # 地下游戏厅（第 11 个场景）
│  ├─ README.md / BRIEF.md / scene-spec.yaml / asset-list.md / VALIDATION.md
│  ├─ standalone.html        # 独立第一人称预览
│  ├─ preview/               # 最终截图与 JSON 验收报告
│  └─ src/                   # room / decor / machines / player / scene / main
├─ dining/                   # 学生餐厅
│  ├─ index.html             # 自动跳转 /#dining
│  ├─ standalone.html        # 餐厅独立页（备用）
│  ├─ dining.css
│  ├─ README.md
│  ├─ BRIEF.md               # 已确认的建模任务书
│  ├─ src/
│  │  ├─ main.js             # 独立餐厅页入口
│  │  ├─ scene.js            # 场景装配、灯光、碰撞、交互调度
│  │  ├─ room.js             # 外壳、三扇门、走廊预留段、墙面线条
│  │  ├─ furniture.js        # 餐桌、椅、桌布、餐具、花、餐具柜
│  │  ├─ decor.js            # 天花设备、画像、两座钟、绿植、扬声器
│  │  ├─ textures.js         # 程序化材质贴图
│  │  ├─ materials.js        # 自然色 PBR 材质
│  │  ├─ player.js           # 第一人称移动、跑步晃动
│  │  ├─ collision.js        # 圆形玩家 vs AABB / OBB
│  │  ├─ config.js           # 尺寸、桌位、时钟、初始机位
│  │  └─ utils.js            # 几何合并、静态批处理
│  └─ preview/               # 预览截图
├─ kitchen/                  # 学生餐厅后厨
│  ├─ index.html             # 自动跳转 /#kitchen
│  ├─ README.md / BRIEF.md / scene-spec.yaml / asset-list.md / VALIDATION.md
│  ├─ preview/               # 14 张后厨预览 JPG
│  └─ src/
│     ├─ scene.js            # 装配、灯光、环境、碰撞、阴影
│     ├─ room.js             # 墙地顶、出餐口、冷库、货梯、排烟、喷淋、监控
│     ├─ equipment.js        # 岛台、灶、蒸箱、烤箱、水槽、售饭台、挂杆
│     ├─ props.js            # 两台老式 CRT、支架、线缆
│     ├─ player.js           # 第一人称移动、碰撞、步伐起伏
│     ├─ textures.js / materials.js
│     └─ config.js / geometry.js
├─ coldstore/                # 后厨冷库储藏室
│  ├─ index.html             # 自动跳转 /#coldstore
│  ├─ README.md / BRIEF.md / scene-spec.yaml / asset-list.md / VALIDATION.md
│  ├─ preview/               # 13 张冷库预览 JPG
│  └─ src/
│     ├─ scene.js            # 装配、灯光、碰撞、交互、冷雾
│     ├─ room.js             # 保温板墙地顶、重门、CRT、指针表、天灯、冷风机、摄像
│     ├─ furniture.js        # 4 层重型货架、食物盆、储物盒、纸箱
│     ├─ props.js            # CRT 荧光屏、扫描带、两层冷雾粒子
│     ├─ player.js           # 第一人称移动、碰撞、轻微步伐
│     ├─ textures.js / materials.js
│     └─ config.js / geometry.js
├─ storage/                  # 杂物间
│  ├─ index.html             # 自动跳转 /#storage
│  ├─ README.md / BRIEF.md / scene-spec.yaml / asset-list.md / VALIDATION.md
│  ├─ preview/               # 13 张杂物间预览 JPG + motion-report.json / fps.json
│  ├─ tools/                 # 加载检查、移动/碰撞/交互/百叶、截图、GPU FPS
│  └─ src/
│     ├─ scene.js            # 装配、灯光、碰撞、交互、百叶探针、统计
│     ├─ room.js             # 毛坯墙地顶、百叶门、门外走廊、裸灯、线管、水管、监控、开关
│     ├─ shelf.js            # 五层角钢货架
│     ├─ clutter.js          # 清洁工具、麻袋、绳、纸箱、衣物、悬臂工具箱
│     ├─ props.js            # 地面光带、门缝光、灯泡光晕、尘埃
│     ├─ player.js           # 第一人称移动、碰撞、轻步伐
│     ├─ textures.js / materials.js / geometry.js
│     └─ config.js
├─ garbage/                  # 垃圾处理场（4.32 × 5.40 m，4 : 5）
│  ├─ index.html             # 自动跳转 /#garbage
│  ├─ standalone.html        # 独立预览页
│  ├─ README.md / BRIEF.md / scene-spec.yaml / asset-list.md / VALIDATION.md
│  ├─ preview/               # 13 张最终预览 JPG + check-report.json / fps.json
│  ├─ tools/                 # 加载/交互/碰撞/盲区、截图、FPS/帧时间
│  └─ src/
│     ├─ scene.js            # 装配、灯光、碰撞、交互、故障灯管、统计
│     ├─ room.js             # 脏白墙地顶、木门、禁烟牌、监控角、灯、铁丝网、蛛网、管线
│     ├─ bins.js             # 两台 660 L 四轮工业垃圾桶（可开盖）
│     ├─ rack.js             # 四层角钢货架
│     ├─ clutter.js          # 货架杂物、垃圾袋、纸箱、扫把/簸箕、清扫碎屑
│     ├─ props.js            # 尘埃、光晕、门缝冷光池
│     ├─ player.js / standalone.js
│     ├─ textures.js / materials.js / geometry.js
│     └─ config.js
├─ readingroom/              # 阅览室（6.25 × 10 m，5 : 8）
│  ├─ index.html             # 自动跳转 /#readingroom
│  ├─ README.md / BRIEF.md / scene-spec.yaml / asset-list.md / VALIDATION.md
│  ├─ preview/               # 19 张最终预览 JPG + check-report.json / motion-report.json / fps.json
│  ├─ tools/                 # 加载/交互/切换、移动/碰撞、截图、GPU FPS
│  └─ src/
│     ├─ scene.js            # 装配、灯光、碰撞、交互、CRT/地球仪/尘埃更新
│     ├─ room.js             # 砖墙、木板封死的北窗、门、木板天花、吊灯、三处监控、开关、墙面浮雕
│     ├─ shelves.js          # 六组书架、约 1 188 本书、木制人字梯
│     ├─ furniture.js        # 阅读桌、椅、绿罩灯、窗下长凳、地球仪（落地立柱/托碗）、衣帽架、桌面道具
│     ├─ props.js            # 尘埃、灯罩光晕
│     ├─ player.js           # 第一人称移动、碰撞
│     ├─ textures.js / materials.js / geometry.js
│     └─ config.js
├─ lounge/                   # 生活区二层休息厅
│  ├─ index.html             # 自动跳转 /#lounge
│  ├─ standalone.html        # 独立预览页
│  ├─ README.md / BRIEF.md / scene-spec.yaml / asset-list.md / VALIDATION.md
│  ├─ preview/               # 14 张最终预览 JPG + motion-report.json
│  ├─ tools/                 # 加载检查、移动/碰撞/门/刷卡、独立页与同页截图
│  └─ src/
│     ├─ scene.js            # 装配、灯光、碰撞、交互、接触阴影、统计
│     ├─ room.js             # 墙地顶、墙裙、两扇宿管门、检测机、木雕挂板、封实的西墙
│     ├─ furniture.js        # 圆桌、高背椅、沙发、条案、木雕、中心雕件
│     ├─ games.js            # 国际象棋 ×2、跳棋、围棋、纸牌与筹码
│     ├─ decor.js            # 水晶吊灯 ×5、吊扇 + 监控、端部监控、空调、挂钟
│     ├─ textures.js / materials.js / utils.js
│     ├─ player.js / collision.js
│     └─ config.js
├─ shared/                  # 共享走廊 kit（贴图/材质/合批/碰撞；原走廊场景已删）
├─ residence/                # 住宿区 2F（56.4 × 30.4 m；走廊/门/推拉铁门 + 36 级楼梯井）
│  ├─ index.html             # 自动跳转 /#residence
│  ├─ standalone.html        # 独立预览页
│  ├─ README.md / BRIEF.md / scene-spec.yaml / asset-list.md / VALIDATION.md
│  ├─ preview/final/         # 24 张主预览 PNG（另有 6 张旧链接兼容别名）
│  ├─ tools/                 # 加载检查、确定性机位截图
│  └─ src/
│     ├─ scene.js            # 装配、灯光、碰撞、交互、平板同步
│     ├─ room.js             # 走廊壳、18 扇宿舍门、4 扇湿区门、3 个休息室门、N 门
│     ├─ core.js             # 两扇双扇水平推拉铁门、电梯门、36 级加长楼梯井 / 黑屏
│     ├─ build.js / player.js / textures.js / materials.js
│     └─ config.js
├─ infirmary/                # 医务室（5 × 8 m）
│  ├─ index.html             # 自动跳转 /#infirmary
│  ├─ standalone.html        # 独立预览页
│  ├─ README.md / BRIEF.md / scene-spec.yaml / asset-list.md / VALIDATION.md
│  ├─ preview/               # 19 张最终预览 JPG + motion-report.json
│  ├─ tools/                 # 加载、合并页注册、移动/碰撞/交互、截图
│  └─ src/
│     ├─ scene.js            # 装配、灯光、镜面 cube map、碰撞、交互、统计
│     ├─ room.js             # 墙地顶、门、石膏线、扶手、空调/监控/显示屏、洗手池/镜
│     ├─ furniture.js        # 病床、推车、药柜、钢柜、手术台、无影灯、托盘、桶、圆凳、绿萝
│     ├─ curtains.js         # 五道双片隔帘
│     ├─ textures.js / materials.js
│     ├─ player.js / standalone.js
│     └─ config.js / geometry.js
├─ assets/art/               # 宿舍参考画
├─ preview/                  # 宿舍预览截图
└─ vendor/                   # Three.js（本地副本，MIT）
```

## 本地运行

最简单的方式：双击 **`single-dorm/start-preview.cmd`**。脚本会启动本地服务器并自动打开同一页面的场景预览。

也可以手动启动任意静态服务器：

```powershell
cd single-dorm
python serve.py
# 同一页面（默认宿舍）: http://127.0.0.1:8123/
# 直接进入餐厅:         http://127.0.0.1:8123/#dining
# 直接进入后厨:         http://127.0.0.1:8123/#kitchen
# 直接进入冷库:         http://127.0.0.1:8123/#coldstore
# 直接进入杂物间:       http://127.0.0.1:8123/#storage
# 直接进入垃圾处理场:   http://127.0.0.1:8123/#garbage
# 直接进入阅览室:       http://127.0.0.1:8123/#readingroom
# 直接进入休息厅:       http://127.0.0.1:8123/#lounge
# 直接进入住宿区 2F:    http://127.0.0.1:8123/#residence
# 直接进入医务室:       http://127.0.0.1:8123/#infirmary
# 旧地址 /dining/、/kitchen/、/coldstore/、/storage/、/garbage/、/readingroom/、/lounge/、/residence/、/infirmary/ 会自动跳转
```

也可以自己起任意线程化静态服务器，例如 `python -m http.server 8123 --bind 127.0.0.1`（单线程服务器在十场景并行加载模块时可能偶发阻塞，推荐 `serve.py`）。

> **不要直接双击 `index.html`**。页面使用 ES Modules，`file://` 协议会被浏览器 CORS 拦截，场景不会加载；现在十个场景页都会显示「需要通过本地服务器打开」的提示。若提示端口被占用，说明服务器已在运行，直接打开上面的地址即可。

## 发布

`main` 分支保存工程源码；`gh-pages` 分支保存站点根目录（内容即 `single-dorm/`），由 GitHub Pages 托管。十个场景在同一页面：

- `/` → 十场景预览（默认单人宿舍，顶部切换学生餐厅 / 餐厅后厨 / 冷库储藏室 / 杂物间 / 垃圾处理场 / 阅览室 / 二层休息厅 / 住宿区 2F / 医务室）
- `/#dining` → 直接进入学生餐厅
- `/#kitchen` → 直接进入餐厅后厨
- `/#coldstore` → 直接进入后厨冷库储藏室
- `/#storage` → 直接进入杂物间
- `/#garbage` → 直接进入垃圾处理场
- `/#readingroom` → 直接进入阅览室
- `/#lounge` → 直接进入生活区二层休息厅
- `/#residence` → 直接进入住宿区 2F
- `/#infirmary` → 直接进入医务室
- `/dining/`、`/kitchen/`、`/coldstore/`、`/storage/`、`/garbage/`、`/readingroom/`、`/lounge/`、`/residence/`、`/infirmary/` → 自动跳转到对应 hash
- `/vendor/` → 本地 Three.js

更新站点：把 `single-dorm/` 的内容同步到 `gh-pages` 分支根目录后推送。

## 校区概念平面 / 建筑设计图集

依据 6 张手绘草图与已建 3D 模型重绘的方案设计图集，平面与南面视图统一 1:150，带尺寸链、面积、比例尺与自检记录。

- 页面：[single-dorm/design-atlas/](single-dorm/design-atlas/)
- 说明：[design-atlas/README.md](single-dorm/design-atlas/README.md)
- 单张导出：`design-atlas/export.html?sheet=a01` … `a06`
- 本地地址：http://127.0.0.1:8123/design-atlas/

![建筑设计图集](single-dorm/design-atlas/preview/overview.jpg)

六张图：生活区 1F、住宿区 2F、休憩区 1F / 2F、礼堂 3F、礼堂南面视图。餐厅 36×22、后厨 12×22、冷库 2.7×5.6、宿舍 4.8×5.6 均按已建模型实际尺寸嵌入；1F 与 2F 的楼梯电梯、休憩区 1F 与 2F 的核心筒均上下同轴。

## 制作 Skill

本仓库还维护一套可复用的「弹丸论破风格 ADV 3D 场景」skill：

- 源文件：[skills/danganronpa-adv-3d/README.md](skills/danganronpa-adv-3d/README.md)
- 主入口：[skills/danganronpa-adv-3d/SKILL.md](skills/danganronpa-adv-3d/SKILL.md)
- 内容：场景/资产生产线计划、美术方向、场景简报、固定机位/移动机位两套 reference、模块化 kit、家具/道具族、灯光配方、运行时接入、性能预算、验收清单，以及简报/规格/资产清单/交接模板。当前餐厅与宿舍只作为 examples。

已安装到本机用户级 skill 目录：`~/.dsh/skills/danganronpa-adv-3d`，下次会话可直接加载。

另有 **手绘草图 → Canvas 设计图集** skill：

- 源文件：[skills/danganronpa-plan-drawing/README.md](skills/danganronpa-plan-drawing/README.md)
- 主入口：[skills/danganronpa-plan-drawing/SKILL.md](skills/danganronpa-plan-drawing/SKILL.md)
- 内容：米制平面/南面视图、1:150 比例、墙体/门窗/尺寸链、A-06 五根支撑柱与隐藏电梯、两侧楼梯电梯、封闭环廊、A2 打印、4× 高清放大、自检清单、图纸规格/立面简报模板。
- 案例：[single-dorm/design-atlas/](single-dorm/design-atlas/)

安装位置：`~/.dsh/skills/danganronpa-plan-drawing`。

## 许可

场景代码可自由用于学习与非商业同人创作。`vendor/` 下的 Three.js 遵循 MIT 协议（见 `single-dorm/vendor/THREE-LICENSE.txt`）。《弹丸论破》相关角色与设定版权归 Spike Chunsoft 所有。
