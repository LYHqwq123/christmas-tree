import { TreeScene, THEMES } from "./scene.js?v=20261219b";
import { Audio } from "./audio.js?v=20261219b";
import { Gesture } from "./gesture.js?v=20261219b";

const $ = s => document.querySelector(s);
const body = document.body;
body.classList.add("pre");

const BLESSINGS = [
  "圣诞快乐，愿你被世界温柔以待 🎄", "愿所有美好都如约而至 ✨", "今夜的星光，全都送给你 🌟",
  "岁岁平安，万事胜意 🎁", "愿你眼里有光，心中有爱 💖", "Merry Christmas & Happy New Year 🎅",
  "愿你的愿望，都被圣诞老人听见 🦌", "雪落下的声音，是我在想你 ❄️", "2027，一起变得更好吧 🥂",
];
const store = {
  get(k, d) { try { const v = localStorage.getItem("xmas:" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("xmas:" + k, JSON.stringify(v)); } catch (e) { toast("存储空间不足，部分内容未保存"); } },
};

/* ========== 场景 ========== */
let scene;
try { scene = new TreeScene($("#scene")); }
catch (e) {
  console.error(e);
  $("#intro-sub").textContent = "你的浏览器似乎不支持 WebGL，请换用最新版 Chrome / Edge / Safari 打开 🙏";
}
const audio = new Audio();

/* ========== 状态：URL 分享参数 > 本地存储 > 默认 ========== */
const params = new URLSearchParams(location.hash.slice(1) || location.search.slice(1));
const ded = {
  name: params.get("to") ?? store.get("name", "亲爱的你"),
  msg: params.get("msg") ?? store.get("msg", "愿你被这个世界温柔以待，岁岁平安，万事胜意。"),
  from: params.get("from") ?? store.get("from", "— Merry Christmas —"),
};
let theme = params.get("theme") || store.get("theme", "rainbow");
let shape = params.get("shape") || store.get("shape", "tree");
if (!THEMES[theme]) theme = "rainbow";
if (params.get("to")) $("#intro-sub").textContent = `这是一棵为「${params.get("to")}」点亮的圣诞树 💌`;

function renderDed() {
  const n = ded.name || "亲爱的你";
  $("#ded-name").textContent = n;
  const peek = $("#ded-peek-name"); if (peek) peek.textContent = n;
  $("#ded-msg").textContent = ded.msg || "";
  $("#ded-from").textContent = ded.from || "";
}
renderDed();

/* ========== 主题 ========== */
const themesEl = $("#themes");
Object.entries(THEMES).forEach(([key, th]) => {
  const b = document.createElement("button");
  b.className = "theme"; b.dataset.theme = key; b.title = th.name;
  b.style.background = `linear-gradient(135deg, ${th.colors.join(",")})`;
  b.innerHTML = `<span>${th.name}</span>`;
  b.onclick = () => applyTheme(key, true);
  themesEl.appendChild(b);
});
function applyTheme(key, fx) {
  theme = key; store.set("theme", key);
  scene?.setTheme(key);
  themesEl.querySelectorAll(".theme").forEach(b => b.classList.toggle("on", b.dataset.theme === key));
  const root = document.documentElement.style;
  THEMES[key].bg.forEach((c, i) => root.setProperty(`--c${i + 1}`, c));
  if (fx && scene) { scene.burst(scene.screenToWorld(0, 0.35), { kind: "ring" }); audio.chime(); toast(`🎨 已切换到「${THEMES[key].name}」主题`); }
}
applyTheme(theme, false);

/* ========== 形态 ========== */
function applyShape(s, fx) {
  shape = s; store.set("shape", s);
  scene?.setShape(s);
  document.querySelectorAll("#shape-seg button").forEach(b => b.classList.toggle("on", b.dataset.shape === s));
  if (fx) { audio.whoosh(); if (scene) scene.burst(scene.controls.target.clone(), { kind: "ring", speed: 3.1 }); if (s === "heart") showBlessing("把这颗心，送给最重要的你 💖"); }
}
document.querySelectorAll("#shape-seg button").forEach(b => b.onclick = () => applyShape(b.dataset.shape, true));
applyShape(shape, false);

/* ========== 滑块 ========== */
$("#spin").oninput = e => scene && (scene.state.spin = e.target.value / 100);
$("#twinkle").oninput = e => scene && (scene.state.twinkle = e.target.value / 100);
$("#spread").oninput = e => scene && (scene.state.spreadTarget = e.target.value / 100);
function setSpread(v) { if (!scene) return; scene.state.spreadTarget = v; $("#spread").value = Math.round(v * 100); }

/* ========== 开场 ========== */
let started = false;
function start(withCam) {
  if (started) return; started = true;
  audio.resume();
  $("#intro").classList.add("hide");
  body.classList.remove("pre");
  setSpread(0);
  setTimeout(() => { audio.startMusic(); $("#music-btn").classList.add("on"); }, 400);
  setTimeout(() => { scene?.launch(-3); scene?.launch(3); }, 1600);
  setTimeout(() => showBlessing(params.get("to") ? `To ${params.get("to")}：圣诞快乐 🎄` : BLESSINGS[0]), 2600);
  if (withCam) toggleCam(true);
  startWishDrift();
}
$("#start-btn").onclick = () => start(false);
$("#start-cam-btn").onclick = () => start(true);
if (matchMedia("(max-width: 640px)").matches) {
  const tip = $("#intro-tip");
  if (tip) tip.textContent = "点击放烟花 · 单指旋转 · 双指缩放 · 开启音乐更有氛围";
}
if (!document.fullscreenEnabled && !document.webkitFullscreenEnabled) {
  const fsb = $("#fs-btn"); if (fsb) fsb.style.display = "none";
}
$("#loader i").style.width = "100%";

/* ========== 倒计时 ========== */
function countdown() {
  const now = new Date(), y = now.getFullYear();
  let xmas = new Date(y, 11, 25);
  const day = 864e5;
  if (now.getMonth() === 11 && now.getDate() >= 24 && now.getDate() <= 26) {
    $("#countdown").innerHTML = now.getDate() === 24 ? "🌙 平安夜快乐 · <b>Silent Night</b>" : "🎅 <b>圣诞快乐！</b>Merry Christmas";
    return;
  }
  if (now > xmas) xmas = new Date(y + 1, 11, 25);
  const diff = xmas - now, d = Math.floor(diff / day), h = Math.floor((diff % day) / 36e5), m = Math.floor((diff % 36e5) / 6e4);
  $("#countdown").innerHTML = `距离圣诞还有 <b>${d}</b> 天 <b>${h}</b> 时 <b>${m}</b> 分`;
}
countdown(); setInterval(countdown, 30000);

/* ========== 指针交互：悬停拨动 / 点击烟花 / 双击惊喜 ========== */
const canvas = $("#scene");
const ndc = e => ({ x: (e.clientX / innerWidth) * 2 - 1, y: -(e.clientY / innerHeight) * 2 + 1 });
let down = null, lastTap = 0;
canvas.addEventListener("pointermove", e => { if (scene) { const p = ndc(e); scene.setPointer(p.x, p.y); } });
canvas.addEventListener("pointerleave", () => scene?.setPointer(0, 0, false));
canvas.addEventListener("pointerdown", e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
canvas.addEventListener("pointerup", e => {
  if (!down || !scene || !started) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dur = performance.now() - down.t;
  down = null;
  if (e.pointerType === "touch") setTimeout(() => scene?.setPointer(0, 0, false), 120);
  const maxMove = e.pointerType === "touch" ? 16 : 8;
  if (moved > maxMove || dur > 450) return;
  $("#dedication")?.classList.remove("expanded");
  $("#ded-toggle")?.setAttribute("aria-expanded", "false");
  const p = ndc(e), now = performance.now();
  const photo = scene.pickPhoto(p.x, p.y);
  if (photo) { openLightbox(photo.src); return; }
  if (now - lastTap < 320) { surprise(); lastTap = 0; return; }
  lastTap = now;
  scene.burst(scene.screenToWorld(p.x, p.y));
  audio.pop(0.8);
});
canvas.addEventListener("pointercancel", () => { down = null; scene?.setPointer(0, 0, false); });

function surprise() {
  const keys = Object.keys(THEMES);
  applyTheme(keys[(keys.indexOf(theme) + 1) % keys.length], false);
  for (let i = 0; i < 5; i++) setTimeout(() => scene.launch(), i * 180);
  showBlessing(BLESSINGS[Math.floor(Math.random() * BLESSINGS.length)]);
  audio.chime();
}

/* ========== 烟花秀 ========== */
let showTimer = null;
$("#burst-btn").onclick = () => {
  if (!scene || showTimer) return;
  toast("🎆 烟花秀开始啦！");
  let n = 0;
  showTimer = setInterval(() => {
    scene.launch(); if (n % 3 === 0) scene.launch();
    if (++n > 14) { clearInterval(showTimer); showTimer = null; showBlessing("🎆 Merry Christmas 🎆"); }
  }, 380);
};
if (scene) scene.onRocketBurst = () => audio.pop(0.6);

/* ========== 许愿 ========== */
const wishes = store.get("wishes", []);
$("#wish-form").onsubmit = e => {
  e.preventDefault();
  const v = $("#wish-input").value.trim();
  if (!v) { $("#wish-input").focus(); toast("先写下一个心愿吧 🌠"); return; }
  $("#wish-input").value = "";
  const el = document.createElement("div");
  el.className = "wish-fly"; el.textContent = "🌠 " + v;
  el.style.setProperty("--glow", THEMES[theme].colors[Math.floor(Math.random() * 5)]);
  el.style.setProperty("--dx", `${(Math.random() - 0.5) * 80}px`);
  $("#wish-layer").appendChild(el);
  audio.whoosh();
  setTimeout(() => {
    el.remove();
    if (scene) { scene.burst(scene.star.getWorldPosition(scene.star.position.clone().set(0, 0, 0)), { kind: "heart", speed: 2.6 }); scene.state.pulse = 1; }
    audio.chime();
    showBlessing("心愿已挂上星空，一定会实现的 ✨");
  }, 2600);
  wishes.push(v); if (wishes.length > 30) wishes.shift(); store.set("wishes", wishes);
};
function startWishDrift() {
  const pool = () => (wishes.length ? wishes : []).concat(["平安喜乐", "暴富！", "和喜欢的人一起看雪", "家人健康", "考试顺利", "早日脱单", "天天开心"]);
  const spots = [
    [6, 18], [16, 26], [8, 74], [18, 79],
    [76, 16], [84, 22], [75, 77], [83, 82],
  ];
  let si = 0;
  setInterval(() => {
    if (document.hidden || body.classList.contains("cinema")) return;
    const list = pool(), el = document.createElement("div");
    el.className = "wish-star"; el.textContent = "✦ " + list[Math.floor(Math.random() * list.length)];
    const [bx, by] = spots[(si++) % spots.length];
    el.style.left = `${bx + (Math.random() - 0.5) * 4}%`;
    el.style.top = `${by + (Math.random() - 0.5) * 3}%`;
    $("#wish-layer").appendChild(el);
    setTimeout(() => el.remove(), 14500);
  }, 3800);
}

/* ========== 祝福 & 提示 ========== */
let blessT;
function showBlessing(txt) {
  const b = $("#blessing");
  b.replaceChildren();
  const re = /(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)/gu;
  let last = 0, m;
  while ((m = re.exec(txt))) {
    const seg = txt.slice(last, m.index).trim();
    if (seg) { const tx = document.createElement("span"); tx.className = "blessing__tx"; tx.textContent = seg; b.appendChild(tx); }
    const ic = document.createElement("span"); ic.className = "blessing__ic"; ic.textContent = m[0]; b.appendChild(ic);
    last = re.lastIndex;
  }
  const tail = txt.slice(last).trim();
  if (tail) { const tx = document.createElement("span"); tx.className = "blessing__tx"; tx.textContent = tail; b.appendChild(tx); }
  b.classList.add("show");
  clearTimeout(blessT); blessT = setTimeout(() => b.classList.remove("show"), 3200);
}
let toastT;
function toast(txt) {
  const t = $("#toast"); t.textContent = txt; t.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2200);
}

/* ========== 顶栏按钮 ========== */
$("#music-btn").onclick = () => {
  if (audio.playing) { audio.stopMusic(); $("#music-btn").classList.remove("on"); toast("🔇 音乐已暂停"); }
  else { audio.startMusic(); $("#music-btn").classList.add("on"); toast("🎵 Jingle Bells~"); }
};
$("#snow-btn").classList.add("on");
$("#snow-btn").onclick = () => {
  if (!scene) return;
  const on = scene.state.snowTarget < 0.5; scene.state.snowTarget = on ? 1 : 0;
  $("#snow-btn").classList.toggle("on", on); toast(on ? "❄️ 下雪啦" : "☀️ 雪停了");
};
$("#fs-btn").onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {});
function setCinema(on) { body.classList.toggle("cinema", on); if (on) toast("🎬 净屏观赏 · 按 Esc 或 P 退出"); }
$("#cinema-btn").onclick = () => setCinema(true);
$("#cinema-exit").onclick = () => setCinema(false);

