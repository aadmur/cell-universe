# 细胞宇宙

细胞世界树的《走进植物细胞 · 宇宙版》。主线从约两米的玉米植株推近到纳米级分子机器。七站可滚动、直接点选，或用自由探索滑杆切换。

## 本地运行

使用 Node.js 22 或更新版本，执行 `npm ci` 和 `npm run dev`。生产构建使用 `npm run build`，本地验证生产构建使用 `npm run preview`。静态站点部署在域名根路径，未匹配的路由需回退到 `index.html`。离线安装需要 HTTPS 或 localhost。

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

## 科学核对

[玉米叶肉和维管束鞘的排列](https://pmc.ncbi.nlm.nih.gov/articles/PMC6679360/) · [叶绿体类囊体及 ATP 合酶头部的尺寸](https://pmc.ncbi.nlm.nih.gov/articles/PMC2879734/) · [ATP 合酶转子与定子](https://pmc.ncbi.nlm.nih.gov/articles/PMC9447477/)
 · [质体双层膜的演化](https://pmc.ncbi.nlm.nih.gov/articles/PMC3355759/)
