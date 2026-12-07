# 星穹流光 · 圣诞树全家桶

手势控制的 3D 粒子圣诞树。Three.js + MediaPipe，全部依赖本地化，**断网可跑**，零构建。

## 怎么打开

必须通过 http 访问（ES Modules 和摄像头都需要），**不要直接双击 html 文件**。

**Windows**：双击 `start.bat`，会自动起本地服务并打开浏览器。

**任意系统**：

```bash
python -m http.server 8888
# 然后访问 http://localhost:8888/
```

## 页面入口

| 地址 | 内容 |
|---|---|
| `/index.html` | **主舞台**（推荐）。自研整合版，打开即见树 |
| `/hub.html` | 全部版本合集导航页 |
| `/versions/*` | 10 个本地化的第三方原版页面 |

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
index.html          主舞台
hub.html            版本合集导航
start.bat           Windows 一键启动
css/ultimate.css    主舞台样式
js/                 7 个 ES 模块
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

- `hub.html` 目前仍是「进来选模板」的卡片导航页，首屏互动改版尚未完成；`start.bat` 打开的是 `/`（主舞台）而非 `/hub.html`。
- `versions/` 下多数原版页面需要授权摄像头才能进入 3D 画面，无摄像头环境下会停在「正在请求摄像头权限…」。
- `versions/fuguther/` 为 React + Vite 工程源码，未做本地构建，需联网 CDN 才能运行；其手势玩法已移植进主舞台。
