import * as THREE from 'three';
import { mulberry32 } from '../../shared/utils.js';
import { FLOOR } from './config.js';

/* ------------------------------------------------------------------ *
 * 程序化材质贴图。
 *
 * 地下游戏厅不引入任何外部图片：粗糙水泥、红砖、锈蚀铁皮、磨损漆面、
 * 反光地砖、皮沙发、街机屏幕、LED 点阵与霓虹环境球全部在浏览器内
 * 生成。屏幕内容只做抽象几何和光点，不写任何文字。
 * ------------------------------------------------------------------ */

function createCanvas(width, height = width) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function makeTexture(canvas, {
  repeat = 1,
  srgb = true,
  anisotropy = 4,
  wrap = true,
} = {}) {
  const texture = new THREE.CanvasTexture(canvas);
  if (wrap) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
  } else {
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
  }
  texture.repeat.set(repeat, repeat);
  texture.anisotropy = anisotropy;
  texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function addGrain(ctx, width, height, rng, amount = 8) {
  const image = ctx.getImageData(0, 0, width, height);
  const data = image.data;
  for (let i = 0; i < data.length; i += 4) {
    const delta = (rng() - 0.5) * amount;
    data[i] = Math.max(0, Math.min(255, data[i] + delta));
    data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + delta));
    data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + delta));
  }
  ctx.putImageData(image, 0, 0);
}

function blotches(ctx, size, rng, colors, count = 90, radiusMin = 20, radiusMax = 150) {
  for (let i = 0; i < count; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    const radius = radiusMin + rng() * (radiusMax - radiusMin);
    const gradient = ctx.createRadialGradient(x, y, 2, x, y, radius);
    gradient.addColorStop(0, colors[Math.floor(rng() * colors.length)]);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
}

function crackLine(ctx, rng, size, color, width = 1) {
  let x = rng() * size;
  let y = rng() * size;
  let angle = rng() * Math.PI * 2;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x, y);
  const segments = 5 + Math.floor(rng() * 8);
  for (let i = 0; i < segments; i += 1) {
    angle += (rng() - 0.5) * 0.8;
    x += Math.cos(angle) * (8 + rng() * 30);
    y += Math.sin(angle) * (8 + rng() * 30);
    ctx.lineTo(x, y);
    if (rng() > 0.7) {
      const bx = x;
      const by = y;
      const ba = angle + (rng() > 0.5 ? 1 : -1) * (0.4 + rng() * 0.7);
      ctx.lineTo(bx + Math.cos(ba) * (4 + rng() * 14), by + Math.sin(ba) * (4 + rng() * 14));
      ctx.moveTo(x, y);
    }
  }
  ctx.stroke();
}

function concreteCanvas(size, rng) {
  const canvas = createCanvas(size);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#242028';
  ctx.fillRect(0, 0, size, size);
  blotches(ctx, size, rng, [
    'rgba(88,79,92,0.12)',
    'rgba(10,7,13,0.18)',
    'rgba(62,51,65,0.12)',
    'rgba(126,113,125,0.055)',
  ], 120, 25, 180);

  for (let i = 0; i < 6500; i += 1) {
    const tone = rng();
    ctx.fillStyle = tone > 0.64
      ? `rgba(196,181,198,${0.03 + rng() * 0.07})`
      : `rgba(6,4,9,${0.04 + rng() * 0.08})`;
    const r = 0.4 + rng() * 1.6;
    ctx.fillRect(rng() * size, rng() * size, r, r);
  }

  for (let i = 0; i < 8; i += 1) {
    crackLine(ctx, rng, size, 'rgba(5,3,7,0.28)', 0.7 + rng() * 1.4);
  }
  for (let i = 0; i < 7; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    const w = 2 + rng() * 16;
    const h = 20 + rng() * 80;
    const drip = ctx.createLinearGradient(x, y, x, y + h);
    drip.addColorStop(0, 'rgba(9,6,11,0.22)');
    drip.addColorStop(1, 'rgba(9,6,11,0)');
    ctx.fillStyle = drip;
    ctx.fillRect(x, y, w, h);
  }
  addGrain(ctx, size, size, rng, 12);
  return canvas;
}

