# 住宿区 2F

按设计图集 **A-02「住宿区 2F」** 修正后的宿舍层：**56.4 × 30.4 m**，包含北侧 10 间男生宿舍、南侧 8 间女生宿舍、北 / 东 / 南三面 2.4 m 走廊、西侧男女淋浴与厕所、东侧核心筒、两扇全宽铁门，以及 3 个接入现有「生活区二层休息厅」的入口。

**范围约定**：除 **B10** 与 **N 杂物间** 外，宿舍、淋浴间、厕所、电梯井都不建内部，只保留门 / 门套 / 门禁。B10 与 N 杂物间直接接入建模库中已经存在的两个场景：

- B10 → 现有 **单人宿舍**（`single-dorm/src/scene.js`，`SingleDormScene`）；
- N 杂物间 → 现有 **杂物间**（`single-dorm/storage/src/scene.js`，`StorageScene`）。

楼梯间按最新要求移到 **电梯右手边（面朝电梯时的南侧）**，去掉旧玻璃 / 栏杆；现在是 **上下双跑** 的开放梯口：白色大理石踏步、**铁扶手**、梯口平台可进入，远端东墙纯黑并用顶部暗光形成由外到内的明暗渐变；另一侧墙壁看不见，整体保持阴暗。梯口黑屏可交互切入礼堂 / 1F，其中 **1F 直接进入现有学生餐厅场景**，礼堂暂时只有黑屏提示。

## 平面与修正

| 区域 | 位置 / 尺寸 | 说明 |
| --- | --- | --- |
| 男生宿舍 B01–B10 | 北侧，x 0.3–49.5，z 0.3–5.9 | 10 间，4.8 × 5.6 m；**只开放最深处 B10**，门后接入现有单人宿舍场景 |
| 女生宿舍 G01–G08 | 南侧，x 0.3–39.66，z 24.5–30.1 | 8 间；门保持关闭 |
| 北走廊 | x 0.3–56.1，z 5.9–8.3 | 净宽 2.4 m；南墙西端是男淋浴 / 男厕所门，x = 28 是男生区加密休息室门 |
| 南走廊 | x 0.3–56.1，z 22.1–24.5 | 净宽 2.4 m；北墙西端是女淋浴 / 女厕所门，x = 28 是女生区加密休息室门 |
| 东走廊 | x 49.5–51.9，z 8.3–24.5 | 核心筒通道；西墙 z = 15.5 是休息室主门，东墙是电梯门与楼梯间开口 |
| 男生区铁门 | 北走廊 x = 49.5，z 5.9–8.3 | 全宽 2.4 × 2.55 m；分隔男生宿舍与 N 杂物间 / 核心筒；学生平板 |
| 女生区铁门 | 南走廊 x = 39.66，z 22.1–24.5 | 全宽 2.4 × 2.55 m；位于女生区最靠近楼梯间的一侧；学生平板 |
| 休息室主门 | 东走廊西墙 x = 49.44，z = 15.5 | 2.8 × 2.6 m；位于原铁栅栏位置的非电梯墙，切到现有休息室 |
| 男生区加密门 | 北走廊南墙 x = 28，z = 8.3 | 2.8 × 2.6 m；与休息室主门同规格；已解锁，双向 |
| 女生区加密门 | 南走廊北墙 x = 28，z = 22.1 | 2.8 × 2.6 m；与休息室主门同规格；已解锁，双向 |
| 楼梯间 | x 51.9–56.1，z 21.3–24.5 | 电梯 **右手边 / 南侧**；无玻璃、无栏杆；开放梯口平台；上行 / 下行双跑；铁扶手；远端黑墙 + 暗光渐变；不可攀爬 |
| 电梯 | x 51.9–56.1，z 16.0–21.3 | 双扇电梯门 + 呼叫面板；不建井道 |
| N 杂物间 | x 51.9–56.1，z 0.3–5.9 | 门后接入现有杂物间场景 |
| 楼梯黑屏 | 楼梯间西侧梯口，z ≈ 22.9 | 黑屏视觉；E 选择「礼堂 / 1F」；1F 黑屏切入现有学生餐厅 |

