# 3D 虚拟现实交互式圣诞树

**3D VR Interactive Christmas Tree**

用一双手把星尘聚成一棵圣诞树。Three.js 金色粒子 + MediaPipe 本地手势识别，摄像头画面只在本机处理。界面不请求外部字体；手势运行时与模型随站点分发，首次使用后可复用本地缓存。

在线体验 → **<https://highlook.github.io/3d-vr-interactive-christmas-tree/>**

![圣诞粒子体验预览](public/share-cover.webp)

## 它能做什么

- **手势直接驱动画面**：比 1 / 2 / 3 出现粒子数字，OK 手势与三指同样走「数字 3 → 圣诞快乐」，握拳把当前星尘连续聚回成树，五指展开显示「天天开心」。
- **一切都在粒子层完成**：数字、中文祝福、金色飘带、树顶星共享同一套粒子系统，形态之间平滑变换，没有切换场景或淡入淡出的黑屏。
- **手机也能玩全套**：没给摄像头权限时，右下角「✋」展开手势按钮面板（数字 1/2/3、OK、握拳、五指、圣诞快乐、星尘重聚），效果与手势一致。
- **微信可直接分享**：内置提示引导「在浏览器打开」，支持添加到主屏幕，加进去以后全屏打开像 App。
- **资源自托管**：`public/` 里带着按项目文案裁剪的 Noto Sans SC / Great Vibes 字形子集、MediaPipe WASM 与手部关键点模型，不依赖外部字体服务。界面汉字使用系统中文字体，粒子文案的固定字形和数字随包按需加载。手势资源首次使用会测速选择本站或可选镜像，并写入浏览器 IndexedDB；不能联网且没有缓存时仍可使用键盘与按钮。

## 快速开始

```bash
# Node.js 22.12+；Chrome / Edge 等支持 WebGL2 的浏览器
npm ci
npm run dev
```

打开终端里的 localhost 地址即可。网页加载后会自动申请摄像头权限，允许后自动开始本地手势识别；拒绝权限也能用键盘或手机按钮继续玩。

Windows 上也可以直接双击 `启动源码版.bat`（首次自动 `npm ci`），或 `创建桌面快捷方式.bat` 生成一个指向 `release/site` 成品页的桌面入口。

## 操作对照

| 手势 | 键盘 | 结果 |
|---|---|---|
| 单指 | `1` | 数字 1 |
| 两指 | `2` | 数字 2 |
| 三指 | `3` | 独立数字 3，1 秒后切换「圣诞快乐」 |
| OK（拇指与食指接近，其余手指随意） | `O` | 同三指 |
| 握拳 | `F` / `R` | 从当前粒子位置连续汇聚成树 |
| 五指展开 | `空格` | 「天天开心」，停留后回到树 |
| — | `T` | 直接显示「圣诞快乐」 |
| 鼠标左键 / 单指拖动 | — | 只绕 Y 轴水平旋转；松手有惯性，约 3 秒后恢复慢速自转 |

手机上还能点右下角「✋」打开按钮面板，等价于上表的手势。

## 技术实现

**渲染（Three.js 0.170）**

- 单一 `ParticleTreeGroup` 承载树体、12,000 点飘带与树顶星；数字是独立的 2,400 点粒子层，不借用树体粒子。
- 树体/飘带/顶星共享文字轮廓并同时开始聚合；中文用逆树组矩阵保持正立，旋转树体不会带动文字。
- 六芒星地台、三层慢转圆环、半透明柔光盘、5,200 颗独立慢闪星空、260 点 GPU 飘雪，以及 UnrealBloom 后期；文字与树模式平滑调整 Bloom 强度。
- 桌面高画质档为 51,020 个粒子；设备预算决定树体、星空与飘雪数量，点精灵尺寸上限与画布像素比解耦。帧率不足时先降低渲染像素比，持续流畅后逐步回升。

**手势（MediaPipe Tasks Vision）**

- 视频帧进 Worker 做 `createImageBitmap` 推理，主线程不阻塞；Worker 初始化失败自动回退主线程，GPU 失败回退 CPU。
- `gestureConfig.ts`：160ms 确认窗、0.75 投票比例、200ms 冷却、至少 3 个独立帧，推理上限 30Hz（该置信度是时间窗投票比例，不是编造的模型概率）。
- `classifier.ts`：掌宽归一化、OK 优先、边沿检测、稳定释放重置、异常时间戳与重复帧过滤。

**交互与状态**

- `AnimationStateMachine.ts` 管理全部形态迁移：OK/三指统一为 NUMBER_3，事件发出 1 秒后切文字，新输入取消旧定时。
- 数字切换会捕捉当前坐标做受控弧线舒展（X 方向最大 0.38 世界单位），结束精确落回目标，不会跳变。
- 指针捕获 + 阻尼 + 空闲自转，垂直倾角固定为 0。

**可调参数**

- `src/config/gestureConfig.ts`：`gestureConfirmMs`、`gestureConfidenceThreshold`、`gestureCooldownMs`、`gestureStableFrames`
- `src/config/particleConfig.ts`：`textParticleSpacing`（Canvas 采样步长）、`textParticleDensity`、`textParticleSize`、`textGlowIntensity`、`textBloomStrength`，默认 4 / 0.34 / 3.6 / 2.0 / 0.72

## 加载速度（手机 / 微信场景）

手势识别首次要下载 WASM 与手部模型（当前 SIMD 压缩包合计约 8.7 MB）。为了减少等待，并让不同网络都能选择合适的线路：

