import { afterEach, describe, expect, it, vi } from "vitest";
import { statSync } from "node:fs";
import path from "node:path";
import { assetConfig } from "../src/config/assetConfig";
import { expectedAssetBytes } from "../src/gestures/assetLoader";
import {
  assetCandidates,
  chooseFastestSource,
  measureSource,
  PROBE_SAMPLE_BYTES,
  resolveAssetSource,
  sourceOrder,
  type AssetSource,
  type SourceMeasurement,
} from "../src/gestures/assetSource";

afterEach(() => vi.unstubAllGlobals());

function gzipSample(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  bytes.set([0x1f, 0x8b]);
  return bytes;
}

function wasmSample(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  bytes.set([0x00, 0x61, 0x73, 0x6d]); // \0asm
  return bytes;
}

function streamed(bytes: Uint8Array, chunkSize: number, status = 206) {
  let offset = 0;
  let pulls = 0;
  let cancelled = false;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      pulls++;
      if (offset >= bytes.length) { controller.close(); return; }
      controller.enqueue(bytes.slice(offset, offset + chunkSize));
      offset += chunkSize;
    },
    cancel() { cancelled = true; },
  });
  return { response: new Response(body, { status }), pulls: () => pulls, cancelled: () => cancelled };
}

const mirror: AssetSource = { base: "https://mirror.test/", label: "镜像 1", mirror: true };
const local: AssetSource = { base: "https://example.test/app/", label: "本站", mirror: false };
const reading = (source: AssetSource, bytesPerSecond: number): SourceMeasurement =>
  ({ source, bytes: PROBE_SAMPLE_BYTES, durationMs: 100, bytesPerSecond });

describe("gesture source throughput probing", () => {
  it.each([200, 206])("samples a bounded Range from status %s and cancels overlong responses", async (status) => {
    const asset = streamed(gzipSample(PROBE_SAMPLE_BYTES * 4), 64 * 1024, status);
    const fetcher = vi.fn(async () => asset.response);
    let clock = 1000;
    const measured = await measureSource(mirror, 3000, fetcher as unknown as typeof fetch, () => { clock += 4; return clock; });
    expect(fetcher).toHaveBeenCalledOnce();
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://mirror.test/mediapipe/wasm/vision_wasm_internal.wasm.gz");
    expect(init).toMatchObject({ method: "GET", mode: "cors", cache: "no-store", headers: { Range: "bytes=0-262143" } });
    expect(measured.source).toBe(mirror);
    expect(measured.bytes).toBe(PROBE_SAMPLE_BYTES);
    expect(measured.bytesPerSecond).toBeCloseTo(PROBE_SAMPLE_BYTES / 0.004);
    expect(asset.cancelled()).toBe(true);
    expect(asset.pulls()).toBeLessThanOrEqual(5);
  });

  it("rejects an HTML success page instead of treating it as a fast route", async () => {
    const fetcher = async () => new Response("<html>captive portal</html>", { status: 200 });
    await expect(measureSource(mirror, 500, fetcher as unknown as typeof fetch)).rejects.toThrow(/not a valid gesture asset/);
  });

  it("samples raw WASM for same-origin and rejects a mismatched mirror signature", async () => {
    const short = streamed(wasmSample(2048), 1);
    await expect(measureSource(local, 500, async () => short.response)).rejects.toThrow(/sample incomplete/);
    const asset = streamed(wasmSample(PROBE_SAMPLE_BYTES * 2), 64 * 1024);
    let clock = 1000;
    const measured = await measureSource(local, 500, async () => asset.response, () => { clock += 4; return clock; });
    expect(measured.bytes).toBe(PROBE_SAMPLE_BYTES);
    expect(asset.cancelled()).toBe(true);
    const gzipHeaderOnLocal = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => new Response(gzipSample(2048), { status: 206 }));
    await expect(measureSource(local, 500, gzipHeaderOnLocal as unknown as typeof fetch)).rejects.toThrow(/not a valid gesture asset/);
    expect(gzipHeaderOnLocal.mock.calls[0]?.[0]).toBe("https://example.test/app/mediapipe/wasm/vision_wasm_internal.wasm");
  });

  it("accepts the WASM signature one byte at a time and preserves the bytes read", async () => {
    const ok = streamed(wasmSample(PROBE_SAMPLE_BYTES), 1);
    await expect(measureSource(local, 500, async () => ok.response)).resolves.toMatchObject({ bytes: PROBE_SAMPLE_BYTES });
  });

  it("rejects a short sample and a non-success status", async () => {
    const short = async () => streamed(gzipSample(2048), 1024).response;
    await expect(measureSource(mirror, 500, short as unknown as typeof fetch)).rejects.toThrow(/sample incomplete/);
    const forbidden = async () => new Response(null, { status: 403 });
    await expect(measureSource(mirror, 500, forbidden as unknown as typeof fetch)).rejects.toThrow(/HTTP 403/);
  });

  it("aborts a probe that never produces headers before the deadline", async () => {
    const never = (_url: RequestInfo | URL, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")), { once: true });
    });
    await expect(measureSource(mirror, 25, never as unknown as typeof fetch)).rejects.toThrow(/probe timeout/);
  });
});