**删掉**：洗衣房、东南角女生储物间、右侧屋面 / 设备平台。**保留**：N 杂物间。大厅左下角的穿模属于原图问题，未处理。

### 与旧版的差异

- 旧东走廊中段的 **单扇铁栅栏** 已删除，改为两扇全宽水平推拉铁门：男生区 / N 杂物间分界、女生区 / 楼梯间分界。
- 铁门命中体改成 **整扇门** 的不可见盒子，不再需要瞄准栏杆。
- 每扇铁门是 **双扇水平推拉**：关闭时在门洞合拢，开启时左右门扇分别滑进两侧暗盒；滑动过程不会旋转穿墙。
- 铁门打开后碰撞体整体移走，不再留下 1 mm 的“空气墙”；关闭时恢复整门阻挡。
- 旧北走廊 x = 10.2 的休息室门已删除；主门移到东走廊西墙原铁栅栏位置（非电梯方向）。另在男生区、女生区各加一扇 2.8 × 2.6 m 加密门。
- 休息室外的楼梯厅走廊不再使用；切换场景时直接落到休息室大门内侧门前。
- 旧右下角楼梯间及其防火门已删除；新楼梯间在 **电梯右手边**，去掉玻璃 / 栏杆，改为上下双跑开放梯口。
- B10 与 N 杂物间的自建内部已删除，改为接入现有 **单人宿舍** / **杂物间** 场景。

## 门与交互

| id | 位置 | 状态 / 行为 |
| --- | --- | --- |
| `door.room.b01`–`b09` | 北走廊北墙 | 关闭；「男生宿舍 01…09 · 暂未开放」 |
| `door.room.b10` | 北走廊北墙 x = 46.98 | **已开放**；E 进入现有单人宿舍场景；场景内宿舍门 E 可返回 B10 门前 |
| `door.room.g01`–`g08` | 南走廊南墙 | 关闭；「女生宿舍 01…08 · 暂未开放」 |
| `door.shower.male` / `door.wc.male` | 北走廊南墙 x = 2.5 / 7.14 | 关闭；预留空间 |
| `door.shower.female` / `door.wc.female` | 南走廊北墙 x = 2.5 / 7.14 | 关闭；预留空间 |
| `storage.n` | 北走廊北墙 x = 54 | 已解锁；E 进入现有杂物间场景；杂物间内侧门 E 可返回 N 门前 |
| `elevator.call` | 东走廊东墙 z = 17.95 | 锁定；「电梯 · 需管理员刷卡」 |
| `portal.lounge.main` | 东走廊西墙 x = 49.44，z = 15.5 | 休息室主门；E 进入现有休息室 |
| `portal.lounge.boys` | 北走廊南墙 x = 28 | 男生区加密门；已解锁；E 进入休息室 |
| `portal.lounge.girls` | 南走廊北墙 x = 28 | 女生区加密门；已解锁；E 进入休息室 |
| `gate.boys` | 北走廊 x = 49.5 | 双扇水平推拉铁门；平板验证后 E 开 / 关；整扇门可命中；开后无空气墙 |
| `gate.girls` | 南走廊 x = 39.66 | 双扇水平推拉铁门；平板验证后 E 开 / 关；整扇门可命中；开后无空气墙 |
| `transit.stair` | 楼梯间西侧梯口 | E 弹出「礼堂 / 1F」选择；**1F 切到现有学生餐厅场景**；礼堂场景未建时显示「场景尚未接入」 |

共 **30 个可交互对象**：18 扇宿舍门（B10 为场景门）+ 4 扇湿区门 + N 杂物间门 + 电梯呼叫 + 3 个休息室入口 + 2 扇铁门 + 1 个楼梯黑屏。

休息室采用来源记录：从主门 / 男生区 / 女生区进入，休息室大门 E 会回到对应入口门前，形成双向。

