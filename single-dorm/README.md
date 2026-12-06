# 单人宿舍 · 3D 场景预览

> 现在与 [学生餐厅](dining/)、[餐厅后厨](kitchen/)、[后厨冷库储藏室](coldstore/)、[杂物间](storage/)、[垃圾处理场](garbage/)、[阅览室](readingroom/)、[生活区二层休息厅](lounge/)、[住宿区 2F](residence/)、[医务室](infirmary/)、[地下游戏厅](arcade/) 位于**同一个页面**，顶部「单人宿舍 / 学生餐厅 / 餐厅后厨 / 冷库储藏室 / 杂物间 / 垃圾处理场 / 阅览室 / 二层休息厅 / 住宿区 2F / 医务室 / 地下游戏厅」切换；`/dining/`、`/kitchen/`、`/coldstore/`、`/storage/`、`/garbage/`、`/readingroom/`、`/lounge/`、`/residence/`、`/infirmary/`、`/arcade/` 会跳到对应 hash。宿舍独立页保留在 `dorm.html`。
>
> **本地打不开？** 不要直接双击 `index.html`（ES Modules 会被 `file://` 拦截）。双击 `start-preview.cmd`，或在当前目录运行 `python -m http.server 8123 --bind 127.0.0.1`，再打开 http://127.0.0.1:8123/。

一间温暖明亮的单人宿舍：黄色花纹墙纸、白色床品、红色门厅地毯——以及一扇被六块旧木板和铁钉彻底封死的窗。场景用于 ADV 预览，全部几何与程序化贴图在浏览器内生成；两张画使用用户提供的参考图（本地 WebP），无 CDN、无网络请求。

## 预览

![单人宿舍](preview/hero.jpg)

本机实时预览地址（同一页面，默认宿舍）：

**http://127.0.0.1:8123/** → 顶部切到「学生餐厅」/「餐厅后厨」/「冷库储藏室」/「杂物间」/「垃圾处理场」/「阅览室」/「二层休息厅」/「住宿区 2F」/「医务室」/「地下游戏厅」，或直接 **http://127.0.0.1:8123/#dining** / **http://127.0.0.1:8123/#kitchen** / **http://127.0.0.1:8123/#coldstore** / **http://127.0.0.1:8123/#storage** / **http://127.0.0.1:8123/#garbage** / **http://127.0.0.1:8123/#readingroom** / **http://127.0.0.1:8123/#lounge** / **http://127.0.0.1:8123/#residence** / **http://127.0.0.1:8123/#infirmary** / **http://127.0.0.1:8123/#arcade**

地下游戏厅独立预览：**http://127.0.0.1:8123/arcade/standalone.html**。详细场景说明、碰撞与验收记录见 [`arcade/README.md`](arcade/README.md) 和 [`arcade/VALIDATION.md`](arcade/VALIDATION.md)。

宿舍独立页：**http://127.0.0.1:8123/dorm.html**

> 旧地址 /corridor/ 现在会自动重定向到 **http://127.0.0.1:8123/#residence**；原「生活区二层走廊」场景已删除。

如果想在另一台机器或重新启动服务器，请在项目目录执行：

```powershell
# 项目根目录下
python -m http.server 8123 --bind 127.0.0.1
```

或使用 Node：

```powershell
npx serve . -l 8123
```

页面使用 ES Modules，需要通过 HTTP 访问，直接双击 `index.html`（`file://`）不会加载 Three.js 模块。

![四壁监控与吊灯](preview/cameras.jpg)

![吊灯下的投影](preview/lighting.jpg)

![参考画与书桌区](preview/art-cameras.jpg)

![打开衣橱与抽屉](preview/wardrobe-open.jpg)

## 操作

### 非全屏

- 按住左键拖动：环顾房间（固定站位，不移动相机）。
- 中键：视角回正，使用平滑过渡动画。
- 鼠标悬停家具 / 按 `F` / 单击：打开调查对话；简单柜门、抽屉、工具箱、垃圾桶和推拉铁门直接开合，不再二次询问。
- 悬停可开合对象时，只在光标上方显示「打开 / 关闭」动作字，不显示按键。
- 靠近门时会先移动到门正面，再给出「进入 / 离开」选项。
- 左上角实时显示 FPS。
- `F11` 或右上角「全屏预览」：进入全屏。