function brickCanvas(size, rng) {
  const canvas = createCanvas(size);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#171318';
  ctx.fillRect(0, 0, size, size);
  const rows = 8;
  const brickH = size / rows;
  const brickW = brickH * 2.15;
  for (let row = 0; row < rows; row += 1) {
    const offset = row % 2 ? -brickW / 2 : 0;
    for (let col = -1; col < Math.ceil(size / brickW) + 1; col += 1) {
      const x = col * brickW + offset + 2;
      const y = row * brickH + 2;
      const shade = 0.55 + rng() * 0.45;
      const r = Math.floor(78 * shade + rng() * 18);
      const g = Math.floor(43 * shade + rng() * 10);
      const b = Math.floor(39 * shade + rng() * 9);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, brickW - 4, brickH - 4);
      ctx.fillStyle = `rgba(255,180,144,${0.02 + rng() * 0.04})`;
      ctx.fillRect(x + 2, y + 2, brickW - 9, 2);
      ctx.fillStyle = `rgba(0,0,0,${0.06 + rng() * 0.11})`;
      ctx.fillRect(x, y + brickH - 7, brickW - 4, 3);
    }
  }
  blotches(ctx, size, rng, [
    'rgba(12,7,10,0.3)',
    'rgba(93,76,67,0.08)',
    'rgba(45,26,22,0.26)',
  ], 45, 30, 150);
  for (let i = 0; i < 2600; i += 1) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,226,204,0.025)';
    ctx.fillRect(rng() * size, rng() * size, 1 + rng() * 3, 1 + rng() * 2);
  }
  addGrain(ctx, size, size, rng, 10);
  return canvas;
}

function rustMetalCanvas(size, rng) {
  const canvas = createCanvas(size);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#343238';
  ctx.fillRect(0, 0, size, size);
  blotches(ctx, size, rng, [
    'rgba(116,61,30,0.22)',
    'rgba(161,80,34,0.15)',
    'rgba(33,28,29,0.25)',
    'rgba(190,119,58,0.08)',
  ], 95, 12, 140);
  for (let i = 0; i < 140; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    const radius = 0.5 + rng() * 5;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(169,82,34,0.42)' : 'rgba(25,19,19,0.45)';
    ctx.beginPath();
    ctx.ellipse(x, y, radius * (0.5 + rng()), radius, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(205,205,210,0.09)';
  for (let i = 0; i < 32; i += 1) {
    ctx.lineWidth = 0.5 + rng() * 1.4;
    ctx.beginPath();
    const x = rng() * size;
    const y = rng() * size;
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 80, y + (rng() - 0.5) * 18);
    ctx.stroke();
  }
  addGrain(ctx, size, size, rng, 15);
  return canvas;
}

function cabinetSkinCanvas(size, rng) {
  const canvas = createCanvas(size);
  const ctx = canvas.getContext('2d');
  const paint = ctx.createLinearGradient(0, 0, 0, size);
  paint.addColorStop(0, '#d9dbe2');
  paint.addColorStop(0.5, '#c7cad3');
  paint.addColorStop(1, '#b7bac4');
  ctx.fillStyle = paint;
  ctx.fillRect(0, 0, size, size);
  // 新机台漆面：只有极细的金属粉与均匀色差，没有划痕、掉漆、锈斑。
  for (let i = 0; i < 1800; i += 1) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.055)' : 'rgba(42,45,53,0.04)';
    ctx.fillRect(rng() * size, rng() * size, 0.7 + rng() * 1.8, 0.7 + rng() * 1.8);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.16);
  ctx.lineTo(size, size * 0.16);
  ctx.stroke();
  addGrain(ctx, size, size, rng, 2);
  return canvas;
}