function stubPage(search = "") {
  const storage = new Map<string, string>();
  const localStorage = { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => void storage.set(key, value) };
  vi.stubGlobal("window", { location: { href: "https://example.test/app/index.html" + search, search }, localStorage });
  return storage;
}

describe("gesture source selection", () => {
  it("includes the same-origin route first as an equal candidate and keeps it as the first fallback", () => {
    stubPage();
    const candidates = assetCandidates();
    expect(candidates).toHaveLength(assetConfig.mirrorPrefixes.length + 1);
    expect(candidates[0]).toMatchObject({ base: "https://example.test/app/", label: "本站", mirror: false });
    expect(candidates.slice(1).every((item) => item.mirror)).toBe(true);
    expect(sourceOrder(candidates[1]).map((item) => item.base)).toEqual([candidates[1].base, candidates[0].base, ...candidates.slice(2).map((item) => item.base)]);
  });

  it("chooses the highest measured throughput, not the first response to finish", async () => {
    const local: AssetSource = { base: "https://example.test/app/", label: "本站", mirror: false };
    const sources = [local, mirror, { ...mirror, base: "https://dead.test/", label: "镜像 2" }];
    let resolveLocal!: (value: SourceMeasurement) => void;
    const probe = (source: AssetSource) => {
      if (source === local) return new Promise<SourceMeasurement>((resolve) => { resolveLocal = resolve; });
      if (source === mirror) return Promise.resolve(reading(source, 100_000));
      return Promise.reject(new Error("offline"));
    };
    let settled = false;
    const pending = chooseFastestSource(sources, probe);
    void pending.then(() => { settled = true; });
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(settled).toBe(false);
    resolveLocal(reading(local, 800_000));
    const winner = await pending;
    expect(winner?.source).toBe(local);
    expect(winner?.bytesPerSecond).toBe(800_000);
  });

  it("breaks an exact tie in favor of the local candidate and drops invalid or failed readings", async () => {
    const local: AssetSource = { base: "https://example.test/app/", label: "本站", mirror: false };
    const tied = await chooseFastestSource([local, mirror], async (source) => reading(source, 500_000));
    expect(tied?.source).toBe(local);
    const invalid = await chooseFastestSource([local, mirror], async (source) =>
      source === local ? reading(source, Number.NaN) : Promise.reject(new Error("offline")));
    expect(invalid).toBeNull();
  });

  it("forces the same-origin route without issuing a network probe", async () => {
    const storage = stubPage("?assets=local");
    storage.set("xm-asset-source", JSON.stringify({ base: "https://mirror.test/", label: "stale", at: Date.now() }));
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    await expect(resolveAssetSource()).resolves.toMatchObject({ base: "https://example.test/app/", label: "本站", mirror: false });
    expect(fetcher).not.toHaveBeenCalled();
  });
});

describe("generated gesture asset manifest", () => {
  it("matches the actual compressed and plain file sizes for every runtime variant", () => {
    const root = process.cwd();
    for (const [simd, stem] of [[true, "vision_wasm_internal"], [false, "vision_wasm_nosimd_internal"]] as const) {
      const expected = expectedAssetBytes(simd);
      const wasmBase = path.join(root, "public", "mediapipe", "wasm", stem + ".wasm");
      expect(expected.wasm).toEqual({ bytes: statSync(wasmBase + ".gz").size, plainBytes: statSync(wasmBase).size });
      const modelBase = path.join(root, "public", "models", "hand_landmarker.task");
      expect(expected.model).toEqual({ bytes: statSync(modelBase + ".gz").size, plainBytes: statSync(modelBase).size });
    }
    expect(Object.prototype.hasOwnProperty.call(assetConfig, "expectedBytes")).toBe(false);
    expect(assetConfig.stallTimeoutMs).toBeLessThanOrEqual(10_000);
  });
});