### 全屏

- 鼠标指针隐藏。浏览器允许时，点击全屏按钮或按 `F11` 会自动捕获鼠标。
- 如果浏览器拒绝自动捕获，会提示鼠标锁定不可用，仍可拖动环顾；此后水平视角不再受屏幕边缘限制。
- 移动鼠标：360° 环顾房间。水平 Yaw 不设角度上限，也不会在 ±180° 处卡住或回弹。
- 左键：仅捕获鼠标；不再固定视野。
- 右键：固定 / 解除固定视野（固定后移动鼠标不再改变视角）。
- 中键：平滑动画回正。
- 按 `F`：与准星指向的家具 / 门互动。
- `W` / `S`：切换调查选项；`F` / `E` / `Space` / 左键：确认；右键或 `ESC`：取消。
- `Tab`：显示 / 关闭操作键位面板（对话中按 `Tab` 不会弹出，避免盖住对话与选项）；游戏内不再显示该键位提示。对话中按 `MMB` 或滚动滚轮：查看本次对话历史。
- `F2`：随时打开 / 关闭对话与立绘调试面板。
- `ESC`：先退出鼠标锁定，再次按 `ESC` 退出全屏。
- HUD 会自动隐藏；准星保留。游戏内不再显示任何键位提示，全部操作键位集中在全屏键位面板。

### 对话调试

- `F2` 随时打开 / 关闭右侧 **DIALOGUE LAB**（对话中也能用，不必重载页面）；`?edit=1` 或 `?dialogue-lab=1` 可在进入页面时直接展开。
- 标题栏 `−` 可折叠成一条标题栏腾出画面；折叠后对话选项自动回到右侧原位。
- 面板展开时对话选项会移到立绘右侧的空档，不再被 z-index 更高的面板遮挡；对话历史也做了相应层级处理。
- 「示例对话」下拉 + 「打开」可一键复现五类对话：`door`（三选项）、`furniture`、`hotspot`、`thought`（蓝字独白）、`monologue`（长台词滚动），不需要真的走到家具前。
- 可切换立绘 `左侧 / 屏幕正中 / 隐藏`，调整缩放与 X/Y 偏移；「立绘校准网格」叠加 40px 网格、中轴与底部基线。
- 可改当前对话的姓名、身份、台词、内心独白状态和选项文字；选项留空即可移除全部选项。每句分支台词推进后面板自动同步，不会停在上一句。
- 底部状态区实时显示视口、立绘原始尺寸与加载状态、各层 bounding box、对话来源与历史条数；立绘加载失败会在左下角红字提示文件路径。
- 「复制 JSON」导出视口、立绘设置、布局几何、对话状态与完整历史。

### 对话直达参数

| 入口 | 作用 |
| --- | --- |
| `?dlg=door` | 页面就绪后自动打开示例对话，可取 `door / furniture / hotspot / thought / monologue`；`?dlg=1` 等同 `door` |
| `?dlg=thought&text=...` | 用 `text` 覆盖示例台词（需 URL 编码），便于复现任意文本长度 |
| `?edit=1&dlg=door` | 同时展开 DIALOGUE LAB 并打开对话，截图回归常用 |
| `?grid=1` | 进入页面即开启立绘校准网格 |

控制台 / CDP 中可用 `window.__DIALOGUE_DEBUG__`，无需真的走到家具前即可复现：

```js
__DIALOGUE_DEBUG__.presets()                 // 列出示例对话
__DIALOGUE_DEBUG__.open('door')              // 直接打开（也可传完整 config 对象）
__DIALOGUE_DEBUG__.open('door', { text: '自定义台词' })
__DIALOGUE_DEBUG__.select(1)                 // 选中第二项
__DIALOGUE_DEBUG__.confirm()                 // 推进分支 / 关闭
__DIALOGUE_DEBUG__.portrait({ mode: 'center', scale: 1.2, x: 0, y: 0 })
__DIALOGUE_DEBUG__.grid(true)                // 校准网格
__DIALOGUE_DEBUG__.lab(true)                 // 面板开关
__DIALOGUE_DEBUG__.fold(true)                // 折叠 / 展开
__DIALOGUE_DEBUG__.layout()                  // 各层实时 bounding box
__DIALOGUE_DEBUG__.state()                   // 对话 / 立绘 / 历史 / 面板状态快照
__DIALOGUE_DEBUG__.json()                    // 一次导出全部调试信息
```