function boardCanvas(size, rng) {
  const canvas = createCanvas(size);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#4a3428';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 130; i += 1) {
    const y = rng() * size;
    ctx.strokeStyle = rng() > 0.35 ? 'rgba(30,18,13,0.22)' : 'rgba(190,142,102,0.1)';
    ctx.lineWidth = 0.5 + rng() * 2.6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= size; x += 20) {
      ctx.lineTo(x, y + Math.sin(x * 0.025 + i * 1.9) * (1.2 + rng() * 2.2));
    }
    ctx.stroke();
  }
  for (let i = 0; i < 3; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    ctx.strokeStyle = 'rgba(24,12,9,0.2)';
    for (let r = 4; r < 18; r += 4) {
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.8, r, rng(), 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  addGrain(ctx, size, size, rng, 8);
  return canvas;
}

function leatherCanvas(size, rng, palette) {
  const canvas = createCanvas(size);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = palette.base;
  ctx.fillRect(0, 0, size, size);
  // 新皮革：均匀底色、细密粒面与柔和顶光，没有大块色斑、裂纹、破口或磨损白痕。
  for (let i = 0; i < 10000; i += 1) {
    ctx.fillStyle = rng() > 0.46 ? palette.light : palette.dark;
    ctx.globalAlpha = 0.035 + rng() * 0.055;
    ctx.fillRect(rng() * size, rng() * size, 0.6 + rng() * 1.3, 0.6 + rng() * 1.3);
  }
  ctx.globalAlpha = 1;
  const sheen = ctx.createLinearGradient(0, 0, size, size);
  sheen.addColorStop(0, 'rgba(255,255,255,0.085)');
  sheen.addColorStop(0.42, 'rgba(255,255,255,0.01)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.02)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, size, size);
  addGrain(ctx, size, size, rng, 1);
  return canvas;
}

function floorCanvas(size, rng) {
  const canvas = createCanvas(size);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#07070b';
  ctx.fillRect(0, 0, size, size);
  // 大块黑色陶瓷砖，轻微反射不均。
  const gradient = ctx.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, 'rgba(29,27,38,0.26)');
  gradient.addColorStop(0.46, 'rgba(5,5,9,0.04)');
  gradient.addColorStop(1, 'rgba(24,20,36,0.22)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  blotches(ctx, size, rng, [
    'rgba(52,31,84,0.12)',
    'rgba(0,0,0,0.16)',
    'rgba(101,99,112,0.035)',
  ], 36, 20, 100);
  // 新铺黑色亮面砖：只保留极淡的釉面光影，不做鞋印和划痕。
  for (let i = 0; i < 80; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    ctx.strokeStyle = rng() > 0.5 ? 'rgba(180,176,194,0.035)' : 'rgba(2,2,4,0.08)';
    ctx.lineWidth = 0.4 + rng() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 35, y + (rng() - 0.5) * 35);
    ctx.stroke();
  }
  // 砖缝：靠近贴图边缘，平铺后每 1.2 m 一条。
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.lineWidth = 9;
  ctx.strokeRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(124,68,188,0.12)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(6, 6, size - 12, size - 12);
  addGrain(ctx, size, size, rng, 3);
  return canvas;
}

function floorRoughCanvas(size, rng) {
  const canvas = createCanvas(size);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(0, 0, size, size);
  blotches(ctx, size, rng, [
    'rgba(130,130,130,0.28)',
    'rgba(8,8,8,0.4)',
    'rgba(80,80,80,0.2)',
  ], 70, 12, 110);
  for (let i = 0; i < 180; i += 1) {
    ctx.strokeStyle = rng() > 0.5 ? 'rgba(180,180,180,0.16)' : 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 0.5 + rng() * 1.2;
    ctx.beginPath();
    const x = rng() * size;
    const y = rng() * size;
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 50, y + (rng() - 0.5) * 50);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(224,224,224,0.65)';
  ctx.lineWidth = 14;
  ctx.strokeRect(0, 0, size, size);
  addGrain(ctx, size, size, rng, 12);
  return canvas;
}