/* ========== 题字 ========== */
const dedModal = $("#ded-modal");
$("#ded-edit").onclick = () => { $("#f-name").value = ded.name; $("#f-msg").value = ded.msg; $("#f-from").value = ded.from; dedModal.showModal(); };
dedModal.addEventListener("close", () => {
  if (dedModal.returnValue !== "ok") return;
  ded.name = $("#f-name").value.trim() || "亲爱的你"; ded.msg = $("#f-msg").value.trim(); ded.from = $("#f-from").value.trim();
  store.set("name", ded.name); store.set("msg", ded.msg); store.set("from", ded.from);
  renderDed(); toast("💌 题字已保存"); audio.chime();
});

/* ========== 相册（压缩后存 localStorage） ========== */
let photos = store.get("photos", []);
scene?.setPhotos(photos);
const photoModal = $("#photo-modal");
function renderThumbs() {
  const el = $("#thumbs"); el.innerHTML = "";
  photos.forEach((src, i) => {
    const d = document.createElement("div"); d.style.backgroundImage = `url(${src})`;
    const x = document.createElement("button"); x.type = "button"; x.textContent = "✕";
    x.onclick = () => { photos.splice(i, 1); savePhotos(); };
    d.appendChild(x); el.appendChild(d);
  });
}
function savePhotos() { store.set("photos", photos); renderThumbs(); scene?.setPhotos(photos); }
function compress(file) {
  return new Promise(res => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, 480 / Math.max(img.width, img.height)), c = document.createElement("canvas");
      c.width = img.width * s; c.height = img.height * s;
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); res(c.toDataURL("image/jpeg", 0.78));
    };
    img.onerror = () => res(null);
    img.src = url;
  });
}
async function addFiles(files) {
  for (const f of [...files].filter(f => f.type.startsWith("image/"))) {
    if (photos.length >= 10) { toast("最多挂 10 张照片哦"); break; }
    const d = await compress(f); if (d) photos.push(d);
  }
  savePhotos();
}
$("#photo-btn").onclick = () => { renderThumbs(); photoModal.showModal(); };
$("#photo-input").onchange = e => addFiles(e.target.files);
const drop = $("#drop");
["dragenter", "dragover"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("over"); }));
["dragleave", "drop"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove("over"); }));
drop.addEventListener("drop", e => addFiles(e.dataTransfer.files));
$("#photo-clear").onclick = e => { e.preventDefault(); photos = []; savePhotos(); };

