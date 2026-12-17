import { useEffect, useRef, useState } from "react";
import type { SceneManager, SceneStats } from "../three/SceneManager";
import type {
  AnimationState,
  InputGesture,
} from "../three/AnimationStateMachine";
import { HandTracker } from "../gestures/HandTracker";
import {
  ASSET_PROGRESS_EVENT,
  type AssetProgressDetail,
} from "../gestures/assetLoader";
import Diagnostics from "./Diagnostics";
const labels: Record<AnimationState, string> = {
  INITIAL: "圣诞树 · TREE",
  NUMBER_1: "数字 1 · ONE",
  NUMBER_2: "数字 2 · TWO",
  NUMBER_3: "数字 3 · THREE",
  TEXT_CHRISTMAS: "圣诞快乐",
  TREE_RESET: "星尘归位 · GATHERING",
  TEXT_HAPPY: "天天开心",
  SCATTER: "星尘 · STARDUST",
};
const gestures: Record<string, string> = {
  ONE: "一根手指",
  TWO: "两根手指",
  THREE: "三根手指",
  OK: "OK 手势",
  FIST: "握拳",
  PALM: "张开手掌",
  UNKNOWN: "等待手势",
};
type PendingAction =
  | { kind: "gesture"; gesture: InputGesture }
  | { kind: "state"; state: "TEXT_CHRISTMAS" | "TREE_RESET" };