## 场景内容

| 区域 | 内容 |
| --- | --- |
| 房间 | 4.8 m × 5.6 m × 2.8 m，木地板、白色天花板、7 cm 木质踢脚线、白色顶角线 |
| 窗 | 被 6 块风化松木板 + 1 根斜撑用铁钉封死，紫红色窗帘；窗框和深色窗洞保留层次 |
| 墙面 | 程序化无缝黄色花枝墙纸；使用参考图的希望峰学园校徽画与黑白熊画、真正镂空的空画框，三幅等距且无遮挡 |
| 照明 | 黄色搪瓷吊灯；唯一实时投影光为吊灯逻辑上的垂直定向光，方向 `(0, -1, 0)`。其余只有低强度暖色吊灯点光与环境光，均不投影；已删除侧向补光与窗缝冷光 |
| 安防 | 老式 CRT 小屏幕、四台壁装监控相机：东墙 CRT 上方、南墙门上方、西墙床侧上方、北墙封窗上方各一台，全部朝房间内部俯拍；叠加视野覆盖床、书桌、门厅、衣橱等主要区域，约占房间可视空间的 80% 以上 |
| 门厅 | 深棕色木质门、衣帽架、红色花纹地毯、白色衣橱、底部 200 mm 架空的四层鞋柜 |
| 休息区 | 1.2 m × 2 m 单人床，白色床垫、两只白枕、白色被子和整齐搭在床尾的锈红盖毯 |
| 学习区 | 老式木书桌与纺锤背椅、损坏的绿色台灯、花鸟纹木笔筒（含尺子与三支签字笔）、两本笔记本 |

家具均按真实起居尺度建模，门板和抽屉的开启弧线、抽屉行程均预留了空间，开启时不会与床、地毯、其他柜体或固定墙体穿插。

## 场景池与切场（渲染底层）

十一个场景**不再同时驻留显存**：渲染层只保留当前画面，另加至多一个"下一步最可能去"的预热场景；其余场景在黑屏切场期间按需构建，超出预算立即释放。实现见 `src/hub.js`（池、预算、切场）与 `src/scene-lifecycle.js`（释放与预热）。

- **首屏成本**：只构建当前场景（默认宿舍）。若十一个场景全部预建，静态占用约为 **168 张程序化贴图 / 709 个几何 / 11 张阴影贴图**（旧十个场景的实测为 148 张 / 641 个 / 10 张）；默认 2 场景池只承担其中一部分。首屏就绪实测约 **0.5–1.4 s**（只含 1 个场景）。地下游戏厅单独实测 20 贴图 / 68 几何 / 1 张 2048² 阴影。
- **后台预热**：页面稳定约 1.8 s 后、或鼠标悬停顶部标签 140 ms 后，在后台构建目标房间、`renderer.compile()` 编译全部着色器，并渲染一张 **160×90** 离屏帧强制上传贴图/几何，随后立刻丢弃该渲染目标；真正切过去时首帧不再编译、不再上传。
- **预算与释放**：默认 `resident=2`（当前 + 预热），按 LRU 淘汰。释放时调用场景自身的 `dispose()`，并额外回收它管不到的 **每盏投影灯的 shadow map**、镜像/光晕 RenderTarget、`ShaderMaterial` uniform 中的贴图，最后清空 `scene` 与 `renderer.renderLists`。
- **状态留存**：房间被释放时记录"开着的灯 / 柜门 / 工具箱盖"，重新进入时恢复；平板门禁本就是模块级状态。

### 顶部 UI 切换 = 门口切换

黑屏卡显示目的地 → 位移 → 加载画面 → 淡入，落点固定为**门口朝房内**的默认视角：