function floorEmissiveCanvas(size, rng) {
  const canvas = createCanvas(size);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);
  const purple = [FLOOR.seamGlow >> 16 & 255, FLOOR.seamGlow >> 8 & 255, FLOOR.seamGlow & 255];
  const drawSeam = (x1, y1, x2, y2) => {
    const grad = ctx.createLinearGradient(x1, y1, x2, y2);
    grad.addColorStop(0, `rgba(${purple[0]},${purple[1]},${purple[2]},0.9)`);
    grad.addColorStop(1, `rgba(${purple[0]},${purple[1]},${purple[2]},0.45)`);
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(${purple[0]},${purple[1]},${purple[2]},0.18)`;
    ctx.lineWidth = 8;
    ctx.stroke();
  };
  drawSeam(2, 0, 2, size);
  drawSeam(0, 2, size, 2);
  drawSeam(size - 2, 0, size - 2, size);
  drawSeam(0, size - 2, size, size - 2);
  // 破碎的荧光细线，只在局部；不形成文字。
  for (let i = 0; i < 9; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    ctx.strokeStyle = `rgba(${purple[0]},${purple[1]},${purple[2]},${0.12 + rng() * 0.18})`;
    ctx.lineWidth = 0.6 + rng() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 45, y + (rng() - 0.5) * 45);
    ctx.stroke();
  }
  return canvas;
}

function leatherPalette(name) {
  if (name === 'amber') {
    return {
      base: '#5c3826',
      light: 'rgba(190,128,79,0.15)',
      dark: 'rgba(24,10,6,0.28)',
    };
  }
  return {
    base: '#4d2025',
    light: 'rgba(176,103,91,0.13)',
    dark: 'rgba(16,5,7,0.3)',
  };
}

function glowCanvas(size) {
  const canvas = createCanvas(size);
  const ctx = canvas.getContext('2d');
  const half = size / 2;
  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.16, 'rgba(255,255,255,0.68)');
  gradient.addColorStop(0.46, 'rgba(255,255,255,0.16)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

function contactShadowCanvas(size) {
  const canvas = createCanvas(size);
  const ctx = canvas.getContext('2d');
  const half = size / 2;
  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0, 'rgba(0,0,0,0.56)');
  gradient.addColorStop(0.45, 'rgba(0,0,0,0.32)');
  gradient.addColorStop(0.78, 'rgba(0,0,0,0.08)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

function environmentCanvas() {
  const width = 1024;
  const height = 512;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const base = ctx.createLinearGradient(0, 0, 0, height);
  base.addColorStop(0, '#070610');
  base.addColorStop(0.38, '#151021');
  base.addColorStop(0.62, '#1a0f22');
  base.addColorStop(0.8, '#08070c');
  base.addColorStop(1, '#050409');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  const neonBars = [
    { x: 0.08, color: 'rgba(255,45,142,', w: 22 },
    { x: 0.16, color: 'rgba(34,200,255,', w: 10 },
    { x: 0.29, color: 'rgba(163,77,255,', w: 28 },
    { x: 0.44, color: 'rgba(255,45,142,', w: 14 },
    { x: 0.55, color: 'rgba(34,200,255,', w: 30 },
    { x: 0.68, color: 'rgba(182,255,58,', w: 7 },
    { x: 0.78, color: 'rgba(255,161,61,', w: 18 },
    { x: 0.9, color: 'rgba(163,77,255,', w: 24 },
  ];
  neonBars.forEach(({ x, color, w }) => {
    const px = x * width;
    const grad = ctx.createLinearGradient(px - w, 0, px + w, 0);
    grad.addColorStop(0, `${color}0)`);
    grad.addColorStop(0.36, `${color}0.3)`);
    grad.addColorStop(0.5, `${color}0.9)`);
    grad.addColorStop(0.64, `${color}0.3)`);
    grad.addColorStop(1, `${color}0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(px - w, height * 0.18, w * 2, height * 0.62);
  });

  // 天花冷白光斑。
  for (let i = 0; i < 7; i += 1) {
    const x = (i + 0.5) / 7 * width;
    const grad = ctx.createRadialGradient(x, height * 0.12, 2, x, height * 0.12, width * 0.12);
    grad.addColorStop(0, 'rgba(220,245,255,0.95)');
    grad.addColorStop(0.2, 'rgba(120,220,255,0.5)');
    grad.addColorStop(1, 'rgba(60,120,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height * 0.45);
  }

  // 底部紫黑反光，让金属与地砖能映出霓虹的颜色。
  const floorGrad = ctx.createLinearGradient(0, height * 0.68, 0, height);
  floorGrad.addColorStop(0, 'rgba(80,36,120,0.12)');
  floorGrad.addColorStop(1, 'rgba(3,2,6,0.5)');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, height * 0.66, width, height * 0.34);

  // 稀疏的工业灯点。
  for (let i = 0; i < 80; i += 1) {
    const x = Math.random() * width;
    const y = height * (0.18 + Math.random() * 0.46);
    const radius = 1 + Math.random() * 3;
    ctx.fillStyle = `rgba(180,235,255,${0.12 + Math.random() * 0.5})`;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  return canvas;
}

/* --- 街机屏幕图集 -------------------------------------------------- */

const SCREEN_TILE = 256;
const SCREEN_TILES = 4;

