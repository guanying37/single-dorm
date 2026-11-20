# 弹丸论破同人 · 3D 场景集

六个纯静态、可离线运行的 Three.js 场景，**在同一个页面里顶部切换**：

| 场景 | 预览地址 | 内容 |
| --- | --- | --- |
| **学生餐厅** | **https://guanying37.github.io/single-dorm/#dining** | 36 × 22 m 大厅，10 张餐桌 / 60 座，8 幅美食画、两座挂钟、可交互餐具柜 |
| **学生餐厅后厨** | **https://guanying37.github.io/single-dorm/#kitchen** | 12 × 22 m 商用厨房，中央岛台、烹饪线、三联水槽、冷库门、货梯、回餐厅门与两台老式 CRT |
| **后厨冷库储藏室** | **https://guanying37.github.io/single-dorm/#coldstore** | 2.7 × 5.6 m、15 ㎡ 步入式冷库：两侧 4 层重型不锈钢货架、1.26 m 单通道、蒸发器冷风机、防寒服、门边 CRT + 指针温湿度计、冷雾粒子 |
| **杂物间** | **https://guanying37.github.io/single-dorm/#storage** | 2.4 × 4.8 m、11.52 ㎡ 旧储物间：五层角钢货架、清洁/麻袋/绳索/衣物/可开盖工具箱、门上百叶单向窥视、监控红点、关灯变体 |
| **生活区二层休息厅** | **https://guanying37.github.io/single-dorm/#lounge** | 31.7 × 10 m 长厅（19 : 6）：Ø5 m 圆桌 + 14 把高背椅、19 组灰沙发、水晶吊灯 ×5、黄光吊扇 + 监控 ×2、三扇门与宿管刷卡检测机、Ø1.1 m 圆形挂钟 |
| **单人宿舍** | **https://guanying37.github.io/single-dorm/** | 黄色墙纸、封死的窗、可开启的衣橱与抽屉 |

> `/dining/`、`/kitchen/`、`/coldstore/`、`/storage/`、`/lounge/` 会分别跳转到对应 hash。页面使用 ES Modules，必须通过 HTTP(S) 访问；直接双击 `index.html`（`file://`）不会加载 Three.js 模块。

![同一页面顶部切换六个场景](single-dorm/lounge/preview/hero-ui.jpg)

![学生餐厅](single-dorm/dining/preview/hero.jpg)

## 学生餐厅

供重要学生使用、装修良好但不奢华的餐厅。**无人物、无文字、无音频、无 CDN、无网络请求**；几何、程序化贴图与全部灯光在浏览器内生成。

- **场地**：36.0 × 22.0 m，净高 4.2 m，约 792 ㎡；暖白灰泥墙、900 mm 石材地砖与深色收边、浅跌级天花与横向梁。
- **家具**：10 张 1.8 × 1.0 m 橡木餐桌、60 把曲木椅、60 套五件餐具（盘、碗、筷、勺、叉）；奶油/鼠尾草方格桌布；每桌白瓷花瓶插 3~5 枝花（花瓣周向不重叠、花蕊可见、茎入瓶）。
- **陈设**：8 幅美食主题画像（立体浅浮雕，非位图绘制）；北墙复古挂钟（木框、白盘、罗马数字、钟摆、时间可调）；东墙大天鹅时钟；东西两侧壁挂扬声器（装饰，不播放音频）。
- **门与预留空间**：正门双开但**已锁定，不能打开**，后续再改为交互切到走廊（已挂 `sceneId: 'corridor'`）；正门后 2.7 m 走廊预留段仍在（地毯 + 端墙边柜 + 壁灯，不放第二道门）；**后厨门会黑屏切场到后厨**。
- **交互**：餐具柜左右门与三层抽屉；全部带动态碰撞体，不穿模。餐桌碰撞拆成「桌面 + 6 把椅子」独立体，四个无椅角可走近。
- **设备**：10 组 4000K 线性 LED、3 台嵌入式空调、6 台半球监控。
- **性能**：约 51–63 draw calls（随柜门/抽屉开合变化）、35.7 万三角面、13 张程序化贴图/场景；单张静态烘焙阴影；无后处理；自适应分辨率；**测试机 1920×1080 硬件渲染实测约 59–60 FPS**。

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
- **监控母题**：墙面老式 CRT（凸弧屏、淡绿荧光、扫描线、支架 + 录像机）与备餐台旁落地分屏 CRT；无文字、无人物。
- **交互/控制**：WASD、Shift、鼠标、右键固定、中键回正；眼高 1.80 m、俯仰 ±83°、零侧滚；**走路 5.2 m/s、跑步 11.0 m/s**；19 个碰撞体，11 m/s 跑动仍不穿模；轻微步伐起伏。
- **性能**：23–43 draw calls、3.4–3.9 万三角面、13 张程序化贴图；单张 2048² 静态阴影、无后处理。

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
- **交互**：门锁定（预留 `corridor`）；工具箱开/合盖；顶灯开关（关灯后仍保留百叶/走廊光与监控红点）。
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