| 场景 | 默认落点 |
| --- | --- |
| 单人宿舍 | 固定机位 `(0.02, 1.855, 0.92)`，yaw −0.19 rad |
| 学生餐厅 | 正门（南墙双开门）内，面向大厅 |
| 餐厅后厨 | 回餐厅门内，面向烹饪线 |
| 冷库储藏室 | 唯一重门内，面向单通道 |
| 杂物间 / 垃圾处理场 / 阅览室 / 医务室 | 各自唯一门口内，面向房内 |
| 二层休息厅 | 西侧正门内，面向圆桌 |
| 住宿区 2F | 北走廊主入口，面向东 |
| 地下游戏厅 | 正门内 `(4.80, 1.80, 4.26)`，yaw 17.2°，面向街机阵列与赛车模拟器 |

多门房间取**正门**；`F` 键走门时仍使用各扇门自己的落点（后厨冷库门、冷库重门、休息厅侧门等），两者共用同一张黑屏卡与同一段落点动画。

### 参数与调试

| 参数 | 作用 |
| --- | --- |
| `?resident=1` | 严格单场景池：切场后立即释放旧场景，不做后台预热 |
| `?resident=2` | 默认：当前 + 一个预热场景 |
| `?resident=3..5` | 保留更多浏览历史，显存占用相应增加 |
| `?prewarm=0` | 关闭后台预热（自动化取图用；`?capture=1` 自动关闭） |
| `?edit=1` / `?dlg=...` / `?grid=1` | 对话实验室 / 直达示例对话 / 立绘校准网格，见「对话直达参数」 |
| `F1` | 坐标面板新增「场景池 2/2 · 预热 餐厅后厨」与「13 贴图 · 1 阴影 · 59 几何」 |
| `F2` | 对话与立绘调试面板（DIALOGUE LAB） |

### 验证

```powershell
# 先启动预览，并用 --remote-debugging-port=9222 打开浏览器
node tools/pool-test.mjs 2     # 再跑一遍 node tools/pool-test.mjs 1 验证严格单场景

# 帧率验收（CDP_PORT 可指向无头实例，如 9224）
node tools/fps-scan.mjs http://127.0.0.1:8123/          # 十一个房间逐个量 rAF 帧间隔
node tools/fps-flow.mjs http://127.0.0.1:8123/          # 走真实黑屏切场，看读数与像素比
node tools/fps-trace.mjs http://127.0.0.1:8123/ residence # 自适应降级状态机逐帧跟踪
node tools/fps-probe.mjs http://127.0.0.1:8123/#infirmary # 单页读数 + draw calls + GPU 型号
node tools/page-check.mjs http://127.0.0.1:8123/dining/ __DINING_READY__  # 独立房间页

# 对话 / 立绘回归（24 项：布局、选项命中、Tab/F2、预设、立绘、历史、异常）
node tools/dialogue-check.mjs --shot=preview/dialogue-check.png
node tools/dialogue-check.mjs --width=430 --height=900 --url="http://127.0.0.1:8123/?edit=1&dlg=door"
node tools/dialogue-check.mjs --url="http://127.0.0.1:8123/?dlg=thought"
```

`tools/fps-scan.mjs` 的验收口径：每个房间 `p50 = 16.7 ms / dropped = 0 % / 像素比 1.00`。2026-11-27 干净环境实测（1600×900、GTX 1060 3GB、显卡占用 20 %）：宿舍 67 calls / 44 818 tris、餐厅 58 / 441 368、后厨 31 / 34 466、冷库 53 / 53 360、杂物间 74 / 32 212、垃圾处理场 88 / 37 664、阅览室 80 / 140 180、休息厅 51 / 233 990、医务室 70 / 116 734、住宿区 46 / 15 200 —— **全部 60 FPS、0 掉帧**；顶栏切场七连（含黑屏卡、构建、预热、预算淘汰）最差读数 59 FPS，像素比始终 1.00。地下游戏厅 2026-12-06 独立预览实测 **86 calls / 180,042 tris / 60 FPS**（见 [`arcade/VALIDATION.md`](arcade/VALIDATION.md)）。

`tools/pool-test.mjs` 走真实 UI 与门，检查：首屏只建 1 个场景；点标签先出黑屏卡且落点等于门口视角；十一个标签轮转后池 ≤ 预算；久访场景确实被释放（贴图/几何/阴影贴图不累加）；`F` 门传送仍可用；释放后重进仍保持开灯状态；`#hash` 切换同样走黑屏卡；冷库会在后台把下一站后厨建好并预渲染。