export default function Experience() {
  const diag = new URLSearchParams(window.location.search).has("diag");
  const host = useRef<HTMLDivElement>(null),
    scene = useRef<SceneManager>(),
    pending = useRef<PendingAction[]>([]);
  // Controls paint before the deferred renderer. Keep early input in order
  // instead of silently dropping it while the scene module is being fetched.
  const sendGesture = (gesture: InputGesture) => {
    if (scene.current) scene.current.gesture(gesture);
    else pending.current.push({ kind: "gesture", gesture });
  };
  const sendState = (state: "TEXT_CHRISTMAS" | "TREE_RESET") => {
    if (scene.current) void scene.current.machine.set(state);
    else pending.current.push({ kind: "state", state });
  };
  const [state, setState] = useState<AnimationState>("INITIAL"),
    [camera, setCamera] = useState("未连接"),
    [gesture, setGesture] = useState("等待手势");
  const [connected, setConnected] = useState(false),
    [help, setHelp] = useState(false),
    [error, setError] = useState("");
  const [stats, setStats] = useState<SceneStats>({
    fps: 0,
    particles: 0,
    quality: "高画质",
  });
  const [load, setLoad] = useState<{ text: string; percent: number } | null>(
    null,
  );
  useEffect(() => {
    const onProgress = (event: Event) => {
      const detail = (event as CustomEvent<AssetProgressDetail>).detail;
      if (detail.done) {
        setLoad(null);
        if (detail.failed)
          setCamera("识别模型下载失败 · 可先用键盘/手势按钮体验");
        return;
      }
      const loadedMb = (detail.loadedBytes / 1048576).toFixed(1);
      const totalMb = (detail.totalBytes / 1048576).toFixed(1);
      const speed =
        detail.bytesPerSecond >= 1048576
          ? `${(detail.bytesPerSecond / 1048576).toFixed(1)} MB/s`
          : `${Math.max(1, Math.round(detail.bytesPerSecond / 1024))} KB/s`;
      setLoad({
        text: `识别模型 ${loadedMb} / ${totalMb} MB · ${speed}`,
        percent: detail.percent,
      });
    };
    window.addEventListener(ASSET_PROGRESS_EVENT, onProgress);
    return () => window.removeEventListener(ASSET_PROGRESS_EVENT, onProgress);
  }, []);
  useEffect(() => {
    let alive = true;
    const key = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const map: Record<string, InputGesture> = {
        "1": "ONE",
        "2": "TWO",
        "3": "THREE",
        o: "OK",
        O: "OK",
        f: "FIST",
        F: "FIST",
        " ": "PALM",
      };
      if (map[e.key]) {
        e.preventDefault();
        sendGesture(map[e.key]);
        setGesture(gestures[map[e.key]] + " · 键盘");
      } else if (e.key.toLowerCase() === "t")
        sendState("TEXT_CHRISTMAS");
      else if (e.key.toLowerCase() === "r")
        sendState("TREE_RESET");
    };
    window.addEventListener("keydown", key);
    // The inline splash and this lightweight shell can paint before the
    // renderer arrives. Deferring the module also keeps three out of the
    // entry chunk so its download no longer delays the first usable controls.
    void import("../three/SceneManager").then(({ SceneManager }) => {
      if (!alive) return;
      try {
        const instance = new SceneManager(host.current!, setState, setStats);
        scene.current = instance;
        for (const action of pending.current) {
          if (action.kind === "gesture") instance.gesture(action.gesture);
          else void instance.machine.set(action.state);
        }
        pending.current.length = 0;
        // Development-only inspection for spatial and resource regression tests.
        if (import.meta.env.DEV) Object.assign(window, { __christmasScene: scene.current });
      } catch (e) {
        setError(
          "WebGL 启动失败，请启用浏览器硬件加速后刷新。" +
            (e instanceof Error ? e.message : ""),
        );
      }
    }).catch((e: unknown) => {
      if (!alive) return;
      setError(
        "场景资源加载失败，请检查网络后刷新。" +
          (e instanceof Error ? e.message : ""),
      );
    });
    return () => {
      alive = false;
      pending.current.length = 0;
      window.removeEventListener("keydown", key);
      scene.current?.dispose();
      scene.current = undefined;
    };
  }, []);
  useEffect(() => {
    let disposed = false, active = true, requestId = 0;
    const hand = new HandTracker(
      (g) => {
        if (disposed || !active) return;
        setGesture(gestures[g] || g);
        sendGesture(g);
      },
      (status) => {
        if (disposed || !active) return;
        if (status.includes("ready"))
          setCamera(status.replace("Hand tracking ready · ", "") + " · 本地识别");
        else if (/unavailable|interrupted/i.test(status)) {
          setCamera("识别已停止");
          setConnected(false);
        } else setCamera(status.includes("permission") ? "等待摄像头权限" : "正在加载识别模型");
      },
    );
    const start = async () => {
      const request = ++requestId;
      setConnected(false);
      setCamera("等待摄像头权限");
      try {
        await hand.start();
        if (!disposed && active && request === requestId) setConnected(true);
      } catch (e) {
        if (disposed || !active || request !== requestId) return;
        setConnected(false);
        setCamera("摄像头不可用");
        setError((e instanceof Error ? e.message : String(e)) +
          " · 仍可使用键盘体验。可在浏览器站点设置中允许摄像头后刷新。");
      }
    };
    const hide = () => {
      active = false;
      ++requestId;
      hand.stop();
      setConnected(false);
      setCamera("已暂停");
    };
    const show = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      active = true;
      void start();
    };
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", show);
    // Let StrictMode's synchronous mount/cleanup probe finish before asking once.
    queueMicrotask(() => { if (!disposed && active) void start(); });
    return () => {
      disposed = true;
      ++requestId;
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", show);
      hand.stop();
    };
  }, []);
  const fullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setError("浏览器暂不支持全屏，请使用 F11。");
    }
  };
  return (
    <main className="experience" data-mode={state}>
      <div ref={host} className="webgl-scene" />
      <div className="vignette" aria-hidden="true" />
      <header className="hero">
        <div className="edition">
          <span /> A LITTLE WONDER <span />
        </div>
        <h1>Merry Christmas</h1>
        <p>MAY YOUR DAYS BE MERRY AND BRIGHT</p>
      </header>
      <div className="corner-mark">
        CHRISTMAS <span> / </span> INTERACTIVE ART
      </div>
      <button
        className="fullscreen"
        onClick={fullscreen}
        aria-label="切换全屏"
        title="全屏"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        >
          <path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6" />
        </svg>
      </button>
      <section className="experience-controls">
        <div className="invitation">A little magic, in your hands.</div>
        <button className="text-trigger" onClick={() => sendState("TEXT_CHRISTMAS")}>圣诞快乐 · T</button>
        <p className="privacy">
          {connected
            ? "手势已开启 · 画面仅在本机处理"
            : camera === "摄像头不可用" ? "摄像头未开启 · 可使用键盘体验" : "正在自动连接摄像头"}
          <span> · </span>
          <button onClick={() => setHelp(!help)} aria-expanded={help}>
            键盘体验
          </button>
        </p>
      </section>
      <aside className="status" aria-label="体验状态">
        <div className="status-heading">
          <i className={connected ? "led connected" : "led"} />
          <span>{connected ? "HAND TRACKING" : "KEYBOARD READY"}</span>
        </div>
        <dl>
          <div>
            <dt>CAMERA</dt>
            <dd>{camera}</dd>
          </div>
          <div>
            <dt>GESTURE</dt>
            <dd>{gesture}</dd>
          </div>
          <div>
            <dt>PARTICLES</dt>
            <dd data-testid="mode">{labels[state]}</dd>
          </div>
        </dl>
        <div className="performance">
          {stats.particles ? stats.particles.toLocaleString() : "—"} POINTS{" "}
          <span>·</span> {stats.fps || "—"} FPS <span>·</span> {stats.quality}
        </div>
        {load && (
          <div className="load-state" role="status" aria-live="polite">
            <span>{load.text}</span>
            <i style={{ width: `${load.percent}%` }} aria-hidden="true" />
          </div>
        )}
      </aside>
      <div className="bottom-note">
        SHAPE THE LIGHT. <span>FEEL THE WONDER.</span>
      </div>
      {help && (
        <aside className="keyboard-guide">
          <button
            className="close"
            onClick={() => setHelp(false)}
            aria-label="关闭快捷键说明"
          >
            ×
          </button>
          <h2>YOUR HANDS, YOUR MAGIC</h2>
          <p>
            1 / 2 / 3 <span>数字粒子</span>
          </p>
          <p>
            O / 3 <span>数字 3 → 1 秒后圣诞快乐</span>
          </p>
          <p>
            T <span>圣诞快乐</span>
          </p>
          <p>
            SPACE <span>天天开心</span>
          </p>
          <p>
            F / R <span>星尘重聚成树</span>
          </p>
          <small>拖动旋转 · 手势：1、2、3 / OK、五指、握拳</small>
        </aside>
      )}
      {diag && <Diagnostics />}
      {error && (
        <div className="notice" role="alert">
          <span>{error}</span>
          <button onClick={() => setError("")} aria-label="关闭提示">
            ×
          </button>
        </div>
      )}
    </main>
  );
}
