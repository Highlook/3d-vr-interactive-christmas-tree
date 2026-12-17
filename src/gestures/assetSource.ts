import { assetConfig } from "../config/assetConfig";

export interface AssetSource {
  /** 资源根地址，后面直接拼 `mediapipe/wasm/xxx`、`models/xxx`。 */
  base: string;
  label: string;
  mirror: boolean;
}

/** A Range sample gives a transfer-rate reading, not just a HEAD round trip. */
export const PROBE_SAMPLE_BYTES = 256 * 1024;
const PROBE_WASM_PATH = "mediapipe/wasm/vision_wasm_internal.wasm";
const PROBE_GZIP_PATH = PROBE_WASM_PATH + ".gz";
const WASM_MAGIC = [0x00, 0x61, 0x73, 0x6d]; // WebAssembly 二进制头（\0asm）。
const GZIP_MAGIC = [0x1f, 0x8b];
const SOURCE_KEY = "xm-asset-source";

export interface SourceMeasurement {
  source: AssetSource;
  /** Bytes actually consumed by the probe, capped at PROBE_SAMPLE_BYTES. */
  bytes: number;
  durationMs: number;
  bytesPerSecond: number;
}
export type SourceProbe = (
  source: AssetSource,
  timeoutMs: number,
) => Promise<SourceMeasurement>;

/** 本站资源根地址：兼容 GitHub Pages 子路径部署。 */
export function localAssetBase(): string {
  return new URL(".", window.location.href).href;
}

function readStored(): AssetSource | null {
  try {
    const raw = window.localStorage.getItem(SOURCE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { base?: string; label?: string; at?: number };
    if (!parsed.base || typeof parsed.at !== "number") return null;
    if (Date.now() - parsed.at > assetConfig.sourceCacheTtlMs) return null;
    return {
      base: parsed.base,
      label: parsed.label || parsed.base,
      mirror: parsed.base !== localAssetBase(),
    };
  } catch {
    return null;
  }
}

function store(source: AssetSource): void {
  try {
    window.localStorage.setItem(
      SOURCE_KEY,
      JSON.stringify({ base: source.base, label: source.label, at: Date.now() }),
    );
  } catch {
    /* 隐私模式下写不了，忽略 */
  }
}

/** 本站先作为同权候选参与实测；镜像用于跨网络兜底，不再无条件排在前面。 */
export function assetCandidates(): AssetSource[] {
  const local: AssetSource = { base: localAssetBase(), label: "本站", mirror: false };
  return [
    local,
    ...assetConfig.mirrorPrefixes.map((base, index) => ({
      base,
      label: `镜像 ${index + 1}`,
      mirror: true,
    })),
  ];
}

/**
 * Request a bounded prefix of the runtime and measure its average transfer
 * rate. Mirrors serve the .gz wire file. Same-origin uses raw WASM because
 * Vite tags .wasm.gz with Content-Encoding: gzip; cancelling that partial
 * gzip stream causes a noisy decode error. A 200 response that ignores Range
 * is still bounded client-side; HTML error pages and truncated bodies are
 * rejected even on a success status. At most 256 KiB per candidate is read.
 */
export async function measureSource(
  source: AssetSource,
  timeoutMs: number = assetConfig.probeTimeoutMs,
  fetcher: typeof fetch = fetch,
  now: () => number = () => performance.now(),
): Promise<SourceMeasurement> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Error("probe timeout"));
    }, timeoutMs);
  });
  const started = now();
  const readSample = async (): Promise<number> => {
    const signature = source.mirror ? GZIP_MAGIC : WASM_MAGIC;
    const response = await fetcher(source.base + (source.mirror ? PROBE_GZIP_PATH : PROBE_WASM_PATH), {
      method: "GET",
      mode: "cors",
      cache: "no-store",
      headers: { Range: `bytes=0-${PROBE_SAMPLE_BYTES - 1}` },
      signal: controller.signal,
    });
    if (response.status !== 200 && response.status !== 206)
      throw new Error(`probe HTTP ${response.status}`);
    if (!response.body) {
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.length < signature.length || !signature.every((byte, index) => bytes[index] === byte))
        throw new Error("probe is not a valid gesture asset");
      if (bytes.length < PROBE_SAMPLE_BYTES) throw new Error("probe sample incomplete");
      return PROBE_SAMPLE_BYTES;
    }
    const reader = response.body.getReader();
    let signatureBytes = 0;
    let received = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value?.length) continue;
        // Validate the signature even if a chunk boundary splits its first bytes.
        for (let i = 0; i < value.length && signatureBytes < signature.length; i++) {
          if (value[i] !== signature[signatureBytes]) throw new Error("probe is not a valid gesture asset");
          signatureBytes++;
        }
        received = Math.min(PROBE_SAMPLE_BYTES, received + value.length);
        if (received === PROBE_SAMPLE_BYTES) return received;
      }
    } finally {
      await reader.cancel().catch(() => undefined);
    }
    throw new Error("probe sample incomplete");
  };
  try {
    const bytes = await Promise.race([readSample(), deadline]);
    // 0.001 ms only guards division by zero on a mocked clock.
    const durationMs = Math.max(0.001, now() - started);
    return { source, bytes, durationMs, bytesPerSecond: bytes / (durationMs / 1000) };
  } finally {
    clearTimeout(timer);
    // Also cancels an ignored Range response once the sample is complete.
    controller.abort();
  }
}

/** Wait for every probe, discard failures, and retain the highest throughput. */
export async function chooseFastestSource(
  sources: AssetSource[],
  probe: SourceProbe = measureSource,
): Promise<SourceMeasurement | null> {
  const results = await Promise.allSettled(
    sources.map((source) => probe(source, assetConfig.probeTimeoutMs)),
  );
  let best: SourceMeasurement | null = null;
  for (const result of results) {
    if (result.status !== "fulfilled") continue;
    const reading = result.value;
    if (!Number.isFinite(reading.bytesPerSecond) || reading.bytesPerSecond <= 0) continue;
    // Strict comparison preserves the local-first order on an exact tie.
    if (!best || reading.bytesPerSecond > best.bytesPerSecond) best = reading;
  }
  return best;
}

/**
 * 选出资源线路：本站和镜像并发取样，按实测吞吐选最快一路；全失败回退本站。
 * `?assets=local` 可强制走本站（排查用），此模式不发跨域探测。
 */
export async function resolveAssetSource(): Promise<AssetSource> {
  const forced = new URLSearchParams(window.location.search).get("assets");
  if (forced === "local")
    return { base: localAssetBase(), label: "本站", mirror: false };

  const stored = readStored();
  if (stored) return stored;

  try {
    const winner = await chooseFastestSource(assetCandidates());
    if (winner) {
      store(winner.source);
      return winner.source;
    }
  } catch {
    /* 测速本身异常时也不阻断手势功能，直接尝试同源下载。 */
  }
  return { base: localAssetBase(), label: "本站", mirror: false };
}

/** 下载失败时依次尝试的完整线路列表（已选线路排最前，同源先兜底）。 */
export function sourceOrder(primary: AssetSource): AssetSource[] {
  return [primary, ...assetCandidates().filter((item) => item.base !== primary.base)];
}