function openLightbox(src) {
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;inset:0;z-index:70;display:grid;place-items:center;background:rgba(5,0,20,.7);backdrop-filter:blur(8px);cursor:zoom-out;animation:rise .4s both";
  const img = document.createElement("img");
  img.src = src;
  img.alt = "回忆照片";
  img.style.cssText = "max-width:86vw;max-height:80vh;border:14px solid #fffaf2;border-bottom-width:54px;border-radius:6px;box-shadow:0 30px 80px rgba(0,0,0,.6);transform:rotate(-2deg)";
  box.appendChild(img);
  box.onclick = () => box.remove();
  document.body.appendChild(box);
  setTimeout(() => box.isConnected && box.remove(), 4000);
}

/* ========== 分享 ========== */
const shareModal = $("#share-modal");
$("#share-btn").onclick = () => {
  const p = new URLSearchParams({ to: ded.name, msg: ded.msg, from: ded.from, theme, shape });
  $("#share-url").value = location.origin + location.pathname + "#" + p.toString();
  shareModal.showModal();
};
$("#share-copy").onclick = async e => {
  e.preventDefault();
  const v = $("#share-url").value;
  try { await navigator.clipboard.writeText(v); } catch { $("#share-url").select(); document.execCommand("copy"); }
  toast("📋 链接已复制，快发给 TA 吧！"); shareModal.close();
};