本机实测（1600×900，单场景独居）：宿舍 **73 几何 / 14 贴图 / 1 张 1024² 阴影**；餐厅 **59 / 13 / 1 张 2048²**；地下游戏厅 **68 几何 / 20 贴图 / 1 张 2048²**；两个场景的池约 **110–140 几何 / 25–40 贴图 / 2 张阴影**。轮转十一个场景后回到宿舍，计数回到单场景水平。

## 性能与实现

- 稳态渲染：**67 draw calls / 约 44,818 triangles / 16 textures / 73 geometries**。
- 本机 GTX 1060 3GB 实测：1280×720、1920×1080、2560×1440 均为 **约 60 FPS**（含同时打开全部柜门与抽屉）。
- 运行文件约 **958 KB**（含本地参考画、Three.js 与全部源码），文档截图另计。
- 所有不带动画的家具、墙体、线脚、书桌道具等使用**静态几何合批**（按材质与阴影标记合并）。
- 四台监控一墙一台，使用贴墙短臂支架，不再集中吊装在吊顶同一侧，视野更均匀地朝房间内部展开。
- 唯一投影光为吊灯逻辑上的垂直定向光，目标方向 `(0, -1, 0)`；可见灯具位置与影子来源重合，不再有侧向平行光/窗缝冷光造成的反向投影。
- 全局只有一张静态阴影贴图；只有柜门/抽屉运动时才会重新烘焙阴影。
- 除两张用户提供的参考画（本地 WebP，共约 56 KB）外，其余贴图均为 Canvas 程序生成；无字体文件、无网络请求。
- 不包含 `TextGeometry` 或 3D 字体模型；DOM UI 使用系统字体。校徽参考图本身保留了原图的印字。
- 自适应分辨率（仅在检测到**持续**低帧率时降低像素比，恢复后自动还回去）作为低端设备兜底：连续两个 500 ms 窗口低于 44 FPS 才降一档（−0.14），连续六个窗口回到 57 FPS 以上再升一档；构建场景、`renderer.compile()`、160×90 预热渲染、释放显存、改窗口大小这些**一帧几百毫秒的停顿会被踢出统计窗口**，既不把读数打到 30，也不会把像素比永久压在 0.70。

### 帧率排障

整页（十一个房间一起）掉到 30–50 FPS 时，先确认不是 GPU 被别的窗口占满，再怀疑代码：

```powershell
nvidia-smi --query-gpu=utilization.gpu,memory.used,memory.total,power.draw --format=csv
# 列出还在跑的调试用 Edge 实例（每个都会独立渲染一份 3D 预览）
Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" |
  Where-Object { $_.CommandLine -notmatch '--type=' } |
  Select-Object ProcessId, @{n='profile';e={ if ($_.CommandLine -match '--user-data-dir=([^" ]+)') { $Matches[1] } else { '(default)' } }}
```

本机 GTX 1060 3GB 的真实案例：历次自动化验收留下的 **13 个 `--user-data-dir=%TEMP%\dsh-*` 调试实例**一直开着，把 GPU 占到 **95 %、显存 2 446 / 3 072 MiB**，所有房间掉到 **19–53 FPS** 并持续触发自适应降级；关掉这些实例后 GPU 回落到 **20 % / 797 MiB**，同一天、同一份代码立刻恢复 **十个房间全部 60 FPS、0 掉帧、像素比 1.00**；地下游戏厅加入后的单场景验收同样为 60 FPS。所以验收测量前务必先清场。
- 取景相机固定于 `(0.02, 1.855, 0.92)`，瞳孔高度约 1.86 m；俯仰角限幅，不会翻转。

### 截图 / 文档模式

在 URL 后加 `?capture=1` 会启用 `preserveDrawingBuffer` 并固定最高渲染分辨率，方便自动截图。普通游玩不会启用该选项，不会承担相应开销。

## 后续接入游戏

场景构建与页面控制器解耦：