1. **gzip 预压缩**：`scripts/prepare-assets.mjs` 生成 `.gz` 副本（WASM 9.57→2.92 MB，模型 7.82→5.80 MB），浏览器用 `DecompressionStream` 现场解压。脚本同时从实际文件生成 `src/generated/assetManifest.json` 并随入口按模块打包，下载进度与百分比不再依赖手写估值。
2. **实测吞吐选路**：本站与可选的 `gh-proxy.com` / `ghfast.top` / jsDelivr 镜像同为候选，用只读 GET + Range 请求最多采样 256 KiB，按实际字节速率选路，而不是只看首包先后或固定偏袒某一方。下载连续 10 秒没有新字节才判定停滞并尝试下一条线路。选中的线路记在 `localStorage`，6 小时内不再探测。
3. **IndexedDB 缓存**：下载一次就写进本地库，之后识别直接读本地；缓存能否长期保留由浏览器存储策略决定。
4. **进度可见**：手机顶部卡片、左下状态栏实时显示「已下载 / 总量 · 速度」，不再是干等；下载失败会明确提示可先用按钮面板。
5. **二次访问复用静态缓存**：生产构建由 `scripts/build-service-worker.mjs` 生成版本化的 `sw.js`，页面 `load` 后注册并预热带指纹的 JS/CSS 分块与六个项目字体。`fetch` 只对本站同作用域下的 `assets/` 与 `fonts/project/` 做 cache-first；HTML、手势模型、WASM、图标与跨域请求不经过这个缓存，手势资源仍由上面的 IndexedDB 管理。缓存代次由产物字节与 worker 模板共同计算，新 worker 安装后立即接管，激活时只删除旧的 `xm-static-` 代次。更新不以字体预热成功为前提，缺失字体在下次需要时回源补齐；开发模式不注册 worker。可用 `npm run build && npm run preview` 在本机验证。
6. **先见壳，再见 WebGL**：`index.html` 的星芒骨架与 CSS 内联，不占用额外请求；入口只同步加载 React 壳，`SceneManager` 与 three.js 由 `import()` 延后到页面可绘制后加载。骨架随 React 首次挂载退出，控制面板不必等待渲染器解析完成。

下载与摄像头授权、WebGL 初始化并行，所以往往是「树先亮起来，模型随后就绪」。排查时可加 `?assets=local` 强制走本站资源。

## 目录结构

```
.
├─ src/
│  ├─ three/        场景、粒子、文字、星空、后期与状态机
│  ├─ gestures/     MediaPipe 手部关键点、Worker、手势分类、资源下载与缓存
│  ├─ components/   页面与 HUD
│  ├─ config/       手势、粒子与资源分发参数
│  └─ generated/    从实际资源生成的进度清单（随模块打包）
├─ public/          字体切片、WASM、手部模型、图标、微信增强层
├─ tests/           单元测试（Vitest，120 条）
├─ e2e/             Playwright 端到端用例（含并发与触摸）
├─ scripts/         资源准备、Worker 构建与静态缓存清单生成
├─ release/         免源码交付包（site/ 为构建产物）
└─ .github/workflows/pages.yml   推 main 自动构建并发布 Pages
```

## 构建与部署

```bash
npm run build     # 输出 dist/，base 为 "./"，可放根目录或任意子路径
npm test          # 单元测试
npm run test:e2e  # Playwright，默认使用本机 Edge
```

- **GitHub Pages**：推送到 `main` 后由 `.github/workflows/pages.yml` 自动 `npm ci` → 测试 → 构建 → 部署，无需手工上传。
- **任意静态托管**：把 `dist/` 上传到 Cloudflare Pages / Netlify / Vercel / 对象存储均可。`release/` 里另有免源码交付包（`site/` 成品 + 本机启动脚本 + 使用说明），适合直接发给不想碰源码的人。
- **摄像头只认安全上下文**：必须 `https://` 或 `localhost`。局域网 `http://192.168.x.x` 会开页面但拿不到摄像头，这是浏览器规则，不是项目限制。

## 微信分享

微信内置浏览器对摄像头和 WebGL 的支持不稳定，页面会主动提示：

> 点右上角「···」→「在浏览器打开」（iPhone 是「在 Safari 中打开」），再允许摄像头即可。

相关实现都在 `public/wechat-enhance.js` 与 `public/wechat-enhance.css`：微信内提示、手机手势面板、以及 `manifest.webmanifest` 带来的「添加到主屏幕」。它们只复用页面已有的键盘事件，不改动渲染逻辑。

## 测试与已知限制

- 单元测试 120 条，覆盖形态迁移、粒子目标、文字布局、手势分类、并发清理、设备预算、资源测速、进度清单一致性，以及 Service Worker 的只读范围、缓存优先、安装降级与旧代次清理。
- Playwright 用虚拟视频流跑真实模型与 WASM 推理，并验证键盘形态、降级、并发、生命周期与手势资源测速；截图产物在本地 `artifacts/`（未入库）。
- 真实光照下的手势准确率、端到端延迟以及中端手机 / Safari 的帧率与首屏指标需要真机验收；本机自动化通过不等于这些指标全部达标。低端机或暂不下载资源时可直接用键盘与手势按钮。

## 许可

字体与依赖的开源许可保留在 `licenses/`：Great Vibes、Noto Sans SC（SIL OFL 1.1），React、Three.js（MIT）。MediaPipe 手部模型与 WASM 来自 `@mediapipe/tasks-vision`，遵循其上游许可。
