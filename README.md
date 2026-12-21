# 细胞世界树：走进植物细胞 · 宇宙版

一个面向高中生物课堂与自主学习的中文交互网站。从约两米高的玉米植株出发，穿过叶片、细胞与细胞器，抵达纳米尺度的分子机器。七站可以滚动浏览、直接点选，或用自由探索滑杆连续切换。

- **看结构：**七站缩放、细胞图谱、对数标尺、双细胞器三维剧场。
- **做实验：**色素分离、光合强度、质壁分离、根尖分裂；支持打印实验报告。
- **上课与复习：**教师投影、双语词条、学习路径与错题本。学习记录保存在当前浏览器。

## 快速开始

准备 Git、Node.js 22 或更新版本。**评审复现不需要安装 Blender，也不需要 API 密钥。**

```sh
git clone https://github.com/aadmur/cell-universe.git
cd cell-universe
npm ci
npm run build
npm run preview
```

浏览器打开 **http://127.0.0.1:4183/**。这是运行命令的电脑上的地址，不是公网演示链接。若端口已被占用，预览命令会报错；停止占用服务后再试。只需开发热更新时运行 `npm run dev`，访问终端显示的地址。
也可以直接访问http://quyufish.cn

**三步验收：**① 首页切换玉米和叶绿体站；② 在 `/theater/chloroplast` 跳过序章进入三维舞台；③ 在 `/lab` 打开色素分离实验。部署时发布 `dist/` 到域名根路径，未匹配的路由回退到 `index.html`。PWA 安装需要 HTTPS 或 localhost。

## 功能入口

| 入口 | 功能 |
| --- | --- |
| `/` | 七站缩放，滚动或直接点站点。进入自由探索后可以连续调节标本尺度。 |
| `/atlas` · `/scale` | 22 张采集卡、动植物对照、21 项对数标尺记录 |
| `/theater/chloroplast` · `/theater/mitochondrion` | 点击剖面结构聚焦，在膜内切换分镜，或播放内共生短片 |
| `/processes` | 八条过程，可滚动、变速、逐帧。光合作用和呼吸作用附原讲义三组考点与站内练习。 |
| `/lab` | 色素分离、光合强度、质壁分离、根尖分裂和打印报告 |
| `/exam` | 69 道自编题，含 12 题曲线分析。错题本按复习间隔排序。 |
| `/classroom` | 172 个双语词条、三条学习路径、教师投影和数据备份 |

方向键环绕，+ / − 或 Ctrl + 滚轮缩放，Esc 重置视角或退出投影；Ctrl / Cmd + K 检索。右上角可切换主题、画质、声音与投影模式。不同端口使用各自的浏览器缓存和学习进度；清除浏览器数据前可在 `/classroom` 导出备份。

## 仓库导航

| 路径 | 内容 |
| --- | --- |
| [`src/content/`](src/content/) | 课程内容、站点文案、题库与课堂素材 |
| [`src/three/`](src/three/) | Three.js 七站场景、细胞器剧场与渲染 |
| [`public/`](public/) | 首帧预览、安装图标与序章媒体 |
| [`blender/`](blender/) | 模型与序章的生成、转码和验证脚本，见 [Blender 说明](blender/README.md) |
| [`test/`](test/) | 端到端测试、画布交接和性能检查 |

## 测试与资产

首次在没有可用 Chromium 的机器上运行端到端测试时，先执行 `npx playwright install chromium`。然后执行 `npm test`；它会先做生产构建，再运行 Playwright。已有浏览器时可用 `PLAYWRIGHT_CHROMIUM_EXECUTABLE` 指定路径。

另开终端保持 `npm run preview` 运行，可用 `node test/handoffs.mjs` 检查六个缩放交接区、用 `node test/performance.mjs` 记录桌面首屏和 WebGL 绘制指标。两项脚本默认端口 4183；该指标不能替代真机帧率实测。

构建时可用 `SITE_URL` 指定分享图的域名。需要重新生成首帧预览、图标或海报时，先启动开发服务，再运行 `node test/printAssets.mjs`。模型比例、粒子数量和动画节奏为教学适配，不用于实测；玉米叶横切与通用成熟植物细胞分开呈现。字体使用本机字体，不随项目分发。

## 科学核对

[玉米叶肉和维管束鞘的排列](https://pmc.ncbi.nlm.nih.gov/articles/PMC6679360/) · [叶绿体类囊体及 ATP 合酶头部的尺寸](https://pmc.ncbi.nlm.nih.gov/articles/PMC2879734/) · [ATP 合酶转子与定子](https://pmc.ncbi.nlm.nih.gov/articles/PMC9447477/)
· [质体双层膜的演化](https://pmc.ncbi.nlm.nih.gov/articles/PMC3355759/) · [蛋白酶体与短肽产物](https://www.ncbi.nlm.nih.gov/books/NBK21111/)