```js
import * as THREE from 'three';
import { SingleDormScene } from './src/scene.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
const dorm = new SingleDormScene({
  renderer, // 用于生成环境反射和静态阴影；也可省略并自行管理
  maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
  // 可选：预加载好的两张参考画 HTMLImageElement；
  // 未提供时回退到程序化画作。
  referenceArt: { crestImage, monokumaImage },
});
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.035, 45);
camera.rotation.order = 'YXZ';
camera.position.copy(dorm.cameraHome.position);
camera.rotation.set(dorm.cameraHome.pitch, dorm.cameraHome.yaw, 0);

renderer.render(dorm.scene, camera);

// 游戏循环
function tick(dt, elapsed) {
  dorm.update(dt, elapsed);
  renderer.render(dorm.scene, camera);
}
```

常用接口：

```js
dorm.scene                       // THREE.Scene
dorm.cameraHome                  // { position, yaw, pitch, fov }
dorm.interactives                // 互动条目
dorm.toggleInteractive(id)       // 切换柜门 / 抽屉
dorm.setInteractive(id, true)    // 指定开/关
dorm.getInteractiveState()       // 状态快照
dorm.update(dt, elapsed)         // 动画与 CRT LED 更新
dorm.dispose()                   // 释放几何、材质、贴图和环境图
```

互动 ID：

- `wardrobe-door-left` / `wardrobe-door-right`
- `wardrobe-drawer-upper` / `wardrobe-drawer-lower`
- `shoe-cabinet-door-left` / `shoe-cabinet-door-right`

## 目录

```text
single-dorm/
├─ index.html
├─ styles.css
├─ src/
│  ├─ hub.js           # 同页十一个场景：场景池、预算、黑屏切场、后台预热
│  ├─ scene-lifecycle.js # 场景释放（含阴影贴图/RenderTarget）与 160×90 预渲染
│  ├─ main.js          # 渲染器、第一人称视线、全屏、FPS、互动的 DOM 绑定
│  ├─ scene.js         # 可复用场景工厂、灯光、环境、接触阴影、互动调度
│  ├─ room.js          # 房间尺度、墙面、踢脚线、门、封窗、吊灯、空调、通风口、监控
│  ├─ furniture.js     # 宿舍家具与书桌道具、柜门/抽屉互动
│  ├─ materials.js     # 共享 PBR 材质
│  ├─ textures.js      # 程序化 Canvas 贴图、参考画嵌入与图案
│  ├─ optimize.js      # 静态几何合批
│  └─ utils.js         # 几何缓存与小型建模工具
├─ arcade/                # 地下游戏厅（第 11 个同页场景）
│  ├─ standalone.html     # 独立第一人称预览（F1 坐标、WASD / Shift / 鼠标）
│  ├─ src/                # 房间、街机、赛车、跳舞机、抓娃娃、灯光与移动控制
│  ├─ tools/              # 集成测试 / 截图 / 坐标 HUD 验证
│  ├─ preview/            # 最终验收截图与报告
│  ├─ BRIEF.md / scene-spec.yaml / asset-list.md / VALIDATION.md
│  └─ README.md
├─ tools/
│  ├─ pool-test.mjs    # 场景池 / 切场 / 释放 / 预热验收（CDP 驱动）
│  ├─ cdp-client.mjs   # 上面的工具共用：连 CDP、关缓存、固定视口、量 rAF
│  ├─ fps-scan.mjs     # 十一个房间逐个量帧间隔 / 掉帧率 / 像素比
│  ├─ fps-flow.mjs     # 真实黑屏切场链上的读数与像素比
│  ├─ fps-trace.mjs    # 自适应分辨率状态机跟踪
│  ├─ fps-probe.mjs    # 单页帧率 + draw calls + GPU 型号
│  ├─ page-check.mjs   # 独立房间页的启动与帧率验收
│  └─ eval.mjs
├─ assets/art/
│  ├─ crest.webp        # 用户提供的校徽参考画
│  └─ monokuma.webp     # 用户提供的黑白熊参考画
├─ preview/
│  ├─ hero.jpg
│  ├─ cameras.jpg
│  ├─ lighting.jpg
│  ├─ art-cameras.jpg
│  └─ wardrobe-open.jpg
├─ vendor/
│  ├─ three.module.min.js
│  ├─ three.core.min.js
│  ├─ RoundedBoxGeometry.js
│  └─ THREE-LICENSE.txt
└─ README.md
```

预览页面里的 `window.__DORM_PREVIEW__` 提供场景、相机、渲染器、视角回正、互动与帧率读取，便于后续嵌入游戏或自动化验收。
