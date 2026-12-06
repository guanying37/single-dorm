# 变更说明 · 对话 / 人物立绘场景修复与调试增强

| 项目 | 内容 |
| --- | --- |
| 日期 | 2026-12-05 |
| 范围 | `single-dorm/`（3D ADV 单页场景） |
| 任务标记 | `@scene#141430` UI/UX —— 该 ID 在代码里没有对应节点，按当前「对话内容 / 人物立绘」场景处理 |
| 基线状态 | 工作区**已有一批未提交改动**（对话层、DIALOGUE LAB、七海千秋立绘等）。本轮在这批改动之上做修复与调试增强 |
| 交付结果 | 6 项修复、4 类调试能力、1 套回归工具；桌面 / 纯 URL / 移动端三组各 24/24 断言通过，零运行时异常 |
| 提交状态 | 全部改动仍在工作区，**未提交**；新建分支、无构建配置变更、无新增依赖 |

---

## 一、范围与边界

`git diff` 目前会把「本轮改动」与「此前已有的未提交改动」混在一起。为便于后续拆分提交，先明确边界：

**本轮改动（本说明覆盖）**

| 文件 | 类型 | 摘要 |
| --- | --- | --- |
| `src/hub.js` | 修改 | 遮挡 / 键盘 / 冻结状态修复；清理操作手册死代码；新增调试 API、示例对话预设、URL 直达、F2、面板同步与诊断 |
| `index.html` | 修改 | DIALOGUE LAB 增加示例对话、折叠、校准网格、诊断区；立绘 `<img>` 加 `id`；键位面板补 `F2` 行 |
| `styles.css` | 修改 | `is-lab-open` 选项避让、历史层级、折叠态、校准网格、错误态标签、移动端适配 |
| `README.md` | 修改 | 对话调试、直达参数、调试 API、F2、回归命令；回归项数 `22` → `24` 同步 |
| `tools/dialogue-check.mjs` | **新增** | CDP 回归工具，24 项断言 + 可选截图 |
| `preview/dialogue-check.png` | **新增** | 1600×900 桌面验证截图 |
| `preview/dialogue-check-mobile.png` | **新增** | 430×900 移动端验证截图 |

**不属于本轮、但同样未提交（保持原样）**

- `assets/art/nanami-portrait.png`、`preview/dialogue-*.png`、`preview/dialogue-contact-sheet.png`：立绘资源与历史预览图。
- `index.html` / `styles.css` / `src/hub.js` 中原有的对话层、转场、加载页、交互 FX、`F` 键调查等结构性改动。
- `dining/src/room.js`、`residence/src/core.js`、`tools/cdp-client.mjs`、删除 `tools/hud-verify.mjs`。
- `.workbuddy/`（工作记忆，非代码）。

本轮另创建过 `tools/dialogue-probe.mjs`、`tools/dialogue-shot.mjs`、`preview/dlg-before.png` 三个临时诊断文件，已在交付前删除。

---

## 二、修复项

### 1. DIALOGUE LAB 压住对话选项（主要问题）

- **现象**：`?edit=1` 时截图里注入的 3 个选项完全不可见，也点不到。
- **根因**：`.dialogue-editor` 为 `z-index: 95`，高于 `.dialogue-layer`（66），且面板位置正好覆盖选项区 `right: max(3vw, 28px)` / `bottom: calc(--dialogue-bar-h + 18px)`。
- **处理**：新增 `body.is-lab-open` 状态类，面板展开时把 `.dialogue-options` 移到立绘右侧空档（`left: clamp(360px, 26vw, 440px)`、宽度 `min(320px, 26vw)`）；折叠 / 关闭后面板类移除，选项自动回到右侧原位。移动端（≤760px）选项走文档流，清除桌面端的 `left` 避让，面板限高 `min(44vh, 420px)`。对话历史在 lab 展开时提升到 `z-index: 96`，避免被面板盖住。
- **位置**：`styles.css` 第 15 章；`hub.js` `setDialogueLabVisible()` / `setDialogueLabFolded()`。

### 2. 对话中按 Tab 弹出全屏键位面板

- **现象**：对话与选项被模态键位层整体盖住。
- **根因**：Tab 判定位于 `state.dialogueOpen` 分支之前，无条件 `preventDefault()` 后调用 `toggleControlsOverlay()`。
- **处理**：Tab 判定移到对话分支之后；对话期间的 Tab 直接吞掉（`preventDefault` + `stopPropagation`），非对话状态仍保留 Tab 开关、ESC 关闭。
- **位置**：`hub.js` `onKeyDown()`。

### 3. 键位面板期间场景仍可交互 / 关闭后角色走不动

