# 冰湖夜曲 · 分阶段复核

由制作者在不同阶段回看实拍，不作第三方认证。证据文件在单独的验收包内。

1. 视觉。baseline-tree、baseline-sky 与 abBsky 对比。满屏后亮点均匀，光丝没有方向，镜像里有黑块。分别压低远景亮度、加入随时间收放的五股曲线、分离反射的颜色与透明度混合。复拍 silkBflow、lakeBflow、Ice-build 和 final-immersive，保留不同亮度的星尘层和倒影。
2. 交互。first-build 的标题盖住正在汇聚的图像，两张示例过于相似。改成序幕隐藏相片，演示自动收起控件，加入原创雪晶。对照 review-sky 与 Ice-sky，检查 Ice-reveal 和 Ice-hd，高清前能看到真实像素色彩聚合，退出按反方向分解。
3. 技术。首次性能探针中，画布不能获得焦点，Enter 落在按钮，返回控件测试超时。加入 tabindex 与导入后的焦点恢复。复测进入高清后 draw calls 从 4 降至 2，返回并清空回到 1。复核 final-album、final-wake、final-phone-space、final-landscape 与 metrics13.json。损坏模型和模拟摄像头单列测试。

|项目|自评|依据与局限|
|---|---:|---|
|粒子|18/20|Ice-build、final-empty-space、final-phone-space，边缘可见，轨迹仍有规则感|
|树体|13.5/15|Ice-formed、final-immersive，冰晶和顶星清晰，部分角度底层较密|
|照片|18/20|Ice-pixels、Ice-reveal、Ice-hd，九图小屏缩略图偏小|
|环境|9/10|Ice-end，水面以灯光投影为主，远山为二维底图|
|界面|9/10|uiBphone、final-landscape，系统字体有平台差异|
|镜头|9/10|Ice.webm，推拉、净屏、打断和回归，未做真实手势体验|
|音频|4/5|audio.md，实测合成信号，未做外放试听|
|稳定性|9/10|两组回归与资源计数，手机实机未测|

合计 89.5/100。四项核心均超过 85%，总分尚未达到 90。真实手机、相机和外放测试仍需补证。

## 第四轮 · 竖屏九张

首三轮 89.5。before-nine 中九张共用圆轨，窄屏浪费中心，横图宽度上限为 68 像素。改为三条有错位及漂移的分层轨迹，6 到 9 张分配不同位置，少量图片保持椭圆轨迹。390 像素视口宽度上限改为约 98 像素，主体间留出了空隙。用同一组仓库样图测试 final-nine-mobile、final-nine-open 和 final-nine-back，实测能点开中心图并返回，未产生页面错误或失败请求。图中同一行相似是循环使用三张测试图导致。仍会有边缘星尘交叠。照片项调整至 18.5，最终自评 90/100。实机项目未计作已测。
