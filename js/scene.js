// Three.js 场景：GPU 粒子圣诞树（可变形为爱心 / 星河）、星空、雪花、烟花、拍立得照片
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export const THEMES = {
  rainbow: { name: "彩虹", colors: ["#ff4d6d", "#ffb84d", "#fff36b", "#4dff9a", "#4dc3ff"], bg: ["#5b1bff", "#ff2e8a", "#00d9c0", "#1a3dff"], hue: 0.05 },
  aurora:  { name: "极光", colors: ["#4dffd2", "#6b7bff", "#c86bff", "#ff6fcf", "#7dffb0"], bg: ["#3b1bff", "#00b3a4", "#7a1bff", "#0047ff"], hue: 0.02 },
  candy:   { name: "糖果", colors: ["#ff6fb5", "#ffd166", "#7ef9ff", "#b388ff", "#ff9e7a"], bg: ["#ff3d9a", "#7b3dff", "#ff9a3d", "#3dd6ff"], hue: 0.015 },
  classic: { name: "经典", colors: ["#2fe07a", "#ff3355", "#ffd34d", "#19c463", "#fff5e0"], bg: ["#0a6b3a", "#a3122e", "#0f4f2c", "#5a0f1e"], hue: 0.0 },
  gold:    { name: "鎏金", colors: ["#ffd36b", "#ff9f43", "#fff2c4", "#ffb86b", "#ff7a59"], bg: ["#7a3d00", "#b3005f", "#a36b00", "#3d1a66"], hue: 0.0 },
  sakura:  { name: "樱花", colors: ["#ffb7d5", "#ff7eb6", "#fff0f6", "#d59cff", "#ffd1e8"], bg: ["#ff4fa3", "#9a4dff", "#ff8fc7", "#5b2dff"], hue: 0.008 },
};

const MOBILE = matchMedia("(max-width: 760px)").matches || /Mobi|Android/i.test(navigator.userAgent);
const COUNT = MOBILE ? 14000 : 26000;
const TREE_TOP = 3.7, TREE_BOTTOM = -3.0;