## 学生平板

- 全局状态在 `single-dorm/src/tablet.js`，默认 **已解锁**，持久化在 `localStorage`（`dsh.studentTablet.unlocked`）。
- 两扇铁门都由平板控制；锁定时按 E 提示「铁门 · 需刷学生平板」。
- 调试：`window.__PREVIEW__.tablet.lock()` / `.unlock()` / `.set(true|false)`；URL 参数 `?tablet=0` / `?tablet=1`。
- 独立页：`window.__RESIDENCE__.tablet` 同样可用。

## 运行

```text
同页预览：http://127.0.0.1:8123/#residence
独立预览：http://127.0.0.1:8123/residence/standalone.html
旧 /corridor/ 链接会重定向到 /#residence
```

操作：WASD 移动，Shift 加速，鼠标环顾，E 开门 / 刷卡 / 切场，MMB 回正，F11 全屏。

## 性能

- 独立页 hero：**46 draw calls / 15,200 三角面 / 26 静态合批 / 30 个交互 / 8 个纹理对象**（1600 × 900）。
- 同页 hub 共用 10 个场景纹理池；独立页实测约 **42–49 FPS**（新楼梯 / 推拉门后），1600 × 900。
- 走廊 / 门厅 / 楼梯 / 两个场景门补光共 **19 盏点光** + 1 盏垂直主光；无后处理；阴影 2048²；`shadowMap.autoUpdate = false`。

## 预览

| | |
| --- | --- |
| ![hero](preview/final/hero.png) | ![北走廊](preview/final/north-corridor.png) |
| ![B10 门](preview/final/b10-door.png) | ![B10 接入的现有单人宿舍](preview/final/b10-model.png) |
| ![N 杂物间门](preview/final/storage-door.png) | ![N 杂物间接入的现有杂物间](preview/final/storage-model.png) |
| ![男生区铁门](preview/final/gate-boys.png) | ![男生区铁门打开](preview/final/gate-boys-open.png) |
| ![女生区铁门](preview/final/gate-girls.png) | ![女生区铁门锁定时](preview/final/gate-girls-locked.png) |
| ![男生区加密门](preview/final/lounge-boys.png) | ![女生区加密门](preview/final/lounge-girls.png) |
| ![休息室主门](preview/final/main-lounge.png) | ![男区两扇门](preview/final/male-facilities.png) |
| ![男淋浴门](preview/final/male-shower-door.png) | ![男厕所门](preview/final/male-wc-door.png) |
| ![女区两扇门](preview/final/female-facilities.png) | ![楼梯间](preview/final/stair.png) |
| ![电梯门](preview/final/lift.png) | ![东走廊](preview/final/east-corridor.png) |
| ![南走廊](preview/final/south-corridor.png) | ![到达休息室大门内侧](preview/final/lounge-arrival.png) |
| ![同页 HUD](preview/final/hub.png) | |

## 文件与工具

```text
residence/
├─ index.html / standalone.html
├─ src/
│  ├─ config.js      # 全部坐标、门、灯光、起点
│  ├─ build.js       # 墙 / 地 / 顶 / 门套辅助
│  ├─ room.js        # 走廊壳、18 扇宿舍门、4 扇湿区门、3 个休息室门、N 门
│  ├─ core.js        # 两扇铁门、电梯门、楼梯间 / 黑屏
│  ├─ scene.js       # 场景工厂、碰撞、交互、平板同步
│  ├─ player.js      # 第一人称移动
│  ├─ textures.js / materials.js
│  └─ main.js
├─ tools/check.mjs   # 无报错 + 截图
├─ tools/capture.mjs # 确定性机位
└─ preview/final/
```

```powershell
node tools/check.mjs
node tools/capture.mjs final 9231
```

- 独立页 API：`window.__RESIDENCE__`。
- 同页 API：`window.__PREVIEW__`，`interact(id)` 可直接触发对应交互（供验证用）。
