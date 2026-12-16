# 双细胞器剧场的 Blender 源文件

项目包含已构建的 GLB、HDR 全景和视频。开发与部署网站时无需安装 Blender。所有几何、材质和运动由本项目生成。

## 重新生成

在仓库根目录运行。示例使用 Blender 4.2.9 LTS，其他电脑请替换可执行文件路径。脚本使用空白场景并覆盖同名生成文件。请把手工修改过的工程另存至其他位置。

```powershell
$blender = 'E:\blender-4.2.9-windows-x64\blender.exe'
& $blender --background --factory-startup --python-exit-code 1 --python blender/bake.py
& $blender --background --factory-startup --python-exit-code 1 --python blender/film.py -- panorama
& $blender --background --factory-startup --python-exit-code 1 --python blender/film.py -- preview
& $blender --background --factory-startup --python-exit-code 1 --python blender/film.py -- all
python blender/encode.py
python blender/verify.py
npm run build
```

- Blender 负责建模、烘焙、渲染与导出。图集由 Blender 随附的 Python 和 NumPy 合成。
- 转码使用系统 FFmpeg 或 Python 的 `imageio-ffmpeg`，需要 libx264 和 WebP 编码。逐帧检查使用 Python 的 `opencv-python`。
- 单独重拍时将 `all` 替换为镜头编号，例如 `-- 2 5`，再执行 `python blender/encode.py 2 5`。五幕依次为叶绿体、基粒、线粒体、磷脂双层、ATP 合酶。
- `release/studio/` 保存可编辑的场景、PNG 图集、试帧和高码率 H.264 母版。直接在 Blender 修改机位后，请核对渲染输出目录再渲染。重新执行建模脚本会从 Python 参数重新创建场景。

## 材质与动画

`studio.py` 使用 Z 轴朝上的坐标，GLB 导出时转换成 Three.js 的 Y 轴朝上。两种剖面都保留高为 0.12 的切面和原有内外膜半径。尺寸对应舞台的局部坐标。叶绿体按微米建模，线粒体沿用教学舞台的缩放单位。

`bake.py` 的包膜使用 Principled BSDF，透射权重 0.6、折射率 1.33。噪声场映射到 300–500 nm 的薄膜厚度。每种细胞器单独烘焙 2048 × 2048 的漫反射颜色、自发光与 AO。在线性空间混合后写为 sRGB 图集。GLB 嵌入 WebP 图集、Draco 压缩几何和四秒循环的形态键动画。Blender 工程保留原始材质节点。

基粒之间的相机在 Cycles 中拍摄 2048 × 1024 的等距柱状 HDR 全景。两个细胞器共享这张环境图。Vite 在生产构建时无损压缩，浏览器在独立线程解码。实时材质通过 `MeshToonMaterial` 的着色器显式采样环境反射，按视角近似薄膜干涉，随主题插值。透射与薄膜的物理参数仅用于 Blender 原始材质。颜色图集无法记录所有观察角度下的折射。教学虹彩、膜面起伏、速度与粒子数量均为可视化设计。

首页进入叶绿体这一站、剧场进入剖切视图时才请求新模型。加载期间保留原有剖面。替换的范围是包膜、膜间隙和基质切面。内部结构、粒子路径、膜内分镜、结构聚焦和海报仍由 Three.js 实时计算。形态键动画跟随舞台的可见性、全局动画开关和减少动态效果设置。

## 序章与离线访问

五段短片用 Cycles 和程序化自发光材质呈现。每幕 144 帧、24 fps。网页按用户选择加载 3840 × 2160 或 1280 × 720 的无声视频。小屏和省电档默认使用高清版。减少动态效果时逐幕点播。跳过或播完后焦点回到三维工具栏。

PWA 预缓存分镜缩略图和代码。带内容哈希的 GLB、HDR 在访问后缓存。视频按需在线播放，断网时仍可用分镜图文和交互舞台。没有缓存的 3D 增强资产由程序生成的剖面代替。