function drawScreenTile(ctx, index, time) {
  const x0 = index * SCREEN_TILE;
  const y0 = 0;
  const size = SCREEN_TILE;
  const rng = mulberry32(0x51c0 + index * 7919);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, size, size);
  ctx.clip();
  ctx.fillStyle = index === 2 ? '#060819' : '#04030a';
  ctx.fillRect(x0, y0, size, size);

  if (index === 0) {
    // 抽象星域射击：点阵星、三角机、方形敌机与激光。
    for (let i = 0; i < 70; i += 1) {
      const x = x0 + rng() * size;
      const y = (rng() * size + time * (8 + rng() * 12)) % size;
      ctx.fillStyle = i % 7 === 0 ? 'rgba(255,44,146,0.9)' : 'rgba(89,241,255,0.55)';
      ctx.fillRect(x, y, 1 + rng() * 2, 1 + rng() * 3);
    }
    const cx = x0 + size / 2 + Math.sin(time * 1.22) * 36;
    const baseY = size * 0.78;
    ctx.fillStyle = 'rgba(255,46,146,0.95)';
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 24);
    ctx.lineTo(cx + 22, baseY + 8);
    ctx.lineTo(cx + 8, baseY + 4);
    ctx.lineTo(cx, baseY + 18);
    ctx.lineTo(cx - 8, baseY + 4);
    ctx.lineTo(cx - 22, baseY + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(94,245,255,0.92)';
    ctx.fillRect(cx - 2, baseY - 39, 4, 15);
    for (let i = 0; i < 6; i += 1) {
      const ex = x0 + 34 + i * 34 + Math.sin(time * 1.4 + i) * 12;
      const ey = size * 0.2 + Math.sin(time * 2 + i * 1.3) * 14;
      ctx.fillStyle = i % 2 ? 'rgba(55,255,184,0.85)' : 'rgba(124,97,255,0.94)';
      ctx.fillRect(ex - 8, ey - 7, 16, 14);
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillRect(ex - 4, ey - 2, 3, 3);
      ctx.fillRect(ex + 3, ey - 2, 3, 3);
    }
    ctx.fillStyle = 'rgba(84,245,255,0.5)';
    ctx.fillRect(cx - 2, size * 0.22, 4, size * 0.28);
  } else if (index === 1) {
    // 霓虹迷宫：网格、光点和方块蛇。
    ctx.strokeStyle = 'rgba(123,92,255,0.2)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 8; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x0, i * 32);
      ctx.lineTo(x0 + size, i * 32);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x0 + i * 32, 0);
      ctx.lineTo(x0 + i * 32, size);
      ctx.stroke();
    }
    const snake = [
      [6, 7], [5, 7], [4, 7], [4, 6], [4, 5], [5, 5], [6, 5], [7, 5],
    ];
    snake.forEach(([gx, gy], i) => {
      ctx.fillStyle = i === 0 ? 'rgba(255,60,154,0.98)' : `rgba(73,246,255,${0.9 - i * 0.07})`;
      ctx.fillRect(x0 + gx * 32 + 4, gy * 32 + 4, 24, 24);
    });
    for (let i = 0; i < 6; i += 1) {
      const gx = (i * 3 + Math.floor(time)) % 8;
      const gy = 1 + (i * 2) % 6;
      ctx.fillStyle = 'rgba(255,220,80,0.85)';
      ctx.beginPath();
      ctx.arc(x0 + gx * 32 + 16, gy * 32 + 16, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (index === 2) {
    // 抽象赛车：透视网格和掠过的光柱。
    const horizon = size * 0.36;
    ctx.strokeStyle = 'rgba(255,54,169,0.7)';
    ctx.lineWidth = 2;
    for (let i = -8; i <= 8; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x0 + size / 2 + i * 10, horizon);
      ctx.lineTo(x0 + size / 2 + i * 48, size);
      ctx.stroke();
    }
    for (let i = 0; i < 12; i += 1) {
      const t = ((i / 12) + time * 0.24) % 1;
      const y = horizon + t * t * (size - horizon);
      ctx.strokeStyle = `rgba(56,207,255,${0.18 + t * 0.45})`;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x0 + size, y);
      ctx.stroke();
    }
    const sun = ctx.createLinearGradient(x0, horizon - 60, x0, horizon + 36);
    sun.addColorStop(0, 'rgba(255,192,76,0.9)');
    sun.addColorStop(0.48, 'rgba(255,62,180,0.8)');
    sun.addColorStop(1, 'rgba(74,36,132,0)');
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(x0 + size / 2, horizon, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(5,4,12,0.8)';
    for (let i = 0; i < 6; i += 1) {
      ctx.fillRect(x0 + size / 2 - 50, horizon - 20 + i * 10, 100, 3);
    }
    ctx.fillStyle = 'rgba(114,255,255,0.38)';
    ctx.beginPath();
    ctx.moveTo(x0 + size / 2 - 12, size);
    ctx.lineTo(x0 + size / 2 - 3, horizon + 30);
    ctx.lineTo(x0 + size / 2 + 3, horizon + 30);
    ctx.lineTo(x0 + size / 2 + 12, size);
    ctx.closePath();
    ctx.fill();
  } else {
    // 落块游戏：无字，只有不同颜色的几何方块。
    ctx.strokeStyle = 'rgba(79,66,146,0.22)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 10; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x0 + i * 25, 0);
      ctx.lineTo(x0 + i * 25, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x0, i * 25);
      ctx.lineTo(x0 + size, i * 25);
      ctx.stroke();
    }
    const colors = ['rgba(255,44,144,0.95)', 'rgba(50,218,255,0.9)', 'rgba(160,76,255,0.9)', 'rgba(184,255,58,0.8)'];
    for (let i = 0; i < 28; i += 1) {
      const gx = i % 8;
      const gy = 9 - Math.floor(i / 8);
      ctx.fillStyle = colors[(i + Math.floor(time * 2)) % colors.length];
      ctx.fillRect(x0 + gx * 25 + 2, gy * 25 + 2, 21, 21);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.strokeRect(x0 + gx * 25 + 2, gy * 25 + 2, 21, 21);
    }
    const fallingX = [4, 4, 5, 5];
    const fallingY = [1, 2, 2, 3];
    fallingX.forEach((gx, i) => {
      ctx.fillStyle = colors[2];
      ctx.fillRect(x0 + gx * 25 + 2, fallingY[i] * 25 + 2, 21, 21);
    });
  }

  // 扫描线与暗角，让画面被屏幕外壳吞进去。
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  for (let y = 0; y < size; y += 4) ctx.fillRect(x0, y, size, 1.4);
  const vignette = ctx.createRadialGradient(x0 + size / 2, size / 2, size * 0.2, x0 + size / 2, size / 2, size * 0.72);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.66)');
  ctx.fillStyle = vignette;
  ctx.fillRect(x0, 0, size, size);
  ctx.restore();
}