## 生活区二层休息厅

生活区二层的公共休息厅：**31.7 × 10.0 m，净高 3.6 m，317 ㎡，长轴 : 短轴 = 19 : 6**。白色灰泥墙 + 1 m 橡木墙裙、紫红满铺地毯与暖黄条纹、五盏水晶吊灯与两台老式黄光吊扇；中央 Ø5 m 圆桌上摆着国际象棋、跳棋、围棋、纸牌与木雕，四周 14 把高背沙发椅；19 组灰沙发与 16 个木雕条案沿墙展开。

![休息厅](single-dorm/lounge/preview/hero.jpg)

- **三扇门**：西短墙 2.8 × 2.6 m 双开大门（靠楼梯这侧），门外 2.6 m 深楼梯厅预留段；南北长墙各一扇 1.0 × 2.2 m 宿管门，门边是刷卡检测机——**需刷学生平板**，目前只保留验证机器与红灯反馈。
- **天花**：5 盏水晶吊灯（6.34 m 间距，白光）、2 台黄光吊扇（每台同座 1 台半球监控）、4 台嵌入式中央空调、2 台端部监控；3.74 m 通长灯槽 + 4 道横梁。
- **墙面**：东墙 Ø1.1 m 圆形挂钟，钟面 12 等分、时间可调；西墙门头木雕日轮；南北长墙各 5 幅木雕挂板。
- **交互**：双开大门可开合（动态碰撞）；宿管门与检测机锁定提示；挂钟 API 可调时间。
- **性能**：1600 × 900 硬件渲染 **58–60 FPS，51–84 draw calls，16.4–23.6 万三角面**；37 个静态合批，一张 2048² 静态阴影，无后处理。

<table>
  <tr>
    <td><img src="single-dorm/lounge/preview/table.jpg" width="400" alt="Ø5 m 圆桌与高背椅" /></td>
    <td><img src="single-dorm/lounge/preview/door-open.jpg" width="400" alt="打开的大门与门外楼梯厅" /></td>
  </tr>
  <tr>
    <td><img src="single-dorm/lounge/preview/ceiling.jpg" width="400" alt="水晶吊灯、黄光吊扇与监控" /></td>
    <td><img src="single-dorm/lounge/preview/clock.jpg" width="400" alt="12 等分圆形挂钟" /></td>
  </tr>
</table>

更多：[休息厅说明](single-dorm/lounge/README.md) · [场景简报](single-dorm/lounge/BRIEF.md) · [场景规格](single-dorm/lounge/scene-spec.yaml) · [资产清单](single-dorm/lounge/asset-list.md) · [验收记录](single-dorm/lounge/VALIDATION.md)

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
├─ index.html                # 同一页面：单人宿舍 / 学生餐厅 / 餐厅后厨 / 冷库储藏室 / 杂物间 / 二层休息厅
├─ dorm.html                 # 单人宿舍独立页（备用）
├─ styles.css                # 六个场景共用的预览 UI
├─ serve.py                  # 本地预览服务器（自动开浏览器）
├─ start-preview.cmd         # Windows 一键启动
├─ src/
│  ├─ hub.js                 # 六场景外壳、切换、输入、全屏、FPS、双向传送
│  ├─ main.js                # 独立宿舍页的入口（dorm.html 使用）
│  └─ ...                    # 宿舍场景模块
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
├─ lounge/                   # 生活区二层休息厅
│  ├─ index.html             # 自动跳转 /#lounge
│  ├─ standalone.html        # 独立预览页
│  ├─ README.md / BRIEF.md / scene-spec.yaml / asset-list.md / VALIDATION.md
│  ├─ preview/               # 14 张最终预览 JPG + motion-report.json
│  ├─ tools/                 # 加载检查、移动/碰撞/门/刷卡、独立页与同页截图
│  └─ src/
│     ├─ scene.js            # 装配、灯光、碰撞、交互、接触阴影、统计
│     ├─ room.js             # 墙地顶、墙裙、三扇门、检测机、木雕挂板、门外楼梯厅
│     ├─ furniture.js        # 圆桌、高背椅、沙发、条案、木雕、中心雕件
│     ├─ games.js            # 国际象棋 ×2、跳棋、围棋、纸牌与筹码
│     ├─ decor.js            # 水晶吊灯 ×5、吊扇 + 监控、端部监控、空调、挂钟
│     ├─ textures.js / materials.js / utils.js
│     ├─ player.js / collision.js
│     └─ config.js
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
# 直接进入休息厅:       http://127.0.0.1:8123/#lounge
# 旧地址 /dining/、/kitchen/、/coldstore/、/storage/、/lounge/ 会自动跳转
```

也可以自己起任意线程化静态服务器，例如 `python -m http.server 8123 --bind 127.0.0.1`（单线程服务器在六场景并行加载模块时可能偶发阻塞，推荐 `serve.py`）。

> **不要直接双击 `index.html`**。页面使用 ES Modules，`file://` 协议会被浏览器 CORS 拦截，场景不会加载；现在六个场景页都会显示「需要通过本地服务器打开」的提示。若提示端口被占用，说明服务器已在运行，直接打开上面的地址即可。