- **现象**：面板打开时还能环顾、调查；关闭后行走控制未恢复。
- **处理**：`toggleControlsOverlay()` 重写为模态语义 —— 打开时记录 `controlsPreviousFrozen = state.frozen`、`setPromptItem(null)`、`disableWalkingControls()`、`setFrozen(true)`、焦点移到关闭按钮；关闭时显式调用 `activateSceneControls(state.active)` 再 `setFrozen(controlsPreviousFrozen)`。同时增加幂等判断（`opening === state.controlsOpen` 直接返回）。
- **回归**：`walkingControlsEnabled` 与 `frozen` 已纳入 `state()` 快照，并作为两条独立断言加入回归工具（这是修复过程中发现并补上的自身回归）。
- **位置**：`hub.js` `toggleControlsOverlay()`、`installDialogueDebugApi().state()`。

### 4. 操作手册死代码链

- **根因**：`howto` / `howtoClose` 等元素已从此前改动的 HTML 中移除，但 `hub.js` 顶部仍 `getElementById` 引用；`setManualOpen()` 首行 `if (!howto ...) return` 使其**永远不会执行**，`state.manualOpen` 恒为 `false`。
- **处理**：删除 `setManualOpen()` 整个函数、`state.manualOpen`、`manualPreviousFrozen` / `manualReturnFocus`、`howto` / `howtoClose` / `uiLayer` / `interaction*` 失效引用及其事件绑定；`refreshHover()`、`onPointerDown()`、切场逻辑统一改判 `state.controlsOpen`。
- **效果**：消除了永不生效的分支与误导性状态字段，无任何行为损失。

### 5. DIALOGUE LAB 状态不同步、选项无法移除

- **分支台词推进后面板停在上一句** → `renderDialogue()` 末尾调用 `syncEditorFromDialogue()`，并加输入框焦点保护（正在输入时不覆盖），新增 `{ force }` 参数供显式刷新。
- **选项文本框留空时旧选项仍在** → `applyDialogueFromEditor()` 改为允许清空 `choices`，同步重置 `renderDialogue()` 的选项渲染；HTML 提示文案改为「每行一个，动作保持；留空可移除全部选项」。

### 6. 立绘加载失败无反馈

- 立绘 `<img id="portraitImage">` 增加加载状态检测 `portraitIsLoaded()`；`.portrait-tag` 成功时显示原始尺寸（如 `PORTRAIT 355×548`），失败时以 `.is-error` 红字显示资源路径。加载状态同时写入诊断区与 `state()` / `json()` 输出。

---

## 三、新增调试能力

### 3.1 `window.__DIALOGUE_DEBUG__`（控制台 / CDP 可直接调用）

| 方法 | 作用 |
| --- | --- |
| `presets()` | 列出 5 个示例对话的 id 与标签 |
| `open(id 或 config, extra?)` | 直接打开对话，无需走到家具前；`extra.text` 可覆盖台词 |
| `close()` / `confirm()` | 关闭 / 推进分支或确认选中项 |
| `select(index)` | 选中第 N 项（循环取模） |
| `state()` | 对话、立绘、面板、冻结、行走控制、历史等状态快照 |
| `portrait(settings)` | 设置 `mode` / `scale` / `x` / `y` 并持久化 |
| `lab(bool)` / `fold(bool)` / `grid(bool)` | 面板开关、折叠、校准网格 |
| `layout()` | 各层实时 bounding box |
| `history()` / `json()` | 历史副本 / 一次性导出（含 URL、视口、布局、状态、历史） |

示例对话：`door`（3 选项）、`furniture`、`hotspot`、`thought`（蓝字独白）、`monologue`（长台词滚动）。全部只使用 `detail` / `leave` 动作，不依赖真实场景物件，任何房间都能复现。

### 3.2 URL 直达参数

| 入口 | 作用 |
| --- | --- |
| `?edit=1` / `?dialogue-lab=1` | 进入页面即展开 DIALOGUE LAB |
| `?dlg=<id>` | 页面就绪后自动打开示例对话；`?dlg=1` 等同 `door` |
| `?text=...` | 覆盖示例台词（需 URL 编码），用于复现任意文本长度 |
| `?grid=1` | 进入页面即开启立绘校准网格 |

`applyDebugQuery()` 挂在 `__PREVIEW_READY__` **之后**，确保 `?dlg=` 打开对话时场景控制已就绪，冻结 / 恢复不会打架。

### 3.3 快捷键与面板控件

- **`F2`**：随时开关 DIALOGUE LAB，对话中也能用，不占用字符输入（该键位已补进 Tab 键位面板）。
- 面板新增：示例对话下拉 + 「打开」、标题栏 `−` 折叠按钮、「立绘校准网格」复选框（40px 网格 + 红色中轴 / 底部基线）、`<pre id="editorDiag">` 实时诊断区（视口、立绘尺寸与加载状态、各层 bounding box、对话来源、历史条数）。
- 「复制 JSON」从原先仅导出立绘与对话，扩展为含视口、布局几何、状态与完整历史。
- 立绘设置持久化 key：`dsh-dialogue-lab-portrait-v1`，默认 `{ mode: 'left', scale: 1.06, x: 0, y: 0 }`。