function arcadeAtlasCanvas() {
  const canvas = createCanvas(SCREEN_TILE * SCREEN_TILES, SCREEN_TILE);
  return canvas;
}

function paintArcadeAtlas(canvas, time = 0) {
  const ctx = canvas.getContext('2d');
  for (let i = 0; i < SCREEN_TILES; i += 1) drawScreenTile(ctx, i, time);
}

/* --- 灯箱侧面 / 顶部图案 ------------------------------------------- */

function marqueeAtlasCanvas(size = 1024, height = 256) {
  const canvas = createCanvas(size, height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#05040a';
  ctx.fillRect(0, 0, size, height);
  const tiles = 4;
  const tw = size / tiles;
  const palettes = [
    ['#ff2f8e', '#5d7bff'],
    ['#33e2ff', '#a44dff'],
    ['#a44dff', '#ff3ca8'],
    ['#b6ff3a', '#25cfff'],
  ];
  for (let t = 0; t < tiles; t += 1) {
    const x = t * tw;
    const [a, b] = palettes[t];
    const grad = ctx.createLinearGradient(x, 0, x + tw, height);
    grad.addColorStop(0, `${a}33`);
    grad.addColorStop(0.5, `${b}1f`);
    grad.addColorStop(1, `${a}09`);
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, tw, height);
    ctx.lineWidth = 4;
    ctx.strokeStyle = a;
    if (t === 0) {
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + 28 + i * 44, height * 0.24);
        ctx.lineTo(x + 58 + i * 44, height * 0.5);
        ctx.lineTo(x + 28 + i * 44, height * 0.76);
        ctx.stroke();
      }
    } else if (t === 1) {
      for (let i = 0; i < 4; i += 1) {
        ctx.strokeStyle = i % 2 ? b : a;
        ctx.beginPath();
        ctx.arc(x + tw / 2, height / 2, 18 + i * 17, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (t === 2) {
      ctx.strokeStyle = a;
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + 40 + i * 40, 28);
        ctx.lineTo(x + 70 + i * 40, height / 2);
        ctx.lineTo(x + 40 + i * 40, height - 28);
        ctx.lineTo(x + 10 + i * 40, height / 2);
        ctx.closePath();
        ctx.stroke();
      }
    } else {
      for (let i = 0; i < 7; i += 1) {
        ctx.fillStyle = i % 2 ? b : a;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.arc(x + 30 + i * 32, height / 2 + Math.sin(i * 1.4) * 42, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    // 极细的横向玻璃反光。
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x, 0, tw, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    for (let y = 0; y < height; y += 6) ctx.fillRect(x, y, tw, 1);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.strokeRect(x + 6, 6, tw - 12, height - 12);
  }
  return canvas;
}

/* --- LED 矩阵 ------------------------------------------------------ */

function ledMatrixCanvas() {
  const width = 512;
  const height = 128;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#030508';
  ctx.fillRect(0, 0, width, height);
  const cols = 64;
  const rows = 16;
  const cellW = width / cols;
  const cellH = height / rows;
  const rng = mulberry32(0x7ea1);
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols / 2; x += 1) {
      const nx = (x - cols / 2) / (cols / 2);
      const ny = (y - rows / 2) / (rows / 2);
      const diamond = Math.abs(Math.abs(nx) + Math.abs(ny) - 0.64);
      const ring = Math.abs(Math.sqrt(nx * nx + ny * ny) - 0.38);
      const chevron = Math.abs(ny - (1 - Math.abs(nx)) * 0.34 + 0.06);
      let on = 0;
      if (diamond < 0.08) on = 1;
      if (ring < 0.08) on = 0.92;
      if (chevron < 0.055 && Math.abs(nx) > 0.32) on = 0.82;
      if (y === 1 || y === rows - 2) on = Math.max(on, 0.2);
      if (x % 10 === 0) on = Math.max(on, 0.34);
      if (rng() > 0.9 && Math.abs(nx) > 0.12) on = Math.max(on, 0.48);
      if (on <= 0) continue;
      const hue = Math.abs(nx) < 0.26 ? [74, 240, 255] : nx < 0 ? [64, 126, 255] : [255, 57, 169];
      for (const mirror of [false, true]) {
        const px = mirror ? x + cols / 2 : x;
        ctx.fillStyle = `rgba(${hue[0]},${hue[1]},${hue[2]},${0.36 + on * 0.6})`;
        const cellX = px * cellW + 1.1;
        const cellY = y * cellH + 1.3;
        ctx.beginPath();
        ctx.arc(cellX + (cellW - 2.2) / 2, cellY + (cellH - 2.6) / 2, Math.min(cellW, cellH) * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // 扫描线暗格。
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  for (let y = 0; y < height; y += 2) ctx.fillRect(0, y, width, 1);
  return canvas;
}

function frostCanvas(size, rng) {
  const canvas = createCanvas(size);
  const ctx = canvas.getContext('2d');
  const base = ctx.createLinearGradient(0, 0, size, size);
  base.addColorStop(0, '#c8dce4');
  base.addColorStop(0.5, '#9fb9c4');
  base.addColorStop(1, '#d9e9ee');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 110; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    const radius = 12 + rng() * 70;
    const cloud = ctx.createRadialGradient(x, y, 1, x, y, radius);
    cloud.addColorStop(0, 'rgba(255,255,255,0.34)');
    cloud.addColorStop(0.55, 'rgba(236,247,250,0.14)');
    cloud.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cloud;
    ctx.fillRect(0, 0, size, size);
  }
  // 细小的磨砂颗粒让背后的物品轮廓被打散。
  for (let i = 0; i < 12000; i += 1) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.13)' : 'rgba(83,111,124,0.08)';
    ctx.fillRect(rng() * size, rng() * size, 0.7 + rng() * 2.1, 0.7 + rng() * 2.1);
  }
  return canvas;
}

function vinylCanvas(size, rng) {
  const canvas = createCanvas(size);
  const ctx = canvas.getContext('2d');
  const c = size / 2;
  ctx.fillStyle = '#08090d';
  ctx.fillRect(0, 0, size, size);
  ctx.save();
  ctx.translate(c, c);
  const disc = ctx.createRadialGradient(0, 0, size * 0.12, 0, 0, size * 0.48);
  disc.addColorStop(0, '#12151b');
  disc.addColorStop(0.55, '#090b10');
  disc.addColorStop(1, '#05060a');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.48, 0, Math.PI * 2);
  ctx.fill();
  // 一圈圈极细的唱片纹；使用低透明度避免变成“眼睛”图案。
  for (let r = size * 0.2; r < size * 0.47; r += Math.max(2, size / 90)) {
    ctx.strokeStyle = rng() > 0.5 ? 'rgba(186,205,214,0.16)' : 'rgba(0,0,0,0.42)';
    ctx.lineWidth = 1 + rng() * 0.8;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  addGrain(ctx, size, size, rng, 2);
  return canvas;
}

function hazardCanvas(size = 256) {
  const canvas = createCanvas(size, 128);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d6a31e';
  ctx.fillRect(0, 0, size, 128);
  ctx.fillStyle = '#17120c';
  for (let i = -128; i < size + 128; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 32, 0);
    ctx.lineTo(i + 160, 128);
    ctx.lineTo(i + 128, 128);
    ctx.closePath();
    ctx.fill();
  }
  for (let i = 0; i < 300; i += 1) {
    ctx.fillStyle = `rgba(50,32,12,${Math.random() * 0.12})`;
    ctx.fillRect(Math.random() * size, Math.random() * 128, 1 + Math.random() * 6, 1 + Math.random() * 2);
  }
  return canvas;
}

