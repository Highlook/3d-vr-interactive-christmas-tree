import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
export const TEMPLATE_PATH = join(scriptDir, "service-worker.template.js");

function filesBelow(directory, prefix) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const relative = `${prefix}/${entry.name}`;
    return entry.isDirectory() ? filesBelow(join(directory, entry.name), relative) : [relative];
  });
}

/** All files here are fingerprinted chunks or versioned project fonts. */
export function collectStaticFiles(distDir) {
  const assets = filesBelow(join(distDir, "assets"), "assets").sort();
  const fonts = filesBelow(join(distDir, "fonts", "project"), "fonts/project").sort();
  if (!assets.some((file) => /\/index-[^/]+\.js$/.test(file))) throw new Error("dist/assets has no entry bundle; run vite build first");
  if (!fonts.length || !fonts.every((file) => file.endsWith(".woff2"))) throw new Error("dist/fonts/project must contain WOFF2 subsets");
  return { assets, fonts };
}

export function renderStaticWorker({ revision, assets, fonts }) {
  if (!/^[a-f0-9]{16}$/.test(revision)) throw new TypeError("revision must be 16 lowercase hexadecimal characters");
  if (!assets.length || !fonts.length || [...assets, ...fonts].some((file) => file.includes("..") || file.startsWith("/"))) {
    throw new TypeError("precache paths must be non-empty scope-relative paths");
  }
  const template = readFileSync(TEMPLATE_PATH, "utf8");
  return template
    .replace('"__XM_REVISION__"', JSON.stringify(revision))
    .replace("__XM_PRECACHE__", JSON.stringify([...assets, ...fonts]));
}

/**
 * Derive the cache generation from every cached response and the worker logic.
 * Changing a font in place or changing this build still retires the old cache.
 */
export function buildStaticWorker(distDir) {
  const { assets, fonts } = collectStaticFiles(distDir);
  const hash = createHash("sha256");
  for (const file of [...assets, ...fonts]) {
    hash.update(file);
    hash.update("\0");
    hash.update(readFileSync(join(distDir, file)));
    hash.update("\0");
  }
  hash.update(readFileSync(TEMPLATE_PATH));
  const revision = hash.digest("hex").slice(0, 16);
  const script = renderStaticWorker({ revision, assets, fonts });
  writeFileSync(join(distDir, "sw.js"), script, "utf8");
  return { revision, assets, fonts };
}

const invokedPath = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : "";
if (invokedPath === import.meta.url) {
  const distDir = resolve(scriptDir, "..", "dist");
  if (!existsSync(distDir)) throw new Error("dist is missing; run vite build first");
  const { revision, assets, fonts } = buildStaticWorker(distDir);
  console.log(`dist/sw.js: cache revision ${revision}; precache ${assets.length} assets + ${fonts.length} fonts`);
}
