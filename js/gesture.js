// 轻量手势识别：MediaPipe 手部关键点 + 纯几何规则 + 防抖（无需训练）
const NAMES = {
  none: ["等待手势", "把手放进画面里"],
  fist: ["✊ 握拳", "星光聚拢成树"],
  open: ["🖐️ 张开", "星光四散飞舞"],
  pinch: ["👌 捏合", "砰！放一朵烟花"],
  point: ["☝️ 食指", "用指尖拨动星光"],
  victory: ["✌️ 比耶", "切换一个主题"],
};
const BONES = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];

const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z - b.z) * 0.5);

function classify(lm) {
  const palm = d(lm[0], lm[9]) || 1e-3;
  const ext = [8, 12, 16, 20].map((tip, i) => {
    const mcp = [5, 9, 13, 17][i];
    return d(lm[tip], lm[0]) / (d(lm[mcp], lm[0]) || 1e-3);
  });
  const up = ext.map(r => r > 1.55);
  const curled = ext.map(r => r < 1.25);
  const n = up.filter(Boolean).length;
  const pinchD = d(lm[4], lm[8]) / palm;
  if (pinchD < 0.32 && !up[0]) return "pinch";
  if (pinchD < 0.25) return "pinch";
  if (curled.every(Boolean)) return "fist";
  if (n >= 4) return "open";
  if (up[0] && up[1] && curled[2] && curled[3]) return "victory";
  if (up[0] && curled[1] && curled[2] && curled[3]) return "point";
  return "none";
}

export class Gesture {
  constructor({ video, canvas, onStatus, onGesture, onHand, onLost }) {
    Object.assign(this, { video, canvas, onStatus, onGesture, onHand, onLost });
    this.ctx2d = canvas.getContext("2d");
    this.running = false;
    this.current = "none"; this.cand = "none"; this.candN = 0;
    this.lastVideoTime = -1;
  }

  async start() {
    if (this.running) return;
    this.onStatus("正在加载手势模型…");
    if (!this.landmarker) {
      const { HandLandmarker, FilesetResolver } = await import("../vendor/mediapipe/vision_bundle.mjs");
      const opts = delegate => ({
        baseOptions: { modelAssetPath: "./models/hand_landmarker.task", delegate },
        runningMode: "VIDEO", numHands: 1,
        minHandDetectionConfidence: 0.55, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5,
      });
      try {
        const fs = await FilesetResolver.forVisionTasks("./vendor/mediapipe/wasm");
        this.landmarker = await HandLandmarker.createFromOptions(fs, opts("GPU"));
      } catch (e) {
        console.warn("GPU delegate failed, fallback CPU", e);
        const fs = await FilesetResolver.forVisionTasks("./vendor/mediapipe/wasm");
        this.landmarker = await HandLandmarker.createFromOptions(fs, opts("CPU"));
      }
    }
    this.onStatus("正在请求摄像头权限…");
    this.stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: "user" }, audio: false });
    this.video.srcObject = this.stream;
    await this.video.play();
    this.canvas.width = this.video.videoWidth || 640;
    this.canvas.height = this.video.videoHeight || 480;
    this.running = true;
    this.onStatus("● 识别中 · 画面仅在本机处理");
    this._loop();
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.stream?.getTracks().forEach(t => t.stop());
    this.stream = null;
    this.video.srcObject = null;
    this._set("none");
  }

  _set(g) {
    if (g === this.current) return;
    const prev = this.current;
    this.current = g;
    this.onGesture(g, prev, NAMES[g] || NAMES.none);
  }

  _loop() {
    if (!this.running) return;
    this.raf = requestAnimationFrame(() => this._loop());
    const v = this.video;
    if (v.readyState < 2 || v.currentTime === this.lastVideoTime) return;
    this.lastVideoTime = v.currentTime;
    let res;
    try { res = this.landmarker.detectForVideo(v, performance.now()); } catch { return; }
    const c = this.ctx2d, W = this.canvas.width, H = this.canvas.height;
    c.clearRect(0, 0, W, H);
    const lm = res.landmarks?.[0];
    if (!lm) {
      this.candN = 0;
      if (this.current !== "none") this._set("none");
      this.onLost?.();
      return;
    }
    // 彩虹骨架
    c.lineWidth = 3; c.lineCap = "round";
    BONES.forEach(([a, b], i) => {
      c.strokeStyle = `hsl(${(i * 17 + performance.now() * 0.05) % 360},100%,65%)`;
      c.beginPath(); c.moveTo(lm[a].x * W, lm[a].y * H); c.lineTo(lm[b].x * W, lm[b].y * H); c.stroke();
    });
    lm.forEach((p, i) => { c.fillStyle = i % 4 === 0 ? "#fff" : "#ffd6ec"; c.beginPath(); c.arc(p.x * W, p.y * H, 3.5, 0, 7); c.fill(); });

    const g = classify(lm);
    if (g === this.cand) this.candN++; else { this.cand = g; this.candN = 1; }
    const need = g === "pinch" ? 2 : 4;
    if (this.candN >= need) this._set(g);

    // 手掌中心（镜像后的屏幕坐标 0..1）
    const cx = 1 - (lm[0].x + lm[5].x + lm[9].x + lm[17].x) / 4;
    const cy = (lm[0].y + lm[5].y + lm[9].y + lm[17].y) / 4;
    const tip = this.current === "point" ? { x: 1 - lm[8].x, y: lm[8].y } : { x: cx, y: cy };
    this.onHand?.(tip.x, tip.y, d(lm[0], lm[9]));
  }
}
