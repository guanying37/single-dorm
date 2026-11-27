# 住宿区 2F · 验收记录（二期）

日期：2026-11-27
本轮：水平推拉双扇铁门（暗盒 / 无空气墙 / 无穿模）、电梯右手边上下双跑楼梯（去玻璃栏杆 / 铁扶手 / 黑色远端）、休息室 3 入口、B10 / N 杂物间接入现有场景、旧 `/corridor/` 404 修复。

## 范围

| 项目 | 结果 |
| --- | --- |
| 男生区铁门 | 北走廊 x = 49.5；双扇水平推拉，滑入两侧暗盒；关闭挡路，打开后碰撞体整体移走 |
| 女生区铁门 | 南走廊 x = 39.66；同一套双扇水平推拉 / 暗盒 / 无空气墙；女生区最靠近楼梯间的位置 |
| 整门命中 | 每扇门有 2.4 × 2.55 m 不可见命中盒；不再需要瞄准栏杆 |
| 旧铁栅栏 | 东走廊 z = 15.5 的单扇栅栏已删除，读卡器一并移除 |
| 休息室主门 | 东走廊西墙 x = 49.44，z = 15.5；原铁栅栏位置的非电梯墙 |
| 男生区加密门 | 北走廊南墙 x = 28，2.8 × 2.6 m；已解锁 |
| 女生区加密门 | 南走廊北墙 x = 28，2.8 × 2.6 m；已解锁 |
| 休息室回程 | 进入时记录主门 / 男生区 / 女生区来源；主门 E 回对应门前 |
| 休息室外走廊 | 不再使用；切场落在休息室大门内侧 `x=-15.25, z=0` |
| 楼梯间 | 电梯右手边 / 南侧 x 51.9–56.1，z 21.3–24.5；去掉玻璃 / 栏杆；上下双跑；铁扶手；远端纯黑东墙 + 暗光明暗渐变；梯口平台可进入，不能攀爬 |
| 黑屏 | 楼梯间西侧梯口；E 弹出礼堂 / 1F 选择；1F 黑屏切到现有学生餐厅；礼堂 3D 场景未建时显示「场景尚未接入」 |
| B10 | 北走廊 x = 46.98；E 进入现有 `SingleDormScene`；宿舍门 E 回 B10 门前 |
| N 杂物间 | 北走廊 x = 54；E 进入现有 `StorageScene`；杂物间门 E 回 N 门前 |
| 其余宿舍 | 17 扇门保持关闭，提示暂未开放 |
| 旧 `/corridor/` | 静态重定向到 `/#residence`，本地 / 公开均返回 200 |

## 性能

| 指标 | 独立页 |
| --- | --- |
| draw calls（hero） | 46 |
| triangles | 15,200 |
| batches | 26 |
| interactives | 30 |
| textures | 8 |
| FPS | 42–49（1600 × 900，headless 实测） |

同页 hub：10 个场景；B10 / 杂物间切场后使用现有场景实例；1600 × 900 预热后约 50–60 FPS。

## 交互回归

- `gate.boys` / `gate.girls`：平板解锁时 E 开 / 关；锁定时返回 `{ locked: true, tablet: true }`；整扇门命中。
- `door.room.b10`：E 切到 `dorm`，相机 `x=0.02, z=0.92, yaw=-0.19`；宿舍门 E 回 `residence`，相机 `x=46.98, z=7.1, yaw=0`。
- `storage.n`：E 切到 `storage`；杂物间门 E 回 `residence`，相机 `x=54, z=7.1, yaw=0`。
- `portal.lounge.boys` / `girls` / `main`：切到 `lounge`，相机 `x=-15.25, z=0, yaw=-π/2`；主门 E 回对应入口。
- `transit.stair`：返回 `{ choice: 'stair' }`；弹出选择；1F 黑屏后切到 `dining`（`x=3.5, z=7.4`，学生餐厅）；礼堂显示「场景尚未接入」；返回按钮恢复。
- `gate.boys` 关闭时玩家停在 x≈49.1；打开后从 x=48.2 直走到 x≈55.0，碰撞体位于 `x=-1000, z=-1000`；无空气墙。
- 旧 `gate.iron`、`door.stair`、`portal.lounge` 不再存在。

## 截图

`preview/final/` 23 张主预览（另有 6 张旧链接兼容别名）：hero、north-corridor、b10-door / b10-model、storage-door / storage-model、gate-boys / gate-boys-open、gate-girls / gate-girls-locked、lounge-boys / lounge-girls / main-lounge、male-facilities / male-shower / male-wc、female-facilities、stair、lift、east-corridor、south-corridor、lounge-arrival、hub。

## 已知边界

- 1F 已经接到现有学生餐厅场景；礼堂的 3D 场景尚未建模，只保留黑屏提示与接口。
- 休息室场景内部仍是原有模型；本轮只改入口、回程和落点。
- 楼梯间只做到梯口平台与可见双跑：玩家可进入平台看上行 / 下行梯段，不能攀爬；远端东墙全黑，另一侧墙壁不可见。
- 未建宿舍 / 湿区 / 电梯井仍以深色背板封闭。
