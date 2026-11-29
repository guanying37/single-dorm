# danganronpa-plan-drawing

把弹丸论破风格的手绘校区草图转成**米制 Canvas 2D 设计图集**的 skill：平面、南面视图、尺寸链、比例尺、A2 打印、4× 高清放大与自检。

## 适用

- 6 张手绘草图：生活区 1F / 住宿区 2F / 礼堂 3F / 剖面 / 休憩区 1F / 2F；
- 已有 Three.js 模型，需要把真实尺寸嵌进图纸；
- 需要判断上下层楼梯电梯同轴、礼堂支撑柱、隐藏电梯、封闭环廊；
- 需要网页点击放大后文字仍清晰。

## 不适用

- 3D 场景几何、灯光、碰撞、性能：读 `danganronpa-adv-3d`；
- 施工图深度：本 skill 产出的是方案设计图，不是施工图。

## 结构

```text
danganronpa-plan-drawing/
├─ SKILL.md
├─ README.md
├─ references/
│  ├─ canvas-drawing-system.md
│  ├─ school-plan-data.md
│  ├─ south-elevation-rules.md
│  └─ self-check.md
└─ templates/
   ├─ sheet-spec.yaml
   └─ elevation-brief.md
```

## 快速使用

1. 读 `references/school-plan-data.md`，确认已建模型尺寸和房间编号。
2. 用 `templates/sheet-spec.yaml` 建房间表；先定轴网，再填家具。
3. 读 `references/canvas-drawing-system.md` 选比例、墙厚、图签、放大方式。
4. 画礼堂南面视图前，读 `references/south-elevation-rules.md`。
5. 出图前按 `references/self-check.md` 跑一遍。
6. 输出 6 张 PNG + `overview.jpg` + A2 PDF + `index.html`。

## 当前案例

`single-dorm/design-atlas/`：

- A-01 生活区 1F；
- A-02 住宿区 2F；
- A-03 休憩区 1F；
- A-04 休憩区 2F；
- A-05 礼堂 3F；
- A-06 礼堂南面视图（五根支撑柱、中心隐藏电梯、两侧楼梯电梯、封闭环廊）。

## 安装

把整个目录放到 DSH skill 扫描根之一：

- 用户级：`~/.dsh/skills/danganronpa-plan-drawing`
- 项目级：`<project>/.dsh/skills/danganronpa-plan-drawing`
- 或配置 `customSkillDirs`

目录名与 frontmatter `name` 必须一致。
