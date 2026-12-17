/**
 * 大体积资源（wasm 运行时 + 手势模型）的分发策略。
 *
 * 首次加载只下载一份 gz 的压缩流（wasm 约 2.9 MB，模型约 5.8 MB）。本站与
 * GitHub 镜像并发测速，按 256 KB 样本的实测吞吐选路，而不是先到先得或固定
 * 偏向第三方；下载失败会自动尝试下一条线路。资源写入 IndexedDB 后离线复用。
 * 进度条的期望字节数来自 scripts/prepare-assets.mjs 生成的 assetManifest.json。
 */
export const assetConfig = {
  /** 参与缓存键，改了版本号会让所有客户端重新下载一次。 */
  cacheKey: "v2",
  /** 可选镜像前缀，拼接 `mediapipe/wasm/...` 或 `models/...` 得到完整地址。 */
  mirrorPrefixes: [
    "https://gh-proxy.com/https://raw.githubusercontent.com/Highlook/3d-vr-interactive-christmas-tree/main/public/",
    "https://ghfast.top/https://raw.githubusercontent.com/Highlook/3d-vr-interactive-christmas-tree/main/public/",
    "https://cdn.jsdelivr.net/gh/Highlook/3d-vr-interactive-christmas-tree@main/public/",
  ],
  /** 每条线路完成首段采样（含首字节）的最长等待时间。 */
  probeTimeoutMs: 3000,
  /** 选中的线路缓存多久（期间直接复用，不再探测）。 */
  sourceCacheTtlMs: 6 * 60 * 60 * 1000,
  /** 下载连续多久收不到新字节算停滞；仍在缓慢前进的线路不会被中止。 */
  stallTimeoutMs: 10000,
} as const;
