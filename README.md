<div align="center">

# 🎄 A Christmas Wish · 星光圣诞树

**一棵会呼吸、会变色、听得懂手势的 3D 星光圣诞树 —— 纯前端，打开即玩。**

### 👉 [在线体验 · lyhqwq123.github.io/christmas-tree](https://lyhqwq123.github.io/christmas-tree/) 👈

[![license](https://img.shields.io/badge/license-MIT-ff4fa3.svg)](./LICENSE)
[![three.js](https://img.shields.io/badge/Three.js-r160-6b7bff.svg)](https://threejs.org/)
[![mediapipe](https://img.shields.io/badge/MediaPipe-Hands-ffb84d.svg)](https://ai.google.dev/edge/mediapipe)
[![pages](https://img.shields.io/badge/GitHub-Pages-4dffd2.svg)](https://lyhqwq123.github.io/christmas-tree/)

</div>

---

## ✨ 玩法

| 操作 | 效果 |
| --- | --- |
| 🖱️ 点击屏幕 | 在点击处炸开一朵烟花（球形 / 环形 / 爱心 / 星形随机） |
| 🖱️ 鼠标划过 | 星光被你的指尖拨开，像在抚摸这棵树 |
| 🖱️ 双击 | 惊喜：换主题 + 连发烟花 + 随机祝福 |
| ✋ 拖拽 / 滚轮 | 360° 旋转、缩放观赏 |
| 🌠 底部许愿 | 写下心愿，它会飞上树顶化作爱心烟花 |
| 🎨 星光主题 | 彩虹 · 极光 · 糖果 · 经典 · 鎏金 · 樱花，背景极光同步变色 |
| 🌟 树的形态 | 圣诞树 ⇄ 爱心 ⇄ 星河，26000 粒子 GPU 实时变形 |
| 🖼️ 回忆相册 | 上传照片，变成拍立得环绕圣诞树，点击可放大 |
| 💌 分享 | 把题字 / 主题 / 形态打包成专属链接，发给 TA |
| 🎵 音乐 | WebAudio 实时合成的铃铛版《Jingle Bells》，零音频文件 |
| 🖐️ 手势模式 | 摄像头识别：✊ 握拳聚拢 · 🖐️ 张开散开 · 👌 捏合放烟花 · ✌️ 比耶换主题 · 👋 挥手转树 |

### ⌨️ 快捷键

`空格` 聚散 · `1-6` 切换主题 · `B` 烟花秀 · `R` 复位视角 · `M` 音乐 · `S` 下雪 · `F` 全屏 · `P` 净屏观赏 · `Esc` 退出

---

## 🚀 本地运行

纯静态网站，任意静态服务器即可：

```bash
npx serve .            # 或 python -m http.server 8080
```

> 不要直接双击 `index.html`：ES Module 与摄像头都需要 `http(s)://` 环境。

## 🌐 部署到 GitHub Pages

仓库 **Settings → Pages → Source: Deploy from a branch → `main` / `(root)`**，保存后约 1 分钟即可访问
`https://<你的用户名>.github.io/<仓库名>/`。

---

## 📁 目录结构

```
index.html            页面结构
css/style.css         视觉样式（极光背景 / 玻璃拟态 / 彩虹渐变）
js/scene.js           Three.js 场景：粒子树着色器、星空、雪花、烟花、照片
js/main.js            交互与 UI 逻辑
js/audio.js           WebAudio 音乐与音效合成
js/gesture.js         MediaPipe 手势识别（几何规则，无需训练）
vendor/               本地化的 Three.js 与 MediaPipe（无 CDN 依赖）
models/               手部关键点模型
```

## 🔒 隐私

摄像头画面、照片、心愿全部只在你的浏览器本地处理与保存，不会上传到任何服务器。

---

基于 [Mzying022/christmas-tree](https://github.com/Mzying022/christmas-tree) 重新设计。代码 MIT 开源，第三方依赖归属见 [NOTICE.md](./NOTICE.md)。

<div align="center"><i>Made with ❤️ for someone special.</i></div>
