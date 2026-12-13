# 雪夜冰湖研究笔记

2026-12-13 · 基线 `28668e4`。研究范围覆盖树体、全屏运动、照片采样、环境、镜头与界面。下表区分实际画面、原作者文字和设计推断。Stars 为研究时 GitHub 公开页显示值，可能受缓存及取整影响。不同作品没有统一的流量口径，未用 Stars 换算评分。

## 画面复核

| 作品和证据 | 可见特征 | 对本项目的取舍 |
| --- | --- | --- |
| [Timo · Grand Luxury Tree](https://github.com/Timo8848/gesture-Christmas_tree-3d_with_photo) · [演示](https://timo8848.github.io/gesture-Christmas_tree-3d_with_photo/) · 509 Stars | 复看既有本地浏览器录制的两帧 `reference-timo.png` 与 `reference-timo-after.png`。按 S 前金球密集成树，按 S 后球体扩展到画面上下边缘，星仍在上方，左右留出大片深蓝。 | 大颗粒靠近镜头时提供尺度线索。另为四角单独安排低亮度远景，避免横屏两翼空白。树星在解体后退场，照片接替焦点。 |
| [Vita0519 · ChristmasTree](https://github.com/Vita0519/ChristmasTree) · 79 Stars | `reference-vita0519.png` 与 `reference-vita0519-after.png` 中，中央高亮斑分布发生变化，整体树形稳定。红金颗粒、左侧操作说明和右上预览同时吸引注意。 | 利用小范围高光变化表现旋转。常驻控件移出树冠投影，手势说明按需出现。两帧不能证明识别准确率。 |
| [Starlit Christmas Tree](https://github.com/wangxj26/starlit-christmas-tree) · 49 Stars | `reference-starlit-gold.png` 和 `reference-starlit-gold-after.png` 都停在金棕设置页。输入框可以编辑，未见成树过程。 | 作为界面反例。首屏直接看作品，音乐、相机与高级设置在进入后自主选择。 |
| [Aurora Tree Studio](https://github.com/2766792840/christmas-tree-gesture) · [演示](https://2766792840.github.io/christmas-tree-gesture/) · 6 Stars | 读取作者 `app/docs/img/hero.jpg` 画面，文件对象 `6f3f871`。近乎净屏，金色细线、稀疏光簇和暗蓝背景让轮廓突出，树星附近光晕连成一片。 | 借鉴净屏构图，暗部延伸到树内部。顶星最后点亮，避免灯带在同一拍冲高。 |
| [Bruno Imbrizi · Interactive Particles](https://tympanus.net/codrops/2019/01/17/interactive-particles-with-three-js/) · [演示](https://tympanus.net/Tutorials/InteractiveParticles/) · [仓库](https://github.com/brunoimbrizi/interactive-particles) 1.2k Stars | 查看文章的 [采样示意图](https://tympanus.net/codrops/wp-content/uploads/2019/01/optimised.png) 和程序原理。亮度筛选后白色轮廓依然可辨，暗区大幅减少。演示入口可读，未实时拖动。 | 流程可用 Canvas 取样和 GPU 绘点完成。保留彩色与暗部的最低覆盖度，避免夜景和头发被筛掉。高清显影与粒子共享取样位置，检验五官和直线是否漂移。 |
| [AKQA · Winterlands](https://www.akqa.com/work/akqa/winterlands/) | 查看作者展示图。雪松、人物、小屋和山坡分层，柔焦大雪点在前，清晰的小雪点在后，背景留出安静色块。作者列出 FWA Mobile of the Day 等奖项，未独立核奖。 | 通过远小近大的雪、微弱视差和清晰中景建立深度。限制前景雪量，避免覆盖人脸和控件。 |
| [Three.js · Ocean](https://threejs.org/examples/webgl_shaders_ocean.html) · [官方画面](https://threejs.org/examples/screenshots/webgl_shaders_ocean.jpg) | 低视点下远处水纹密集，近处波面较宽。暖高光沿光源下方延伸，水面主体仍是暗色。 | 冰湖只需浅波纹，强度低于海浪。倒影与灯的位置、转角和解体进度绑定，横向打散亮纹，远处保留湖岸。 |
| [Three.js · Points Waves](https://threejs.org/examples/webgl_points_waves.html) · [官方画面](https://threejs.org/examples/screenshots/webgl_points_waves.jpg) | 大小不同的亮点延伸至画幅边缘，远处压成细密的波峰，负空间仍然连贯。 | 用弯曲的密度带建立运动走向，解体时让视野边缘也有深度变化。避免直接复刻等距网格。 |

前面三组文件是基线工作区 `evidence/` 内的历史记录。本次复核了画面，未重新开启外部作品的摄像头。公开展示图可证明构图，不足以证明实时帧率、完整运镜或手势体验。未将第三方画面加入发布素材。

## 运镜与性能研究

- [Gaspard Hedde · Curve Gallery](https://tympanus.net/codrops/2026/07/07/building-a-scroll-driven-3d-gallery-using-a-blender-camera-path-with-three-js-and-gsap/) · [演示](https://tympanus.net/Tutorials/CurveGallery/) · [仓库](https://github.com/gaspoorf/curve-gallery) 42 Stars。阅读路径和聚焦机制，确认演示入口。作者以一条曲线串联镜头和照片。这里适合把推进与显影共用一段进度，聚焦结束时让照片静止。返回时沿原来的空间关系退回。无需为短镜头引入 Blender 资产与额外运行库。
- [Particle Curl Noise](https://github.com/juniorxsound/Particle-Curl-Noise) 19 Stars。作者用帧缓冲保存运动状态，演示未能打开。星尘要求随时反向和中断，优先比较由种子、时间、进度决定的曲线路径。只有轨迹无法满足目标时再承担额外纹理和状态恢复成本。
- [CodePen · Image Mapping](https://codepen.io/filipz/pen/jEOoyNp) 的页面可读取源图映射实现。它也指向 Bruno 的教程，归入同类参考。照片应从本地文件解码，避免外部图片加载与跨域取样。
- [napkil · ChristmasTree3D](https://github.com/napkil/ChristmasTree3D) 说明了张掌、握拳、横移三类操作。旋转输入需连续采样，切换输入则要锁定一次动作，直到手势解除。不能把一次识别当成持续点击。

## 访问限制

[抖音一](https://www.douyin.com/video/7716795223578203763)、[抖音二](https://www.douyin.com/video/7716203423191878950) 返回空正文。[B 站](https://www.bilibili.com/video/BV1yTqzBrE5Z/) 和 [Behance · All Blues](https://www.behance.net/gallery/245813445/All-Blues) 只取得搜索摘要，未取得完整视频。小红书和 Pinterest 未检索到可核实的对应作品，[Awwwards 的 Igloo 条目](https://www.awwwards.com/sites/igloo-inc) 无法打开。以上均未据此判断画面或填报点赞、收藏、评论。

## 资源边界

- 本次只提取观察与实现思路。项目自有的 `experience/alpine.jpg` 来自上版生成的冰湖夜景。既有录制样例和用户照片不进入新素材清单。
- `vendor/three/LICENSE` 含 Three.js 作者 MIT 文本，应随库保留。[MediaPipe](https://github.com/google-ai-edge/mediapipe) 代码标为 Apache-2.0，仓库 README 也如此标注。分发应一并提供相应许可证与通知。[手部模型说明](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) 可核对用途，当前本地模型未独立核实下载记录。
- [Cinzel 的 OFL 1.1](https://github.com/google/fonts/blob/main/ofl/cinzel/OFL.txt) 可查。若引用本地字体，应附版权与许可证。系统字体栈可免打包字体。
- 原 README 将 `images/sample-*.jpg` 归为 [Unsplash](https://unsplash.com/license)。图片元数据未找到原始作品地址，无法逐张确认来源。建议演示使用自绘或项目生成图。旧 `audio/christmas-by-ikson.mp3` 授权未证实，推荐使用原创 Web Audio 合成。
- 历史 `versions/timo/LICENSE` 标为 MIT，Starlit 上游标为 Apache-2.0。Vita 等部分旧文件缺授权说明。历史存档与本次新增内容分开审查，不将这些页面、代码、录音或图片移植进新场景。