/* ========== 手势模式 ========== */
const camEl = $("#cam"), cursor = $("#hand-cursor");
let gesture = null, handPrevX = null, pinchCooldown = 0;
const gestureName = $("#gesture-name"), gestureTip = $("#gesture-tip");
async function toggleCam(on) {
  if (!scene) return;
  if (!on) {
    gesture?.stop(); camEl.classList.remove("show"); body.classList.remove("cam-on");
    $("#cam-btn").classList.remove("on"); cursor.classList.remove("show"); return;
  }
  if (!navigator.mediaDevices?.getUserMedia) { toast("当前浏览器不支持摄像头 😢"); return; }
  setSheet(false);
  camEl.classList.add("show"); body.classList.add("cam-on"); $("#cam-btn").classList.add("on");
  gesture ||= new Gesture({
    video: $("#cam-video"), canvas: $("#cam-canvas"),
    onStatus: s => $("#cam-status").textContent = s,
    onGesture: (g, prev, [name, tip]) => {
      gestureName.textContent = name; gestureTip.textContent = tip;
      if (g === "fist") setSpread(0);
      else if (g === "open") setSpread(0.9);
      else if (g === "victory") surprise();
      else if (g === "pinch" && performance.now() > pinchCooldown) {
        pinchCooldown = performance.now() + 500;
        scene.burst(scene.mouse.clone()); audio.pop(0.8);
      }
    },
    onHand: (x, y) => {
      cursor.classList.add("show");
      cursor.style.left = x * innerWidth + "px"; cursor.style.top = y * innerHeight + "px";
      scene.setPointer(x * 2 - 1, -(y * 2 - 1));
      if (handPrevX != null) scene.state.spinVel += (x - handPrevX) * 40 * (gesture.current === "open" || gesture.current === "fist" ? 1 : 0.5);
      scene.state.spinVel = Math.max(-6, Math.min(6, scene.state.spinVel));
      handPrevX = x;
    },
    onLost: () => { handPrevX = null; cursor.classList.remove("show"); },
  });
  try { await gesture.start(); }
  catch (e) {
    console.error(e);
    $("#cam-status").textContent = "摄像头不可用";
    gestureName.textContent = "😢 无法开启"; gestureTip.textContent = e.name === "NotAllowedError" ? "请在地址栏允许摄像头权限" : "请检查摄像头连接";
  }
}
$("#cam-btn").onclick = () => toggleCam(!camEl.classList.contains("show"));
$("#cam-close").onclick = () => toggleCam(false);