### 3.4 回归工具 `tools/dialogue-check.mjs`

基于现有 `tools/cdp-client.mjs`，一次性完成：启动页面 → 等待 `__PREVIEW_READY__` → 收集 console / pageerror / 资源失败 → 24 项断言 → 输出 JSON 报告 → 可选截图。检查覆盖布局与命中测试、Tab / F2 / ESC、示例预设、立绘加载、分支推进、长台词滚动、历史、冻结与行走恢复、零异常。断言按入口 URL 与视口自适应期望值（预设选项数、lab 是否展开、移动端是否走文档流），避免把工具假设当成产品缺陷。

---

## 四、验证结果

| 场景 | 命令 | 结果 |
| --- | --- | --- |
| 桌面 1600×900 | `node tools/dialogue-check.mjs --url="http://127.0.0.1:8123/?edit=1&dlg=door" --shot=preview/dialogue-check.png` | **24 / 24 通过** |
| 纯 URL（不展开 lab） | `node tools/dialogue-check.mjs --url="http://127.0.0.1:8123/?dlg=thought"` | **24 / 24 通过** |
| 移动端 430×900 | `node tools/dialogue-check.mjs --width=430 --height=900 --url="http://127.0.0.1:8123/?edit=1&dlg=door" --shot=preview/dialogue-check-mobile.png` | **24 / 24 通过** |

三组均为零 JS 运行时异常、零资源加载失败。截图人工复核确认：立绘完整无裁切、3 个选项全部可见且可点击、对话框与调试面板无重叠；移动端立绘按 `≤760px` 规则隐藏、选项完整可见。

**验证前置条件**：本地预览服务 `127.0.0.1:8123`（保留运行）；工具的 CDP 连接需要带 `--remote-debugging-port=9222` 的浏览器实例。本轮验证使用独立 headless Edge + 独立 `user-data-dir`，已关闭，不影响用户已开窗口。

---

## 五、兼容性与影响面

- **纯前端改动**：不新增依赖、不改构建流程、不改 3D 场景几何 / 贴图 / 渲染管线；3D 场景、房间脚本、资源文件本轮均未触碰。
- **层级约定**（由低到高）：`dialogue-layer 66` → `interact-fx 75` → `controls-overlay 76` → `dialogue-history 80` → `dialogue-editor 95`。例外：lab 展开时对话历史提升到 `96`，保证临时浮层优先于调试面板。后续新增浮层请遵循此序。
- **键盘**：`F2` 被设为全局快捷键，会被 `preventDefault()`；如未来接入浏览器默认 F2 行为需同步调整。对话期间 `Tab` 被吞，属于刻意的模态处理。
- **移动端**：`≤760px` 下立绘默认隐藏（显式选「屏幕正中」时显示）、选项进入文档流、面板高度受限；桌面端避让位移在此媒体查询里被清除。
- **持久化**：立绘调试参数存于 `localStorage`，只影响本机浏览器，不影响打包产物。
- **文档一致性**：README 中回归断言数原写「22 项」，与工具实际执行的 24 项不符，本轮已同步改为 24。

---

## 六、遗留事项与建议

1. **所有改动仍未提交**。建议按「本轮改动」与「此前既有未提交改动」拆成两次提交，避免把对话系统主体、立绘资源与本次修复混在一个 diff 里。
2. `dining/src/room.js`、`residence/src/core.js`、`tools/cdp-client.mjs` 的改动以及 `tools/hud-verify.mjs` 的删除与本轮无关，提交前请单独确认其意图。
3. 回归工具依赖 8123 预览服务与 9222 CDP 端口；若接入 CI，需要把「启动浏览器 + 等待端口就绪」固化成脚本步骤。
4. 示例对话目前只覆盖 5 类形态；后续新增对话分支时，建议同步在 `DIALOGUE_PRESETS` 里加一条，并在 `dialogue-check.mjs` 里补对应断言。

---

## 七、复现命令

```bash
cd single-dorm

# 桌面主回归 + 截图
node tools/dialogue-check.mjs --shot=preview/dialogue-check.png

# 移动端 / 纯 URL 变体
node tools/dialogue-check.mjs --width=430 --height=900 --url="http://127.0.0.1:8123/?edit=1&dlg=door"
node tools/dialogue-check.mjs --url="http://127.0.0.1:8123/?dlg=thought"

# 手动查看
# http://127.0.0.1:8123/?edit=1&dlg=door&grid=1
# 页面中按 F2 开关 DIALOGUE LAB，控制台用 __DIALOGUE_DEBUG__.json() 导出
```
