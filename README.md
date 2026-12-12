# LILZHO · Christmas Memories

解压后直接用 Chrome 或 Edge 打开随交付包提供的 **LILZHO.html**。单文件版包含 Three.js、八音盒、手势模型与三幅演示冬景。照片仅在当前页面内处理，刷新页面会清空。

## 开发版

在源码根目录运行 `node serve.cjs`，或用 Windows 的 `start.bat`。访问 [本地首屏](http://127.0.0.1:8888/)。主入口为 `index.html` 和 `hub.html`。网页部署应连同相对目录一起发布，手势需要安全上下文和浏览器授权。

- 拖动、滚轮或左右键旋转。空格切换圣诞树与回忆星河。点击照片聚焦，左右键换图，Esc 返回。I 隐藏或恢复界面，触屏可轻点空白处恢复。
- 添加照片支持多选。设置中可切换低画质或清空。点击播放演示可自动完成聚合、展开、聚焦、返回，默认使用原创冬景，首次添加照片会替换冬景。
- 点击手势按钮后，握拳聚合，张掌展开，捏合聚焦或换图，左右移动旋转。再次点击可关闭。音乐需要主动开启。
- `?demo=1` 自动演示，`?quality=low` 低画质，`?theme=B` 银蓝，`?theme=C` 酒红。默认采用深绿与香槟金。
- `classic-hub.html` 和 `classic-index.html` 为旧版入口。`gallery.html` 保留旧版作品。下文为原项目说明，仅适用于旧版。

---

# 星穹流光 · 圣诞树全家桶

手势控制的 3D 粒子圣诞树。Three.js + MediaPipe，全部依赖本地化，**断网可跑**，零构建。

## 怎么打开

必须通过 http 访问（ES Modules 和摄像头都需要），**不要直接双击 html 文件**。

**Windows**：双击 `start.bat`，会先启动本地服务，再打开首屏 `http://localhost:8888/hub.html`。重复运行只会开浏览器，不会重复起服务；端口被其他程序占用时不会关闭对方。

**任意系统**：

```bash
python -m http.server 8888
# 然后访问 http://localhost:8888/hub.html
```

## 页面入口

| 地址 | 内容 |
|---|---|
| `/hub.html` | **互动首屏**（推荐）。打开即见完整粒子树，点「点亮圣诞树」约 3 秒完成：星尘收拢 → 顶星亮起 → 浮出照片或祝福，可重播 |
| `/gallery.html` | 次级入口：全部原版款式与照片功能的合集页 |
| `/index.html` | 主舞台：自研整合版，含烟花 / BGM / 四主题 / 四态形变等完整功能 |
| `/versions/*` | 10 个本地化的第三方原版页面 |

### 首屏怎么玩

- 鼠标拖拽 / 滚轮，或触屏拖动都能转动树；键盘 `Enter` / 空格点亮，`R` 重播，`Esc` 关卡片。
- 「换照片」可选本地图片（多张会自动出现「下一张」），不选则显示默认祝福语。
- 摄像头**不是前置条件**：只有点「开启手势」才申请权限；拒绝、失败或超时只会提示「手势不可用，仍可点击操作」，主动画照常可用。

## 主舞台功能

- **48,000 颗 GPU 粒子**（可选 6 万 / 3 万 / 1.4 万，软件渲染自动降档）
- **四态形变**：九层垂枝树 / 三臂螺旋星河 / 3D 心跳爱心 / 满天星尘，顶点着色器内插值
- **四套主题**：鎏金·香槟 / 星夜·靛蓝 / 经典·松绿 / 冰雪·极光
- **手势**：MediaPipe 21 点 + One-Euro 滤波
  - ✊ 握拳聚树 · 🖐 张手散星尘 · 👋 移动手掌转视角 · 👌 捏合看照片
  - ☝ 1 指切主题 · ✌ 2 指开关飘雪 · 🤟 3 指放烟花 · 握拳 6DOF 旋转
- 多层烟花（菊花 / 柳枝 / 彗星 / 光环）+ 结尾连放秀
- 八音盒 BGM（WebAudio 合成）+ 上传自己的音乐 + 频谱律动驱动粒子
- 上传照片 / 文件夹 → 金色相框挂树、点击放大
- 自定义祝福语、截图导出（带标题水印）
- 鼠标拖拽 / 滚轮 / 触屏 / 键盘全兜底，**摄像头完全可选**，拒绝授权也照样玩

### 快捷键

`1` 树 · `2` 星河 · `3` 爱心 · `4` 星尘 · `Q` 换主题 · `F` 烟花 · `G` 结尾秀 · `N` 雪 · `M` 八音盒 · `空格` BGM · `P` 看照片 · `D` 诊断 · `H` 隐藏界面 · `S` 保存图片 · `E` 编辑祝福语

### URL 参数

- `?demo=1` 自动循环演示
- `?quality=ultra|high|medium|low` 强制画质档位
- `?msg=主标题&sub=副标题` 自定义祝福语

## 目录结构

```
hub.html            互动首屏（点亮 / 重播 / 照片与祝福）
gallery.html        全部款式的次级入口
index.html          主舞台
start.bat           Windows 一键启动（先起服务再打开 hub.html）
css/holiday.css     首屏样式
js/holiday.js       首屏状态机 / 点亮时间线 / 鼠标触屏键盘
js/holiday-gesture.js 手势入口（仅在用户点「开启手势」后申请摄像头）
css/ultimate.css    主舞台样式
js/                 ES 模块
  core.js           配置 / 状态 / 主题 / 事件总线
  scene.js          Three.js 场景：GPU 粒子四态形变、照片相框、截图
  effects.js        2D 多层烟花
  audio.js          WebAudio 八音盒 + 上传 BGM + 频谱律动
  gesture.js        MediaPipe 21 点手势 + One-Euro 滤波
  ui.js             控制面板 / 快捷键 / 诊断
  ultimate.js       装配与主循环（各模块异常隔离）
vendor/             离线依赖：Three.js r160、MediaPipe tasks-vision + WASM、
                    hand_landmarker.task 手势模型、Cinzel 字体
images/             3 张示例照片
audio/              内置 BGM
preview/            实测截图
versions/           10 个本地化的第三方原版页面 + fuguther 源码
```

## 第三方来源与许可证

本项目整合了以下开源项目，**版权归原作者所有**：

| 目录 / 文件 | 来源 | 许可证 |
|---|---|---|
| `versions/timo/` | [Timo8848/gesture-Christmas_tree-3d_with_photo](https://github.com/Timo8848/gesture-Christmas_tree-3d_with_photo) | MIT（见 `versions/timo/LICENSE`） |
| `versions/starlit-*.html` | [wangxj26/starlit-christmas-tree](https://github.com/wangxj26/starlit-christmas-tree) | Apache-2.0 |
| `versions/gemini3*.html` | [echoezy9527/christmas-tree-generated-by-gemini-3](https://github.com/echoezy9527/christmas-tree-generated-by-gemini-3) | 未声明 |
| `versions/vita0519.html` | [Vita0519/ChristmasTree](https://github.com/Vita0519/ChristmasTree) | 未声明 |
| `versions/nobody-r/` | [nobody-r/christmas-tree](https://github.com/nobody-r/christmas-tree) | 未声明 |
| `versions/fuguther/` | [fuguther/gesture-christmas-tree-2](https://github.com/fuguther/gesture-christmas-tree-2) | 未声明（仅源码，未本地构建） |
| `vendor/three/` | [three.js](https://github.com/mrdoob/three.js) r160 | MIT |
| `vendor/mediapipe/`、`vendor/hand_landmarker.task` | [MediaPipe](https://github.com/google/mediapipe) | Apache-2.0 |
| `vendor/fonts/cinzel.woff2` | [Cinzel](https://fonts.google.com/specimen/Cinzel) | OFL-1.1 |
| `images/sample-*.jpg` | Unsplash | Unsplash License |
| `audio/christmas-by-ikson.mp3` | ikson（取自 nobody-r 仓库） | 授权未核实 |

> ⚠️ **未声明许可证**的部分默认保留所有权利，理论上不应再分发。
> 公开分发前建议先移除 `versions/` 与 `audio/`，或取得原作者许可。
> `audio/` 内的曲目授权未核实，**商用有风险**。

## 已知问题

- 手势识别只验证了「权限被拒 → 提示降级」的路径，**未接真实摄像头做过识别实测**；如要确认张开手掌点亮 / 握拳关卡片，需要你本机接摄像头后点「开启手势」。
- `versions/` 下多数原版页面需要授权摄像头才能进入 3D 画面，无摄像头环境下会停在「正在请求摄像头权限…」；这些页面在 `gallery.html` 中已标注。
- `versions/fuguther/` 为 React + Vite 工程源码，未做本地构建，需联网 CDN 才能运行；其手势玩法已移植进主舞台。
