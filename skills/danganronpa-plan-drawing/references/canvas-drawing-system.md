# Canvas 图纸绘制系统

## 1. 画布与比例

所有图集共用 A2 横向逻辑画布：

```js
const W = 1800;
const H = 1273;                 // 1800 / 1273 ≈ 1.414，接近 A2
const MM = W / 594;             // 1800 px / 594 mm ≈ 3.0303 px/mm
const PXM = (denom) => (1000 / denom) * MM;

const S150 = PXM(150);          // ≈ 20.202 px/m
const S200 = PXM(200);          // ≈ 15.152 px/m
```

- 平面统一 **1:150**；南面视图也统一 **1:150**，便于横向比较。
- 若确有长剖面，可用 1:200，但必须在该图标题、比例尺、图签三处一致。
- **不要**按每张图自适应缩放；同一图集统一比例才有可比性。
- 图形按米绘制，屏幕像素只由 `PXM` 决定。

### 坐标约定

- `x` 向东，`y` 向南，原点在建筑外轮廓西北角。
- `t.X(x)`、`t.Y(y)`、`t.W(v)` 做米→像素转换。
- 墙体、房间、家具、标签全部用米坐标；不要混用像素。
- 南面视图/立面用 `Y(y) = OY - y * S`，`y` 向上。

## 2. 图纸构成

每张 1800 × 1273 图：

1. 纸底、细网格、双线图框、四角套准线；
2. 左上图号红块 + 图名 + 英文副题；
3. 右上比例、单位、REV、日期；
4. 中央平面/立面；
5. 右侧/下方设计校核、图例、面积、标题栏；
6. 左下比例尺；平面图右上北箭头（南面视图不要北箭头，标「南」）。

标题栏至少包含：

- 图号、图名、比例、日期、绘制、复核、REV；
- 「依据：手绘草图 1–6 + 已建 3D 模型」；
- 「已自检」章。

## 3. 墙体与洞口

### 墙厚

| 类型 | 厚度 |
|---|---|
| 外墙 | 300 mm |
| 内墙/隔墙 | 120 mm |
| 礼堂环廊内墙 | 200 mm |
| 礼堂外壳 | 400 mm |

### 绘制顺序

1. 房间地板色块；
2. 家具（墙会压住的部分先画）；
3. 墙体填充；
4. 门/窗洞口：用纸色切墙；
5. 门扇、开启弧、窗线；
6. 房间标签；
7. 尺寸链、比例尺、图签。

### 门

- 平开门：铰链点 + 门扇线 + 90° 圆弧；弧线用红色。
- 双开门：两扇各 1/2 宽，从两端起弧。
- 电梯：井道矩形 + X + 滑门线，不画平开弧。
- 传菜口：无门洞口 + 柜台线，用金色。
- 铁栏门：门洞 + 竖向栏条 + 刷卡盒。
- 公共门宽：1.8–2.4 m；房间 1.2 m；宿舍 0.9 m。

### 窗

- 水平窗：切墙 + 2～3 条蓝色细线 + 两端定位线。
- 垂直窗：同理旋转。
- 封死的墙**不能**画窗；礼堂环廊外侧墙是典型例子。

## 4. 房间标签

- 小房间：字母徽章 + 名称 + 面积，紧凑版。
- 大房间：徽章 + 名称 + 副题（尺寸/功能）+ 面积。
- 标签必须有纸色底，避免压在家具/洁具上不可读。
- 标签不放在门弧、洁具、设备正上方；必要时移到房间左上角。
- 面积按净尺寸计算，保留 1 位小数；异形房间用多边形面积。

## 5. 尺寸链

- 顶部：总尺寸 + 分段尺寸链（房间净宽/开间）。
- 左侧：总尺寸 + 层高/进深。
- 分段尺寸的起止点必须真实对应墙面/墙中线，不能只写近似值。
- 尺寸文字加纸色底，放在尺寸线外侧。
- 图内标注单位统一 m；面积 ㎡。

## 6. 高清放大（4× 重绘）

**不要**把 `canvas.toDataURL()` 放进 `<img>` 再 CSS 放大，文字必糊。

正确做法：

```js
// prepare 支持强制倍率
function prepare(canvas) {
  const forced = window.__ATLAS_FORCE_SCALE__;
  const dpr = forced || (window.__ATLAS_EXPORT__ ? 1 : Math.min(2, devicePixelRatio || 1));
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function drawSheet(id, targetCanvas = null, forcedScale = null) {
  const canvas = targetCanvas || document.getElementById(id);
  if (forcedScale) {
    const prev = window.__ATLAS_FORCE_SCALE__;
    window.__ATLAS_FORCE_SCALE__ = forcedScale;
    SHEETS[id](canvas);
    window.__ATLAS_FORCE_SCALE__ = prev;
  } else {
    SHEETS[id](canvas);
  }
}
```

灯箱：

- 用 `<canvas id="lightboxCanvas">`，不要 `<img>`；
- 打开时 `drawSheet(id, canvas, 4)`，得到 7200 × 5092；
- CSS `max-width:100%; max-height:calc(100vh - 90px)`；
- 缩放上限 4×，超过 4× 会开始插值；
- 关闭时把 canvas 宽高重置为 1800 × 1273，释放内存。

## 7. 打印 / A2 / PDF

```css
@page { size: A2 landscape; margin: 8mm; }   /* 必须在顶层 */

@media print {
  .hero, .brief-grid, .audit, .sheet-index, .principles { display: none !important; }
  .sheet-card { page-break-before: always; }
  .sheet-card:first-child { page-break-before: auto; }
  .canvas-shell canvas { width: auto; height: 344mm; max-width: 100%; }
}
```

- Chrome/Edge 的 `--print-to-pdf` 默认可能是 Letter，必须显式指定 A2 纸宽高测试；
- 用 CDP `Page.printToPDF` 的 `paperWidth: 23.386, paperHeight: 16.535`（英寸）验证 6 页；
- 若 `printToPDF` 在 2× 下卡住，用 1× 打印；或者直接用最终 6 张 PNG 合成 A2 PDF：

```python
pages = [Image.open(p).convert("RGB") for p in files]
pages[0].save("atlas.pdf", "PDF", resolution=77.0,
              save_all=True, append_images=pages[1:])
```

## 8. 常见 CSS/JS 坑

| 现象 | 原因 | 修复 |
|---|---|---|
| 画布全白 | `<article id="a01">` 与 `<canvas id="a01">` 重名 | 文章锚点改 `sheet-a01` |
| 第二张起空白 | `forEach(drawSheet)` 把 index 传进 targetCanvas | `.forEach(id => drawSheet(id))` |
| 放大文字糊 | `<img>` + CSS scale | 4× 重绘到 canvas |
| 打印 18 页 | `@page` 在 `@media print` 内不生效 | 移到顶层 |
| 整页巨型色块 | 函数参数顺序错，填充高度几十米 | 渲染后看整页截图 |
| 图签压字 | 版心/标题栏没留安全边 | 图签 430 × 270，正文留 15 px |
| 比例尺不对 | 图内用自适应缩放 | 固定 `PXM(150)` |