## 发布

`main` 分支保存工程源码；`gh-pages` 分支保存站点根目录（内容即 `single-dorm/`），由 GitHub Pages 托管。六个场景在同一页面：

- `/` → 六场景预览（默认单人宿舍，顶部切换学生餐厅 / 餐厅后厨 / 冷库储藏室 / 杂物间 / 二层休息厅）
- `/#dining` → 直接进入学生餐厅
- `/#kitchen` → 直接进入餐厅后厨
- `/#coldstore` → 直接进入后厨冷库储藏室
- `/#storage` → 直接进入杂物间
- `/#lounge` → 直接进入生活区二层休息厅
- `/dining/`、`/kitchen/`、`/coldstore/`、`/storage/`、`/lounge/` → 自动跳转到对应 hash
- `/vendor/` → 本地 Three.js

更新站点：把 `single-dorm/` 的内容同步到 `gh-pages` 分支根目录后推送。

## 校区概念平面

根据手绘草图整理的概念户型图（Canvas，非施工图）：

- 页面：[single-dorm/school-plan/](single-dorm/school-plan/)
- 说明：[school-plan/README.md](single-dorm/school-plan/README.md)
- 本地地址：http://127.0.0.1:8123/school-plan/

内容：1F/2F 四翼贴主走廊；生活区 1F A–J（垃圾场/冷藏/后厨/餐厅/医务/阅览/超市/杂物/楼梯/电梯），2F A–J 10 间男生宿舍 + O–V 8 间女生宿舍（K/L 洗浴、Y/Z 厕所、女生无窗）；休憩区 1F A–I 运动馆/器材，2F 画室；研究教室 10 间；3F 礼堂环形走廊 + 四角 K/L/M/N 四部客梯与 G/H/I/J 楼梯间。

![校区整体骨架](single-dorm/school-plan/preview/overview.png)

## 建筑设计图集（Canvas）

依据 6 张手绘草图与已建 3D 模型重绘的方案设计图集，平面统一 1:150、剖面 1:200，带尺寸链、面积、比例尺与自检记录。

- 页面：[single-dorm/design-atlas/](single-dorm/design-atlas/)
- 说明：[design-atlas/README.md](single-dorm/design-atlas/README.md)
- 单张导出：`design-atlas/export.html?sheet=a01` … `a06`
- 本地地址：http://127.0.0.1:8123/design-atlas/

![建筑设计图集](single-dorm/design-atlas/preview/overview.jpg)

六张图：生活区 1F、住宿区 2F、休憩区 1F / 2F、礼堂 3F、礼堂侧视剖面 A–A。餐厅 36×22、后厨 12×22、冷库 2.7×5.6、宿舍 4.8×5.6 均按已建模型实际尺寸嵌入；1F 与 2F 的楼梯电梯、休憩区 1F 与 2F 的核心筒均上下同轴。

## 制作 Skill

本仓库还维护一套可复用的「弹丸论破风格 ADV 3D 场景」skill：

- 源文件：[skills/danganronpa-adv-3d/README.md](skills/danganronpa-adv-3d/README.md)
- 主入口：[skills/danganronpa-adv-3d/SKILL.md](skills/danganronpa-adv-3d/SKILL.md)
- 内容：场景/资产生产线计划、美术方向、场景简报、固定机位/移动机位两套 reference、模块化 kit、家具/道具族、灯光配方、运行时接入、性能预算、验收清单，以及简报/规格/资产清单/交接模板。当前餐厅与宿舍只作为 examples。

已安装到本机用户级 skill 目录：`~/.dsh/skills/danganronpa-adv-3d`，下次会话可直接加载。

## 许可

场景代码可自由用于学习与非商业同人创作。`vendor/` 下的 Three.js 遵循 MIT 协议（见 `single-dorm/vendor/THREE-LICENSE.txt`）。《弹丸论破》相关角色与设定版权归 Spike Chunsoft 所有。