/* ========== 快捷键 ========== */
addEventListener("keydown", e => {
  if (e.target.matches("input,textarea")) return;
  const k = e.key.toLowerCase();
  if (k === " ") { e.preventDefault(); if (!started) return start(false); setSpread(scene.state.spreadTarget > 0.5 ? 0 : 0.9); audio.whoosh(); }
  else if (k === "enter" && !started) start(false);
  else if (k === "m") $("#music-btn").click();
  else if (k === "s") $("#snow-btn").click();
  else if (k === "f") $("#fs-btn").click();
  else if (k === "p") setCinema(!body.classList.contains("cinema"));
  else if (k === "escape") { setCinema(false); setSheet(false); $("#dedication")?.classList.remove("expanded"); }
  else if (k === "b") $("#burst-btn").click();
  else if (k === "r") { scene?.resetCamera(); toast("🔄 视角已复位"); }
  else if (k >= "1" && k <= "6") applyTheme(Object.keys(THEMES)[+k - 1], true);
});

/* ========== 移动端：主题底部抽屉 & 题字卡折叠 ========== */
function setSheet(open) {
  const panel = $("#panel"), bd = $("#sheet-backdrop"), btn = $("#theme-btn");
  if (!panel) return;
  panel.classList.toggle("mobile-open", open);
  bd?.classList.toggle("show", open);
  btn?.classList.toggle("on", open);
}
$("#theme-btn")?.addEventListener("click", () => {
  const willOpen = !$("#panel").classList.contains("mobile-open");
  if (willOpen && camEl.classList.contains("show")) toggleCam(false);
  setSheet(willOpen);
});
$("#panel-close")?.addEventListener("click", () => setSheet(false));
$("#sheet-backdrop")?.addEventListener("click", () => setSheet(false));
$("#ded-toggle")?.addEventListener("click", () => {
  const card = $("#dedication"), exp = card.classList.toggle("expanded");
  $("#ded-toggle").setAttribute("aria-expanded", String(exp));
});

/* ========== 主循环 ========== */
document.addEventListener("visibilitychange", () => { if (document.hidden && audio.ctx) audio.ctx.suspend(); else if (audio.ctx && started) audio.ctx.resume(); });
(function loop() { requestAnimationFrame(loop); scene?.update(); })();