function stickerCanvas() {
  const canvas = createCanvas(64, 64);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 64, 64);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(32, 32, 22, 0, Math.PI * 2);
  ctx.stroke();
  return canvas;
}

export function createTextureSet(maxAnisotropy = 8) {
  const anisotropy = Math.min(8, maxAnisotropy || 8);
  const rng = mulberry32(0xa4cade);

  const concrete = makeTexture(concreteCanvas(512, rng), { anisotropy });
  const brick = makeTexture(brickCanvas(512, rng), { anisotropy });
  const rust = makeTexture(rustMetalCanvas(512, rng), { anisotropy });
  const cabinet = makeTexture(cabinetSkinCanvas(256, rng), { anisotropy });
  const board = makeTexture(boardCanvas(256, rng), { anisotropy });

  const floor = makeTexture(floorCanvas(512, rng), { anisotropy });
  floor.repeat.set(1 / FLOOR.tile, 1 / FLOOR.tile);
  const floorRough = makeTexture(floorRoughCanvas(512, rng), { srgb: false, anisotropy });
  floorRough.repeat.set(1 / FLOOR.tile, 1 / FLOOR.tile);
  const floorEmissive = makeTexture(floorEmissiveCanvas(512, rng), { anisotropy });
  floorEmissive.repeat.set(1 / FLOOR.tile, 1 / FLOOR.tile);

  const oxblood = makeTexture(leatherCanvas(256, rng, leatherPalette('oxblood')), { anisotropy });
  const amber = makeTexture(leatherCanvas(256, rng, leatherPalette('amber')), { anisotropy });
  const rubber = makeTexture(cabinetSkinCanvas(128, rng), { anisotropy });
  rubber.repeat.set(2, 2);

  const frost = makeTexture(frostCanvas(512, rng), { srgb: true, anisotropy });
  const vinyl = makeTexture(vinylCanvas(512, rng), { srgb: true, wrap: false, anisotropy });
  const glow = makeTexture(glowCanvas(128), { srgb: true, wrap: false, anisotropy: 1 });
  const contactShadow = makeTexture(contactShadowCanvas(128), { srgb: false, wrap: false, anisotropy: 1 });
  const hazard = makeTexture(hazardCanvas(256), { repeat: 1, anisotropy });
  const sticker = makeTexture(stickerCanvas(), { wrap: false, anisotropy: 1 });

  const environment = new THREE.CanvasTexture(environmentCanvas());
  environment.mapping = THREE.EquirectangularReflectionMapping;
  environment.colorSpace = THREE.SRGBColorSpace;
  environment.needsUpdate = true;

  const arcadeAtlas = arcadeAtlasCanvas();
  paintArcadeAtlas(arcadeAtlas, 0);
  const arcadeScreen = new THREE.CanvasTexture(arcadeAtlas);
  arcadeScreen.colorSpace = THREE.SRGBColorSpace;
  arcadeScreen.anisotropy = anisotropy;
  arcadeScreen.needsUpdate = true;

  const marqueeAtlas = marqueeAtlasCanvas();
  const marquee = new THREE.CanvasTexture(marqueeAtlas);
  marquee.colorSpace = THREE.SRGBColorSpace;
  marquee.anisotropy = anisotropy;
  marquee.needsUpdate = true;

  const ledMatrix = new THREE.CanvasTexture(ledMatrixCanvas());
  ledMatrix.colorSpace = THREE.SRGBColorSpace;
  ledMatrix.anisotropy = anisotropy;
  ledMatrix.needsUpdate = true;

  const set = {
    concrete,
    brick,
    rust,
    cabinet,
    board,
    floor,
    floorRough,
    floorEmissive,
    oxblood,
    amber,
    rubber,
    frost,
    vinyl,
    glow,
    contactShadow,
    hazard,
    sticker,
    environment,
    arcadeAtlas,
    arcadeScreen,
    marqueeAtlas,
    marquee,
    ledMatrix,
    lastScreenPaint: -1,
  };

  set.animateScreens = (time) => {
    if (Math.abs(time - set.lastScreenPaint) < 0.11) return;
    set.lastScreenPaint = time;
    paintArcadeAtlas(set.arcadeAtlas, time);
    set.arcadeScreen.needsUpdate = true;
  };

  set.dispose = () => {
    [
      concrete, brick, rust, cabinet, board, floor, floorRough, floorEmissive,
      oxblood, amber, rubber, frost, vinyl, glow, contactShadow, hazard, sticker,
      environment, arcadeScreen, marquee, ledMatrix,
    ].forEach((texture) => texture.dispose());
  };

  return set;
}

export { SCREEN_TILES, SCREEN_TILE };
