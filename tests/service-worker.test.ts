import { afterEach, describe, expect, it, vi } from "vitest";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vm from "node:vm";
import { buildStaticWorker, collectStaticFiles, renderStaticWorker, TEMPLATE_PATH } from "../scripts/build-service-worker.mjs";

const ORIGIN = "https://example.test";
const SCOPE = `${ORIGIN}/tree/`;
const revision = "0123456789abcdef";
const temporary: string[] = [];
afterEach(() => { while (temporary.length) rmSync(temporary.pop()!, { recursive: true, force: true }); });

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), "xm-static-worker-"));
  temporary.push(dir);
  for (const folder of ["assets", "fonts/project", "fonts/legacy", "models", "mediapipe"]) mkdirSync(join(dir, folder), { recursive: true });
  writeFileSync(join(dir, "assets/index-abc123.js"), "console.log(111);");
  writeFileSync(join(dir, "assets/index-def456.css"), "body{color:gold}");
  writeFileSync(join(dir, "assets/three-xyz789.js"), "export const three = 170;");
  writeFileSync(join(dir, "fonts/project/great-vibes-display.woff2"), Buffer.from("wOF2font-one"));
  writeFileSync(join(dir, "fonts/project/particle-noto-110-wght-normal.woff2"), Buffer.from("wOF2font-two"));
  for (const ignored of ["index.html", "sw.js", "fonts/legacy/old.ttf", "models/hand_landmarker.task", "mediapipe/hand.worker.js"]) writeFileSync(join(dir, ignored), "not static-cache material");
  return dir;
}

type Listener = (event: Record<string, unknown>) => void;
type TestResponse = Response;
interface Harness {
  dispatch(type: string, extra?: Record<string, unknown>): Promise<{ response?: Promise<TestResponse>; result?: TestResponse }>;
  store: Map<string, Map<string, TestResponse>>;
  fetcher: ReturnType<typeof vi.fn>;
  skipped: ReturnType<typeof vi.fn>;
  claimed: ReturnType<typeof vi.fn>;
}

function harness(script = readFileSync(TEMPLATE_PATH, "utf8").replace('"__XM_REVISION__"', JSON.stringify(revision)).replace("__XM_PRECACHE__", "[]"), options: { seed?: Record<string, Record<string, string>>; fetch?: (input: Request | string) => Promise<Response> } = {}): Harness {
  const store = new Map<string, Map<string, TestResponse>>();
  for (const [name, entries] of Object.entries(options.seed ?? {})) store.set(name, new Map(Object.entries(entries).map(([url, body]) => [url, new Response(body, { status: 200 })])));
  const fetcher = vi.fn(options.fetch ?? (async (input: Request | string) => new Response(`network:${typeof input === "string" ? input : input.url}`, { status: 200 })));
  const listeners = new Map<string, Listener[]>();
  const skipped = vi.fn(async () => undefined);
  const claimed = vi.fn(async () => undefined);
  const caches = {
    async open(name: string) {
      if (!store.has(name)) store.set(name, new Map());
      const bucket = store.get(name)!;
      return {
        async match(request: Request | string) { const hit = bucket.get(typeof request === "string" ? new URL(request, SCOPE).href : request.url); return hit?.clone(); },
        async put(request: Request, response: Response) { bucket.set(request.url, response.clone()); },
        async add(request: Request) { const response = await fetcher(request); if (!response.ok) throw new TypeError("bad precache response"); bucket.set(request.url, response.clone()); },
      };
    },
    async keys() { return [...store.keys()]; },
    async delete(name: string) { return store.delete(name); },
  };
  const self = {
    location: new URL(`${SCOPE}sw.js`), registration: { scope: SCOPE }, clients: { claim: claimed }, skipWaiting: skipped,
    addEventListener(type: string, listener: Listener) { listeners.set(type, [...(listeners.get(type) ?? []), listener]); },
  };
  vm.runInNewContext(script, { self, caches, fetch: fetcher, URL, Request, Response, Promise });
  return {
    store, fetcher, skipped, claimed,
    async dispatch(type, extra = {}) {
      const event: Record<string, unknown> & { waitUntil?: (job: Promise<unknown>) => void; respondWith?: (job: Promise<TestResponse>) => void } = { ...extra };
      const waits: Promise<unknown>[] = [];
      event.waitUntil = (job) => { waits.push(job); };
      event.respondWith = (job) => { event.response = job; };
      for (const listener of listeners.get(type) ?? []) listener(event);
      await Promise.all(waits);
      return { response: event.response as Promise<TestResponse> | undefined };
    },
  };
}
const staticRequest = (path: string, init?: RequestInit) => new Request(`${SCOPE}${path}`, init);
const event = (request: Request) => ({ request });