/* ---------- 工具：柔光贴图 ---------- */
function makeStarTexture() {
  const s = 256, c = document.createElement("canvas"); c.width = c.height = s;
  const g = c.getContext("2d"), m = s / 2;
  const grd = g.createRadialGradient(m, m, 0, m, m, m);
  grd.addColorStop(0, "rgba(255,255,255,1)"); grd.addColorStop(0.14, "rgba(255,250,220,.9)");
  grd.addColorStop(0.32, "rgba(255,235,190,.28)"); grd.addColorStop(0.65, "rgba(255,220,200,.05)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd; g.fillRect(0, 0, s, s);
  // 纤细菱形星芒 + 柔和十字光束
  g.save(); g.translate(m, m);
  const drawSpike = (len, w, a) => {
    g.save(); g.rotate(a);
    const sg = g.createLinearGradient(-len, 0, len, 0);
    sg.addColorStop(0, "rgba(255,255,255,0)"); sg.addColorStop(0.45, "rgba(255,255,255,.78)");
    sg.addColorStop(0.5, "rgba(255,255,255,1)"); sg.addColorStop(0.55, "rgba(255,255,255,.78)");
    sg.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = sg;
    g.beginPath(); g.moveTo(-len, 0); g.quadraticCurveTo(0, -w, len, 0); g.quadraticCurveTo(0, w, -len, 0); g.fill();
    g.restore();
  };
  drawSpike(122, 5.5, 0); drawSpike(122, 5.5, Math.PI / 2);
  drawSpike(68, 3.2, Math.PI / 4); drawSpike(68, 3.2, -Math.PI / 4);
  g.fillStyle = "#fff"; g.shadowColor = "#fff"; g.shadowBlur = 22;
  g.beginPath(); g.arc(0, 0, 14, 0, Math.PI * 2); g.fill();
  g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function makeHaloTexture() {
  const s = 256, c = document.createElement("canvas"); c.width = c.height = s;
  const g = c.getContext("2d"), m = s / 2;
  const grd = g.createRadialGradient(m, m, 0, m, m, m);
  grd.addColorStop(0, "rgba(255,255,255,.85)"); grd.addColorStop(0.2, "rgba(255,255,255,.42)");
  grd.addColorStop(0.52, "rgba(255,255,255,.09)"); grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd; g.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ---------- 形状生成 ---------- */
function rand(a, b) { return a + Math.random() * (b - a); }
function buildShapes(n) {
  const tree = new Float32Array(n * 3), heart = new Float32Array(n * 3), galaxy = new Float32Array(n * 3);
  const scatter = new Float32Array(n * 3), seed = new Float32Array(n * 4);
  const H = TREE_TOP - TREE_BOTTOM, R = 2.55;
  const nRibbon = Math.floor(n * 0.12), nOrn = Math.floor(n * 0.032), nRing = Math.floor(n * 0.09);
  for (let i = 0; i < n; i++) {
    let x, y, z, type = 0, cs = Math.random(), size = rand(0.6, 1.4);
    if (i < nRibbon) {
      // 螺旋彩带
      type = 2;
      const t = i / nRibbon, ang = t * Math.PI * 2 * 6.5;
      y = TREE_BOTTOM + t * H * 0.96;
      const r = (1 - t) * R * 1.03 + 0.08;
      x = Math.cos(ang) * r + rand(-.05, .05); z = Math.sin(ang) * r + rand(-.05, .05);
      y += rand(-.05, .05); cs = t; size = rand(1.0, 1.6);
    } else if (i < nRibbon + nOrn) {
      // 彩球灯
      type = 1;
      const t = Math.pow(Math.random(), 0.8), a = Math.random() * Math.PI * 2;
      y = TREE_BOTTOM + t * H * 0.92;
      const tier = 0.78 + 0.22 * ((t * 7) % 1);
      const r = (1 - t) * R * tier;
      x = Math.cos(a) * r; z = Math.sin(a) * r; size = rand(2.6, 4.2);
    } else if (i < nRibbon + nOrn + nRing) {
      // 底部光环
      type = 3;
      const k = Math.floor(Math.random() * 3), a = Math.random() * Math.PI * 2;
      const r = 2.9 + k * 0.45 + rand(-.07, .07);
      x = Math.cos(a) * r; z = Math.sin(a) * r; y = TREE_BOTTOM - 0.15 + rand(-.03, .03); size = rand(0.5, 1.1);
      cs = a / (Math.PI * 2);
    } else {
      // 树身：分层枝叶，靠外表面更密
      const t = 1 - Math.sqrt(Math.random()) * 0.999; // 底部更多
      const tt = Math.min(Math.max(t, 0), 1);
      y = TREE_BOTTOM + tt * H;
      const tier = 0.72 + 0.28 * Math.pow((tt * 7) % 1, 0.7);
      const rMax = (1 - tt) * R * (1 / tier) * 0.82;
      const a = Math.random() * Math.PI * 2, r = rMax * Math.pow(Math.random(), 0.35);
      x = Math.cos(a) * r; z = Math.sin(a) * r; y -= (r / (R + 0.01)) * 0.35; // 枝条下垂
    }
    tree.set([x, y, z], i * 3);

    // 爱心（3D 填充）
    {
      const t = Math.random() * Math.PI * 2, s = Math.pow(Math.random(), 0.3);
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      const sc = 0.19 * (type === 3 ? 1.12 : s);
      const thick = (1 - s * 0.85) * 1.1 + 0.1;
      heart.set([hx * sc, hy * sc + 0.6, rand(-1, 1) * thick], i * 3);
    }
    // 星河（三臂螺旋，倾斜）
    {
      const arm = i % 3, r = Math.pow(Math.random(), 0.55) * 4.6 + 0.15;
      const a = arm * (Math.PI * 2 / 3) + r * 1.25 + rand(-0.35, 0.35) / (0.6 + r * 0.25);
      const gx = Math.cos(a) * r, gz = Math.sin(a) * r, gy = rand(-1, 1) * 0.35 * Math.exp(-r * 0.4);
      const tilt = 0.5, cy = Math.cos(tilt), sy = Math.sin(tilt);
      galaxy.set([gx, gy * cy - gz * sy + 0.4, gy * sy + gz * cy], i * 3);
    }
    // 四散
    {
      const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, rr = rand(4.5, 11);
      const sq = Math.sqrt(1 - u * u);
      scatter.set([sq * Math.cos(th) * rr, u * rr * 0.75 + 0.5, sq * Math.sin(th) * rr], i * 3);
    }
    seed.set([cs, size, Math.random(), type], i * 4);
  }
  return { tree, heart, galaxy, scatter, seed };
}

const TREE_VS = /* glsl */`
attribute vec3 aTree; attribute vec3 aHeart; attribute vec3 aGalaxy; attribute vec3 aScatter; attribute vec4 aSeed;
uniform float uTime, uSpread, uPR, uSize, uTwinkle, uHue, uMouseStr, uPulse;
uniform vec3 uMorph, uMouse;
uniform vec3 uC[5];
varying vec3 vColor; varying float vAlpha; varying float vCore;
vec3 pal(float k){ k = fract(k) * 5.0; int i = int(floor(k)); float f = smoothstep(0.0, 1.0, fract(k));
  vec3 a = uC[0], b = uC[1];
  if(i==1){a=uC[1];b=uC[2];} else if(i==2){a=uC[2];b=uC[3];} else if(i==3){a=uC[3];b=uC[4];} else if(i==4){a=uC[4];b=uC[0];}
  return mix(a, b, f); }
void main(){
  float type = aSeed.w; float ph = aSeed.z * 6.2831853;
  vec3 shape = aTree * uMorph.x + aHeart * uMorph.y + aGalaxy * uMorph.z;
  float d = clamp(uSpread * 1.7 - aSeed.z * 0.7, 0.0, 1.0); d = d * d * (3.0 - 2.0 * d);
  vec3 p = mix(shape, aScatter, d);
  // 呼吸 + 漂浮 + 底部光环波纹
  p *= 1.0 + 0.012 * sin(uTime * 1.6) + uPulse * 0.06 * sin(aSeed.z * 20.0 + uTime * 8.0);
  if(type > 2.5) p.y += (1.0 - d) * 0.08 * sin(aSeed.x * 12.56637 - uTime * 1.8) * uMorph.x;
  p += vec3(sin(uTime * 0.9 + ph), cos(uTime * 0.7 + ph * 1.3), sin(uTime * 0.6 + ph * 0.7)) * (0.015 + d * 0.35);
  vec4 world = modelMatrix * vec4(p, 1.0);
  vec3 toM = world.xyz - uMouse; float dm = length(toM);
  world.xyz += (toM / (dm + 1e-3)) * uMouseStr * exp(-dm * dm * 0.9) * 0.85;
  vec4 mv = viewMatrix * world;
  gl_Position = projectionMatrix * mv;

  float tw = 0.5 + 0.5 * sin(uTime * (1.5 + aSeed.x * 5.0) + ph * 3.0);
  float twk = mix(1.0, 0.3 + 1.0 * tw, uTwinkle);
  float size = aSeed.y * uSize * twk;
  float k;
  if(type > 1.5 && type < 2.5){ k = aSeed.x * 2.0 - uTime * 0.12; vAlpha = 0.95; vCore = 0.7; }
  else if(type > 0.5 && type < 1.5){ k = aSeed.x + floor(aSeed.z * 5.0) * 0.2; vAlpha = 1.0; vCore = 0.9; size *= 1.0 + 0.35 * tw; }
  else if(type > 2.5){ k = aSeed.x + uTime * 0.05; vAlpha = 0.86; vCore = 0.45; }
  else { k = aSeed.x * 0.3 + (aTree.y - ${TREE_BOTTOM.toFixed(1)}) * 0.11 - uTime * 0.025; vAlpha = 0.9; vCore = 0.5; }
  vColor = pal(k + uHue) * (0.95 + 0.5 * tw * uTwinkle + uPulse * 0.6);
  gl_PointSize = size * uPR * (24.0 / -mv.z);
}`;
const TREE_FS = /* glsl */`
varying vec3 vColor; varying float vAlpha; varying float vCore;
void main(){
  vec2 c = gl_PointCoord - 0.5; float r = length(c); if(r > 0.5) discard;
  float glow = pow(1.0 - r * 2.0, 1.5);
  float core = pow(1.0 - r * 2.0, 6.0);
  vec3 col = vColor * glow * 1.6 + vec3(1.0) * core * vCore;
  gl_FragColor = vec4(col, glow * vAlpha);
}`;

const SNOW_VS = /* glsl */`
attribute vec4 aSeed; uniform float uTime, uPR, uAlpha; varying float vA;
void main(){
  vec3 p = position;
  float fall = mod(p.y - uTime * (0.35 + aSeed.x * 0.5), 20.0) - 8.0;
  p.y = fall; p.x += sin(uTime * 0.5 + aSeed.y * 6.28) * 0.6; p.z += cos(uTime * 0.4 + aSeed.z * 6.28) * 0.6;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = (1.0 + aSeed.w * 2.5) * uPR * (16.0 / -mv.z);
  vA = uAlpha * (0.4 + aSeed.w * 0.6);
}`;
const SNOW_FS = /* glsl */`
varying float vA;
void main(){ float r = length(gl_PointCoord - 0.5); if(r > 0.5) discard; gl_FragColor = vec4(vec3(0.95,0.97,1.0), pow(1.0 - r*2.0, 1.5) * vA); }`;

const SKY_VS = /* glsl */`
attribute vec2 aSeed; uniform float uTime, uPR; varying float vA; varying vec3 vC;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
  float tw = 0.5 + 0.5 * sin(uTime * (0.5 + aSeed.x * 2.0) + aSeed.y * 40.0);
  gl_PointSize = (0.8 + aSeed.x * 1.6) * uPR * (1.0 + tw * 0.6);
  vA = 0.25 + tw * 0.75; vC = mix(vec3(0.75,0.8,1.0), vec3(1.0,0.8,0.95), aSeed.y); }`;
const SKY_FS = /* glsl */`
varying float vA; varying vec3 vC;
void main(){ float r = length(gl_PointCoord - 0.5); if(r > 0.5) discard; gl_FragColor = vec4(vC, (1.0 - r*2.0) * vA); }`;

const FW_VS = /* glsl */`
attribute vec3 color; attribute float aLife; uniform float uPR; varying vec3 vC; varying float vL;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
  vC = color; vL = aLife; gl_PointSize = aLife <= 0.0 ? 0.0 : (2.0 + aLife * 4.0) * uPR * (14.0 / -mv.z); }`;
const FW_FS = /* glsl */`
varying vec3 vC; varying float vL;
void main(){ float r = length(gl_PointCoord - 0.5); if(r > 0.5 || vL <= 0.0) discard;
  float g = pow(1.0 - r*2.0, 2.0); gl_FragColor = vec4(vC * g * 1.6 + vec3(pow(1.0 - r*2.0, 8.0)) * vL, g * min(vL * 1.5, 1.0)); }`;

export class TreeScene {
  constructor(canvas) {
    this.canvas = canvas;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(devicePixelRatio, MOBILE ? 1.5 : 2));
    renderer.setSize(innerWidth, innerHeight);
    renderer.setClearColor(0x000000, 0);
    this.renderer = renderer;
    this.pr = renderer.getPixelRatio();

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200);
    this.defaultCamPos = this._calcCamPos();
    this.camera.position.copy(this.defaultCamPos);
    const ctl = new OrbitControls(this.camera, canvas);
    ctl.enableDamping = true; ctl.dampingFactor = 0.06; ctl.enablePan = false;
    ctl.minDistance = 6; ctl.maxDistance = 28; ctl.target.set(0, 0.25, 0);
    ctl.minPolarAngle = 0.35; ctl.maxPolarAngle = 2.0; ctl.rotateSpeed = 0.6;
    this.controls = ctl;
    this.camResetting = false;
    ctl.addEventListener("start", () => { this.camResetting = false; });

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.state = { spread: 1, spreadTarget: 1, morph: new THREE.Vector3(1, 0, 0), morphTarget: new THREE.Vector3(1, 0, 0),
      spin: 0.3, spinVel: 0, twinkle: 0.6, mouseStr: 0, snow: 1, snowTarget: 1, pulse: 0, hue: 0, hueSpeed: 0.05 };
    this.colors = THEMES.rainbow.colors.map(c => new THREE.Color(c));
    this.colorTargets = this.colors.map(c => c.clone());
    this.mouse = new THREE.Vector3(99, 99, 99);

    this._buildTree();
    this._buildStar();
    this._buildSky();
    this._buildMeteors();
    this._buildSnow();
    this._buildFireworks();
    this.photos = [];
    this.raycaster = new THREE.Raycaster();
    this.clock = new THREE.Clock();
    addEventListener("resize", () => this.resize());
  }

  _buildTree() {
    const s = buildShapes(COUNT), g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(s.tree.slice(), 3));
    g.setAttribute("aTree", new THREE.BufferAttribute(s.tree, 3));
    g.setAttribute("aHeart", new THREE.BufferAttribute(s.heart, 3));
    g.setAttribute("aGalaxy", new THREE.BufferAttribute(s.galaxy, 3));
    g.setAttribute("aScatter", new THREE.BufferAttribute(s.scatter, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(s.seed, 4));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 20);
    this.treeMat = new THREE.ShaderMaterial({
      vertexShader: TREE_VS, fragmentShader: TREE_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 }, uSpread: { value: 1 }, uPR: { value: this.pr }, uSize: { value: MOBILE ? 1.42 : 1.0 },
        uTwinkle: { value: 0.6 }, uHue: { value: 0 }, uMouseStr: { value: 0 }, uPulse: { value: 0 },
        uMorph: { value: this.state.morph }, uMouse: { value: this.mouse }, uC: { value: this.colors },
      },
    });
    this.group.add(new THREE.Points(g, this.treeMat));
  }

  _buildStar() {
    const tex = makeStarTexture(), haloTex = makeHaloTexture();
    this.star = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xfff7d6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.star.scale.setScalar(1.7);
    this.star.position.set(0, TREE_TOP + 0.25, 0);
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: 0xff7ac8, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.halo.scale.setScalar(3.6);
    this.halo.position.copy(this.star.position);
    this.group.add(this.star, this.halo);
  }

  _buildMeteors() {
    this.meteors = [];
    for (let i = 0; i < 3; i++) {
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array(6);
      const col = new Float32Array([1, 1, 1, 0, 0, 0]);
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
      const mat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
      const line = new THREE.Line(geo, mat);
      this.scene.add(line);
      this.meteors.push({ line, mat, pos, active: false, wait: i === 0 ? 1.2 : rand(3, 8) + i * 2.5, t: 0, dur: 1.0, p: new THREE.Vector3(), v: new THREE.Vector3(), len: 2.6 });
    }
  }

  resetCamera() { this.camResetting = true; }

  _buildSky() {
    const n = 1800, pos = new Float32Array(n * 3), seed = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = rand(40, 80), sq = Math.sqrt(1 - u * u);
      pos.set([sq * Math.cos(th) * r, u * r, sq * Math.sin(th) * r], i * 3); seed.set([Math.random(), Math.random()], i * 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 2));
    this.skyMat = new THREE.ShaderMaterial({ vertexShader: SKY_VS, fragmentShader: SKY_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPR: { value: this.pr } } });
    this.sky = new THREE.Points(g, this.skyMat);
    this.scene.add(this.sky);
  }

  _buildSnow() {
    const n = MOBILE ? 1200 : 2600, pos = new Float32Array(n * 3), seed = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      pos.set([rand(-14, 14), rand(0, 20), rand(-10, 8)], i * 3);
      seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 40);
    this.snowMat = new THREE.ShaderMaterial({ vertexShader: SNOW_VS, fragmentShader: SNOW_FS, transparent: true, depthWrite: false,
      uniforms: { uTime: { value: 0 }, uPR: { value: this.pr }, uAlpha: { value: 1 } } });
    this.scene.add(new THREE.Points(g, this.snowMat));
  }

  _buildFireworks() {
    const n = MOBILE ? 5000 : 9000;
    this.fw = { n, head: 0, pos: new Float32Array(n * 3), vel: new Float32Array(n * 3), col: new Float32Array(n * 3),
      life: new Float32Array(n), decay: new Float32Array(n), rockets: [] };
    const g = new THREE.BufferGeometry();
    this.fwPos = new THREE.BufferAttribute(this.fw.pos, 3).setUsage(THREE.DynamicDrawUsage);
    this.fwCol = new THREE.BufferAttribute(this.fw.col, 3).setUsage(THREE.DynamicDrawUsage);
    this.fwLife = new THREE.BufferAttribute(this.fw.life, 1).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("position", this.fwPos); g.setAttribute("color", this.fwCol); g.setAttribute("aLife", this.fwLife);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60);
    this.fwMat = new THREE.ShaderMaterial({ vertexShader: FW_VS, fragmentShader: FW_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uPR: { value: this.pr } } });
    this.scene.add(new THREE.Points(g, this.fwMat));
  }

  _emit(x, y, z, vx, vy, vz, c, life = 1, decay = 0.6) {
    const f = this.fw, i = f.head; f.head = (f.head + 1) % f.n;
    f.pos[i * 3] = x; f.pos[i * 3 + 1] = y; f.pos[i * 3 + 2] = z;
    f.vel[i * 3] = vx; f.vel[i * 3 + 1] = vy; f.vel[i * 3 + 2] = vz;
    f.col[i * 3] = c.r; f.col[i * 3 + 1] = c.g; f.col[i * 3 + 2] = c.b;
    f.life[i] = life; f.decay[i] = decay;
  }

  /** 在世界坐标处炸开一朵烟花 */
  burst(p, opts = {}) {
    const kind = opts.kind || ["sphere", "sphere", "ring", "heart", "star", "double"][Math.floor(Math.random() * 6)];
    const base = this.colors[Math.floor(Math.random() * 5)].clone();
    const alt = this.colors[Math.floor(Math.random() * 5)].clone();
    const n = opts.count || (MOBILE ? 160 : 260), sp = opts.speed || rand(2.6, 3.6);
    const tmp = new THREE.Color();
    for (let i = 0; i < n; i++) {
      let vx, vy, vz;
      if (kind === "ring") {
        const a = (i / n) * Math.PI * 2; vx = Math.cos(a) * sp; vy = Math.sin(a) * sp; vz = rand(-.2, .2);
      } else if (kind === "heart") {
        const t = (i / n) * Math.PI * 2;
        vx = 16 * Math.pow(Math.sin(t), 3) / 16 * sp; vy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16 * sp; vz = rand(-.15, .15);
      } else if (kind === "star") {
        const a = (i / n) * Math.PI * 2, k = 0.55 + 0.45 * Math.abs(Math.cos(a * 2.5)); vx = Math.cos(a) * sp * k; vy = Math.sin(a) * sp * k; vz = rand(-.3, .3);
      } else {
        const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, sq = Math.sqrt(1 - u * u);
        const s = sp * (kind === "double" && i % 2 ? 0.55 : rand(0.85, 1.05));
        vx = sq * Math.cos(th) * s; vy = u * s; vz = sq * Math.sin(th) * s;
      }
      tmp.copy(i % 3 === 0 ? alt : base).lerp(new THREE.Color(1, 1, 1), Math.random() * 0.25);
      this._emit(p.x, p.y, p.z, vx, vy, vz, tmp, 1, rand(0.45, 0.75));
    }
    this.state.pulse = Math.min(1, this.state.pulse + 0.5);
  }

  /** 从地面发射一枚火箭，飞到高处炸开 */
  launch(x = rand(-5, 5), z = rand(-3, 1)) {
    this.fw.rockets.push({ p: new THREE.Vector3(x, -4.5, z), v: new THREE.Vector3(rand(-.4, .4), rand(7.5, 9.5), 0),
      c: this.colors[Math.floor(Math.random() * 5)].clone(), t: 0, fuse: rand(0.8, 1.15) });
  }

  setTheme(key) {
    const th = THEMES[key]; if (!th) return;
    th.colors.forEach((c, i) => this.colorTargets[i].set(c));
    this.state.hueSpeed = th.hue;
    this.star.material.color.set(th.colors[2]).lerp(new THREE.Color(1, 1, 1), 0.5);
    this.halo.material.color.set(th.colors[0]);
  }
  setShape(name) {
    const m = { tree: [1, 0, 0], heart: [0, 1, 0], galaxy: [0, 0, 1] }[name] || [1, 0, 0];
    this.state.morphTarget.set(...m);
    this.state.pulse = 1;
  }

  /** 屏幕坐标 → 穿过树中心、面向相机的平面上的世界坐标 */
  screenToWorld(nx, ny, out = new THREE.Vector3()) {
    const v = new THREE.Vector3(nx, ny, 0.5).unproject(this.camera);
    const dir = v.sub(this.camera.position).normalize();
    const n = new THREE.Vector3(); this.camera.getWorldDirection(n);
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, this.controls.target);
    const ray = new THREE.Ray(this.camera.position, dir);
    return ray.intersectPlane(plane, out) || out.set(0, 0, 0);
  }
  setPointer(nx, ny, active = true) {
    if (!active) { this.pointerActive = false; return; }
    this.screenToWorld(nx, ny, this.mouse);
    this.pointerActive = true; this.lastPointer = performance.now();
  }
  pickPhoto(nx, ny) {
    if (!this.photos.length) return null;
    this.raycaster.setFromCamera({ x: nx, y: ny }, this.camera);
    const hit = this.raycaster.intersectObjects(this.photos.map(p => p.sprite))[0];
    return hit ? this.photos.find(p => p.sprite === hit.object) : null;
  }

  /* ---------- 拍立得照片 ---------- */
  setPhotos(list) {
    this.photos.forEach(p => { this.group.remove(p.sprite); p.sprite.material.map.dispose(); p.sprite.material.dispose(); });
    this.photos = [];
    list.forEach((src, i) => {
      const img = new Image();
      img.onload = () => {
        const W = 300, H = 360, c = document.createElement("canvas"); c.width = W; c.height = H;
        const g = c.getContext("2d");
        g.fillStyle = "#fffaf2"; g.fillRect(0, 0, W, H);
        const s = Math.max(260 / img.width, 260 / img.height), w = img.width * s, h = img.height * s;
        g.save(); g.beginPath(); g.rect(20, 20, 260, 260); g.clip(); g.drawImage(img, 20 + (260 - w) / 2, 20 + (260 - h) / 2, w, h); g.restore();
        g.fillStyle = "#d94f8a"; g.font = "28px 'Great Vibes', cursive"; g.textAlign = "center"; g.fillText("Merry Christmas", W / 2, 330);
        const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0 }));
        sp.scale.set(0.9, 1.08, 1);
        const n = list.length, a = (i / n) * Math.PI * 2;
        const entry = { sprite: sp, src, angle: a, y: -1.6 + ((i * 0.618) % 1) * 3.6, r: 3.3 + (i % 2) * 0.5, born: performance.now() };
        this.group.add(sp); this.photos.push(entry);
      };
      img.src = src;
    });
  }

  _calcCamPos() {
    const aspect = innerWidth / Math.max(1, innerHeight);
    // 竖屏手机自动拉远镜头，完整呈现底部光环与环绕照片
    const z = aspect < 1 ? Math.min(24, Math.max(15.5, 7.9 / aspect)) : 12.5;
    const y = aspect < 1 ? 0.8 : 1.0;
    return new THREE.Vector3(0, y, z);
  }

  resize() {
    const isPortraitBefore = this.camera.aspect < 1;
    const aspect = innerWidth / Math.max(1, innerHeight);
    this.camera.aspect = aspect; this.camera.updateProjectionMatrix();
    this.renderer.setSize(innerWidth, innerHeight);
    this.defaultCamPos = this._calcCamPos();
    if (isPortraitBefore !== (aspect < 1)) this.camera.position.copy(this.defaultCamPos);
  }

  update() {
    const dt = Math.min(this.clock.getDelta(), 0.05), t = this.clock.elapsedTime, S = this.state;
    const k = 1 - Math.exp(-dt * 2.6);
    S.spread += (S.spreadTarget - S.spread) * (1 - Math.exp(-dt * 1.8));
    S.morph.lerp(S.morphTarget, 1 - Math.exp(-dt * 2.2));
    this.colors.forEach((c, i) => c.lerp(this.colorTargets[i], k));
    S.hue = (S.hue + dt * S.hueSpeed) % 1;
    S.pulse = Math.max(0, S.pulse - dt * 1.2);
    S.snow += (S.snowTarget - S.snow) * k;
    const active = this.pointerActive && performance.now() - this.lastPointer < 1200;
    S.mouseStr += ((active ? 1 : 0) - S.mouseStr) * (1 - Math.exp(-dt * 4));

    S.spinVel *= Math.exp(-dt * 1.5);
    this.group.rotation.y += (S.spin * 0.6 + S.spinVel) * dt;

    const u = this.treeMat.uniforms;
    u.uTime.value = t; u.uSpread.value = S.spread; u.uTwinkle.value = S.twinkle; u.uHue.value = S.hue;
    u.uMouseStr.value = S.mouseStr; u.uPulse.value = S.pulse;
    this.skyMat.uniforms.uTime.value = t;
    this.snowMat.uniforms.uTime.value = t; this.snowMat.uniforms.uAlpha.value = S.snow;
    this.sky.rotation.y = t * 0.005;

    // 星星：随形态 / 聚散淡入淡出
    const starVis = S.morph.x * (1 - S.spread);
    this.star.material.opacity = starVis;
    this.halo.material.opacity = starVis * (0.3 + 0.15 * Math.sin(t * 2)) + S.pulse * 0.3 * starVis;
    this.star.material.rotation = Math.sin(t * 0.45) * 0.08;
    this.star.scale.setScalar(1.6 + Math.sin(t * 2.2) * 0.14 + S.pulse * 0.38);
    this.halo.scale.setScalar(3.5 + Math.sin(t * 1.8) * 0.28 + S.pulse * 0.9);
    if (this.camResetting) {
      this.camera.position.lerp(this.defaultCamPos, 1 - Math.exp(-dt * 4));
      this.controls.target.lerp(new THREE.Vector3(0, 0.25, 0), 1 - Math.exp(-dt * 4));
      if (this.camera.position.distanceTo(this.defaultCamPos) < 0.04) this.camResetting = false;
    }

    // 流星
    this.meteors.forEach(m => {
      if (!m.active) {
        m.wait -= dt;
        if (m.wait <= 0) {
          m.active = true; m.t = 0; m.dur = rand(0.75, 1.25); m.len = rand(1.8, 3.2);
          m.p.set(rand(-8, 12), rand(5.5, 10), rand(-20, -12));
          m.v.set(rand(-10, -6.5), rand(-5.5, -3.5), 0);
          const colAttr = m.line.geometry.attributes.color;
          const c = this.colors[Math.floor(Math.random() * 5)];
          colAttr.setXYZ(0, 0.78 + c.r * 0.22, 0.78 + c.g * 0.22, 0.78 + c.b * 0.22);
          colAttr.setXYZ(1, 0, 0, 0);
          colAttr.needsUpdate = true;
        }
        return;
      }
      m.t += dt; m.p.addScaledVector(m.v, dt);
      const prog = m.t / m.dur;
      if (prog >= 1) { m.active = false; m.mat.opacity = 0; m.wait = rand(4, 11); return; }
      const d = m.v.clone().normalize();
      m.pos[0] = m.p.x; m.pos[1] = m.p.y; m.pos[2] = m.p.z;
      m.pos[3] = m.p.x - d.x * m.len; m.pos[4] = m.p.y - d.y * m.len; m.pos[5] = m.p.z;
      m.line.geometry.attributes.position.needsUpdate = true;
      m.mat.opacity = Math.sin(prog * Math.PI) * 0.85;
    });

    // 照片环绕
    const now = performance.now();
    this.photos.forEach((p, i) => {
      const a = p.angle + t * 0.15, appear = Math.min(1, (now - p.born) / 1200);
      const r = p.r + S.spread * 4;
      p.sprite.position.set(Math.cos(a) * r, p.y + Math.sin(t * 0.8 + i) * 0.12 + S.spread * (p.y * 0.8), Math.sin(a) * r);
      p.sprite.material.opacity = appear * (0.92 - S.morph.z * 0.3);
      p.sprite.material.rotation = Math.sin(t * 0.7 + i) * 0.08;
    });

    // 烟花物理
    const f = this.fw, drag = Math.exp(-dt * 1.4), grav = 1.6 * dt;
    for (let i = 0; i < f.n; i++) {
      if (f.life[i] <= 0) continue;
      const j = i * 3;
      f.vel[j] *= drag; f.vel[j + 1] = f.vel[j + 1] * drag - grav; f.vel[j + 2] *= drag;
      f.pos[j] += f.vel[j] * dt; f.pos[j + 1] += f.vel[j + 1] * dt; f.pos[j + 2] += f.vel[j + 2] * dt;
      f.life[i] -= dt * f.decay[i];
    }
    for (let r = f.rockets.length - 1; r >= 0; r--) {
      const R = f.rockets[r]; R.t += dt;
      R.v.y -= 4 * dt; R.p.addScaledVector(R.v, dt);
      for (let q = 0; q < 3; q++) this._emit(R.p.x + rand(-.03, .03), R.p.y, R.p.z, rand(-.2, .2), rand(-1, -.3), rand(-.2, .2), R.c, 0.5, 1.6);
      if (R.t > R.fuse) { this.burst(R.p, { speed: rand(3, 4.2) }); f.rockets.splice(r, 1); this.onRocketBurst?.(); }
    }
    this.fwPos.needsUpdate = this.fwCol.needsUpdate = this.fwLife.needsUpdate = true;

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}
