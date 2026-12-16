# 细胞宇宙

细胞世界树的《走进植物细胞 · 宇宙版》。主线从约两米的玉米植株推近到纳米级分子机器。七站可滚动、直接点选，或用自由探索滑杆切换。

## 本地运行

使用 Node.js 22 或更新版本，执行 `npm ci` 和 `npm run dev`。生产构建使用 `npm run build`，本地验证生产构建使用 `npm run preview`。静态站点部署在域名根路径，未匹配的路由需回退到 `index.html`。离线安装需要 HTTPS 或 localhost。

生产预览固定在 [细胞世界树首页](http://127.0.0.1:4183/)。左上角显示“细胞世界树”，首屏为明亮的植物细胞剖面。端口被占用时预览服务会提示错误。`/journey` 会转到首页。不同端口上的浏览器缓存和学习进度相互独立。

从 [叶绿体剧场](http://127.0.0.1:4183/theater/chloroplast) 或 [线粒体剧场](http://127.0.0.1:4183/theater/mitochondrion) 可播放五幕序章，或直接进入三维舞台。详见 [Blender 资产生成与渲染说明](blender/README.md)。

- 方向键环绕，+ / − 或 Ctrl + 滚轮缩放，Esc 重置视角。普通滚轮保留页面滚动。
- Ctrl / Cmd + K 检索。右上角调节主题、画质、声音与投影。投影时可用 Esc 退出。
- 学习记录位于本机浏览器。教室支持导入导出，清除浏览器数据前请备份。
- `npm test` 运行生产构建与 Playwright 检查。可通过环境变量 `PLAYWRIGHT_CHROMIUM_EXECUTABLE` 指定浏览器。

构建时设置 `SITE_URL` 可写入带公开域名的社交分享图片地址。首次加载使用本项目 WebGL 场景生成的静态预览，交互就绪后由实时三维画布接管。运行开发服务后执行 `node test/printAssets.mjs` 可重新生成首帧预览、安装图标和分享海报。

## 课程与图形

- `src/content` 按章节组织，保留了本地原版讲义 `original.ts` 供逐条核对。
- `src/three/layers` 包含程序化玉米、叶片、组织、细胞、叶绿体与膜模型。Three.js 示例模块提供 EffectComposer、UnrealBloom、SMAA，景深与颗粒由项目内的着色器计算。
- 字体按本机已有的 Fraunces、Plus Jakarta Sans、JetBrains Mono 和中文系统字体顺序匹配，不分发第三方字体文件。
- 模型用于讲解空间组织和方向。参考尺对应焦平面，薄层、载体、分子间距、粒子数及动画时间经过教学简化。玉米叶片横切与通用的成熟植物细胞模型分开讲解。

## 教学入口和验收

| 入口 | 功能 |
| --- | --- |
| `/` | 七站缩放，滚动或直接点站点。进入自由探索后可以连续调节标本尺度。 |
| `/atlas` · `/scale` | 22 张采集卡、动植物对照、21 项对数标尺记录 |
| `/theater/chloroplast` · `/theater/mitochondrion` | 点击剖面结构聚焦，在膜内切换分镜，或播放内共生短片 |
| `/processes` | 八条过程，可滚动、变速、逐帧。光合作用和呼吸作用附原讲义三组考点与站内练习。 |
| `/lab` | 色素分离、光合强度、质壁分离、根尖分裂和打印报告 |
| `/exam` | 69 道自编题，含 12 题曲线分析。错题本按复习间隔排序。 |
| `/classroom` | 172 个双语词条、三条学习路径、教师投影和数据备份 |

测试使用生产构建。运行 `npm test` 后，可用 `npm run preview` 启动本地预览，再执行以下两项独立检查。脚本默认访问端口 4183，可用 `PORT` 覆盖。

- `node test/handoffs.mjs` 对六个交接区各抽取九个对数深度，读取画布，检查是否空白或全黑。
- `node test/performance.mjs` 在桌面首屏记录首次提交绘制的时间、已编码资源大小、离屏绘制次数、双主题各画质的 WebGL 帧提交频率。此频率无法代表显示器实际呈现的帧数，也不能替代手机和低端设备实测。

## 科学核对

[玉米叶肉和维管束鞘的排列](https://pmc.ncbi.nlm.nih.gov/articles/PMC6679360/) · [叶绿体类囊体及 ATP 合酶头部的尺寸](https://pmc.ncbi.nlm.nih.gov/articles/PMC2879734/) · [ATP 合酶转子与定子](https://pmc.ncbi.nlm.nih.gov/articles/PMC9447477/)
· [质体双层膜的演化](https://pmc.ncbi.nlm.nih.gov/articles/PMC3355759/) · [蛋白酶体与短肽产物](https://www.ncbi.nlm.nih.gov/books/NBK21111/)