describe("versioned static asset service worker", () => {
  it("collects build assets and project fonts, not HTML, models, or legacy fonts", () => {
    const files = collectStaticFiles(fixture());
    expect(files.assets).toEqual(["assets/index-abc123.js", "assets/index-def456.css", "assets/three-xyz789.js"]);
    expect(files.fonts).toEqual(["fonts/project/great-vibes-display.woff2", "fonts/project/particle-noto-110-wght-normal.woff2"]);
  });

  it("derives a new cache revision when any cached byte changes and is deterministic otherwise", () => {
    const dir = fixture();
    const first = buildStaticWorker(dir);
    const emitted = readFileSync(join(dir, "sw.js"), "utf8");
    expect(first.revision).toMatch(/^[a-f0-9]{16}$/);
    expect(emitted).toContain(`CACHE_NAME = CACHE_PREFIX + ${JSON.stringify(first.revision)}`);
    expect(emitted).not.toContain("__XM_REVISION__");
    expect(emitted).toContain(JSON.stringify([...first.assets, ...first.fonts]));
    expect(buildStaticWorker(dir).revision).toBe(first.revision);
    // Same fixed font URL, different bytes: a revision must still retire it.
    writeFileSync(join(dir, "fonts/project/great-vibes-display.woff2"), Buffer.from("wOF2font-changed"));
    const second = buildStaticWorker(dir).revision;
    expect(second).not.toBe(first.revision);
    writeFileSync(join(dir, "fonts/project/great-vibes-display.woff2"), Buffer.from("wOF2font-one"));
    expect(buildStaticWorker(dir).revision).toBe(first.revision);
    writeFileSync(join(dir, "assets/index-abc123.js"), "console.log(222);");
    expect(buildStaticWorker(dir).revision).not.toBe(first.revision);
  });

  it("rejects malformed revisions or paths that could escape the build output", () => {
    const files = collectStaticFiles(fixture());
    for (const bad of ["short", "0123456789ABCDEF", "../0123456789abcdef"]) expect(() => renderStaticWorker({ revision: bad, ...files })).toThrow(TypeError);
    expect(() => renderStaticWorker({ revision, assets: ["../sw.js"], fonts: files.fonts })).toThrow(TypeError);
    expect(() => renderStaticWorker({ revision, assets: files.assets, fonts: [] })).toThrow(TypeError);
  });

  it("precaches the complete generated manifest, then takes control immediately", async () => {
    const dir = fixture(); const built = buildStaticWorker(dir); const worker = harness(readFileSync(join(dir, "sw.js"), "utf8"));
    await worker.dispatch("install");
    const paths = [...built.assets, ...built.fonts];
    expect(worker.fetcher).toHaveBeenCalledTimes(paths.length);
    expect(new Set(worker.store.get(`xm-static-${built.revision}`)!.keys())).toEqual(new Set(paths.map((path) => `${SCOPE}${path}`)));
    expect(worker.skipped).toHaveBeenCalledOnce();
  });

  it("does not strand an update on a failed font warm-up; a later request fills the gap", async () => {
    let fontAvailable = false;
    const worker = harness(undefined, { fetch: async (input) => { const url = typeof input === "string" ? input : input.url; return url.endsWith(".woff2") && !fontAvailable ? new Response("down", { status: 503 }) : new Response(`body:${url.split("/").pop()}`, { status: 200 }); } });
    await worker.dispatch("install");
    expect(worker.skipped).toHaveBeenCalledOnce();
    expect(worker.store.get(`xm-static-${revision}`)!.size).toBe(0);
    fontAvailable = true;
    const request = staticRequest("fonts/project/great-vibes-display.woff2");
    const first = await worker.dispatch("fetch", event(request));
    expect(await (await first.response)!.text()).toBe("body:great-vibes-display.woff2");
    const calls = worker.fetcher.mock.calls.length;
    const second = await worker.dispatch("fetch", event(request));
    expect(await (await second.response)!.text()).toBe("body:great-vibes-display.woff2");
    expect(worker.fetcher).toHaveBeenCalledTimes(calls);
  });

  it("serves a cached miss first and serves repeated requests without touching the network", async () => {
    const worker = harness();
    const request = staticRequest("assets/index-abc123.js");
    const first = await worker.dispatch("fetch", event(request));
    expect((await first.response)!.status).toBe(200);
    expect(await (await first.response)!.text()).toBe(`network:${SCOPE}assets/index-abc123.js`);
    expect(worker.fetcher).toHaveBeenCalledExactlyOnceWith(request);
    worker.fetcher.mockClear();
    const second = await worker.dispatch("fetch", event(request));
    expect(await (await second.response)!.text()).toBe(`network:${SCOPE}assets/index-abc123.js`);
    expect(worker.fetcher).not.toHaveBeenCalled();
    expect(worker.store.get(`xm-static-${revision}`)!.has(request.url)).toBe(true);
  });

  it("leaves documents, models, worker scripts, other origins and non-GET requests to the browser", async () => {
    const worker = harness();
    const untouched = [
      staticRequest("index.html"), staticRequest("models/hand_landmarker.task"), staticRequest("sw.js"),
      staticRequest("fonts/legacy/old.ttf"), staticRequest("mediapipe/hand.worker.js"), staticRequest("assets-extra/a.js"),
      new Request(`${ORIGIN}/assets/index-root.js`), new Request("https://cdn.example/tree/assets/index-abc.js"),
      new Request("https://cdn.example/tree/fonts/project/great-vibes-display.woff2"), staticRequest("assets/form.js", { method: "POST", body: "x" }),
    ];
    for (const request of untouched) expect((await worker.dispatch("fetch", event(request))).response, request.url).toBeUndefined();
    expect(worker.fetcher).not.toHaveBeenCalled();
    expect(worker.store.size).toBe(0);
  });

  it("never caches failed responses", async () => {
    const worker = harness(undefined, { fetch: async () => new Response("missing", { status: 404 }) });
    const request = staticRequest("assets/renamed-000000.js");
    expect((await (await worker.dispatch("fetch", event(request))).response)!.status).toBe(404);
    const retry = await (await worker.dispatch("fetch", event(request))).response;
    expect(await retry!.text()).toBe("missing");
    expect(worker.fetcher).toHaveBeenCalledTimes(2);
    expect(worker.store.get(`xm-static-${revision}`)?.size ?? 0).toBe(0);
  });

  it("retires every older own-generation cache on activate while preserving unrelated storage", async () => {
    const worker = harness(undefined, { seed: { "xm-static-oldbuild": { [`${SCOPE}assets/stale.js`]: "stale" }, [`xm-static-${revision}`]: { [`${SCOPE}assets/current.js`]: "current" }, "unrelated-cache": { [`${SCOPE}keep`]: "keep me" } } });
    await worker.dispatch("activate");
    expect([...worker.store.keys()].sort()).toEqual([`xm-static-${revision}`, "unrelated-cache"].sort());
    expect(worker.claimed).toHaveBeenCalledOnce();
  });
});
