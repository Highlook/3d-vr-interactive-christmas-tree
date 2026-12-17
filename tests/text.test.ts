import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { ParticleText } from "../src/three/ParticleText";

function mockCanvas() {
  const draws: Array<{ glyph: string; font: string }> = [];
  const reads = vi.fn();
  const load = vi.fn(async () => []);
  vi.stubGlobal("document", {
    fonts: { load, ready: Promise.resolve(), check: () => true },
    createElement: () => {
      const canvas = { width: 128, height: 128, getContext: () => ctx };
      let glyph = "";
      const ctx = {
        font: "", textAlign: "", textBaseline: "", fillStyle: "",
        clearRect: () => {}, save: () => {}, restore: () => {}, translate: () => {}, transform: () => {},
        measureText: () => ({ width: 100 }),
        fillText: (text: string) => { glyph = text; draws.push({ glyph, font: ctx.font }); },
        getImageData: () => {
          reads();
          const data = new Uint8ClampedArray(canvas.width * canvas.height * 4);
          if (canvas.width === 128) {
            // A missing face falls back identically to monospace. Only KaiTi's
            // 圣 is available; 乐 must continue to the complete bundled font.
            data[3] = (glyph === "圣" && ctx.font.includes('"KaiTi"')) ||
              (/[0-9]/u.test(glyph) && ctx.font.includes('"Great Vibes"')) ? 220 : 100;
          } else {
            // A bounded glyph mask with both edge and interior samples.
            for (let y = 20; y < canvas.height - 20; y++) {
              for (let x = 20; x < canvas.width - 20; x++) data[(y * canvas.width + x) * 4 + 3] = 255;
            }
          }
          return { data };
        },
      };
      return canvas;
    },
  });
  return { draws, reads, load };
}

afterEach(() => vi.unstubAllGlobals());

describe("upright particle inscriptions", () => {
  it("publishes only the small WOFF2 glyph subsets declared in fonts.css", () => {
    const css = readFileSync(new URL("../src/styles/fonts.css", import.meta.url), "utf8");
    const files = [...css.matchAll(/url\("\/fonts\/(project\/[^"]+\.woff2)"\)/g)].map((match) => match[1]);
    expect(files).toHaveLength(6);
    for (const file of files) {
      const font = readFileSync(new URL(`../public/fonts/${file}`, import.meta.url));
      expect(font.subarray(0, 4).toString("ascii"), file).toBe("wOF2");
      expect(font.length, file).toBeLessThan(10_000);
    }
  });

  it("detects unavailable faces per glyph and reuses stable canvas samples", async () => {
    const { draws, reads } = mockCanvas();
    const text = new ParticleText();
    const options = { text: "圣乐", width: 8, particleDensity: 3, center: [1, 2, 3] as [number, number, number] };
    const first = await text.create(2400, options);
    expect(first.length).toBe(7200);
    expect(first.every(Number.isFinite)).toBe(true);
    const rendered = draws.filter((draw) => draw.font.includes("180px"));
    expect(rendered).toEqual([
      { glyph: "圣", font: '600 180px "Noto Sans SC Variable"' },
      { glyph: "乐", font: '600 180px "Noto Sans SC Variable"' },
    ]);
    const count = reads.mock.calls.length;
    const again = await text.create(2400, options);
    expect(again).toEqual(first);
    expect(again).not.toBe(first);
    expect(reads).toHaveBeenCalledTimes(count);
    const shifted = await text.create(2400, { ...options, center: [2, 2, 3] });
    for (let i = 0; i < 2400; i++) expect(shifted[i * 3] - first[i * 3]).toBeCloseTo(1, 5);
    expect(reads).toHaveBeenCalledTimes(count);
    const depths = Array.from(first).filter((_, i) => i % 3 === 2);
    expect(Math.max(...depths) - Math.min(...depths)).toBeGreaterThan(0.08);
    text.dispose();
    await text.create(2400, options);
    expect(reads.mock.calls.length).toBeGreaterThan(count);
  });

  it("uses upright local Noto for all digits", async () => {
    const { draws } = mockCanvas();
    const text = new ParticleText();
    await text.create(2400, { text: "123" });
    const rendered = draws.filter((draw) => draw.font.includes("180px"));
    expect(rendered.map((draw) => draw.glyph)).toEqual(["1", "2", "3"]);
    expect(rendered.every((draw) => draw.font.includes('"Noto Sans SC Variable"'))).toBe(true);
    text.dispose();
  });

  it("rejects invalid dimensions before touching browser font APIs", async () => {
    const text = new ParticleText();
    await expect(text.create(0, { text: "圣诞快乐" })).rejects.toThrow(RangeError);
    await expect(text.create(10, { text: "天天开心", width: NaN })).rejects.toThrow(RangeError);
    await expect(text.create(10, { text: " " })).rejects.toThrow("cannot be empty");
  });
});
