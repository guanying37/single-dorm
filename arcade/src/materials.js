import * as THREE from 'three';
import { FLOOR, COLORS } from './config.js';

const HOLO_PINK = 0xff6fc1;

/* ------------------------------------------------------------------ *
 * 材质库。按“黑铁 / 锈 / 粗糙水泥 / 新漆 / 新皮革 / 玻璃 / 霓虹”
 * 分组，几何合批时直接按这里的 key 取材质。陈设使用无划痕的新表面；
 * 旧化仅留给建筑壳体。霓虹核心不参与光照，外层再做低透明度加色壳，
 * 形成没有 Bloom 的光晕。
 * ------------------------------------------------------------------ */

function makeNeonGlow(color, opacity = 0.13, map = null) {
  return new THREE.MeshBasicMaterial({
    color,
    map,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

const CRT_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const CRT_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uTint;
  uniform float uIntensity;
  varying vec2 vUv;
  varying vec3 vWorld;
  varying vec3 vNormalW;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    vec2 uv = vUv;
    float worldSeed = fract(sin(dot(vWorld.xz + vWorld.yy, vec2(12.9898, 78.233))) * 43758.5453);
    vec2 warp = vec2(
      noise(uv * 13.0 + uTime * 2.3 + worldSeed * 9.0),
      noise(uv * 11.0 - uTime * 1.7 + worldSeed * 5.0)
    ) - 0.5;
    uv += warp * 0.018;

    float flicker = 0.86 + 0.14 * sin(uTime * 23.0 + worldSeed * 31.0);
    float staticNoise = hash(uv * 320.0 + floor(uTime * 24.0) * 0.37 + worldSeed);
    staticNoise = smoothstep(0.28, 0.92, staticNoise);
    float scan = 0.72 + 0.28 * sin((uv.y + uTime * 0.13) * 330.0);
    float roll = smoothstep(0.94, 1.0, sin(uv.y * 6.0 - uTime * 0.9)) * 0.2;
    float vignette = smoothstep(0.84, 0.3, length((uv - 0.5) * vec2(1.0, 1.16)));

    // 模糊的复古画面：横向色带与少量移动方块 / 光斑，无任何字形。
    float bands = sin((uv.y * 8.0) + uTime * 0.8 + worldSeed * 8.0) * 0.5 + 0.5;
    float blob = smoothstep(0.68, 0.2, length((uv - vec2(0.5 + sin(uTime * 0.6 + worldSeed * 6.0) * 0.18, 0.48)) * vec2(1.2, 0.78)));
    float blocks = step(0.72, noise(floor(uv * vec2(10.0, 7.0)) + floor(uTime * 2.0) + worldSeed * 12.0));
    vec3 tint = uTint;
    vec3 color = tint * (0.1 + bands * 0.22 + blob * 0.42 + blocks * 0.28);
    color += vec3(staticNoise) * vec3(0.28, 0.48, 0.56) * 0.8;
    color *= scan * flicker * vignette;
    color += vec3(0.02, 0.05, 0.08) * (1.0 - vignette);
    color += roll * tint * 0.14;
    gl_FragColor = vec4(color * uIntensity, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function makeCrtMaterial(tint = 0x78e5ff) {
  return new THREE.ShaderMaterial({
    vertexShader: CRT_VERTEX,
    fragmentShader: CRT_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uTint: { value: new THREE.Color(tint) },
      uIntensity: { value: 0.82 },
    },
    toneMapped: true,
  });
}

export function createMaterials(textures) {
  const wall = new THREE.MeshStandardMaterial({
    map: textures.concrete,
    color: 0xc8becf,
    roughness: 0.92,
    metalness: 0.05,
    bumpMap: textures.concrete,
    bumpScale: 0.028,
    envMapIntensity: 0.52,
  });

  const wallDark = new THREE.MeshStandardMaterial({
    color: 0x242127,
    roughness: 0.9,
    metalness: 0.12,
  });

  const brick = new THREE.MeshStandardMaterial({
    map: textures.brick,
    color: 0xe0c2b1,
    roughness: 0.95,
    metalness: 0.01,
    bumpMap: textures.brick,
    bumpScale: 0.05,
    envMapIntensity: 0.36,
  });

  const ceiling = new THREE.MeshStandardMaterial({
    map: textures.concrete,
    color: 0x87808b,
    roughness: 0.98,
    metalness: 0.03,
    bumpMap: textures.concrete,
    bumpScale: 0.03,
    envMapIntensity: 0.24,
  });

  const rust = new THREE.MeshStandardMaterial({
    map: textures.rust,
    color: 0xa49a95,
    roughness: 0.68,
    metalness: 0.42,
    bumpMap: textures.rust,
    bumpScale: 0.04,
    envMapIntensity: 0.75,
  });

  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x232329,
    roughness: 0.42,
    metalness: 0.78,
    envMapIntensity: 1.15,
  });

  const blackMetal = new THREE.MeshStandardMaterial({
    color: 0x0d0d12,
    roughness: 0.34,
    metalness: 0.8,
    envMapIntensity: 1.35,
  });

  const chrome = new THREE.MeshStandardMaterial({
    color: 0xd3dbe2,
    roughness: 0.17,
    metalness: 0.98,
    envMapIntensity: 1.9,
  });

  const board = new THREE.MeshStandardMaterial({
    map: textures.board,
    color: 0xe0b390,
    roughness: 0.88,
    metalness: 0.02,
    bumpMap: textures.board,
    bumpScale: 0.03,
    envMapIntensity: 0.48,
  });

  const cabinetA = new THREE.MeshStandardMaterial({
    map: textures.cabinet,
    color: 0x6c71a8,
    roughness: 0.36,
    metalness: 0.42,
    envMapIntensity: 1.1,
  });

  const cabinetB = new THREE.MeshStandardMaterial({
    map: textures.cabinet,
    color: 0x3f8581,
    roughness: 0.34,
    metalness: 0.46,
    envMapIntensity: 1.15,
  });

  const cabinetC = new THREE.MeshStandardMaterial({
    map: textures.cabinet,
    color: 0x9a4b86,
    roughness: 0.34,
    metalness: 0.44,
    envMapIntensity: 1.15,
  });

  const wornSteel = new THREE.MeshStandardMaterial({
    map: textures.rust,
    color: 0x6f6768,
    roughness: 0.52,
    metalness: 0.62,
    envMapIntensity: 1.0,
  });

  const cleanSteel = new THREE.MeshStandardMaterial({
    color: 0xbfc9d3,
    roughness: 0.24,
    metalness: 0.92,
    envMapIntensity: 1.65,
  });

  const floor = new THREE.MeshPhysicalMaterial({
    map: textures.floor,
    roughnessMap: textures.floorRough,
    emissiveMap: textures.floorEmissive,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.08,
    color: 0xffffff,
    roughness: 0.13,
    metalness: 0.58,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    envMapIntensity: 2.2,
    transparent: true,
    opacity: FLOOR.reflectionOpacity,
    depthWrite: true,
    side: THREE.FrontSide,
  });

  const leatherOxblood = new THREE.MeshStandardMaterial({
    map: textures.oxblood,
    color: 0xd8afb0,
    roughness: 0.6,
    metalness: 0.03,
    bumpMap: textures.oxblood,
    bumpScale: 0.004,
    envMapIntensity: 0.72,
  });

  const leatherAmber = new THREE.MeshStandardMaterial({
    map: textures.amber,
    color: 0xe5bd91,
    roughness: 0.62,
    metalness: 0.03,
    bumpMap: textures.amber,
    bumpScale: 0.004,
    envMapIntensity: 0.72,
  });

  const rubber = new THREE.MeshStandardMaterial({
    map: textures.rubber,
    color: 0x29282e,
    roughness: 0.9,
    metalness: 0.1,
    envMapIntensity: 0.35,
  });

  const screenGlass = new THREE.MeshPhysicalMaterial({
    color: 0x9bd7ff,
    roughness: 0.05,
    metalness: 0.02,
    transparent: true,
    opacity: 0.17,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    envMapIntensity: 2.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const cabinetGlass = new THREE.MeshPhysicalMaterial({
    color: 0x9ee6ff,
    roughness: 0.04,
    metalness: 0.05,
    transparent: true,
    opacity: 0.14,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.7,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // 娃娃机专用磨砂玻璃：高粗糙度、云雾贴图和高不透明度，
  // 保留环境反射，但无法辨认内部的奖品轮廓与五官。
  const frostedGlass = new THREE.MeshPhysicalMaterial({
    map: textures.frost,
    color: 0xe1eef3,
    roughness: 0.6,
    metalness: 0.08,
    transparent: true,
    opacity: 0.97,
    clearcoat: 0.5,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.15,
    depthWrite: true,
    side: THREE.DoubleSide,
  });

  const vinyl = new THREE.MeshStandardMaterial({
    map: textures.vinyl,
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.2,
    envMapIntensity: 1.4,
  });

  const palePlastic = new THREE.MeshStandardMaterial({
    color: 0xbdb8ad,
    roughness: 0.5,
    metalness: 0.12,
    envMapIntensity: 0.7,
  });

  const crtShell = new THREE.MeshStandardMaterial({
    color: 0x9d9b91,
    roughness: 0.72,
    metalness: 0.08,
    envMapIntensity: 0.5,
  });

  const crtShellDark = new THREE.MeshStandardMaterial({
    color: 0x4e4d4d,
    roughness: 0.65,
    metalness: 0.2,
    envMapIntensity: 0.6,
  });

  const arcadeScreen = new THREE.MeshBasicMaterial({
    map: textures.arcadeScreen,
    toneMapped: false,
  });

  const marquee = new THREE.MeshBasicMaterial({
    map: textures.marquee,
    toneMapped: false,
    side: THREE.DoubleSide,
  });

  const crtScreen = makeCrtMaterial(0x8df2ff);

  const ledMatrix = new THREE.MeshBasicMaterial({
    map: textures.ledMatrix,
    toneMapped: false,
    side: THREE.DoubleSide,
  });

  const neonPink = new THREE.MeshBasicMaterial({ color: COLORS.pink, toneMapped: false });
  const neonBlue = new THREE.MeshBasicMaterial({ color: COLORS.blue, toneMapped: false });
  const neonCyan = new THREE.MeshBasicMaterial({ color: COLORS.cyan, toneMapped: false });
  const neonViolet = new THREE.MeshBasicMaterial({ color: COLORS.violet, toneMapped: false });
  const neonAcid = new THREE.MeshBasicMaterial({ color: COLORS.acid, toneMapped: false });
  const neonWarm = new THREE.MeshBasicMaterial({ color: COLORS.warm, toneMapped: false });
  const neonWhite = new THREE.MeshBasicMaterial({ color: 0xdaf7ff, toneMapped: false });

  const glowTexture = textures.glow;
  const glowPink = makeNeonGlow(COLORS.pink, 0.3, glowTexture);
  const glowBlue = makeNeonGlow(COLORS.blue, 0.28, glowTexture);
  const glowCyan = makeNeonGlow(COLORS.cyan, 0.26, glowTexture);
  const glowViolet = makeNeonGlow(COLORS.violet, 0.32, glowTexture);
  const glowWarm = makeNeonGlow(COLORS.warm, 0.24, glowTexture);
  const glowCool = makeNeonGlow(0xa8f2ff, 0.25, glowTexture);
  const screenGlowPink = makeNeonGlow(COLORS.pink, 0.28, glowTexture);
  const screenGlowBlue = makeNeonGlow(COLORS.blue, 0.26, glowTexture);
  const screenGlowViolet = makeNeonGlow(COLORS.violet, 0.28, glowTexture);

  const ledRed = new THREE.MeshBasicMaterial({ color: COLORS.red, toneMapped: false });
  const ledGreen = new THREE.MeshBasicMaterial({ color: COLORS.acid, toneMapped: false });
  const ledCyan = new THREE.MeshBasicMaterial({ color: COLORS.cyan, toneMapped: false });
  const ledBlue = new THREE.MeshBasicMaterial({ color: COLORS.blue, toneMapped: false });
  const ledWarm = new THREE.MeshBasicMaterial({ color: 0xffb35e, toneMapped: false });
  const ledPink = new THREE.MeshBasicMaterial({ color: HOLO_PINK, toneMapped: false });
  const ledWhite = new THREE.MeshBasicMaterial({ color: 0xdaf7ff, toneMapped: false });

  const glowTextureMaterial = new THREE.MeshBasicMaterial({
    map: textures.glow,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  });

  const plush = (color) => new THREE.MeshStandardMaterial({
    color,
    emissive: new THREE.Color(color).multiplyScalar(0.2),
    emissiveIntensity: 0.6,
    roughness: 0.95,
  });
  const plushPink = plush(0xe879b0);
  const plushBlue = plush(0x73b6d8);
  const plushCream = plush(0xd9c7a2);
  const plushViolet = plush(0x9072c9);
  const plushLime = plush(0x9ab66c);
  const plushDark = plush(0x563e4b);

  const canSilver = new THREE.MeshStandardMaterial({ color: 0xa9adb2, roughness: 0.28, metalness: 0.86, envMapIntensity: 1.4 });
  const canRed = new THREE.MeshStandardMaterial({ color: 0x9c3c46, roughness: 0.42, metalness: 0.7, envMapIntensity: 1.1 });
  const canTeal = new THREE.MeshStandardMaterial({ color: 0x3d8b8c, roughness: 0.4, metalness: 0.72, envMapIntensity: 1.1 });
  const canTan = new THREE.MeshStandardMaterial({ color: 0xa57c55, roughness: 0.44, metalness: 0.66, envMapIntensity: 1.05 });
  const tableMetal = new THREE.MeshStandardMaterial({ color: 0x4f4b53, roughness: 0.32, metalness: 0.9, envMapIntensity: 1.3 });

  const bottleGlass = new THREE.MeshPhysicalMaterial({
    color: 0x3c8a68,
    roughness: 0.1,
    metalness: 0.05,
    transparent: true,
    opacity: 0.72,
    clearcoat: 1,
    envMapIntensity: 1.4,
  });

  const cable = new THREE.MeshStandardMaterial({ color: 0x0b0b0e, roughness: 0.72, metalness: 0.16 });
  const cableTie = new THREE.MeshStandardMaterial({ color: 0x3a3038, roughness: 0.8, metalness: 0.1 });
  const hazard = new THREE.MeshStandardMaterial({ map: textures.hazard, roughness: 0.8, metalness: 0.18 });
  const sticker = new THREE.MeshBasicMaterial({ map: textures.sticker, transparent: true, opacity: 0.7, toneMapped: false });

  const dust = new THREE.MeshBasicMaterial({
    color: 0xbcd8e0,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });

  return {
    wall,
    wallDark,
    brick,
    ceiling,
    rust,
    darkMetal,
    blackMetal,
    chrome,
    board,
    cabinetA,
    cabinetB,
    cabinetC,
    wornSteel,
    cleanSteel,
    frostedGlass,
    vinyl,
    floor,
    leatherOxblood,
    leatherAmber,
    rubber,
    screenGlass,
    cabinetGlass,
    palePlastic,
    crtShell,
    crtShellDark,
    arcadeScreen,
    marquee,
    crtScreen,
    ledMatrix,
    neonPink,
    neonBlue,
    neonCyan,
    neonViolet,
    neonAcid,
    neonWarm,
    neonWhite,
    glowPink,
    glowBlue,
    glowCyan,
    glowViolet,
    glowWarm,
    glowCool,
    screenGlowPink,
    screenGlowBlue,
    screenGlowViolet,
    ledRed,
    ledGreen,
    ledCyan,
    ledBlue,
    ledWarm,
    ledPink,
    ledWhite,
    glowTextureMaterial,
    plushPink,
    plushBlue,
    plushCream,
    plushViolet,
    plushLime,
    plushDark,
    canSilver,
    canRed,
    canTeal,
    canTan,
    tableMetal,
    bottleGlass,
    cable,
    cableTie,
    hazard,
    sticker,
    dust,
    crtMaterials: [crtScreen],
  };
}
